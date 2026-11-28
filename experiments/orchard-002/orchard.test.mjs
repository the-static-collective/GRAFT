import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,existsSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {blank,addBrowserFile} from './native/humkin-links.mjs';
import {witness,prepare,stage,digest,hash} from './orchard.mjs';

function fixture(){
 const audio=Buffer.from('synthetic reading bytes'),music=Buffer.from('synthetic music bytes');
 const id='wit-matthew-5-v009-00000000-0000-4000-8000-000000000001';
 const row={recording_id:id,chapter_id:'matthew.5',verse:9,passage_start:'matthew.5.9',text_edition_id:'web',reader_name:'PRIVATE FIXTURE',media_type:'audio/webm;codecs=opus',sha256:hash(audio),audio_base64:audio.toString('base64')};
 const pkg={witness_format:'witness-package',version:1,chapter:{id:'matthew.5',text_edition:{id:'web'}},session:{room:'PRIVATE FIXTURE'},recordings:[row]};
 const graph=blank();addBrowserFile(graph,{sha256:hash(music),title:'Synthetic music'});
 return {pkg,id,graph,music};
}
const plan=f=>prepare(f.pkg,f.id,f.graph,f.music,'orchard-local');
const keep=p=>({schema:'orchard.local-review/v0',proposal_sha256:digest(p.proposal),decision:'KEEP_LOCAL',reader_permission_attested:true,music_permission_attested:true,scope:'local-preview-only'});
test('native catalog + native backup yield private held draft',()=>{const f=fixture(),p=plan(f);assert.equal(p.proposal.state,'HOLD');assert.equal(p.proposal.program.publication_state,'draft');assert.equal(p.proposal.music.recording_id,'sha256:'+hash(f.music));assert.ok(!JSON.stringify(p.proposal).includes('PRIVATE FIXTURE'));});
test('checksum refuses tampering',()=>{const f=fixture();f.pkg.recordings[0].sha256='0'.repeat(64);assert.throws(()=>plan(f),/integrity/);});
test('duplicate take refused',()=>{const f=fixture();f.pkg.recordings.push(f.pkg.recordings[0]);assert.throws(()=>plan(f),/duplicate/);});
test('wrong passage refused',()=>{const f=fixture();f.pkg.recordings[0].passage_start='matthew.5.8';assert.throws(()=>plan(f),/passage/);});
test('unknown local music refused',()=>{const f=fixture();f.music=Buffer.from('different');assert.throws(()=>plan(f),/catalog/);});
test('invalid catalog rejected by native validator',()=>{const f=fixture();f.graph.recordings[0].id='wrong';assert.throws(()=>plan(f),/Invalid recording/);});
test('HOLD and altered review cannot stage',()=>{const d=mkdtempSync(join(tmpdir(),'orchard-'));try{const p=plan(fixture()),out=join(d,'out');assert.throws(()=>stage(p,{...keep(p),decision:'HOLD'},out,'mp3'));assert.throws(()=>stage(p,{...keep(p),proposal_sha256:'wrong'},out,'mp3'));assert.equal(existsSync(out),false);}finally{rmSync(d,{recursive:true,force:true});}});
test('local KEEP stages exact bytes and a nonpublishing receipt',()=>{const d=mkdtempSync(join(tmpdir(),'orchard-'));try{const f=fixture(),p=plan(f),out=join(d,'out'),r=stage(p,keep(p),out,'mp3');assert.equal(r.publication,false);assert.equal(r.transfer_authorized,false);assert.equal(hash(readFileSync(join(out,'music.mp3'))),hash(f.music));assert.equal(r.status,'local-staged-not-played');assert.throws(()=>stage(p,keep(p),out,'mp3'));}finally{rmSync(d,{recursive:true,force:true});}});
test('missing reader or music permission fails',()=>{const p=plan(fixture());for(const key of ['reader_permission_attested','music_permission_attested'])assert.throws(()=>stage(p,{...keep(p),[key]:false},'unused','mp3'),/review/);});
