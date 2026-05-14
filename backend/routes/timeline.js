// routes/timeline.js
const router = require('express').Router();

router.get('/', (req, res) => {
  const year = new Date().getFullYear();
  res.json([
    { id:1, date:`May 10, ${year}`, title:'CBSE Class 12 results', desc:'cbseresults.nic.in', status:'done', link:'https://cbseresults.nic.in' },
    { id:2, date:`May 15, ${year}`, title:'ICSE / ISC results', desc:'cisce.org', status:'done', link:'https://cisce.org' },
    { id:3, date:`Jun 1 – Jul 15, ${year}`, title:'CUET-UG counselling', desc:'Central universities, DU, BHU, JNU, AMU', status:'upcoming', link:'https://cuet.samarth.ac.in' },
    { id:4, date:`Jun 15 – Aug 10, ${year}`, title:'JoSAA counselling', desc:'IITs, NITs, IIITs, GFTIs — JEE qualified students', status:'upcoming', link:'https://josaa.admissions.nic.in' },
    { id:5, date:`Jun 20 – Aug 31, ${year}`, title:'NEET UG counselling', desc:'MCC + state quota medical seats', status:'upcoming', link:'https://mcc.nic.in' },
    { id:6, date:`Jul 1 – Sep 15, ${year}`, title:'Private college direct admissions', desc:'Deadline varies — apply early to lock seats', status:'upcoming', link:null },
    { id:7, date:`Jul 10 – Aug 31, ${year}`, title:'State engineering counselling', desc:'Maharashtra CET, Karnataka KCET, AP EAMCET, etc.', status:'upcoming', link:null },
    { id:8, date:`Aug 1 – Sep 30, ${year}`, title:'CLAT counselling', desc:'National law universities — CLAT qualified', status:'upcoming', link:'https://consortiumofnlus.ac.in' },
    { id:9, date:`Sep 1 – Oct 31, ${year}`, title:'Management / BBA admissions', desc:'SET, NPAT, Christ, Symbiosis direct', status:'upcoming', link:null },
    { id:10, date:`Oct 1 – Nov 30, ${year}`, title:'Spot rounds & vacant seat allotments', desc:'Last chance for unsold seats in private colleges', status:'future', link:null },
  ]);
});

module.exports = router;
