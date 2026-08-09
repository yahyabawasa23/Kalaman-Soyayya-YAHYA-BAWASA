// admin.js — Login da sarrafa kalaman soyayya
const API_BASE = '';
function getAdminPassword() { return sessionStorage.getItem('adminPassword') || ''; }
function adminHeaders() { return { 'Content-Type': 'application/json', 'x-admin-password': getAdminPassword() }; }

const loginScreen = document.getElementById('loginScreen');
const adminApp = document.getElementById('adminApp');

async function tryShowApp() {
  if (!getAdminPassword()) return;
  const res = await fetch(`${API_BASE}/api/admin/verify`, { headers: { 'x-admin-password': getAdminPassword() } });
  if (!res.ok) { sessionStorage.removeItem('adminPassword'); return; }
  loginScreen.style.display = 'none';
  adminApp.style.display = 'block';
  loadQuotes();
}

document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const password = document.getElementById('passwordInput').value;
  const errorEl = document.getElementById('loginError');
  const res = await fetch(`${API_BASE}/api/admin/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }),
  });
  const data = await res.json();
  if (data.success) { sessionStorage.setItem('adminPassword', password); tryShowApp(); }
  else errorEl.textContent = 'Password ba daidai ba.';
});

document.getElementById('logoutBtn').addEventListener('click', () => { sessionStorage.removeItem('adminPassword'); location.reload(); });

// ---------- Load + render quote list ----------
async function loadQuotes() {
  const res = await fetch(`${API_BASE}/api/quotes`);
  const quotes = await res.json();
  const list = document.getElementById('quotesList');

  if (quotes.length === 0) {
    list.innerHTML = `<p style="color:#a89890;text-align:center;padding:20px">Babu kalami tukuna.</p>`;
    return;
  }

  const periodLabels = { safe: '🌅 Safe', yamma: '🌇 Yamma', dare: '🌙 Dare' };

list.innerHTML = quotes.map(q => `
    <div class="quote-list-item">
      <p class="qtext">"${escapeHtml(q.text)}"</p>
      <div class="qmeta">
        <span>— ${escapeHtml(q.signature || '@YAHYABAWASA')} · ${periodLabels[q.period] || ''} · ${formatDate(q.created_at)}</span>
        <div class="quote-actions">
          <button onclick="editQuote(${q.id})">Gyara</button>
          <button class="delete-btn" onclick="deleteQuote(${q.id})">Share</button>
        </div>
      </div>
    </div>
  `).join('');
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('ha', { day: 'numeric', month: 'short', year: 'numeric' });
}
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ---------- Create / Edit ----------
document.getElementById('quoteForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('quoteId').value;
  const payload = {
    text: document.getElementById('quoteText').value,
    signature: document.getElementById('quoteSignature').value,
    period: document.getElementById('quotePeriod').value,
  };
  const url = id ? `${API_BASE}/api/quotes/${id}` : `${API_BASE}/api/quotes`;
  const method = id ? 'PUT' : 'POST';

  const res = await fetch(url, { method, headers: adminHeaders(), body: JSON.stringify(payload) });
  if (res.ok) {
    document.getElementById('quoteForm').reset();
    document.getElementById('quoteId').value = '';
    document.getElementById('submitBtn').textContent = 'Dora Kalami';
    loadQuotes();
  } else {
    const data = await res.json();
    alert(data.error || 'An kasa ajiyewa.');
  }
});

async function editQuote(id) {
  const res = await fetch(`${API_BASE}/api/quotes`);
  const quotes = await res.json();
  const q = quotes.find(x => x.id === id);
  if (!q) return;
  document.getElementById('quoteId').value = q.id;
  document.getElementById('quoteText').value = q.text;
  document.getElementById('quoteSignature').value = q.signature || '';
  document.getElementById('quotePeriod').value = q.period || 'safe';
  document.getElementById('submitBtn').textContent = 'Sabunta Kalami';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function deleteQuote(id) {
  if (!confirm('Ka tabbata kana son share wannan kalami?')) return;
  const res = await fetch(`${API_BASE}/api/quotes/${id}`, { method: 'DELETE', headers: adminHeaders() });
  if (res.ok) loadQuotes();
  else alert('An kasa share kalami.');
}

tryShowApp();

// ---------- Admin Tabs ----------
document.querySelectorAll('.admin-tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.admin-tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.admin-panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`panel-${btn.dataset.panel}`).classList.add('active');
    if (btn.dataset.panel === 'messages') loadMessages();
  });
});

// ---------- Messages ----------
async function loadMessages() {
  const res = await fetch(`${API_BASE}/api/admin/messages`, { headers: adminHeaders() });
  const messages = await res.json();
  const list = document.getElementById('messagesList');

  const pendingCount = messages.filter(m => m.status === 'pending').length;
  document.getElementById('pendingCount').textContent = pendingCount > 0 ? `(${pendingCount})` : '';

  if (messages.length === 0) {
    list.innerHTML = `<p style="color:#a89890;text-align:center;padding:20px">Babu sako tukuna.</p>`;
    return;
  }

  list.innerHTML = messages.map(m => `
    <div class="msg-item ${m.status === 'pending' ? 'pending' : ''}">
      <div class="msg-meta">${escapeHtml(m.sender_name || 'Ba a bayar da suna ba')} · ${escapeHtml(m.sender_phone)} · ${formatDate(m.created_at)}</div>
      ${m.text ? `<p class="msg-text">${escapeHtml(m.text)}</p>` : ''}
      ${m.image_url ? `<img class="msg-image" src="${m.image_url}" alt="Hoto" onclick="window.open('${m.image_url}','_blank')" />` : ''}
      ${m.audio_url ? `<div class="voice-msg-label">🎤 Sakon Murya</div>${renderVoiceBubble(m.audio_url)}` : ''}
      ${m.status === 'replied' ? `
        <div class="existing-reply">
          <div class="label">Amsarka</div>
          ${m.admin_reply ? `<p>${escapeHtml(m.admin_reply)}</p>` : ''}
          ${m.admin_reply_audio_url ? renderVoiceBubble(m.admin_reply_audio_url) : ''}
        </div>
      ` : `
        <div class="reply-form">
          <div class="reply-wa-bar">
            <div class="reply-avatar">A</div>
            <div class="reply-pill">
              <textarea id="reply-${m.id}" rows="1" placeholder="Rubuta amsa..."></textarea>
              <button type="button" class="reply-voice-btn" id="replyVoiceBtn-${m.id}" onclick="toggleReplyRecording(${m.id})">🎤</button>
            </div>
            <button class="reply-send-btn" onclick="sendReply(${m.id})" aria-label="Tura Amsa">➤</button>
          </div>
          <div id="replyVoicePreview-${m.id}" class="reply-voice-preview"></div>
        </div>
      `}
    </div>
  `).join('');
}

// ---------- Admin Voice Reply Recording ----------
let replyMediaRecorder = null;
let replyAudioChunks = [];
const replyAudioBlobs = {}; // { messageId: Blob }
let currentlyRecordingId = null;

async function toggleReplyRecording(id) {
  const btn = document.getElementById(`replyVoiceBtn-${id}`);
  const previewEl = document.getElementById(`replyVoicePreview-${id}`);

  if (currentlyRecordingId === id) {
    // Tsayar da rikodi
    replyMediaRecorder.stop();
    currentlyRecordingId = null;
    btn.classList.remove('recording');
    btn.textContent = '🎤';
    return;
  }

  if (currentlyRecordingId !== null) return; // Ana rikoda wani wuri, jira ya gama

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    replyMediaRecorder = new MediaRecorder(stream);
    replyAudioChunks = [];
    replyMediaRecorder.ondataavailable = (e) => replyAudioChunks.push(e.data);
    replyMediaRecorder.onstop = () => {
      const blob = new Blob(replyAudioChunks, { type: 'audio/webm' });
      replyAudioBlobs[id] = blob;
      previewEl.innerHTML = `
        ${renderVoiceBubble(URL.createObjectURL(blob))}
        <button type="button" onclick="removeReplyVoice(${id})" class="remove-reply-voice">✕</button>
      `;
      stream.getTracks().forEach(t => t.stop());
    };
    replyMediaRecorder.start();
    currentlyRecordingId = id;
    btn.classList.add('recording');
    btn.textContent = '⏹️';
  } catch (err) {
    alert('An kasa buɗe makirufo. Tabbatar ka baiwa browser izini.');
  }
}

function removeReplyVoice(id) {
  delete replyAudioBlobs[id];
  document.getElementById(`replyVoicePreview-${id}`).innerHTML = '';
}

async function sendReply(id) {
  const textarea = document.getElementById(`reply-${id}`);
  const reply = textarea.value.trim();
  const audioBlob = replyAudioBlobs[id];

  if (!reply && !audioBlob) return alert('Rubuta amsa ko rikoda murya kafin ka tura.');

  const formData = new FormData();
  formData.append('reply', reply);
  if (audioBlob) formData.append('audio', audioBlob, 'reply.webm');

  const res = await fetch(`${API_BASE}/api/admin/messages/${id}/reply`, {
    method: 'POST', headers: { 'x-admin-password': getAdminPassword() }, body: formData,
  });
  if (res.ok) { delete replyAudioBlobs[id]; loadMessages(); }
  else alert('An kasa tura amsa.');
}

function formatDate(d) { return new Date(d).toLocaleDateString('ha', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
