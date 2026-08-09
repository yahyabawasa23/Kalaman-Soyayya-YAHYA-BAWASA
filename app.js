// app.js — Yana loda kalaman soyayya daga API ya nuna su a feed
const API_BASE = '';
let currentPeriod = 'duka';

const periodLabels = { safe: '🌅 Safe', yamma: '🌇 Yamma', dare: '🌙 Dare' };

async function loadQuotes() {
  const feed = document.getElementById('quotesFeed');
  feed.innerHTML = `<p class="loading">Ana loda kalamai...</p>`;
  try {
    const query = currentPeriod !== 'duka' ? `?period=${currentPeriod}` : '';
    const res = await fetch(`${API_BASE}/api/quotes${query}`);
    const quotes = await res.json();

    if (quotes.length === 0) {
      feed.innerHTML = `<p class="loading">Babu kalami a wannan gangaren tukuna.</p>`;
      return;
    }

    feed.innerHTML = quotes.map(q => `
      <article class="quote-card">
        <span class="quote-mark">"</span>
        <p class="quote-text">${escapeHtml(q.text)}</p>
        <div class="quote-footer">
          <div class="quote-divider"></div>
          <span class="quote-signature">${escapeHtml(q.signature || '@YAHYABAWASA')}</span>
          <span class="period-badge">${periodLabels[q.period] || ''}</span>
          <span class="quote-date">${formatDate(q.created_at)}</span>
        </div>
        <div class="watermark">
          <svg class="verified-icon" viewBox="0 0 24 24" width="13" height="13"><path fill="#1877F2" d="M12 2 14.5 4.5 18 4 18.5 7.5 21.5 9 20 12.3 21.5 15.6 18.5 17 18 20.5 14.5 20 12 22.5 9.5 20 6 20.5 5.5 17 2.5 15.6 4 12.3 2.5 9 5.5 7.5 6 4 9.5 4.5Z"/><path fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" d="M9.8 12.4 11.3 14 15 10"/></svg>
          Yahya Umar Bawasa
        </div>
      </article>
    `).join('');
  } catch (err) {
    feed.innerHTML = `<p class="loading">An kasa loda kalamai. Sake gwadawa.</p>`;
  }
}

document.querySelectorAll('.period-tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.period-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentPeriod = btn.dataset.period;
    loadQuotes();
  });
});

function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('ha', { day: 'numeric', month: 'short', year: 'numeric' });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

loadQuotes();

// Rijistar Service Worker domin app ya iya aiki da sauri kuma a iya sanya shi a home screen
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

// Nuna maballin "Sanya App" idan browser ya bada damar shigar da app (Android/Chrome)
let deferredInstallPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  const btn = document.getElementById('installBtn');
  if (btn) btn.style.display = 'inline-block';
});

document.getElementById('installBtn')?.addEventListener('click', async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  document.getElementById('installBtn').style.display = 'none';
});
