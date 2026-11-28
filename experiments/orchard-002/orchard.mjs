import {createHash} from 'node:crypto';
import {readFileSync,statSync,mkdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {validate,nextCompost} from './native/humkin-links.mjs';

const hash=b=>createHash('sha256').update(b).digest('hex');
const canonical=x=>JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const digest=x=>hash(canonical(x));
const need=(ok,msg)=>{if(!ok)throw Error(msg)};
const SHA=/^[a-f0-9]{64}$/;
const ID=/^wit-matthew-5-v\d{3}-[a-f0-9-]{36}$/i;
const LIMIT=64*1024*1024;
const bytes=p=>{need(statSync(p).isFile()&&statSync(p).size<=LIMIT,'input exceeds bound');return readFileSync(p)};
const json=p=>JSON.parse(bytes(p));
const put=(dir,name,data)=>writeFileSync(join(dir,name),data,{flag:'wx',mode:0o600});
const putJson=(dir,name,obj)=>put(dir,name,canonical(obj)+'\n');

export function witness(pkg,id){
  need(pkg?.witness_format==='witness-package'&&pkg.version===1&&pkg.chapter?.id==='matthew.5','not native WITNESS v1 Matthew 5');
  need(Array.isArray(pkg.recordings)&&pkg.recordings.length<=1000,'invalid recording list');
  need(ID.test(id),'invalid take ID');
  const matches=pkg.recordings.filter(r=>r?.recording_id===id);
  need(matches.length===1,'missing or duplicate selected take');
  const r=matches[0];
  need(r.chapter_id==='matthew.5'&&Number.isInteger(r.verse)&&r.verse>=1&&r.verse<=48&&r.passage_start==='matthew.5.'+r.verse,'passage mismatch');
  need(id.startsWith('wit-matthew-5-v'+String(r.verse).padStart(3,'0')+'-'),'take address mismatch');
  need(typeof r.text_edition_id==='string'&&r.text_edition_id===pkg.chapter.text_edition?.id&&/^[a-zA-Z0-9._-]{1,100}$/.test(r.text_edition_id),'edition mismatch');
  const mime=String(r.media_type||'').split(';')[0];
  const ext=({'audio/webm':'webm','audio/ogg':'ogg','audio/mp4':'m4a','audio/wav':'wav'})[mime];
  need(ext&&SHA.test(r.sha256)&&typeof r.audio_base64==='string'&&r.audio_base64.length<=LIMIT,'unsupported audio');
  const data=Buffer.from(r.audio_base64,'base64');
  need(data.length>0&&data.toString('base64')===r.audio_base64&&hash(data)===r.sha256,'audio integrity failure');
  return {data,ext,ref:{recording_id:id,source_sha256:r.sha256,passage:r.passage_start,edition:r.text_edition_id}};
}

export function prepare(pkg,id,graph,music,station){
  const w=witness(pkg,id);
  validate(graph); // exact original HUMKIN implementation
  need(/^[a-z0-9-]{1,64}$/.test(station),'invalid local station label');
  need(Buffer.isBuffer(music)&&music.length>0&&music.length<=LIMIT,'invalid local music bytes');
  const musicHash=hash(music);
  need(musicHash!==w.ref.source_sha256,'same bytes cannot occupy both roles');
  // Native selector on a restricted candidate pool: only exact locally supplied bytes.
  // Hosted routes do not imply availability or rights and are excluded.
  const candidateGraph={...graph,routes:[]};
  const selected=nextCompost(candidateGraph,{},new Map([[musicHash,{url:'local-review-only'}]]));
  need(selected?.sha256===musicHash,'music not found in native catalog');
  const m={recording_id:selected.id,source_sha256:musicHash};
  const program={schema:'humkin.radiohouse.program/v1',station_id:station,revision:'orchard-'+digest([w.ref,m]).slice(0,24),items:[{recording_id:w.ref.recording_id,source_sha256:w.ref.source_sha256,editorial_note:'spoken candidate; not published'},{...m,editorial_note:'music candidate; not published'}],publication_state:'draft'};
  const proposal={schema:'orchard.native-proposal/v0',state:'HOLD',witness:w.ref,music:m,program,selection:'native Linkblocks selector restricted to one exact local recording; complementarity not inferred',publication:false,canon_admission:false};
  return {proposal,w,music};
}

export function stage(prepared,decision,dir,musicExt){
  const {proposal,w,music}=prepared;
  need(['mp3','m4a','wav','ogg','opus','flac','aac','webm'].includes(musicExt),'unsupported music extension');
  need(decision?.schema==='orchard.local-review/v0'&&decision.proposal_sha256===digest(proposal)&&decision.decision==='KEEP_LOCAL'&&decision.reader_permission_attested===true&&decision.music_permission_attested===true&&decision.scope==='local-preview-only','review missing or out of scope');
  // Attestations are operator assertions, not authenticated grants. No remote sharing.
  need(hash(w.data)===proposal.witness.source_sha256&&hash(music)===proposal.music.source_sha256,'bytes changed');
  mkdirSync(dir,{mode:0o700});
  const a='reading.'+w.ext,b='music.'+musicExt;
  put(dir,a,w.data);put(dir,b,music);
  const playlist='#EXTM3U\n'+a+'\n'+b+'\n';put(dir,'preview.m3u',playlist);
  putJson(dir,'program.draft.json',proposal.program);
  putJson(dir,'proposal.json',proposal);
  const receipt={schema:'orchard.native-return/v0',status:'local-staged-not-played',proposal_sha256:digest(proposal),decision_sha256:digest(decision),outputs:{[a]:hash(w.data),[b]:hash(music),'preview.m3u':hash(playlist)},publication:false,canon_admission:false,transfer_authorized:false};
  putJson(dir,'receipt.json',receipt);
  return receipt;
}
export {digest,hash};

function cli(){
  const [op,backup,id,catalog,music,station,out,review]=process.argv.slice(2);
  need(['prepare','stage'].includes(op)&&backup&&id&&catalog&&music&&station&&out,'prepare|stage BACKUP TAKE_ID CATALOG MUSIC STATION NEW_OUT [REVIEW_JSON]');
  const p=prepare(json(backup),id,json(catalog),bytes(music),station);
  if(op==='prepare'){
    mkdirSync(out,{mode:0o700});
    putJson(out,'proposal.json',p.proposal);
    // A local proposed crossing using MEMENTO's native frontmatter vocabulary.
    const crossing=['---','id: orchard-'+digest(p.proposal).slice(0,24),'type: material','title: "ORCHARD local encounter"','status: seed','occurrence: proposal','outcome: pending','sources: ["sha256:'+p.proposal.witness.source_sha256+'", "sha256:'+p.proposal.music.source_sha256+'"]','proposed_claims: []','evidence_classes: ["local-byte-integrity"]','gate_owner: ""','decision_ref: ""','authority: none','tags: ["orchard"]','---','# ORCHARD local encounter','','## Encounter','','Passage: '+p.proposal.witness.passage+'. A local reading and a catalog-matched recording are available for review.','','## Interpretation','','No semantic or historical claim is admitted.','','## Counterpressure','','Checksum is not consent, and availability is not broadcast permission.','','## Gate','','Pending local owner decision. No ledger write.',''].join('\n');
    put(out,'crossing.proposed.md',crossing);
    putJson(out,'review.template.json',{schema:'orchard.local-review/v0',proposal_sha256:digest(p.proposal),decision:'HOLD',reader_permission_attested:false,music_permission_attested:false,scope:'local-preview-only'});
    console.log('HOLD: review proposal and actual permissions locally');
  }else{
    need(review,'review file required');
    const ext=music.split('.').pop().toLowerCase();
    console.log(JSON.stringify(stage(p,json(review),out,ext),null,2));
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){try{cli()}catch(e){console.error('HOLD: '+e.message);process.exitCode=1}}
