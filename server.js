const express = require('express');
const multer = require('multer');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const UPLOAD_DIR = path.join(__dirname, 'uploads');

if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const safe = Date.now() + '-' + file.originalname.replace(/[^a-zA-Z0-9.\-_]/g, '_');
    cb(null, safe);
  }
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    // accept common video types
    if (/^video\//.test(file.mimetype) || /\.(mp4|m3u8|webm|ogg)$/i.test(file.originalname)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  }
});

app.use(cors());
app.use(express.json());

// serve the frontend static files (index.html, script.js, style.css)
app.use('/', express.static(path.join(__dirname)));
// serve uploaded files
app.use('/uploads', express.static(UPLOAD_DIR));

app.post('/api/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  res.json({ ok: true, file: { name: req.file.filename, url: `/uploads/${req.file.filename}` } });
});

app.get('/api/videos', (req, res) => {
  fs.readdir(UPLOAD_DIR, (err, files) => {
    if (err) return res.status(500).json({ error: 'Unable to list files' });
    files = files.filter(f => /\.(mp4|m3u8|webm|ogg)$/i.test(f));
    const list = files.map(f => ({ name: f, url: `/uploads/${encodeURIComponent(f)}` }));
    res.json({ data: list });
  });
});

// Delete an uploaded video by filename
app.delete('/api/videos/:name', (req, res) => {
  try {
    const name = req.params.name;
    // prevent directory traversal
    const safeName = path.basename(decodeURIComponent(name));
    const target = path.join(UPLOAD_DIR, safeName);
    if (!fs.existsSync(target)) return res.status(404).json({ error: 'File not found' });
    fs.unlink(target, (err) => {
      if (err) return res.status(500).json({ error: 'Unable to delete file' });
      res.json({ ok: true });
    });
  } catch (e) {
    res.status(500).json({ error: 'Delete error' });
  }
});

// Rename an uploaded video
app.post('/api/videos/rename', (req, res) => {
  const { oldName, newName } = req.body || {};
  if (!oldName || !newName) return res.status(400).json({ error: 'oldName and newName required' });
  try {
    const safeOld = path.basename(decodeURIComponent(oldName));
    const safeNew = path.basename(newName.replace(/[^a-zA-Z0-9.\-_]/g, '_'));
    const src = path.join(UPLOAD_DIR, safeOld);
    const dst = path.join(UPLOAD_DIR, safeNew);
    if (!fs.existsSync(src)) return res.status(404).json({ error: 'Source file not found' });
    if (fs.existsSync(dst)) return res.status(400).json({ error: 'Target name already exists' });
    fs.rename(src, dst, (err) => {
      if (err) return res.status(500).json({ error: 'Rename failed' });
      res.json({ ok: true, file: { name: safeNew, url: `/uploads/${encodeURIComponent(safeNew)}` } });
    });
  } catch (e) {
    res.status(500).json({ error: 'Rename error' });
  }
});

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
