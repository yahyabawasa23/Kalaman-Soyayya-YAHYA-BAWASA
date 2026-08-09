// contact.js — Rikodin murya ta amfani da MediaRecorder API, sannan a tura sako
const API_BASE = '';

let mediaRecorder = null;
let audioChunks = [];
let audioBlob = null;
let isRecording = false;

const voiceBtn = document.getElementById('voiceBtn');
const voiceStatus = document.getElementById('voiceStatus');
const voicePreviewPlayer = document.getElementById('voicePreviewPlayer');
const audioPreviewWrap = document.getElementById('audioPreviewWrap');
const messageText = document.getElementById('messageText');

// ---------- Photo ----------
let imageFile = null;
const photoBtn = document.getElementById('photoBtn');
const photoInput = document.getElementById('photoInput');
const imagePreviewWrap = document.getElementById('imagePreviewWrap');
const imagePreview = document.getElementById('imagePreview');

photoBtn.addEventListener('click', () => photoInput.click());

photoInput.addEventListener('change', () => {
  const file = photoInput.files[0];
  if (!file) return;
  imageFile = file;
  imagePreview.src = URL.createObjectURL(file);
  imagePreviewWrap.style.display = 'inline-block';
});

document.getElementById('removeImageBtn').addEventListener('click', () => {
  imageFile = null;
  photoInput.value = '';
  imagePreviewWrap.style.display = 'none';
});

// Auto-grow textarea kamar WhatsApp
messageText.addEventListener('input', () => {
  messageText.style.height = 'auto';
  messageText.style.height = Math.min(messageText.scrollHeight, 90) + 'px';
});

voiceBtn.addEventListener('click', async () => {
  if (!isRecording) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorder = new MediaRecorder(stream);
      audioChunks = [];

      mediaRecorder.ondataavailable = (e) => audioChunks.push(e.data);
      mediaRecorder.onstop = () => {
        audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
        const url = URL.createObjectURL(audioBlob);
        voicePreviewPlayer.innerHTML = renderVoiceBubble(url);
        audioPreviewWrap.style.display = 'flex';
        voiceStatus.textContent = 'An gama rikodi ✓';
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      isRecording = true;
      voiceBtn.classList.add('recording');
      voiceBtn.textContent = '⏹️';
      voiceStatus.textContent = 'Ana rikodi... danna don tsayarwa';
    } catch (err) {
      voiceStatus.textContent = 'An kasa buɗe makirufo. Tabbatar ka baiwa browser izini.';
    }
  } else {
    mediaRecorder.stop();
    isRecording = false;
    voiceBtn.classList.remove('recording');
    voiceBtn.textContent = '🎤';
  }
});

document.getElementById('removeAudioBtn').addEventListener('click', () => {
  audioBlob = null;
  voicePreviewPlayer.innerHTML = '';
  audioPreviewWrap.style.display = 'none';
  voiceStatus.textContent = '';
});

document.getElementById('contactForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const submitBtn = document.getElementById('submitBtn');
  const text = messageText.value.trim();

  if (!text && !audioBlob && !imageFile) {
    alert('Rubuta sako, yi rikodin murya, ko turo hoto kafin ka tura.');
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Ana Turawa...';

  const formData = new FormData();
  formData.append('sender_name', document.getElementById('senderName').value);
  formData.append('sender_phone', document.getElementById('senderPhone').value);
  formData.append('text', text);
  if (audioBlob) formData.append('audio', audioBlob, 'voice.webm');
  if (imageFile) formData.append('image', imageFile);

  try {
    const res = await fetch(`${API_BASE}/api/messages`, { method: 'POST', body: formData });
    const data = await res.json();
    if (res.ok) {
      document.getElementById('formWrap').style.display = 'none';
      document.getElementById('successMsg').style.display = 'block';
    } else {
      alert(data.error || 'An kasa turawa. Sake gwadawa.');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Tura Sako';
    }
  } catch (err) {
    alert('An kasa haɗawa da server.');
    submitBtn.disabled = false;
    submitBtn.textContent = 'Tura Sako';
  }
});
