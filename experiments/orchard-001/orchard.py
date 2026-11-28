"""ORCHARD 001: offline exchange prototype; no network, credentials or publication."""
import argparse, base64, hashlib, io, json, math, struct, wave
from pathlib import Path

def canonical(x): return json.dumps(x, sort_keys=True, separators=(',', ':'), ensure_ascii=True).encode()
def sha(x): return hashlib.sha256(x).hexdigest()
def require(ok, why):
    if not ok: raise ValueError(why)

def audio(freq):
    b=io.BytesIO()
    with wave.open(b,'wb') as w:
        w.setparams((1,2,8000,0,'NONE','not compressed'))
        w.writeframes(b''.join(struct.pack('<h',int(1500*math.sin(2*math.pi*freq*i/8000))) for i in range(4000)))
    return b.getvalue()

# Local, explicit fixture grant. Not a signature or evidence of actual consent.
def seed(data, owner, kind, passage, grant):
    require(kind in ('spoken','song'), 'unsupported kind')
    require(grant=={'owner':owner,'recipient':'orchard-b','purpose':'local-preview','fixture':True},'grant missing')
    body={'schema':'orchard.encounter/v0','owner':owner,'kind':kind,'passage':passage,'source_sha256':sha(data),'grant':grant,'status':'synthetic-fixture'}
    return {'body':body,'id':sha(canonical(body)),'audio':base64.b64encode(data).decode()}

def validate(p, recipient):
    require(set(p)=={'body','id','audio'},'unexpected packet fields')
    b=p['body']; require(set(b)=={'schema','owner','kind','passage','source_sha256','grant','status'},'unexpected body fields')
    require(b['schema']=='orchard.encounter/v0' and b['status']=='synthetic-fixture','unsupported schema/status')
    require(b['kind'] in ('spoken','song') and b['passage']=='Matthew 5:9','unsupported fixture')
    require(b['grant']=={'owner':b['owner'],'recipient':recipient,'purpose':'local-preview','fixture':True},'scope mismatch')
    require(len(p['audio'])<=200000,'packet too large')
    data=base64.b64decode(p['audio'],validate=True)
    require(sha(data)==b['source_sha256'] and sha(canonical(b))==p['id'],'integrity failure')
    with wave.open(io.BytesIO(data)) as w:
        require((w.getnchannels(),w.getsampwidth(),w.getframerate())==(1,2,8000),'unsupported audio format')
    return data

def propose(packets, recipient):
    require(len(packets)==2,'exactly two candidates required')
    for p in packets: validate(p,recipient)
    require(len({p['id'] for p in packets})==2,'duplicate encounter')
    by_kind={p['body']['kind']:p for p in packets}; require(set(by_kind)=={'spoken','song'},'need distinct roles')
    order=[by_kind[k]['id'] for k in ('spoken','song')]
    return {'schema':'orchard.proposal/v0','recipient':recipient,'order':order,'reason':'same passage; spoken then music role','state':'HOLD','publication':False}

def receive(packets, proposal, decision, target):
    recipient='orchard-b'; require(proposal==propose(packets,recipient),'proposal changed')
    require(decision=={'recipient':recipient,'proposal_sha256':sha(canonical(proposal)),'decision':'KEEP_LOCAL_FIXTURE'},'local decision missing')
    index={p['id']:p for p in packets}; data=[validate(index[i],recipient) for i in proposal['order']]
    out=io.BytesIO()
    with wave.open(out,'wb') as w:
        w.setparams((1,2,8000,0,'NONE','not compressed'))
        for item in data:
            with wave.open(io.BytesIO(item)) as r: w.writeframes(r.readframes(r.getnframes()))
    preview=out.getvalue(); target.mkdir(parents=True,exist_ok=False)
    (target/'preview.wav').write_bytes(preview)
    # A deterministic visual witness, not an actual Haunted Toaster render.
    svg='<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="640" height="360" fill="#173b32"/><circle cx="160" cy="160" r="65" fill="#b7ca99"/><circle cx="480" cy="160" r="65" fill="#e2a95b"/><path d="M225 160H415" stroke="white" stroke-width="3"/><text x="320" y="300" fill="white" text-anchor="middle" font-size="22">ORCHARD 001 / SYNTHETIC PREVIEW</text></svg>'
    (target/'preview.svg').write_text(svg)
    receipt={'schema':'orchard.return/v0','parents':proposal['order'],'proposal_sha256':sha(canonical(proposal)),'decision':decision,'outputs':{'preview.wav':sha(preview),'preview.svg':sha(svg.encode())},'publication':False,'canon_admission':False,'status':'local-fixture-preview'}
    (target/'receipt.json').write_bytes(canonical(receipt)); return receipt

def demo(root):
    root.mkdir(parents=True,exist_ok=False); a=root/'orchard-a'; a.mkdir()
    grant={'owner':'fixture-a','recipient':'orchard-b','purpose':'local-preview','fixture':True}
    packets=[seed(audio(f),'fixture-a',k,'Matthew 5:9',grant) for f,k in [(220,'spoken'),(330,'song')]]
    # File transport simulates an offline removable-media crossing.
    capsule=a/'capsule.json'; capsule.write_bytes(canonical(packets)); imported=json.loads(capsule.read_bytes())
    proposal=propose(imported,'orchard-b'); (root/'proposal.json').write_bytes(canonical(proposal))
    decision={'recipient':'orchard-b','proposal_sha256':sha(canonical(proposal)),'decision':'KEEP_LOCAL_FIXTURE'}
    receipt=receive(imported,proposal,decision,root/'orchard-b')
    (a/'returned-receipt.json').write_bytes(canonical(receipt)); return receipt

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__); parser.add_argument('new_directory',type=Path); args=parser.parse_args(); print(json.dumps(demo(args.new_directory),indent=2))
