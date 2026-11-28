import {readFileSync,statSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {digest} from '../orchard-002/orchard.mjs';
import {family} from '../orchard-003/bee.mjs';
import {verifyRecipe} from '../orchard-003/native/sia/metabolizer.mjs';
import schema from '../orchard-003/native/toaster/schema.cjs';
import toaster from '../orchard-003/native/toaster/candidate-family.cjs';

const need=(ok,msg)=>{if(!ok)throw Error(msg)};
const RULES=Object.freeze({
  shelter:{axis:'topology',allowed:['circle'],hypothesis:'circle as enclosure proxy; not demonstrated shelter perception'},
  peace:{axis:'motion.amplitude',max:0.30,hypothesis:'lower motion amplitude as calm proxy; not demonstrated peace perception'},
  reconciliation:{axis:'palette.bleed',min:0.50,hypothesis:'color blending as convergence proxy; not demonstrated reconciliation perception'},
  agitation:{axis:'motion.amplitude',min:0.55,hypothesis:'higher motion amplitude as agitation proxy; negative/conflict control'}
});
export const POLICY='orchard.synesthesia.rules/v1';
const get=(obj,path)=>path.split('.').reduce((v,k)=>v[k],obj);
const equal=(a,b)=>digest(a)===digest(b);
const sorted=a=>[...a].sort();
function checkedPack(p){const v=schema.validateConstraints(p);need(v.ok,'invalid native constraint pack');return v.value;}
function atoms(recipe){
  verifyRecipe(recipe);
  need(recipe.mode==='visual'&&recipe.atoms.length<=32,'expected bounded visual recipe');
  const ids=new Set(recipe.sources.map(s=>s.id));
  for(const a of recipe.atoms)need(typeof a.token==='string'&&Array.isArray(a.derivedFrom)&&a.derivedFrom.length>0&&a.derivedFrom.every(x=>ids.has(x.sourceId)),'atom lacks source lineage');
  return new Map(recipe.atoms.map(a=>[a.token,a]));
}

// Conjunction of explicit rules; never expand a garment's allowed domain.
// Conflicts abstain instead of dropping a rule or overriding the original pack.
export function translate(base,recipe,terms){
  base=checkedPack(base);
  const source=atoms(recipe);
  need(Array.isArray(terms)&&terms.length<=4&&new Set(terms).size===terms.length,'invalid selected terms');
  const pack=structuredClone(base),trace=[];
  for(const term of sorted(terms)){
    need(source.has(term),'term not evidenced in recipe: '+term);
    need(Object.hasOwn(RULES,term),'no typed rule for '+term);
    const rule=RULES[term],target=get(pack,rule.axis),before=structuredClone(target);
    if(rule.allowed){target.allowed=target.allowed.filter(x=>rule.allowed.includes(x));}
    else {if(rule.min!==undefined)target.min=Math.max(target.min,rule.min);if(rule.max!==undefined)target.max=Math.min(target.max,rule.max);}
    trace.push({term,axis:rule.axis,before,after:structuredClone(target),source:source.get(term).derivedFrom,hypothesis:rule.hypothesis});
  }
  const conflicts=trace.map(t=>t.axis).filter(axis=>{const t=get(pack,axis);return t.allowed?t.allowed.length===0:t.min>t.max;});
  if(conflicts.length)return {state:'HOLD_CONFLICT',policy:POLICY,conflicts:sorted(new Set(conflicts)),trace,pack:null};
  checkedPack(pack);
  return {state:equal(pack,base)?'NO_CHANGE':'NARROWED',policy:POLICY,trace,pack};
}

const scoreOf=c=>c.scoreArtifact.score;
function summarize(f){
  const scores=f.candidates.map(scoreOf);
  return {count:scores.length,topologies:scores.map(x=>x.topology),motion_amplitude:scores.map(x=>x.motion.amplitude),palette_bleed:scores.map(x=>x.palette.bleed),slots:f.candidates.map(c=>c.slotIndex),score_addresses:f.scoreAddresses,timeline_hashes:f.timelineHashes};
}
function compare(left,right){
  const map=new Map(left.candidates.map(c=>[c.slotIndex,c]));
  const matched=right.candidates.filter(c=>map.has(c.slotIndex));
  return {matched_slots:matched.length,left_only:left.candidates.length-matched.length,right_only:right.candidates.length-matched.length,
    changed_scores:matched.filter(c=>c.scoreAddress!==map.get(c.slotIndex).scoreAddress).length,
    changed_timelines:matched.filter(c=>c.timelineHash!==map.get(c.slotIndex).timelineHash).length,
    changed_axes:Object.fromEntries(['topology','motion.amplitude','palette.bleed'].map(axis=>[axis,matched.filter(c=>!equal(get(scoreOf(c),axis),get(scoreOf(map.get(c.slotIndex)),axis))).length]))};
}
function runNative(analysis,pack,profile,rootSeed){
  const f=toaster.generateCandidateSet({analysis,garmentConstraints:pack,rendererProfile:profile,rootSeed,count:6});
  need(toaster.replayCandidateFamily(f,{analysis,garmentConstraints:pack,rendererProfile:profile}).ok,'native replay failure');
  for(const c of f.candidates)need(schema.scoreWithinConstraints(scoreOf(c),pack).ok,'score exceeds pack');
  return f;
}
export function reviewTemplate(discovery,decision,base,profile){
  const c=discovery?.candidates?.find(x=>x.recording_id===decision?.recording_id);
  need(c?.recipe,'selected candidate has no native SIA recipe');
  const source=atoms(c.recipe);
  return {schema:'orchard.synesthesia-review/v0',policy:POLICY,discovery_sha256:digest(discovery),visual_review_sha256:digest(decision),recipe_id:c.recipe.id,base_sha256:digest(base),profile_sha256:digest(profile),available_terms:sorted([...source.keys()].filter(t=>Object.hasOwn(RULES,t))),terms:[],decision:'HOLD',scope:'local-constraint-study-only'};
}
export function study(discovery,decision,analysis,base,profile,music,review){
  const template=reviewTemplate(discovery,decision,base,profile);
  const {terms,decision:choice,...binding}=review||{};
  const {terms:_t,decision:_d,...expected}=template;
  need(equal(binding,expected)&&choice==='KEEP_FOR_CONSTRAINT_STUDY'&&Array.isArray(terms)&&terms.length>0,'constraint study review missing or stale');
  const c=discovery.candidates.find(x=>x.recording_id===decision.recording_id);
  // Prior gate checks exact music bytes, discovery, local permission, and analysis digest.
  const prior=family(discovery,decision,analysis,base,profile,music);
  const plan=translate(base,c.recipe,terms);
  const common={schema:'orchard.synesthesia-study/v0',policy:POLICY,state:'HOLD',recording_id:c.recording_id,recipe_id:c.recipe.id,review_sha256:digest(review),root_seed:prior.family.rootSeed,analysis_sha256:digest(analysis),analysis_binding:prior.analysis_binding,base_sha256:digest(base),profile_sha256:digest(profile),translation:plan,rendered:false,publication:false,canon_admission:false,transfer_authorized:false};
  if(!plan.pack)return {...common,result:'HOLD_CONFLICT',baseline:null,treatment:null,ablations:[]};
  const baseline=prior.family;
  const treatment=runNative(analysis,plan.pack,profile,baseline.rootSeed);
  const ablations=sorted(terms).map(term=>{
    const reduced=translate(base,c.recipe,terms.filter(x=>x!==term));
    need(reduced.pack,'unexpected ablation conflict');
    const f=runNative(analysis,reduced.pack,profile,baseline.rootSeed);
    return {removed:term,translation:reduced,summary:summarize(f),delta_from_treatment:compare(treatment,f),family:f};
  });
  return {...common,result:plan.state,baseline:{summary:summarize(baseline),family:baseline},treatment:{summary:summarize(treatment),family:treatment},delta:compare(baseline,treatment),ablations,replay_ok:true,interpretation:'score/timeline differences under bounded constraints; no perceptual or semantic validation'};
}
const MAX=64*1024*1024;
const read=p=>{need(statSync(p).isFile()&&statSync(p).size<=MAX,'oversize input');return readFileSync(p)};
const json=p=>JSON.parse(read(p));
function save(out,name,data){mkdirSync(out,{mode:0o700});writeFileSync(join(out,name),JSON.stringify(data,null,2)+'\n',{flag:'wx',mode:0o600});}
function cli(){
 const [op,...a]=process.argv.slice(2);
 if(op==='prepare'){const [d,v,b,p,out]=a;need(out,'prepare DISCOVERY VISUAL_REVIEW BASE PROFILE NEW_OUT');save(out,'constraint-review.template.json',reviewTemplate(json(d),json(v),json(b),json(p)));console.log('HOLD: inspect proposed mapping terms');}
 else if(op==='study'){const [d,v,n,b,p,m,r,out]=a;need(out,'study DISCOVERY VISUAL_REVIEW ANALYSIS BASE PROFILE MUSIC CONSTRAINT_REVIEW NEW_OUT');const s=study(json(d),json(v),json(n),json(b),json(p),read(m),json(r));save(out,'study.json',s);console.log(JSON.stringify({result:s.result,delta:s.delta??null,ablations:s.ablations.map(x=>({removed:x.removed,delta:x.delta_from_treatment}))},null,2));}
 else throw Error('prepare | study');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){try{cli()}catch(e){console.error('HOLD: '+e.message);process.exitCode=1}}
