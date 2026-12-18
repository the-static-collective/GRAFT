#!/usr/bin/env python3
"""BATTLESTAR 002: one explicit local source-inspection act, no remote effects."""
import argparse
import hashlib
import html
import json
import os
from pathlib import Path
import subprocess
import sys
from fleet_inspect import inspect, packet, git, canonical

HERE=Path(__file__).resolve().parent
PINS={
    "CANNON":"b9e114c8dc5a978d6b156bcb7ce5d34152c9dc8c",
    "GHoT":"e35dd470384d864b7b0b629a68dad570875a7df0",
    "reLATTE":"dcc8cdca84c440aa4294134f020fb7095bf87f24",
    "free-graph":"ec0ad8743c5faac3f3675760bbafcbcb1df846c1",
    "planZ":"e8111fdb64c5587b33aece0fed639ed3d03375ac",
}
def need(ok,message):
    if not ok: raise ValueError(message)
def read(path):
    return json.loads(path.read_text(encoding="utf-8"))
def put(path, data):
    with path.open("xb") as f:
        f.write(json.dumps(data,ensure_ascii=False,indent=2).encode()+b"\n")
def checked_roots(roots):
    result={}
    for name,sha in PINS.items():
        root=(roots/name).resolve()
        need(root.is_dir() and (root/".git").exists(),"Missing checkout: "+name)
        need(git(root,"rev-parse","HEAD").decode().strip()==sha,"Wrong runtime checkout: "+name)
        need(not git(root,"diff","--name-only","HEAD","--").strip(),"Changed tracked runtime source: "+name)
        untracked=git(root,"ls-files","--others","--exclude-standard","-z").decode().split("\0")
        need(not any(p and not (name=="reLATTE" and p.startswith("node_modules/")) for p in untracked),"Unreviewed runtime files: "+name)
        result["the-static-collective/"+name]=str(root)
    return result
def run_native(argv,cwd,env):
    output=subprocess.check_output(argv,cwd=cwd,env=env,timeout=150,stderr=subprocess.PIPE)
    need(len(output)<=4*1024*1024,"Native output exceeded bound")
    return json.loads(output)
def execution_env(home):
    home.mkdir(mode=0o700,exist_ok=True)
    # No inherited API keys, CI tokens, NODE_OPTIONS, PYTHONPATH or GIT overrides.
    env={k:v for k,v in os.environ.items() if k in {"PATH","SYSTEMROOT","WINDIR","TEMP","TMP","TMPDIR","LANG","LC_ALL"}}
    env.update(HOME=str(home),USERPROFILE=str(home),GIT_CONFIG_NOSYSTEM="1",GIT_CONFIG_GLOBAL=os.devnull,
               GIT_NO_REPLACE_OBJECTS="1",GIT_NO_LAZY_FETCH="1",GIT_ALLOW_PROTOCOL="",GIT_TERMINAL_PROMPT="0",
               PYTHONDONTWRITEBYTECODE="1",PYTHONNOUSERSITE="1")
    return env
def bound_plan(original,graph):
    # The native CANNON report hashes the plan; the signed reLATTE crossing binds that report.
    # Keep the original two source entries unchanged, and bind the exact native graph packet ID.
    need(original.get("schema")=="cannon.branch-loadout-plan/v0","Unexpected original plan")
    need(graph.get("schema")=="free-graph.packet/v0","Unexpected graph")
    return {**original,"purpose":"BATTLESTAR 002 exact source inspection; fleet packet "+graph["packet_id"]}
def review(graph, verified):
    need(verified.get("status")=="COLD_REPLAY_VERIFIED_REAL_LOCAL_WORK","Native replay not verified")
    s=verified["summary"]
    for key,value in {"schema":"cannon.branch-work-receipt/v0","source_count":2,"ghot_operation":"system.hash",
        "disposition":"HOLD","source_verified_locally":True,"actual_local_hash_executed":True,
        "receipt_signatures_cold_verified":True,"remote_effects":0,"external_owner_identity_authenticated":False,
        "owner_operational_permission":False,"public_service_deployed":False,
        "ghot_exact_sha":PINS["GHoT"],"relatte_exact_sha":PINS["reLATTE"]}.items():
        need(type(s.get(key)) is type(value) and s.get(key)==value,"Native boundary mismatch: "+key)
    return {"schema":"graft.battlestar-review/v1","intention":"Can I trust the exact recovered source objects enough to review them?",
        "fleet_packet":graph["packet_id"],"fleet_sources":len(graph["sources"]),"fleet_relations":len(graph["links"]),
        "native":s,"authority":"NONE","decision":"HOLD","canon_selected":False,
        "workbench":"portable read-only review; not a native Workbench integration",
        "static_os":"host-level candidate; boot and installation unverified"}
def render(result):
    esc=lambda v:html.escape(str(v))
    s=result["native"]
    rows=[("Fleet source records",result["fleet_sources"]),("Documented/proposed relations",result["fleet_relations"]),
          ("CANNON source objects",s["source_count"]),("GHoT operation",s["ghot_operation"]),
          ("reLATTE receiver decision",s["disposition"]),("Signature verification","Native cold replay verified"),
          ("Remote effects",s["remote_effects"]),("Canon selected","No"),("Fleet packet",result["fleet_packet"]),
          ("Crossing",s["crossing_id"]),("GHoT result",s["ghot_result_sha256"])]
    cells="".join("<dt>"+esc(k)+"</dt><dd>"+esc(v)+"</dd>" for k,v in rows)
    return """<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>BATTLESTAR · Review</title><style>body{font:17px/1.6 system-ui;max-width:800px;margin:40px auto;padding:20px;color:#20362e;background:#f6f4ec}h1{line-height:1.1}dt{font-weight:bold;margin-top:14px}dd{margin:0;overflow-wrap:anywhere}.hold{border:1px solid #a69878;padding:16px;border-radius:10px}a{color:#205f4c}@media(prefers-color-scheme:dark){body{color:#e9eee6;background:#18251e}a{color:#a2dcb9}}</style>
<h1>Recovered source review</h1><p class="hold">HOLD — Source inspection completed. No operational admission, payment, publication or remote execution.</p>
<dl>"""+cells+"""</dl><p>Open <a href="review.json">the review receipt</a> or <a href="fleet-packet.json">the fleet graph</a>. This page is a local rendering of a verified specimen, not a trusted signature verifier. Run cold verification against the original output directory before relying on it.</p><p>Workbench integration and physical Static OS boot remain unverified.</p></html>"""
def perform(mode,roots,out):
    roots=roots.resolve();out=out.resolve()
    # No overwrite or partial reuse on a new act.
    need(out.parent.is_dir(),"Output parent must already exist")
    need((not out.exists()) if mode=="run" else out.is_dir(),"Run needs a new output directory; verify needs the existing one")
    for name in (*PINS,"GRAFT","static-workbench","static-os"):
        need(not out.is_relative_to((roots/name).resolve()),"Output must be outside donor checkouts")
    manifest=read(HERE/"manifest.json")
    graph=packet(manifest,inspect(manifest,roots))
    native_roots=checked_roots(roots)
    cannon=roots/"CANNON";fg=roots/"free-graph"
    original=read(cannon/"examples/branch-loadout-008.plan.json")
    plan=bound_plan(original,graph)
    if mode=="run":
        out.mkdir(mode=0o700)
        put(out/"fleet-packet.json",graph);put(out/"plan.json",plan);put(out/"roots.json",native_roots)
    else:
        for name,wanted in [("fleet-packet.json",graph),("plan.json",plan),("roots.json",native_roots)]:
            need(canonical(read(out/name))==canonical(wanted),"Changed local evidence: "+name)
    env=execution_env(out/"local-home")
    val=run_native([sys.executable,str(fg/"scripts/fg.py"),"validate",str(out/"fleet-packet.json")],fg,env)
    need(val.get("valid") is True and val.get("packet_id")==graph["packet_id"],"Native Free Graph rejected packet")
    # Explicit CLI act only. The native CANNON seam itself permits only system.hash and receiver HOLD.
    cmd=["node","--experimental-strip-types",str(cannon/"scripts/branch-crossing.mjs")]
    args=[str(out/"plan.json"),str(out/"roots.json"),str(out/"native-private")]
    if mode=="run": run_native(cmd+["run"]+args,cannon,env)
    verified=run_native(cmd+["verify"]+args,cannon,env)
    result=review(graph,verified);page=render(result)
    if mode=="run":
        put(out/"review.json",result)
        with (out/"review.html").open("x",encoding="utf-8") as f:f.write(page)
    else:
        need(canonical(read(out/"review.json"))==canonical(result),"Review receipt changed")
        need((out/"review.html").read_text(encoding="utf-8")==page,"Review rendering changed")
    return result
def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode",choices=["run","verify"])
    parser.add_argument("roots",type=Path);parser.add_argument("output",type=Path)
    args=parser.parse_args()
    try:
        result=perform(args.mode,args.roots,args.output)
    except (ValueError,OSError,subprocess.SubprocessError,KeyError,TypeError) as e:
        parser.exit(2,"HOLD: "+str(e)[:400]+"\n")
    print(json.dumps(result,indent=2))
if __name__=="__main__":main()
