// voice-player.js — Mai kunna murya irin na WhatsApp, tare da waveform (babu alamar "speaker" ta browser)

let voiceBubbleCounter = 0;

function renderVoiceBubble(url) {
  const id = `vb-${voiceBubbleCounter++}`;
  const bars = Array.from({ length: 18 }, () => `<span style="height:${6 + Math.random() * 14}px"></span>`).join('');
  return `
    <div class="voice-bubble" data-id="${id}">
      <button type="button" class="voice-play-btn" data-play="${id}">▶</button>
      <div class="voice-wave" id="wave-${id}">${bars}</div>
      <span class="voice-duration" id="dur-${id}">0:00</span>
      <audio id="audio-${id}" src="${url}" preload="metadata" style="display:none"></audio>
    </div>
  `;
}

function formatDuration(s) {
  if (!isFinite(s) || s < 0) return '0:00';
  s = Math.floor(s);
  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;
}

document.addEventListener('click', (e) => {
  const btn = e.target.closest('.voice-play-btn');
  if (!btn) return;
  const id = btn.dataset.play;
  const audio = document.getElementById(`audio-${id}`);
  const wave = document.getElementById(`wave-${id}`);
  const dur = document.getElementById(`dur-${id}`);
  if (!audio) return;

  document.querySelectorAll('audio[id^="audio-"]').forEach(a => {
    if (a !== audio && !a.paused) {
      a.pause();
      const otherId = a.id.replace('audio-', '');
      const otherBtn = document.querySelector(`[data-play="${otherId}"]`);
      const otherWave = document.getElementById(`wave-${otherId}`);
      if (otherBtn) otherBtn.textContent = '▶';
      if (otherWave) otherWave.classList.remove('playing');
    }
  });

  if (audio.paused) {
    audio.play();
    btn.textContent = '⏸';
    wave.classList.add('playing');
  } else {
    audio.pause();
    btn.textContent = '▶';
    wave.classList.remove('playing');
  }

  audio.ontimeupdate = () => { if (dur) dur.textContent = formatDuration(audio.currentTime); };
  audio.onended = () => { btn.textContent = '▶'; wave.classList.remove('playing'); dur.textContent = formatDuration(audio.duration || 0); };
  audio.onloadedmetadata = () => { if (dur && audio.currentTime === 0) dur.textContent = formatDuration(audio.duration); };
});
