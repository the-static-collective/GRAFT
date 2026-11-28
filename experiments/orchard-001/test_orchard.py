import copy, tempfile, unittest
from pathlib import Path
from orchard import *
class OrchardTest(unittest.TestCase):
    def setUp(self):
        g={'owner':'fixture-a','recipient':'orchard-b','purpose':'local-preview','fixture':True}
        self.p=[seed(audio(f),'fixture-a',k,'Matthew 5:9',g) for f,k in [(220,'spoken'),(330,'song')]]
    def test_roundtrip(self):
        with tempfile.TemporaryDirectory() as d:
            r=demo(Path(d)/'run'); self.assertFalse(r['publication']); self.assertFalse(r['canon_admission']); self.assertEqual(2,len(r['parents']))
            self.assertEqual(r['outputs']['preview.wav'],sha((Path(d)/'run/orchard-b/preview.wav').read_bytes()))
    def test_corrupt_audio(self):
        p=copy.deepcopy(self.p[0]); p['audio']=base64.b64encode(b'changed').decode()
        with self.assertRaises(ValueError): validate(p,'orchard-b')
    def test_wrong_recipient(self):
        with self.assertRaises(ValueError): validate(self.p[0],'other')
    def test_changed_metadata(self):
        p=copy.deepcopy(self.p[0]); p['body']['owner']='other'
        with self.assertRaises(ValueError): validate(p,'orchard-b')
    def test_duplicate(self):
        with self.assertRaises(ValueError): propose([self.p[0]]*2,'orchard-b')
    def test_no_decision(self):
        with tempfile.TemporaryDirectory() as d:
            with self.assertRaises(ValueError): receive(self.p,propose(self.p,'orchard-b'),{},Path(d)/'out')
            self.assertFalse((Path(d)/'out').exists())
    def test_changed_proposal(self):
        p=propose(self.p,'orchard-b'); p['publication']=True
        with tempfile.TemporaryDirectory() as d:
            with self.assertRaises(ValueError): receive(self.p,p,{},Path(d)/'out')
    def test_existing_output_refused(self):
        with tempfile.TemporaryDirectory() as d:
            with self.assertRaises(FileExistsError): demo(Path(d))
if __name__=='__main__': unittest.main()
