import {readFileSync,statSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {validate} from '../orchard-002/native/humkin-links.mjs';
import {digest,hash} from '../orchard-002/orchard.mjs';
import {verifyObservation} from './native/sia/observation.mjs';
import {compose,verifyRecipe} from './native/sia/metabolizer.mjs';
import toaster from './native/toaster/candidate-family.cjs';

const requireThat=(ok,msg)=>{if(!ok)throw Error(msg)};
const SHA=/^[0-9a-f]{64}$/;
const STOP=new Set(['the','and','for','with','from','this','that','your','our','you','are','was','not','have','has','will']);
const tokens=x=>[...new Set(String(x).normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]{3,}/gu)||[])].filter(x=>!STOP.has(x)).sort();
const safeText=(x,n)=>typeof x==='string'&&x.length>0&&x.length<=n;
const sortId=(a,b)=>a.recording_id<b.recording_id?-1:a.recording_id>b.recording_id?1:0;
const byScore=(a,b)=>b.score-a.score||sortId(a,b);
const hexSeed=x=>parseInt(digest(x).slice(0,7),16);
const MAX=64*1024*1024;
function load(p){requireThat(statSync(p).isFile()&&statSync(p).size<=MAX,'oversize input');return JSON.parse(readFileSync(p,'utf8'))}
function put(dir,name,x){writeFileSync(join(dir,name),JSON.stringify(x,null,2)+'\n',{flag:'wx',mode:0o600})}

// All labels/association claims are input evidence, not confirmed musical meaning.
// No remote route is dereferenced and no audio is copied by discovery.
export function wander(graph,intent,observations=[]){
  validate(graph);
  requireThat(intent?.schema==='orchard.intent/v0'&&/^matthew\.5\.([1-9]|[1-3]\d|4[0-8])$/.test(intent.passage),'invalid passage intent');
  requireThat(Array.isArray(intent.terms)&&intent.terms.length>0&&intent.terms.length<=12&&intent.terms.every(x=>safeText(x,80)),'bounded human terms required');
  requireThat(Number.isInteger(intent.seed)&&intent.seed>=0&&intent.seed<=2147483647,'invalid seed');
  const terms=tokens(intent.terms.join(' '));requireThat(terms.length>0,'no usable terms');
  const assoc=intent.associations??[];
  requireThat(Array.isArray(assoc)&&assoc.length<=1000,'invalid associations');
  const ids=new Set(graph.recordings.map(x=>x.id));const seen=new Set();
  const assocMap=new Map();
  for(const a of assoc){
    requireThat(ids.has(a?.recording_id)&&['memento-association','autodisco-lineage','owner-note'].includes(a.origin)&&safeText(a.ref,240)&&a.passage===intent.passage,'invalid association claim');
    const k=JSON.stringify([a.recording_id,a.origin,a.ref]);requireThat(!seen.has(k),'duplicate claim');seen.add(k);
    const list=assocMap.get(a.recording_id)||[];list.push({origin:a.origin,ref:a.ref,basis:'operator-supplied-unverified'});assocMap.set(a.recording_id,list);
  }
  requireThat(Array.isArray(observations)&&observations.length<=1000,'too many observations');
  const obsMap=new Map();const obsIds=new Set();
  for(const raw of observations){
    const ob=verifyObservation(raw);
    requireThat(!obsIds.has(ob.id),'duplicate observation');obsIds.add(ob.id);
    const id=ob.artifact.externalId;
    if(!ids.has(id))continue;
    const list=obsMap.get(id)||[];list.push(ob);obsMap.set(id,list);
  }
  const rows=graph.recordings.map(r=>{
    const matches=tokens(r.title+' '+r.album).filter(t=>terms.includes(t));
    const links=(assocMap.get(r.id)||[]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b),'en'));
    const source=(obsMap.get(r.id)||[]).sort((a,b)=>a.id.localeCompare(b.id));
    const observationMatches=source.flatMap(o=>tokens(o.artifact.title+' '+o.facts.filter(f=>['motif','style_tags','subject'].includes(f.key)&&typeof f.value==='string').map(f=>f.value).join(' '))).filter(t=>terms.includes(t));
    const matchedObservationTerms=[...new Set(observationMatches)].sort();
    return {recording_id:r.id,source_sha256:r.sha256,title:r.title,album:r.album,
      score:2*matches.length+2*matchedObservationTerms.length+(links.length?1:0),
      evidence:{catalog_terms:matches,observation_terms:matchedObservationTerms,association_claims:links,observation_ids:source.map(x=>x.id)},
      evidence_class:'metadata-only',playback:'unverified',rights:'unreviewed'};
  });
  const sorted=rows.filter(r=>r.score>0).sort(byScore);
  const selected=sorted.slice(0,4).map(r=>({...r,lane:'resonance'}));
  // A seeded weak/unknown candidate, not a confidence boost.
  const visited=new Set(selected.map(x=>x.recording_id));
  const pool=rows.filter(r=>!visited.has(r.recording_id)&&r.score===0).sort(sortId);
  if(pool.length){const i=hexSeed([intent.seed,intent.passage,'wander'])%pool.length;selected.push({...pool[i],lane:'exploration-no-evidence'});}
  for(const r of selected){
    const source=(obsMap.get(r.recording_id)||[]).sort((a,b)=>a.id.localeCompare(b.id)).slice(0,12);
    r.recipe=source.length?compose(source,{mode:'visual',seed:hexSeed([intent.seed,r.recording_id])}):null;
    if(r.recipe)verifyRecipe(r.recipe);
  }
  return {schema:'orchard.discovery/v0',state:'HOLD',passage:intent.passage,terms,seed:intent.seed,coverage:{catalog:rows.length,positive:sorted.length,exploration_pool:pool.length},candidates:selected,publication:false,canon_admission:false,transfer_authorized:false};
}

export function family(discovery,decision,analysis,garmentConstraints,rendererProfile,music){
  requireThat(discovery?.schema==='orchard.discovery/v0'&&discovery.state==='HOLD'&&discovery.publication===false&&discovery.canon_admission===false&&discovery.transfer_authorized===false,'invalid discovery');
  requireThat(decision?.schema==='orchard.visual-review/v0'&&decision.discovery_sha256===digest(discovery)&&decision.decision==='KEEP_FOR_VISUAL_STUDY'&&decision.scope==='local-visual-study-only'&&decision.music_permission_attested===true,'local review missing');
  const matches=discovery.candidates.filter(c=>c.recording_id===decision.recording_id);
  requireThat(matches.length===1,'missing or ambiguous candidate');const c=matches[0];
  requireThat(SHA.test(c.source_sha256)&&c.recording_id==='sha256:'+c.source_sha256,'invalid recording identity');
  requireThat(Buffer.isBuffer(music)&&music.length>0&&music.length<=MAX&&hash(music)===c.source_sha256,'local audio mismatch');
  requireThat(decision.analysis_sha256===digest(analysis)&&decision.analysis_binding==='operator-attested-local-analysis','analysis review missing');
  if(c.recipe)verifyRecipe(c.recipe);
  const native=toaster.generateCandidateSet({analysis,garmentConstraints,rendererProfile,rootSeed:'orchard-'+digest([decision.discovery_sha256,c.recording_id,c.recipe?.id??null]),count:6});
  const replay=toaster.replayCandidateFamily(native,{analysis,garmentConstraints,rendererProfile});
  requireThat(replay.ok,'native replay failed');
  return {schema:'orchard.visual-study/v0',state:'HOLD',recording_id:c.recording_id,source_sha256:c.source_sha256,recipe_id:c.recipe?.id??null,discovery_sha256:decision.discovery_sha256,decision_sha256:digest(decision),analysis_binding:'operator-attested-not-independently-verified',family:native,replay_ok:replay.ok,rendered:false,publication:false,canon_admission:false,transfer_authorized:false};
}
function cli(){
 const [op,...a]=process.argv.slice(2);
 if(op==='wander'){
  const [catalog,intent,out,obs]=a;requireThat(catalog&&intent&&out,'wander CATALOG INTENT NEW_OUT [SIA_OBSERVATIONS]');
  const d=wander(load(catalog),load(intent),obs?load(obs):[]);
  mkdirSync(out,{mode:0o700});put(out,'discovery.json',d);
  put(out,'visual-review.template.json',{schema:'orchard.visual-review/v0',discovery_sha256:digest(d),recording_id:'',decision:'HOLD',scope:'local-visual-study-only',music_permission_attested:false,analysis_sha256:'',analysis_binding:''});
  console.log('HOLD: '+d.candidates.length+' candidate relationships');
 }else if(op==='family'){
  const [discovery,review,analysis,pack,profile,music,out]=a;requireThat(out&&music,'family DISCOVERY REVIEW ANALYSIS CONSTRAINTS PROFILE MUSIC NEW_OUT');
  requireThat(statSync(music).isFile()&&statSync(music).size<=MAX,'oversize music');
  const study=family(load(discovery),load(review),load(analysis),load(pack),load(profile),readFileSync(music));
  mkdirSync(out,{mode:0o700});put(out,'visual-study.json',study);console.log('HOLD: '+study.family.producedCount+' native visual scores/timelines, not rendered');
 }else throw Error('wander | family');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){try{cli()}catch(e){console.error('HOLD: '+e.message);process.exitCode=1}}
