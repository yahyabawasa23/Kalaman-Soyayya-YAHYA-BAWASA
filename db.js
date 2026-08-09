// db.js — Saitin Database (SQLite) na Kalaman Zuciya
const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'kalaman.db'));

db.exec(`
CREATE TABLE IF NOT EXISTS quotes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  text TEXT NOT NULL,
  signature TEXT,             -- misali: "Daga Zuciyata" ko sunan marubuci
  period TEXT NOT NULL DEFAULT 'safe',  -- safe | yamma | dare
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sender_name TEXT,
  sender_phone TEXT NOT NULL,   -- ana amfani da wannan wajen bincika amsa daga baya
  text TEXT,
  audio_url TEXT,               -- adireshin fayil na murya, idan an rikoda
  image_url TEXT,               -- adireshin hoto, idan an turo hoto
  admin_reply TEXT,
  admin_reply_audio_url TEXT,   -- adireshin fayil na murya na amsar admin, idan an rikoda
  status TEXT NOT NULL DEFAULT 'pending',  -- pending | replied
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  replied_at DATETIME
);

CREATE INDEX IF NOT EXISTS idx_sender_phone ON messages(sender_phone);
`);

// Migration: idan tsohon database ne (kafin a kara wadannan filaye), a kara su cikin sauki
const messageCols = db.prepare("PRAGMA table_info(messages)").all().map(c => c.name);
if (!messageCols.includes('image_url')) db.exec('ALTER TABLE messages ADD COLUMN image_url TEXT');
if (!messageCols.includes('admin_reply_audio_url')) db.exec('ALTER TABLE messages ADD COLUMN admin_reply_audio_url TEXT');

const count = db.prepare('SELECT COUNT(*) as c FROM quotes').get().c;
if (count === 0) {
  const insert = db.prepare(`INSERT INTO quotes (text, signature, period) VALUES (?, ?, ?)`);
  insert.run('Ina fatan safiyar ka ta cika da farin ciki, kamar yadda kake cika min zuciya.', '@YAHYABAWASA', 'safe');
  insert.run('Yamma mai kyau ga wanda nake tunani da shi/ita a duk lokacin da rana ta faɗi.', '@YAHYABAWASA', 'yamma');
  insert.run('Kafin ka kwanta dare, ka sani cewa kana cikin zuciyata koyaushe.', '@YAHYABAWASA', 'dare');
}

module.exports = db;
