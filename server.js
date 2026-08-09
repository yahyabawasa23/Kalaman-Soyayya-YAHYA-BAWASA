// server.js — Server na Kalaman Zuciya
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const db = require('./db');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
app.use('/uploads', express.static(uploadsDir));

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => {
      const isImage = file.fieldname === 'image';
      const ext = path.extname(file.originalname) || (isImage ? '.jpg' : '.webm');
      const prefix = isImage ? 'photo' : 'voice';
      cb(null, `${prefix}_${Date.now()}_${Math.round(Math.random() * 1e6)}${ext}`);
    },
  }),
  limits: { fileSize: 8 * 1024 * 1024 }, // 8MB max
  fileFilter: (req, file, cb) => {
    if (file.fieldname === 'image') {
      if (file.mimetype.startsWith('image/')) return cb(null, true);
      return cb(new Error('Sai fayil na hoto (image) aka yarda dashi'));
    }
    if (file.mimetype.startsWith('audio/')) return cb(null, true);
    cb(new Error('Sai fayil na murya (audio) aka yarda dashi'));
  },
});

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const PORT = process.env.PORT || 4002;

function requireAdmin(req, res, next) {
  if (req.headers['x-admin-password'] !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Ba a yarda ba — password ba daidai ba' });
  }
  next();
}

// ---------- PUBLIC: Duba duk kalaman (feed) — zaka iya tace da period (safe/yamma/dare) ----------
app.get('/api/quotes', (req, res) => {
  const { period } = req.query;
  let query = 'SELECT * FROM quotes';
  const params = [];
  if (period && period !== 'duka') {
    query += ' WHERE period = ?';
    params.push(period);
  }
  query += ' ORDER BY created_at DESC';
  res.json(db.prepare(query).all(...params));
});

// ---------- ADMIN ----------
app.post('/api/admin/login', (req, res) => {
  if (req.body.password === ADMIN_PASSWORD) return res.json({ success: true });
  res.status(401).json({ success: false, error: 'Password ba daidai ba' });
});

app.get('/api/admin/verify', requireAdmin, (req, res) => res.json({ success: true }));

// ---------- SAKONNI (Messages) ----------

// PUBLIC: Aika sako (rubutu da/ko murya) — multipart/form-data
app.post('/api/messages', upload.fields([{ name: 'audio', maxCount: 1 }, { name: 'image', maxCount: 1 }]), (req, res) => {
  const { sender_name, sender_phone, text } = req.body;
  if (!sender_phone || !sender_phone.trim()) {
    return res.status(400).json({ error: 'Lambar waya wajibi ce, domin za ka amfani da ita wajen duba amsa' });
  }
  const audioFile = req.files?.audio?.[0];
  const imageFile = req.files?.image?.[0];
  if ((!text || !text.trim()) && !audioFile && !imageFile) {
    return res.status(400).json({ error: 'Rubuta sako, rikoda murya, ko turo hoto kafin ka tura' });
  }
  const audio_url = audioFile ? `/uploads/${audioFile.filename}` : null;
  const image_url = imageFile ? `/uploads/${imageFile.filename}` : null;
  const result = db.prepare(
    `INSERT INTO messages (sender_name, sender_phone, text, audio_url, image_url) VALUES (?,?,?,?,?)`
  ).run(sender_name || '', sender_phone.trim(), text || '', audio_url, image_url);
  res.json({ id: result.lastInsertRowid, success: true });
});

// PUBLIC: Duba sakonni + amsoshi na wani lamba waya
app.get('/api/messages/mine/:phone', (req, res) => {
  const phone = req.params.phone.trim();
  const messages = db.prepare('SELECT * FROM messages WHERE sender_phone = ? ORDER BY created_at DESC').all(phone);
  res.json(messages);
});

// ADMIN: Duba duk sakonni
app.get('/api/admin/messages', requireAdmin, (req, res) => {
  const messages = db.prepare('SELECT * FROM messages ORDER BY created_at DESC').all();
  res.json(messages);
});

// ADMIN: Amsa sako
app.post('/api/admin/messages/:id/reply', requireAdmin, upload.single('audio'), (req, res) => {
  const { reply } = req.body;
  const audioFile = req.file;
  if ((!reply || !reply.trim()) && !audioFile) {
    return res.status(400).json({ error: 'Rubuta amsa ko rikoda murya kafin ka tura' });
  }
  const existing = db.prepare('SELECT * FROM messages WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Ba a samu sako ba' });
  const admin_reply_audio_url = audioFile ? `/uploads/${audioFile.filename}` : null;
  db.prepare(
    `UPDATE messages SET admin_reply = ?, admin_reply_audio_url = ?, status = 'replied', replied_at = CURRENT_TIMESTAMP WHERE id = ?`
  ).run(reply ? reply.trim() : '', admin_reply_audio_url, req.params.id);
  res.json({ success: true });
});


app.post('/api/quotes', requireAdmin, (req, res) => {
  const { text, signature, period } = req.body;
  if (!text || !text.trim()) return res.status(400).json({ error: 'Rubuta kalami kafin ka ajiye' });
  const validPeriods = ['safe', 'yamma', 'dare'];
  const p = validPeriods.includes(period) ? period : 'safe';
  const result = db.prepare('INSERT INTO quotes (text, signature, period) VALUES (?, ?, ?)').run(text.trim(), signature || '', p);
  res.json({ id: result.lastInsertRowid });
});

app.put('/api/quotes/:id', requireAdmin, (req, res) => {
  const { text, signature, period } = req.body;
  const existing = db.prepare('SELECT * FROM quotes WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Ba a samu kalami ba' });
  const validPeriods = ['safe', 'yamma', 'dare'];
  const p = validPeriods.includes(period) ? period : existing.period;
  db.prepare('UPDATE quotes SET text = ?, signature = ?, period = ? WHERE id = ?')
    .run(text ?? existing.text, signature ?? existing.signature, p, req.params.id);
  res.json({ success: true });
});

app.delete('/api/quotes/:id', requireAdmin, (req, res) => {
  const result = db.prepare('DELETE FROM quotes WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Ba a samu kalami ba' });
  res.json({ success: true });
});

// Kama kuskuren da ka iya faruwa yayin ɗora murya (misali fayil babba sosai)
app.use((err, req, res, next) => {
  if (err) return res.status(400).json({ error: err.message || 'An samu matsala' });
  next();
});

app.listen(PORT, () => {
  console.log(`✅ Kalaman Zuciya server yana gudana a http://localhost:${PORT}`);
});
