import unittest
from one_act import bound_plan, review, render, PINS

class OneActTests(unittest.TestCase):
    def setUp(self):
        self.graph={"schema":"free-graph.packet/v0","packet_id":"fgp:sha256:"+"a"*64,"sources":[{}],"links":[]}
        self.native={"status":"COLD_REPLAY_VERIFIED_REAL_LOCAL_WORK","summary":{
            "schema":"cannon.branch-work-receipt/v0","source_count":2,"ghot_operation":"system.hash",
            "disposition":"HOLD","source_verified_locally":True,"actual_local_hash_executed":True,
            "receipt_signatures_cold_verified":True,"remote_effects":0,"external_owner_identity_authenticated":False,
            "owner_operational_permission":False,"public_service_deployed":False,
            "ghot_exact_sha":PINS["GHoT"],"relatte_exact_sha":PINS["reLATTE"],"crossing_id":"<script>alert(1)</script>",
            "ghot_result_sha256":"b"*64}}
    def test_bound_plan(self):
        original={"schema":"cannon.branch-loadout-plan/v0","purpose":"old","entries":[{"id":"a"}]}
        p=bound_plan(original,self.graph)
        self.assertIn(self.graph["packet_id"],p["purpose"])
        self.assertEqual(p["entries"],original["entries"])
        self.assertEqual(original["purpose"],"old")
    def test_review_holds_and_escapes(self):
        r=review(self.graph,self.native)
        self.assertEqual(r["authority"],"NONE")
        self.assertFalse(r["canon_selected"])
        self.assertNotIn("<script>",render(r))
        self.assertIn("&lt;script&gt;",render(r))
    def test_refuse_expanded_authority_or_false_proof(self):
        for k,v in [("disposition","ADMIT"),("remote_effects",1),("owner_operational_permission",True),
                    ("receipt_signatures_cold_verified",False),("actual_local_hash_executed",False),
                    ("ghot_exact_sha","wrong"),("remote_effects",False)]:
            r={**self.native,"summary":{**self.native["summary"],k:v}}
            with self.subTest(k=k),self.assertRaises(ValueError):review(self.graph,r)
if __name__=="__main__":unittest.main()
