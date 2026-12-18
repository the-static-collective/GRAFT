#!/usr/bin/env python3
"""BATTLESTAR 003: restore one missing, exact PEGASUS object, run native checks offline."""
import argparse, hashlib, importlib.util, json, os, pathlib, shutil, subprocess, sys, zipfile
from pathlib import Path
ARCHIVE='ad6d89749d73f60dab5e9c081a6985536751aa7c923ca2973df8649d2fecadce'
PINS={
'xylem.py':'608938e45a8f7afdf52d6b645b7dc59e11262e6ab15e2f5afbd3a030594d61f9',
'lifeboat.py':'88d024faf4f8cd56b711eecc8567504ccc86eb0b660722e4805a3dee923a8e24',
'registry.json':'a6c87fcf9218dbb64256f952e39a4c945f2eb333a020b2eb9cc27825c2ddc0e6',
'reviewed-composition.test.mjs':'551d2e7e0d6a769cc3c1bfbd52a717b8f615df44c8185be8f72db666ddd08800',
'three-organs.packet.json':'6a1b8f0ba623710a18c54da16cdcc2b8b1501a695d807c0f1deda172a4216bce'}
ALLOWED=['lineage-review','rhizome','understory']; RUNTIME=['node:crypto']
PREFIX='parent029/parent028/parent027/parent026/parent025/parent024/parent023/parent/'
def sha(b):return hashlib.sha256(b).hexdigest()
def require(ok,msg):
    if not ok:raise ValueError(msg)
def load(p,name):
    spec=importlib.util.spec_from_file_location(name,p);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m

def run(archive,out,missing):
    require(missing in ALLOWED,'unknown organ')
    require(archive.is_file() and archive.stat().st_size<=16*1024*1024,'archive absent or oversized')
    require(sha(archive.read_bytes())==ARCHIVE,'archive pin differs')
    require(not out.exists(),'output already exists')
    out.mkdir(mode=0o700); tools=out/'native';tools.mkdir(mode=0o700)
    with zipfile.ZipFile(archive) as z:
        for name,pin in PINS.items():
            member=PREFIX+name
            require(z.namelist().count(member)==1,'ambiguous member')
            require(z.getinfo(member).file_size<=1024*1024,'oversized member')
            b=z.read(member);require(sha(b)==pin,'native member changed: '+name);(tools/name).write_bytes(b)
    x=load(tools/'xylem.py','native_xylem');l=load(tools/'lifeboat.py','native_lifeboat')
    raw=(tools/'registry.json').read_bytes(); reg=x.catalog(raw,PINS['registry.json']); packet=(tools/'three-organs.packet.json').read_bytes()
    _,blobs,original=x.verify(packet,PINS['three-organs.packet.json'],PINS['registry.json'],ALLOWED,RUNTIME)
    require(set(original['order'])==set(ALLOWED),'unexpected original closure')
    # Custody witness is a separate, intact store. No original repository is changed.
    witness=out/'witness';x.stage(packet,PINS['three-organs.packet.json'],PINS['registry.json'],ALLOWED,RUNTIME,witness)
    body=out/'working';body.mkdir();(body/'objects').mkdir();(body/'registry.json').write_bytes(raw)
    shutil.copyfile(tools/'reviewed-composition.test.mjs',body/'reviewed-composition.test.mjs')
    for name in ALLOWED:
        if name!=missing:
            h=reg[name]['sha256'];(body/'objects'/h).write_bytes(blobs[h])
    lost=body/'objects'/reg[missing]['sha256'];require(not lost.exists(),'missing object unexpectedly exists')
    home=out/'home';home.mkdir(mode=0o700)
    env={'PATH':os.defpath+':'+str(Path(shutil.which('node') or '/usr/bin/node').parent),'HOME':str(home.resolve()),'TMPDIR':str(home.resolve()),'LANG':'C.UTF-8','PYTHONDONTWRITEBYTECODE':'1'}
    node=shutil.which('node');require(node is not None,'Node missing')
    isolate=l.make_filter()
    def execute(args,cwd):return subprocess.run(args,cwd=cwd,env=env,preexec_fn=isolate,capture_output=True,text=True,timeout=30,close_fds=True,stdin=subprocess.DEVNULL)
    probe=execute([sys.executable,'-c',l.PROBE],body);require(probe.returncode==0 and 'socket denial verified' in probe.stdout,'socket filter failed')
    before=execute([node,'--test','reviewed-composition.test.mjs'],body)
    require(before.returncode!=0 and 'ENOENT' in before.stdout+before.stderr,'missing-object control did not fail as expected')
    selective=x.pack(witness,PINS['registry.json'],[missing],ALLOWED,RUNTIME);pin=sha(selective)
    bad=bytearray(selective);bad[-2]^=1
    try:x.verify(bytes(bad),pin,PINS['registry.json'],ALLOWED,RUNTIME)
    except ValueError:pass
    else:raise ValueError('tampered packet accepted')
    stage=out/'repair';staged=x.stage(selective,pin,PINS['registry.json'],ALLOWED,RUNTIME,stage)
    require(staged['order']==[missing],'repair not selective')
    h=reg[missing]['sha256'];recovered=(stage/'objects'/h).read_bytes();x.verify_bytes(reg[missing],recovered)
    with lost.open('xb') as f:f.write(recovered)
    for name in ALLOWED:x.verify_bytes(reg[name],(body/'objects'/reg[name]['sha256']).read_bytes())
    after=execute([node,'--test','reviewed-composition.test.mjs'],body)
    require(after.returncode==0 and '# pass 5' in after.stdout and '# fail 0' in after.stdout,'native composition did not pass')
    for name in ALLOWED:x.verify_bytes(reg[name],(body/'objects'/reg[name]['sha256']).read_bytes())
    report={'schema':'battlestar.resurrection/v1','status':'RESTORED_REVIEW_ONLY','missing_organ':missing,'objects':[{k:reg[n][k] for k in ('id','bytes','sha256','git_blob')} for n in ALLOWED], 'recovered_bytes':len(recovered),'selective_packet_bytes':len(selective),'selective_packet_sha256':pin,'archive_sha256':ARCHIVE,'registry_sha256':PINS['registry.json'],'native_tests_passed':5,'missing_control':'ENOENT','tampered_packet':'REFUSED','socket_probe':'PASSED','source_objects_unchanged':True,'authority':'none','admission':'none','remote_effects':0,'limits':['Same-host disposable directories; no physical independence.','Native archived synthetic composition only, not full BATTLESTAR 002 or Static OS boot.','Socket denial is not a complete sandbox.','Archive digest is a current observed pin, not independent proof of authorship.']}
    (out/'receipt.json').write_text(json.dumps(report,indent=2)+'\n');(out/'native-tests.txt').write_text(after.stdout+after.stderr);(out/'missing-control.txt').write_text(before.stdout+before.stderr)
    return report
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('archive',type=Path);p.add_argument('output',type=Path);p.add_argument('--missing',choices=ALLOWED,default='understory');a=p.parse_args()
    try:print(json.dumps(run(a.archive.resolve(),a.output.resolve(),a.missing),indent=2))
    except Exception as e:sys.exit('HOLD: '+str(e))
