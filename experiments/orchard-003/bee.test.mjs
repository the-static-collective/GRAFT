import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {blank,addBrowserFile} from '../orchard-002/native/humkin-links.mjs';
import {hash,digest} from '../orchard-002/orchard.mjs';
import {observation} from './native/sia/observation.mjs';
import {verifyRecipe} from './native/sia/metabolizer.mjs';
import {wander,family} from './bee.mjs';

const load=p=>JSON.parse(readFileSync(new URL('./native/toaster/'+p,import.meta.url),'utf8'));
const analysis=load('fixtures/analysis/sparse.v1.json'),pack=load('constraints/porchlight.v1.json'),profile=load('profiles/toaster-raster-1.json');
function fixture(){
 const graph=blank(),tracks=['Peace in the Garden','Mercy at Dawn','Bright Blue Rose','The Quiet Orchard','Unrelated Signal','Room for Peace'];
 const media=tracks.map((t,i)=>Buffer.from('fixture '+i));const rows=tracks.map((title,i)=>addBrowserFile(graph,{sha256:hash(media[i]),title}));
 const ob=observation({schema:'sia/observation/v0',artifact:{externalId:rows[1].id,kind:'song',title:tracks[1],url:'https://example.invalid/fixture-song',creator:'Fixture'},capture:{sourceUrl:'https://example.invalid/fixture-catalog',observedAt:'2026-11-28T00:00:00Z',method:'manual-transcription',rights:'links-only'},facts:[{key:'motif',value:'peace',basis:'owner-note'}],relations:[],interpretations:[]});
 const intent={schema:'orchard.intent/v0',passage:'matthew.5.9',terms:['peace','mercy'],seed:42,associations:[{recording_id:rows[2].id,origin:'memento-association',ref:'fixture-association',passage:'matthew.5.9'}]};
 return {graph,media,rows,ob,intent};
}
const decision=(d,c)=>({schema:'orchard.visual-review/v0',discovery_sha256:digest(d),recording_id:c.recording_id,decision:'KEEP_FOR_VISUAL_STUDY',scope:'local-visual-study-only',music_permission_attested:true,analysis_sha256:digest(analysis),analysis_binding:'operator-attested-local-analysis'});
test('ranked relationships plus explicitly weak exploration',()=>{const f=fixture(),d=wander(f.graph,f.intent,[f.ob]);assert.equal(d.candidates.length,5);assert.equal(d.candidates[0].recording_id,f.rows[1].id);assert.equal(d.candidates[0].score,6);assert.equal(d.candidates.at(-1).lane,'exploration-no-evidence');assert.equal(d.candidates.at(-1).score,0);assert.equal(d.state,'HOLD');assert.equal(d.publication,false);assert.equal(d.transfer_authorized,false);assert.ok(d.candidates.find(c=>c.recording_id===f.rows[2].id).evidence.association_claims[0].basis==='operator-supplied-unverified');});
test('native SIA verified recipe with four slots; no fabricated source',()=>{const f=fixture(),d=wander(f.graph,f.intent,[f.ob]);const c=d.candidates.find(x=>x.recording_id===f.rows[1].id);assert.equal(verifyRecipe(c.recipe).slots.length,4);assert.equal(c.recipe.sources[0].id,f.ob.id);assert.equal(d.candidates.find(x=>x.recording_id===f.rows[0].id).recipe,null);});
test('deterministic catalog permutation',()=>{const f=fixture();const a=wander(f.graph,f.intent,[f.ob]);f.graph.recordings.reverse();assert.deepEqual(wander(f.graph,f.intent,[f.ob]),a);});
test('no matching evidence stays exploration only',()=>{const f=fixture();const d=wander(f.graph,{...f.intent,terms:['zzzzzz'],associations:[]});assert.equal(d.candidates.length,1);assert.equal(d.candidates[0].lane,'exploration-no-evidence');});
test('tampered observation rejected',()=>{const f=fixture();f.ob.artifact.title='tampered';assert.throws(()=>wander(f.graph,f.intent,[f.ob]),/digest/);});
test('unresolved cross-passage association rejected',()=>{const f=fixture();f.intent.associations[0].passage='matthew.5.8';assert.throws(()=>wander(f.graph,f.intent),/association/);});
test('native Toaster generates six scores and deterministic replay, not render',()=>{const f=fixture(),d=wander(f.graph,f.intent,[f.ob]),c=d.candidates[0],r=family(d,decision(d,c),analysis,pack,profile,f.media[1]);assert.equal(r.family.producedCount,6);assert.equal(new Set(r.family.scoreAddresses).size,6);assert.equal(r.replay_ok,true);assert.equal(r.rendered,false);assert.equal(r.publication,false);assert.equal(r.recipe_id,c.recipe.id);});
test('rejects wrong music or review or modified analysis',()=>{const f=fixture(),d=wander(f.graph,f.intent,[f.ob]),c=d.candidates[0],k=decision(d,c);assert.throws(()=>family(d,{...k,decision:'HOLD'},analysis,pack,profile,f.media[1]),/review/);assert.throws(()=>family(d,k,analysis,pack,profile,f.media[0]),/audio mismatch/);assert.throws(()=>family(d,k,{...analysis,durationSeconds:100},pack,profile,f.media[1]),/analysis review/);});
test('no permission expansion after changed discovery',()=>{const f=fixture(),d=wander(f.graph,f.intent,[f.ob]),k=decision(d,d.candidates[0]);d.candidates[0].title='changed';assert.throws(()=>family(d,k,analysis,pack,profile,f.media[1]),/review/);});
