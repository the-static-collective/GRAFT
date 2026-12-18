#!/usr/bin/env python3
"""Inspect exact local donor objects; emit a Free Graph v0 packet, never run donors."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess

def digest(data):
    return hashlib.sha256(data).hexdigest()

def canonical(obj):
    return json.dumps(obj, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode()

def address(prefix, record):
    return prefix + ":sha256:" + digest(canonical(record))

def git(root, *args):
    env = {k:v for k,v in os.environ.items() if not k.startswith("GIT_")}
    env.update(GIT_CONFIG_NOSYSTEM="1", GIT_CONFIG_GLOBAL=os.devnull,
               GIT_NO_REPLACE_OBJECTS="1", GIT_NO_LAZY_FETCH="1",
               GIT_ALLOW_PROTOCOL="", GIT_TERMINAL_PROMPT="0")
    return subprocess.check_output(["git", "-C", str(root), *args],
                                   env=env, stderr=subprocess.DEVNULL, timeout=15)

def inspect(manifest, roots):
    rows = []
    for s in manifest["sources"]:
        row = {**s, "state":"unresolved", "authority":"none"}
        try:
            name, commit, path, blob = (s[k] for k in ("repository","commit","path","blob"))
            if not re.fullmatch(r"[A-Za-z0-9_.-]+",name) or name in (".",".."):
                raise ValueError("invalid repository")
            if not all(re.fullmatch(r"[a-f0-9]{40}", x) for x in (commit,blob)):
                raise ValueError("invalid pin")
            if not re.fullmatch(r"[A-Za-z0-9_./-]+",path) or path.startswith("/") or ".." in path.split("/"):
                raise ValueError("invalid path")
            root = roots / name
            if not root.is_dir() or not (root/".git").exists():
                raise ValueError("local checkout absent")
            if git(root,"cat-file","-t",commit).strip() != b"commit":
                raise ValueError("not a commit")
            actual = git(root,"rev-parse","--verify",commit+":"+path).decode().strip()
            if actual != blob:
                raise ValueError("blob pin differs")
            if git(root,"cat-file","-t",blob).strip() != b"blob":
                raise ValueError("not a blob")
            if int(git(root,"cat-file","-s",blob)) > 2*1024*1024:
                raise ValueError("source too large")
            data = git(root,"cat-file","blob",blob)
            if hashlib.sha1(b"blob "+str(len(data)).encode()+b"\0"+data).hexdigest()!=blob:
                raise ValueError("blob bytes differ")
            row.update(state="source-verified", digest="sha256:"+digest(data))
        except (OSError, ValueError, subprocess.SubprocessError) as exc:
            row["reason"] = type(exc).__name__ if not isinstance(exc,ValueError) else str(exc)
        rows.append(row)
    return rows

def packet(manifest, rows):
    if any(r["state"]!="source-verified" for r in rows):
        raise ValueError("Incomplete local source cut; inspect status first")
    sources, nodes, links, sm, nm = [], [], [], {}, {}
    for r in rows:
        pointer = "https://github.com/the-static-collective/"+r["repository"]+"/blob/"+r["commit"]+"/"+r["path"]
        s = {"source_class":"project-source","authority":"source-local",
             "access":"public","export":"portable","digest":r["digest"],
             "locator":{"system":"Git","coordinate":r["repository"]+"/"+r["path"],
                        "revision":r["commit"],"resolution":"exact verified local blob"},
             "resolvable_pointer":pointer}
        s["id"] = sm[r["id"]] = address("fgs",s); sources.append(s)
        n = {"kind":"artifact","label":r["repository"]+" - "+r["role"],
             "status":"observed","source_ids":[s["id"]]}
        n["id"] = nm[r["id"]] = address("fgn",n); nodes.append(n)
    for e in manifest["relations"]:
        l = {"from":nm[e["from"]],"to":nm[e["to"]],"verb":"connects",
             "qualifier":e["qualifier"],"status":e["status"],"authority":"none",
             "source_ids":[sm[s] for s in e["sources"]]}
        l["id"]=address("fgl",l); links.append(l)
    p = {"schema":"free-graph.packet/v0","purpose":"Battlestar 001: inspect fleet source relationships",
         "modes":["re-enter","seed"],"scope":{"task":"Source inspection only","worlds":sorted(set(r["repository"] for r in rows))},
         "task_world_cut":{"status":"not-required","selected_ids":[],"owner_head_source_ids":[],
                           "omitted":[{"door":"runtime admission","reason":"not evaluated"}],"rationale":"No authority or execution requested."},
         "sources":sources,"nodes":nodes,"links":links,
         "residual_fog":["No joint runtime proof; exact pinned source does not establish readiness."],
         "non_imports":manifest["non_claims"]}
    p["packet_id"]=address("fgp",p)
    return p

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("mode",choices=["status","packet"])
    p.add_argument("roots",type=Path,help="Parent of trusted local Git checkouts")
    args=p.parse_args()
    manifest=json.loads(Path(__file__).with_name("manifest.json").read_text())
    rows=inspect(manifest,args.roots)
    try:
        result=packet(manifest,rows) if args.mode=="packet" else {"schema":"graft.fleet-status/v1","authority":"none","sources":rows}
    except ValueError as exc:
        p.exit(1,str(exc)+"\n")
    print(json.dumps(result,indent=2,ensure_ascii=False))

if __name__=="__main__":
    main()
