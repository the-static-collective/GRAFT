import unittest
from next_probe import plan
class TestNursery(unittest.TestCase):
    def row(self, outcome="yes"):
        return {"schema":"orchard.sensory-receipt/v0","term":"peace","status":"reported","authority":"none","publication":False,"source_root":"a"*64,"response_sha256":"b"*64,"outcome":outcome}
    def test_no_admission(self):
        p=plan([self.row()],"peace")
        self.assertIsNone(p["grammar_revision"])
        self.assertEqual(p["state"],"HOLD")
        self.assertEqual(p["native_plan"]["declared_reviewed_observations_not_authenticated_truth"],{})
        self.assertEqual(p["native_plan"]["external_action"],"NONE")
        self.assertEqual(len(p["native_plan"]["remaining_hypotheses"]),3)
    def test_duplicate_and_wrong_scope(self):
        with self.assertRaises(ValueError): plan([self.row(),self.row()],"peace")
        with self.assertRaises(ValueError): plan([self.row()],"shelter")
    def test_negative_remains_reported(self):
        p=plan([self.row("no")],"peace")
        self.assertEqual(p["receipt_refs"],["b"*64])
        self.assertEqual(len(p["native_plan"]["remaining_hypotheses"]),3)
if __name__=="__main__": unittest.main()
