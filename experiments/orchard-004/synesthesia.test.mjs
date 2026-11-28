import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {blank,addBrowserFile} from '../orchard-002/native/humkin-links.mjs';
import {digest,hash} from '../orchard-002/orchard.mjs';
import {observation} from '../orchard-003/native/sia/observation.mjs';
import {wander} from '../orchard-003/bee.mjs';
import {translate,reviewTemplate,study} from './synesthesia.mjs';
const load=p=>JSON.parse(readFileSync(new URL('../orchard-003/native/toaster/'+p,import.meta.url),'utf8'));
const analysis=load('fixtures/analysis/sparse.v1.json'),base=load('constraints/porchlight.v1.json'),profile=load('profiles/toaster-raster-1.json');
function fixture(){
 const music=Buffer.from('synthetic audio bytes, not decoded');
 const graph=blank(),row=addBrowserFile(graph,{sha256:hash(music),title:'Shelter Peace Reconciliation Agitation'});
 const ob=observation({schema:'sia/observation/v0',artifact:{externalId:row.id,kind:'song',title:row.title,url:'https://example.invalid/song',creator:'Fixture'},capture:{sourceUrl:'https://example.invalid/catalog',observedAt:'2026-11-28T00:00:00Z',method:'manual-transcription',rights:'links-only'},facts:[],relations:[],interpretations:[]});
 const d=wander(graph,{schema:'orchard.intent/v0',passage:'matthew.5.9',terms:['peace'],seed:42},[ob]);
 const v={schema:'orchard.visual-review/v0',discovery_sha256:digest(d),recording_id:row.id,decision:'KEEP_FOR_VISUAL_STUDY',scope:'local-visual-study-only',music_permission_attested:true,analysis_sha256:digest(analysis),analysis_binding:'operator-attested-local-analysis'};
 const r={...reviewTemplate(d,v,base,profile),terms:['shelter','peace','reconciliation'],decision:'KEEP_FOR_CONSTRAINT_STUDY'};
 return {music,d,v,r,recipe:d.candidates[0].recipe};
}
const run=f=>study(f.d,f.v,analysis,base,profile,f.music,f.r);
test('intersect typed constraints, preserve other fields and source',()=>{const f=fixture(),before=digest(base),p=translate(base,f.recipe,f.r.terms);assert.equal(p.state,'NARROWED');assert.deepEqual(p.pack.topology.allowed,['circle']);assert.equal(p.pack.motion.amplitude.max,.30);assert.equal(p.pack.palette.bleed.min,.50);assert.deepEqual(p.pack.patchPolicy,base.patchPolicy);assert.equal(digest(base),before);assert.equal(p.trace.length,3);assert.ok(p.trace.every(t=>t.source.length>0));});
test('selected order does not affect translation',()=>{const f=fixture();assert.deepEqual(translate(base,f.recipe,f.r.terms),translate(base,f.recipe,[...f.r.terms].reverse()));});
test('incompatible creative relations hold rather than override',()=>{const f=fixture(),p=translate(base,f.recipe,['peace','agitation']);assert.equal(p.state,'HOLD_CONFLICT');assert.deepEqual(p.conflicts,['motion.amplitude']);assert.equal(p.pack,null);f.r.terms=['peace','agitation'];const r=run(f);assert.equal(r.result,'HOLD_CONFLICT');assert.equal(r.treatment,null);assert.equal(r.publication,false);});
test('base garment exclusion is preserved',()=>{const f=fixture(),b=structuredClone(base);b.topology.allowed=['linear'];const p=translate(b,f.recipe,['shelter']);assert.equal(p.state,'HOLD_CONFLICT');assert.equal(p.pack,null);});
test('unmapped or unevidenced motif refused',()=>{const f=fixture();assert.throws(()=>translate(base,f.recipe,['ocean']),/not evidenced/);assert.throws(()=>translate(base,f.recipe,['peace','peace']),/invalid selected/);});
test('no-op remains explicitly no change',()=>{const f=fixture(),b=structuredClone(base);b.motion.amplitude.max=.25;assert.equal(translate(b,f.recipe,['peace']).state,'NO_CHANGE');assert.deepEqual(translate(base,f.recipe,[]).pack,base);});
test('same-seed native study and leave-one-out ablations',()=>{const f=fixture(),r=run(f);assert.equal(r.result,'NARROWED');assert.equal(r.baseline.family.rootSeed,r.treatment.family.rootSeed);assert.equal(r.baseline.family.analysisHash,r.treatment.family.analysisHash);assert.equal(r.baseline.family.rendererProfileHash,r.treatment.family.rendererProfileHash);assert.equal(r.ablations.length,3);assert.ok(r.treatment.summary.count>0);assert.ok(r.treatment.summary.topologies.every(x=>x==='circle'));assert.ok(r.treatment.summary.motion_amplitude.every(x=>x<=.30));assert.ok(r.treatment.summary.palette_bleed.every(x=>x>=.50));assert.ok(r.delta.changed_scores>0);assert.ok(r.delta.changed_timelines>0);assert.equal(r.replay_ok,true);assert.ok(r.ablations.every(a=>a.family.rootSeed===r.root_seed));assert.equal(r.rendered,false);assert.equal(r.transfer_authorized,false);assert.equal(r.publication,false);assert.equal(r.canon_admission,false);console.log('ORCHARD004_REPORT '+JSON.stringify({baseline:r.baseline.summary,treatment:r.treatment.summary,delta:r.delta,ablations:r.ablations.map(a=>({removed:a.removed,delta:a.delta_from_treatment,summary:a.summary}))}));});
test('stale review or mismatched bytes rejected',()=>{const f=fixture();assert.throws(()=>study(f.d,f.v,analysis,base,profile,f.music,{...f.r,decision:'HOLD'}),/review/);assert.throws(()=>study(f.d,f.v,analysis,base,profile,Buffer.from('wrong'),f.r),/audio mismatch/);assert.throws(()=>study(f.d,f.v,analysis,{...base,id:'other'},profile,f.music,f.r),/review/);});
test('recipe integrity must hold',()=>{const f=fixture();f.recipe.atoms[0].token='changed';assert.throws(()=>translate(base,f.recipe,['peace']),/digest/);});
