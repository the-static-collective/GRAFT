import {readFileSync,statSync,mkdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {randomBytes} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {digest,hash} from '../orchard-002/orchard.mjs';
import native from '../orchard-003/native/toaster/resolver.cjs';
import canonical from '../orchard-003/native/toaster/canonical.cjs';

const need=(ok,msg)=>{if(!ok)throw Error(msg)};
const MAX=64*1024*1024,W=320,H=180,FPS=12,SECONDS=4;
const read=p=>{need(statSync(p).isFile()&&statSync(p).size<=MAX,'input exceeds bound');return readFileSync(p)};
const json=p=>JSON.parse(read(p));
const write=(p,x)=>writeFileSync(p,x,{flag:'wx',mode:0o600});
const put=(p,x)=>write(p,JSON.stringify(x,null,2)+'\n');
const terms=new Set(['peace','shelter','reconciliation','agitation']);
const hex=/^[a-f0-9]{64}$/;
function ff(args,input){
 const r=spawnSync('ffmpeg',['-nostdin','-hide_banner','-loglevel','error',...args],{input,maxBuffer:MAX,timeout:60000});
 need(!r.error&&r.status===0,'ffmpeg failed: '+String(r.stderr||r.error||'').slice(0,500));return r.stdout;
}
function choose(s,term,slot){
 need(s?.schema==='orchard.synesthesia-study/v0'&&s.state==='HOLD'&&s.result==='NARROWED'&&s.replay_ok===true&&s.publication===false&&s.transfer_authorized===false,'expected held study');
 need(terms.has(term)&&Number.isInteger(slot)&&slot>=0&&slot<6,'invalid probe');
 const ab=s.ablations.find(x=>x.removed===term);
 need(ab&&s.translation.trace.some(x=>x.term===term),'no matching ablation');
 const a=s.treatment.family.candidates.find(x=>x.slotIndex===slot),b=ab.family.candidates.find(x=>x.slotIndex===slot);
 need(a&&b&&a.timelineHash!==b.timelineHash,'missing or identical timeline');
 need(s.treatment.family.analysisHash===ab.family.analysisHash&&s.treatment.family.rootSeed===ab.family.rootSeed&&s.treatment.family.rendererProfileHash===ab.family.rendererProfileHash,'study conditions differ');
 for(const c of [a,b]){
   const {timelineHash,canonicalJson,...body}=c.timeline;
   need(timelineHash===c.timelineHash&&canonical.hashCanonical(body,'HauntedToaster-ResolvedTimeline-v1')===timelineHash,'timeline integrity');
   need(c.timeline.durationTicks/c.timeline.timebase>=SECONDS,'timeline too short');
 }
 return [a,b];
}
export function template(s,term,slot){
 const [a,b]=choose(s,term,slot);
 return {schema:'orchard.nursery-review/v0',study_sha256:digest(s),term,slot,score_addresses:[a.scoreAddress,b.scoreAddress],decision:'HOLD',audio_permission_attested:false,scope:'local-blind-proxy-study-only'};
}
// Instrumented proxy, not native Toaster video rendering: three explicitly measured axes.
// Shared palette, background and frame timing; no labels reveal the motif.
export function frame(timeline,t){
 const s=native.stateAtTick(timeline,Math.round(t*timeline.timebase));
 const amplitude=s.motion.amplitude,bleed=s.palette.bleed,ring=s.topology==='circle';
 need(Number.isFinite(amplitude)&&Number.isFinite(bleed),'invalid visual state');
 const centers=Array.from({length:7},(_,i)=>{
   const q=i/6*Math.PI*2,phase=t*2.3+i*.55;
   return [ring?160+61*Math.cos(q)+amplitude*18*Math.sin(phase):64+i*32+amplitude*18*Math.sin(phase),ring?90+52*Math.sin(q)+amplitude*12*Math.cos(phase):90+amplitude*26*Math.cos(phase)];
 });
 const buf=Buffer.alloc(W*H*3);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   let r=14,g=23,b=32;
   for(let i=0;i<centers.length;i++){
     const d=(x-centers[i][0])**2+(y-centers[i][1])**2;
     if(d>14**2)continue;
     const from=i%2?[237,149,72]:[76,168,212],to=i%2?[76,168,212]:[237,149,72];
     const q=bleed*.5;
     r=Math.round(from[0]*(1-q)+to[0]*q);g=Math.round(from[1]*(1-q)+to[1]*q);b=Math.round(from[2]*(1-q)+to[2]*q);
   }
   const k=(y*W+x)*3;buf[k]=r;buf[k+1]=g;buf[k+2]=b;
 }
 return buf;
}
export function createSession(s,review,wav,root,secret=randomBytes(32).toString('hex')){
 const expected=template(s,review.term,review.slot);
 need(digest(review)===digest({...expected,decision:'KEEP_FOR_BLIND_STUDY',audio_permission_attested:true}),'review missing or stale');
 need(hex.test(secret)&&hash(wav)===s.recording_id.slice(7),'audio hash mismatch');
 need(wav.length<=MAX&&wav.subarray(0,4).toString()==='RIFF'&&wav.subarray(8,12).toString()==='WAVE','bounded WAV required');
 // Decode a shared four-second PCM clip. Exactly the same samples feed both videos.
 const pcm=ff(['-f','wav','-i','pipe:0','-t',String(SECONDS),'-ac','1','-ar','16000','-f','s16le','pipe:1'],wav);
 need(pcm.length===SECONDS*16000*2,'audio shorter than four seconds');
 const [treatment,ablation]=choose(s,review.term,review.slot);
 const candidates=(parseInt(secret.slice(0,2),16)%2)?[ablation,treatment]:[treatment,ablation];
 const labels=candidates.map(c=>c===treatment?'treatment':'ablation');
 mkdirSync(root,{mode:0o700});const publicDir=join(root,'participant');mkdirSync(publicDir,{mode:0o700});
 const pcmPath=join(root,'common.pcm');write(pcmPath,pcm);
 const clips=[];
 for(let i=0;i<2;i++){
   const c=candidates[i],label=['A','B'][i],path=join(publicDir,label+'.mp4');
   const frames=Buffer.concat(Array.from({length:FPS*SECONDS},(_,j)=>frame(c.timeline,j/FPS)));
   ff(['-f','rawvideo','-pix_fmt','rgb24','-s',W+'x'+H,'-r',String(FPS),'-i','pipe:0','-f','s16le','-ar','16000','-ac','1','-i',pcmPath,'-map_metadata','-1','-map','0:v:0','-map','1:a:0','-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart','-t',String(SECONDS),'-n',path],frames);
   const decoded=ff(['-i',path,'-map','0:a:0','-f','s16le','pipe:1']);
   clips.push({label,sha256:hash(read(path)),decoded_audio_sha256:hash(decoded),timeline_hash:c.timelineHash});
 }
 need(clips[0].decoded_audio_sha256===clips[1].decoded_audio_sha256,'audio differs across clips');
 need(clips[0].sha256!==clips[1].sha256,'identical clips; no discriminating stimulus');
 const manifest={schema:'orchard.blind-session/v0',session_id:hash(secret+digest(s)),clips:clips.map(({label,sha256})=>({label,sha256})),question:'Describe each clip independently, then state which you would keep, if either.',duration_seconds:SECONDS};
 put(join(publicDir,'session.json'),manifest);
 const key={schema:'orchard.blind-key/v0',manifest_sha256:digest(manifest),study_sha256:digest(s),review_sha256:digest(review),term:review.term,slot:review.slot,labels,clips,proxy:'three-axis-instrumented-proxy-not-native-renderer',publication:false};
 put(join(root,'private-key.json'),key);
 // No secret, treatment label, term or score data in participant directory.
 write(join(publicDir,'index.html'),page(manifest.session_id));
 return {manifest,key};
}
function page(id){return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Local sensory study</title><style>body{font:16px system-ui;max-width:760px;margin:24px auto;padding:12px;background:#161b20;color:#eee}video{width:100%;max-width:480px}textarea,input,select,button{font:inherit;margin:8px 0;padding:8px;max-width:100%}label{display:block}textarea{width:95%}</style><h1>Two encounters</h1><p>Watch both clips. No correct answer. You may stop or skip; nothing is transmitted.</p><h2>Clip A</h2><video controls playsinline src="A.mp4"></video><label>Describe A<textarea id="a" maxlength="400"></textarea></label><h2>Clip B</h2><video controls playsinline src="B.mp4"></video><label>Describe B<textarea id="b" maxlength="400"></textarea></label><label>Which would you keep?<select id="choice"><option>UNSURE</option><option>A</option><option>B</option><option>BOTH</option><option>NEITHER</option><option>SKIP</option></select></label><label>Study participant code (provided locally)<input id="code" maxlength="64"></label><label><input type="checkbox" id="consent"> I voluntarily contribute this local response.</label><label><input type="checkbox" id="seen"> I watched both clips.</label><button id="save">Save response locally</button><p id="status"></p><script>const el=id=>document.getElementById(id);el('save').onclick=()=>{if(!el('consent').checked||!el('seen').checked||!/^[a-zA-Z0-9_-]{3,64}$/.test(el('code').value)){el('status').textContent='Consent, both clips and a participant code are required.';return}const data={schema:'orchard.blind-response/v0',session_id:'${id}',participant:el('code').value,consent:true,watched_both:true,description_a:el('a').value,description_b:el('b').value,choice:el('choice').value};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='response.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);el('status').textContent='Saved locally. You choose whether to return it.'};</script></html>`;}
export function receipt(manifest,key,response){
 need(key.schema==='orchard.blind-key/v0'&&key.manifest_sha256===digest(manifest)&&key.labels.length===2&&new Set(key.labels).size===2&&key.labels.every(x=>['treatment','ablation'].includes(x)),'key mismatch');
 need(response?.schema==='orchard.blind-response/v0'&&response.session_id===manifest.session_id&&response.consent===true&&response.watched_both===true,'invalid response or consent');
 need(/^[a-zA-Z0-9_-]{3,64}$/.test(response.participant)&&['A','B','BOTH','NEITHER','UNSURE','SKIP'].includes(response.choice),'invalid response');
 for(const k of ['description_a','description_b'])need(typeof response[k]==='string'&&response[k].length<=400,'invalid description');
 const selected=['A','B'].includes(response.choice)?key.labels[response.choice==='A'?0:1]:null;
 return {schema:'orchard.sensory-receipt/v0',session_id:manifest.session_id,source_root:hash('local-participant:'+response.participant),response_sha256:digest(response),key_sha256:digest(key),term:key.term,slot:key.slot,preference:selected??response.choice,outcome:selected==='treatment'?'yes':selected==='ablation'?'no':'unknown',descriptions:{A:response.description_a,B:response.description_b},status:'reported',evidence:'self-reported preference, not semantic validation',authority:'none',publication:false};
}
function cli(){const [op,...a]=process.argv.slice(2);
 if(op==='prepare'){const [s,t,slot,out]=a;need(out,'prepare STUDY TERM SLOT NEW_REVIEW_JSON');put(out,template(json(s),t,Number(slot)));}
 else if(op==='render'){const [s,r,w,out]=a;need(out,'render STUDY REVIEW WAV NEW_DIR');const x=createSession(json(s),json(r),read(w),out);console.log(JSON.stringify(x.manifest));}
 else if(op==='receipt'){const [m,k,r,out]=a;need(out,'receipt MANIFEST KEY RESPONSE NEW_RECEIPT');put(out,receipt(json(m),json(k),json(r)));}
 else throw Error('prepare | render | receipt');}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){try{cli()}catch(e){console.error('HOLD: '+e.message);process.exitCode=1}}
