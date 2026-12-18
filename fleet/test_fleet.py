import hashlib
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
# Load by filename, avoiding a collision with the Python inspect module.
import importlib.util
spec=importlib.util.spec_from_file_location("fleet_inspector",Path(__file__).with_name("fleet_inspect.py"))
mod=importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

class FleetTests(unittest.TestCase):
    def setUp(self):
        self.s={"id":"one","repository":"missing","commit":"a"*40,"path":"README.md","blob":"b"*40,"role":"test"}
        self.m={"sources":[self.s],"relations":[],"non_claims":["no execution"]}
    def test_missing_is_unresolved(self):
        with TemporaryDirectory() as d:
            rows=mod.inspect(self.m,Path(d))
        self.assertEqual(rows[0]["state"],"unresolved")
        with self.assertRaises(ValueError):
            mod.packet(self.m,rows)
    def test_packet_identity(self):
        p=mod.packet(self.m,[{**self.s,"state":"source-verified","digest":"sha256:"+"c"*64}])
        pid=p.pop("packet_id")
        self.assertEqual(pid,"fgp:sha256:"+hashlib.sha256(mod.canonical(p)).hexdigest())
        self.assertEqual(p["sources"][0]["authority"],"source-local")
        self.assertEqual(p["task_world_cut"]["status"],"not-required")
        self.assertEqual(p["links"],[])

if __name__=="__main__":
    unittest.main()
