const chat = document.getElementById('chat');
const form = document.getElementById('form');
const input = document.getElementById('input');
const statusEl = document.getElementById('status');
let deferredInstall = null;

function addMsg(text, who = 'bot') {
  const div = document.createElement('div');
  div.className = `msg ${who}`;
  div.textContent = text;
  chat.appendChild(div);
  div.scrollIntoView({ behavior: 'smooth', block: 'end' });
  return div;
}

function speak(text) {
  if (!('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.95; u.pitch = 0.75;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}

function reply(text, voice = false) { addMsg(text); if (voice) speak(text); }

function notes() { try { return JSON.parse(localStorage.getItem('ultorn-notes') || '[]'); } catch { return []; } }

const history = [];
function apiKey() { return localStorage.getItem('ultorn-gemini-key') || ''; }
async function askBrain(q, voice) {
  const key = apiKey();
  if (!key && window.puter?.ai?.chat) {
    const thinking = addMsg('Soch raha hoon… 🧠');
    try {
      const msgs = [{ role: 'system', content: 'Tum ULTORN ho, ek powerful but friendly AI assistant. User jis language mein baat kare (aksar Hinglish/Roman Hindi), usi mein short aur clear jawab do. Apne aap ko ULTORN kaho.' },
        ...history.slice(-10).map(h => ({ role: h.role === 'model' ? 'assistant' : 'user', content: h.parts[0].text })),
        { role: 'user', content: q }];
      const res = await puter.ai.chat(msgs);
      const text = (typeof res === 'string' ? res : (res?.message?.content || res?.text || String(res || ''))).trim();
      if (!text) throw new Error('jawab khaali aaya');
      history.push({ role: 'user', parts: [{ text: q }] }, { role: 'model', parts: [{ text }] });
      thinking.textContent = text;
      if (voice) speak(text);
    } catch (e) {
      thinking.textContent = 'Free AI brain se jawab nahi aaya. Upar 🧠 AI Brain mein apni free Gemini key daal do, phir pakka chalega.';
    }
    return;
  }
  if (!key) {
    document.getElementById('brainPanel').hidden = false;
    return reply('Real AI brain ke liye upar 🧠 AI Brain mein apni free Gemini API key daalo. Key sirf is phone mein rahegi, GitHub par nahi jayegi.', voice);
  }
  const thinking = addMsg('Soch raha hoon… 🧠');
  history.push({ role: 'user', parts: [{ text: q }] });
  try {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: 'Tum ULTORN ho, ek powerful but friendly AI assistant. User jis language mein baat kare (aksar Hinglish/Roman Hindi), usi mein short aur clear jawab do. Apne aap ko ULTORN kaho.' }] },
        contents: history.slice(-12)
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error?.message || ('HTTP ' + res.status));
    const text = data?.candidates?.[0]?.content?.parts?.map(x => x.text || '').join('').trim();
    if (!text) throw new Error('AI se jawab nahi aaya');
    history.push({ role: 'model', parts: [{ text }] });
    thinking.textContent = text;
    if (voice) speak(text);
  } catch (e) {
    history.pop();
    thinking.textContent = 'AI brain se jawab nahi aaya: ' + e.message + '\nKey sahi hai ya nahi, 🧠 AI Brain mein check karo.';
  }
}
function handle(raw, voice = false) {
  const q = raw.trim();
  const s = q.toLowerCase();
  if (!q) return;
  addMsg(q, 'user');

  if (/\b(hi|hello|hey|namaste)\b/.test(s)) return reply('Hello. Main ULTORN hoon. Batao, kya karna hai?');
  if (s.includes('time') || s.includes('samay') || s.includes('baje')) return reply(`Abhi time hai: ${new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}`);
  if (s.includes('date') || s.includes('tarikh') || s.includes('aaj')) return reply(`Aaj ki date: ${new Date().toLocaleDateString([], {weekday:'long', day:'numeric', month:'long', year:'numeric'})}`);
  if (s.includes('joke')) return reply('Computer doctor ke paas kyun gaya? Kyunki use virus ho gaya tha. 😄');
  if (s.includes('tum kaun') || s.includes('who are you') || s.includes('tumhara naam')) return reply('Main ULTORN hoon — tumhara installable AI assistant. Abhi main basic commands, notes, time/date, calculator aur voice samajhta hoon. Real AI brain jodne ke liye baad mein API connect kar sakte hain.');

  const noteMatch = q.match(/note save karo[:\-]?\s*(.+)/i) || q.match(/save note[:\-]?\s*(.+)/i);
  if (noteMatch) {
    const all = notes(); all.push(noteMatch[1]); localStorage.setItem('ultorn-notes', JSON.stringify(all));
    return reply(`Note save ho gaya: “${noteMatch[1]}”`);
  }
  if (s.includes('notes dikhao') || s.includes('my notes') || s.includes('mere notes')) {
    const all = notes();
    return reply(all.length ? all.map((n,i)=>`${i+1}. ${n}`).join('\n') : 'Abhi koi note save nahi hai.');
  }

  const searchMatch = q.match(/google (?:par|pe)?\s*(.+?)\s*search karo/i) || q.match(/search google for (.+)/i);
  if (searchMatch) {
    reply(`Google par “${searchMatch[1]}” khol raha hoon…`);
    window.open(`https://www.google.com/search?q=${encodeURIComponent(searchMatch[1])}`, '_blank');
    return;
  }
  if (s.includes('youtube')) { reply('YouTube khol raha hoon…'); window.open('https://www.youtube.com','_blank'); return; }

  // Safe calculator: only numbers and basic operators
  if (/^[0-9+\-*/().\s%]+$/.test(q) && /[+\-*/%]/.test(q)) {
    try {
      const value = Function(`"use strict"; return (${q})`)();
      if (Number.isFinite(value)) return reply(`${q} = ${value}`);
    } catch {}
  }

  return askBrain(q, voice);
}

form.addEventListener('submit', e => { e.preventDefault(); handle(input.value); input.value=''; input.focus(); });
document.querySelectorAll('[data-cmd]').forEach(b => b.addEventListener('click', () => handle(b.dataset.cmd)));

document.getElementById('voiceBtn').addEventListener('click', () => {
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Rec) return reply('Is browser mein voice input available nahi hai. Chrome mein try karo.');
  const rec = new Rec(); rec.lang = 'hi-IN'; rec.interimResults = false;
  statusEl.textContent = 'Listening… bolo';
  rec.onresult = e => { statusEl.textContent = 'System online'; handle(e.results[0][0].transcript, true); };
  rec.onerror = () => { statusEl.textContent = 'System online'; reply('Voice samajh nahi aaya, dobara try karo.'); };
  rec.onend = () => { statusEl.textContent = 'System online'; };
  rec.start();
});

window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); deferredInstall = e;
  document.getElementById('installBtn').hidden = false;
});
document.getElementById('installBtn').addEventListener('click', async () => {
  if (!deferredInstall) return;
  deferredInstall.prompt(); await deferredInstall.userChoice; deferredInstall = null;
  document.getElementById('installBtn').hidden = true;
});

const brainPanel = document.getElementById('brainPanel');
const brainStatus = document.getElementById('brainStatus');
function refreshBrain() {
  brainStatus.textContent = apiKey() ? '✅ AI brain connected hai. Kuch bhi poochho!' : '✅ Free AI brain on hai — bina key ke bhi jawab milega.';
  statusEl.textContent = apiKey() ? 'System online · AI brain connected 🧠' : 'System online · Free AI brain 🧠';
}
document.getElementById('brainBtn').addEventListener('click', () => { brainPanel.hidden = !brainPanel.hidden; refreshBrain(); });
document.getElementById('saveKey').addEventListener('click', () => {
  const v = document.getElementById('apiKey').value.trim();
  if (!v) { brainStatus.textContent = 'Pehle key paste karo.'; return; }
  localStorage.setItem('ultorn-gemini-key', v);
  document.getElementById('apiKey').value = '';
  refreshBrain(); reply('🧠 AI brain connect ho gaya! Ab kuch bhi poochho.');
});
document.getElementById('clearKey').addEventListener('click', () => { localStorage.removeItem('ultorn-gemini-key'); refreshBrain(); });
refreshBrain();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
reply('System online. Main ULTORN hoon. Kuch poochho, ya mic dabakar bolo.');
