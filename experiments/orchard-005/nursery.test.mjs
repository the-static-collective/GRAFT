import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync,existsSync,cpSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {blank,addBrowserFile} from '../orchard-002/native/humkin-links.mjs';
import {digest,hash} from '../orchard-002/orchard.mjs';
import {observation} from '../orchard-003/native/sia/observation.mjs';
import {wander} from '../orchard-003/bee.mjs';
import {reviewTemplate,study} from '../orchard-004/synesthesia.mjs';
import {template,createSession,receipt,frame} from './nursery.mjs';
const load=p=>JSON.parse(readFileSync(new URL('../orchard-003/native/toaster/'+p,import.meta.url),'utf8'));
const analysis=load('fixtures/analysis/sparse.v1.json'),base=load('constraints/porchlight.v1.json'),profile=load('profiles/toaster-raster-1.json');
function wave(){
 const n=64000,b=Buffer.alloc(44+n*2);b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(16000,24);b.writeUInt32LE(32000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);
 for(let i=0;i<n;i++)b.writeInt16LE(Math.round(1500*Math.sin(i*2*Math.PI*220/16000)),44+i*2);return b;
}
function fixture(){
 const wav=wave(),graph=blank(),row=addBrowserFile(graph,{sha256:hash(wav),title:'Shelter Peace Reconciliation'});
 const ob=observation({schema:'sia/observation/v0',artifact:{externalId:row.id,kind:'song',title:row.title,url:'https://example.invalid/song',creator:'Fixture'},capture:{sourceUrl:'https://example.invalid/catalog',observedAt:'2026-11-28T00:00:00Z',method:'manual-transcription',rights:'links-only'},facts:[],relations:[],interpretations:[]});
 const d=wander(graph,{schema:'orchard.intent/v0',passage:'matthew.5.9',terms:['peace'],seed:42},[ob]);
 const v={schema:'orchard.visual-review/v0',discovery_sha256:digest(d),recording_id:row.id,decision:'KEEP_FOR_VISUAL_STUDY',scope:'local-visual-study-only',music_permission_attested:true,analysis_sha256:digest(analysis),analysis_binding:'operator-attested-local-analysis'};
 const r={...reviewTemplate(d,v,base,profile),terms:['shelter','peace','reconciliation'],decision:'KEEP_FOR_CONSTRAINT_STUDY'};
 const s=study(d,v,analysis,base,profile,wav,r);
 const ab=s.ablations.find(x=>x.removed==='peace');
 const slot=s.treatment.family.candidates.find(c=>{const b=ab.family.candidates.find(x=>x.slotIndex===c.slotIndex);return b&&hash(frame(c.timeline,0))!==hash(frame(b.timeline,0));}).slotIndex;
 const review={...template(s,'peace',slot),decision:'KEEP_FOR_BLIND_STUDY',audio_permission_attested:true};
 return {s,wav,review};
}
test('actual two-video render, identical decoded sound and separate blind key',()=>{
 const f=fixture(),tmp=mkdtempSync(join(tmpdir(),'nursery-'));try{
 const out=join(tmp,'study'),x=createSession(f.s,f.review,f.wav,out,'01'+'00'.repeat(31));
 assert.deepEqual(x.key.labels,['ablation','treatment']);assert.equal(x.key.clips[0].decoded_audio_sha256,x.key.clips[1].decoded_audio_sha256);
 assert.notEqual(x.key.clips[0].sha256,x.key.clips[1].sha256);
 const html=readFileSync(join(out,'participant','index.html'),'utf8');assert.ok(!html.includes('treatment')&&!html.includes('ablation')&&!html.includes('peace'));
 assert.ok(!JSON.stringify(x.manifest).includes('treatment'));assert.ok(existsSync(join(out,'participant','A.mp4')));
 const response={schema:'orchard.blind-response/v0',session_id:x.manifest.session_id,participant:'fixture-001',consent:true,watched_both:true,description_a:'synthetic response',description_b:'synthetic response',choice:'B'};
 const r=receipt(x.manifest,x.key,response);assert.equal(r.outcome,'yes');assert.equal(r.status,'reported');assert.equal(r.authority,'none');
 assert.equal(receipt(x.manifest,x.key,{...response,choice:'NEITHER'}).outcome,'unknown');
 assert.throws(()=>receipt(x.manifest,x.key,{...response,consent:false}),/consent/);
 assert.throws(()=>receipt(x.manifest,{...x.key,manifest_sha256:'wrong'},response),/key/);
 if(process.env.ORCHARD_DEMO_DIR)cpSync(join(out,'participant'),process.env.ORCHARD_DEMO_DIR,{recursive:true,errorOnExist:true,force:false});
 console.log('NURSERY_RENDER '+JSON.stringify({clips:x.key.clips.map(c=>({label:c.label,sha256:c.sha256,decoded_audio_sha256:c.decoded_audio_sha256})),slot:f.review.slot,synthetic:true}));
 }finally{rmSync(tmp,{recursive:true,force:true});}
});
test('stale consent or mismatched source bytes refused before writes',()=>{const f=fixture(),tmp=mkdtempSync(join(tmpdir(),'nursery-'));try{const out=join(tmp,'study');assert.throws(()=>createSession(f.s,{...f.review,decision:'HOLD'},f.wav,out),/review/);assert.throws(()=>createSession(f.s,f.review,Buffer.from('wrong'),out),/hash/);assert.equal(existsSync(out),false);}finally{rmSync(tmp,{recursive:true,force:true});}});
test('tampered native timeline refused',()=>{const f=fixture();const changed=structuredClone(f.s);const c=changed.treatment.family.candidates.find(x=>x.slotIndex===f.review.slot);c.timeline.baseState.motion.amplitude=.99;assert.throws(()=>template(changed,'peace',f.review.slot),/timeline integrity/);});
