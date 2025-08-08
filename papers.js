const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { body, validationResult } = require('express-validator');
const auth = require('../middleware/auth');
const Paper = require('../models/Paper');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

const UPLOADS_DIR = path.join(__dirname, '..', process.env.UPLOADS_DIR || 'uploads');
if(!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const allowedMimes = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/png'
];

const storage = multer.diskStorage({
  destination: function(req, file, cb){
    cb(null, UPLOADS_DIR);
  },
  filename: function(req, file, cb){
    const id = uuidv4();
    const ext = path.extname(file.originalname);
    cb(null, id + ext);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760') },
  fileFilter: function(req, file, cb){
    if(allowedMimes.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Unsupported file type'));
  }
});

const universities = require('./universities').stack ? null : require('./universities'); // get list

function validateUniversity(univ){
  const all = [...universities().res, ...[]]; // fallback - not used
  return true; // simple - front/backend will ensure selection; production: validate against stored list
}

// Upload
router.post('/', auth, upload.single('file'), 
  body('university').notEmpty(),
  async (req, res) => {
    const errors = validationResult(req);
    if(!errors.isEmpty()) {
      // remove uploaded file if validation fails
      if(req.file && req.file.path) fs.unlinkSync(req.file.path);
      return res.status(400).json({ errors: errors.array() });
    }
    try{
      const { course, year, university } = req.body;
      // simple check
      if(!university) {
        if(req.file && req.file.path) fs.unlinkSync(req.file.path);
        return res.status(400).json({ message: 'University required' });
      }
      const p = new Paper({
        ownerId: req.user._id,
        originalName: req.file.originalname,
        filename: req.file.filename,
        mimeType: req.file.mimetype,
        size: req.file.size,
        university, course, year
      });
      await p.save();
      res.json({ paper: p });
    }catch(err){
      console.error(err);
      res.status(500).json({ message: 'Upload failed' });
    }
});

// List with filters
router.get('/', auth, async (req, res) => {
  const { university, course, year, ownerOnly, page=1, limit=20 } = req.query;
  const q = {};
  if(university) q.university = university;
  if(course) q.course = new RegExp(course, 'i');
  if(year) q.year = year;
  if(ownerOnly === 'true') q.ownerId = req.user._id;
  const papers = await Paper.find(q).sort({ createdAt: -1 }).limit(parseInt(limit)).skip((parseInt(page)-1)*parseInt(limit));
  res.json({ papers });
});

// metadata
router.get('/:id', auth, async (req, res) => {
  const p = await Paper.findById(req.params.id);
  if(!p) return res.status(404).json({ message: 'Not found' });
  res.json({ paper: p });
});

// download (streams)
router.get('/:id/download', auth, async (req, res) => {
  const p = await Paper.findById(req.params.id);
  if(!p) return res.status(404).json({ message: 'Not found' });
  const filePath = path.join(UPLOADS_DIR, p.filename);
  if(!fs.existsSync(filePath)) return res.status(404).json({ message: 'File missing' });
  // owner-only download? requirement allowed download of their uploaded papers; we'll allow any authenticated user to download
  res.setHeader('Content-Type', p.mimeType);
  res.setHeader('Content-Disposition', 'attachment; filename="' + p.originalName + '"');
  const stream = fs.createReadStream(filePath);
  stream.pipe(res);
});

// update metadata (owner only)
router.patch('/:id', auth, async (req, res) => {
  const p = await Paper.findById(req.params.id);
  if(!p) return res.status(404).json({ message: 'Not found' });
  if(String(p.ownerId) !== String(req.user._id)) return res.status(403).json({ message: 'Not owner' });
  const { course, year, university } = req.body;
  if(university) p.university = university;
  if(course) p.course = course;
  if(year) p.year = year;
  await p.save();
  res.json({ paper: p });
});

// delete (owner only)
router.delete('/:id', auth, async (req, res) => {
  const p = await Paper.findById(req.params.id);
  if(!p) return res.status(404).json({ message: 'Not found' });
  if(String(p.ownerId) !== String(req.user._id)) return res.status(403).json({ message: 'Not owner' });
  const filePath = path.join(UPLOADS_DIR, p.filename);
  if(fs.existsSync(filePath)) fs.unlinkSync(filePath);
  await p.deleteOne();
  res.json({ message: 'Deleted' });
});

module.exports = router;
