"""ORCHARD 005: prepare held MOTIF probe plan from returned local receipts."""
import json, sys, re
from pathlib import Path
from native.reason_spine import analyze

def plan(receipts, term):
    if term not in {"peace","shelter","reconciliation","agitation"}:
        raise ValueError("unknown motif")
    if not isinstance(receipts,list) or len(receipts)>256:
        raise ValueError("bounded receipts required")
    reports=[]; seen=set()
    for r in receipts:
        if r.get("schema")!="orchard.sensory-receipt/v0" or r.get("term")!=term or r.get("status")!="reported" or r.get("authority")!="none" or r.get("publication") is not False:
            raise ValueError("invalid receipt")
        if not re.fullmatch("[a-f0-9]{64}",r.get("source_root","")) or not re.fullmatch("[a-f0-9]{64}",r.get("response_sha256","")) or r.get("outcome") not in {"yes","no","unknown"}:
            raise ValueError("invalid source or outcome")
        if r["response_sha256"] in seen: raise ValueError("duplicate response")
        seen.add(r["response_sha256"])
        reports.append({"source_root":r["source_root"],"test":"preference-local","outcome":r["outcome"],"status":"reported"})
    case={"question":"Which next probe distinguishes the proposed "+term+" correspondence from preference or generator artifacts?",
          "goal":"Propose a discriminating local trial, never mutate grammar",
          "hypotheses":[
            {"id":"semantic-correspondence","predictions":{"preference-local":"unknown","blind-description":"yes","different-song":"yes","axis-only":"yes"}},
            {"id":"general-preference","predictions":{"preference-local":"yes","blind-description":"no","different-song":"unknown","axis-only":"unknown"}},
            {"id":"generator-coupling","predictions":{"preference-local":"unknown","blind-description":"unknown","different-song":"no","axis-only":"no"}}],
          "tests":[{"id":"preference-local","cost":0.1},{"id":"blind-description","cost":0.1},{"id":"different-song","cost":0.3},{"id":"axis-only","cost":0.2}],
          "reports":reports}
    result=analyze(case)
    return {"schema":"orchard.nursery-plan/v0","term":term,"state":"HOLD","receipt_refs":sorted(seen),"reported_preference_only":True,"native_plan":result,"grammar_revision":None,"proposal":"Hold existing rule; test competing explanations before proposing a parameter revision.","authority":"none","publication":False}

if __name__=="__main__":
    if len(sys.argv)!=4: raise SystemExit("python next_probe.py RECEIPTS.json TERM NEW_OUTPUT.json")
    with Path(sys.argv[1]).open(encoding="utf-8") as f: receipts=json.load(f)
    with Path(sys.argv[3]).open("x",encoding="utf-8") as f: json.dump(plan(receipts,sys.argv[2]),f,indent=2)
