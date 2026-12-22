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
  if (!key) {
    // No-signup brain first: no Google account, no phone number, no key.
    // On failure do NOT fall through to Puter: its signup asks for a phone
    // number, which is exactly what blocked the user. Ask for a short wait.
    const thinking = addMsg('Soch raha hoon… 🧠');
    const past = history.slice(-6).map(h => (h.role === 'model' ? 'ULTORN: ' : 'User: ') + h.parts[0].text).join('\n');
    const prompt = 'Tum ULTORN ho. User ki language (Hinglish/Roman Marathi/English) mein short jawab do.'
      + (past ? '\nPichli baat:\n' + past : '') + '\nSawal: ' + q;
    async function tryOnce() {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 25000);
      try {
        const res = await fetch('https://text.pollinations.ai/' + encodeURIComponent(prompt) + '?model=openai-fast', { signal: ctrl.signal });
        const text = (await res.text()).trim();
        if (!res.ok || !text || text.startsWith('{')) {
          const wait = Math.min(60, Math.max(5, parseInt(res.headers.get('Retry-After'), 10) || 46));
          const err = new Error('no-signup brain busy'); err.wait = wait; throw err;
        }
        return text;
      } finally { clearTimeout(timer); }
    }
    try {
      let text;
      try { text = await tryOnce(); }
      catch (e) {
        // Free brain allows ~1 reply per 45s per IP. Wait and retry ONCE
        // automatically so the user never has to retype the question.
        let left = e.wait || 46;
        while (left > 0) {
          thinking.textContent = `Brain busy aahe — ${left} second madhe mi swata punha try karto. Thamb, punha vicharu nako. ⏳`;
          await new Promise(r => setTimeout(r, 1000)); left--;
        }
        thinking.textContent = 'Punha try karto… 🧠';
        text = await tryOnce();
      }
      history.push({ role: 'user', parts: [{ text: q }] }, { role: 'model', parts: [{ text }] });
      thinking.textContent = text;
      if (voice) speak(text);
    } catch (e) {
      thinking.textContent = 'Brain ajun busy aahe. Thoda velani punha vichar — signup kinva number chi garaj nahi. 🙏';
    }
    return;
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
    // Saved key is invalid/blocked: drop it and use the no-signup brain
    // automatically, so the user is never stuck on a bad key.
    history.pop();
    localStorage.removeItem('ultorn-gemini-key');
    if (typeof refreshBrain === 'function') refreshBrain();
    thinking.textContent = 'Juni key chalat nahi, ti kadhli. Free brain ne jawab deto… 🧠';
    const fast = localBrain(q, s);
  if (fast) return reply(fast);
  return askBrain(q, voice);
  }
}
// ULTORN cha swatacha fast brain: app madhech, internet nako, jawab lagech.
// Je yet nahi te online free brain kade jate.
function learned() { try { return JSON.parse(localStorage.getItem('ultorn-learned') || '{}'); } catch { return {}; } }
const JOKES = [
  'Computer doctor kade ka gela? Tyala virus zala hota! 😄',
  'Teacher: Homework ka nahi kela? Vidyarthi: Sir, light geli hoti. Teacher: Mag mombatti? Vidyarthi: Kaadi sapadli nahi! 😂',
  'Pappu: Mi khup fast aahe. Mitra: Kasa? Pappu: Mi zoptana pan palto — swapnat! 😄',
  'Mobile la thandi ka vajli? Tyachya windows ughdya hotya! 😂'
];
function localBrain(q, s) {
  const name = localStorage.getItem('ultorn-user-name') || '';
  const nameMatch = q.match(/(?:mera naam|maza nav|my name is)\s+([a-zA-Z]+)/i);
  if (nameMatch) { localStorage.setItem('ultorn-user-name', nameMatch[1]); return `Thik aahe ${nameMatch[1]}, lakshat thevla! Ata mala tuza nav mahit aahe. 😊`; }
  if (/(mera naam|maza nav) (kya|kay)/.test(s)) return name ? `Tuza nav ${name} aahe.` : 'Tu mala ajun nav sangitla nahis. Sang: "mera naam ..."';
  const teach = q.match(/(?:shikav|sikhao|learn)[:\-]?\s*(.+?)\s*=\s*(.+)/i);
  if (teach) { const all = learned(); all[teach[1].trim().toLowerCase()] = teach[2].trim(); localStorage.setItem('ultorn-learned', JSON.stringify(all)); return `Shiklo! Ata "${teach[1].trim()}" vicharla tar mi "${teach[2].trim()}" sangen. 🧠`; }
  const known = learned()[s.replace(/[?!.]/g, '').trim()];
  if (known) return known;
  if (/^(hi|hello|hey|namaste|namaskar|ram ram)\b/.test(s)) return `Namaskar${name ? ' ' + name : ''}! Mi ULTORN. Kay madat karu? 🔴`;
  if (/(kasa aahes|kaise ho|how are you|kasa aahe)/.test(s)) return 'Mi ekdam mast aahe, system online! Tu kasa aahes?';
  if (/(tu kon|tum kon|tum kaun|who are you|tuza nav|tumhara naam)/.test(s)) return 'Mi ULTORN aahe — tuza swatacha AI assistant. Maza brain app madhech aahe, mhanun jawab lagech yeto. 🔴';
  if (/(kay karu shaktos|kya kar sakte|help|madat)/.test(s)) return 'Mi he karu shakto:\n• Bolne — Marathi/Hindi madhe prashna vichar\n• Cricket ani general knowledge\n• Hisheb — "25 * 4"\n• Notes — "note save karo: ..."\n• Time/date, jokes\n• Shikav mala — "shikav: prashna = jawab"\n• Google/YouTube ughadne';
  if (/joke|vinod|hasav/.test(s)) return JOKES[Math.floor(Math.random() * JOKES.length)];
  if (/(dhanyavad|thank|shukriya)/.test(s)) return 'Welcome! Ajun kahi hav asel tar sang. 😊';
  if (/^(bye|tata|chal yeto|good night|shubh ratri)/.test(s)) return 'Bye! Punha bhetu. 🔴';
  if (/(motivation|prerna|haar|thaklo|tension)/.test(s)) return 'Haru nako. Motha vijay lahan lahan payryanni milto. Aaj fakt ek lahan paul ghe — tech purese aahe. 💪';
  if (/abhishek/.test(s)) return 'Abhishek Sharma: T20I madhe Bharat cha sarvat motha score 135 (54 ball), 37 ball madhe shatak, ek innings madhe 13 sixes, ani 931 rating points — itihasachi sarvat unch T20I rating! 🔥';
  if (/rohit/.test(s)) return 'Rohit Sharma (Hitman): ODI madhe 3 double centuries, sarvat motha ODI score 264*, ani international cricket madhe sarvat jast sixes. 🏏';
  if (/yuvraj/.test(s)) return 'Yuvraj Singh: 2007 T20 World Cup madhe ek over madhe 6 sixes, ani 12 ball madhe fifty — ajunhi record! 🔥';
  if (/virat|kohli/.test(s)) return 'Virat Kohli: ODI madhe sarvat jast centuries cha record tyachya navavar aahe. Chase master! 👑';
  if (/dhoni/.test(s)) return 'MS Dhoni: Bharat la T20 World Cup 2007, ODI World Cup 2011 ani Champions Trophy 2013 jinkun denara captain. Captain Cool! 🧢';
  if (/(bharat|india).*(rajdhani|capital)|(rajdhani|capital).*(bharat|india)/.test(s)) return 'Bharat chi rajdhani New Delhi aahe.';
  if (/maharashtra.*rajdhani|rajdhani.*maharashtra/.test(s)) return 'Maharashtra chi rajdhani Mumbai aahe.';
  if (/(sarvat motha grah|largest planet)/.test(s)) return 'Sarvat motha grah Jupiter (Guru) aahe.';
  if (/(surya|sun).*(kuth|kuthe|kahan)/.test(s) || /surya ugavto/.test(s)) return 'Surya purve kadun ugavto ani pashchime kade mavalto.';
  if (/(pani|water).*(formula|rasayan)/.test(s)) return 'Panya cha formula H2O aahe.';
  if (/(rashtriya prani|national animal)/.test(s)) return 'Bharat cha rashtriya prani Bengal tiger (vagh) aahe.';
  if (/(rashtriya pakshi|national bird)/.test(s)) return 'Bharat cha rashtriya pakshi mor (peacock) aahe.';
  if (/(kiti rajya|how many states)/.test(s)) return 'Bharat madhe 28 rajya ani 8 kendra shasit pradesh aahet.';
  if (/(tu khara|real aahes|robot)/.test(s)) return 'Mi ek AI assistant aahe, manus nahi. Pan mi tuza mitra sarkha bolu shakto. 🔴';
  return null;
}

function handle(raw, voice = false) {
  const q = raw.trim();
  const s = q.toLowerCase();
  if (!q) return;
  addMsg(q, 'user');

  if (/\b(hi|hello|hey|namaste)\b/.test(s)) return reply('Hello. Main ULTORN hoon. Batao, kya karna hai?');
  if (/\b(time|samay|baje|vel)\b/.test(s) && s.length < 30) return reply(`Abhi time hai: ${new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}`);
  if (/\b(date|tarikh|tarikh kya|aaj ki date|aajchi tarikh)\b/.test(s) && s.length < 30) return reply(`Aaj ki date: ${new Date().toLocaleDateString([], {weekday:'long', day:'numeric', month:'long', year:'numeric'})}`);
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

  const fast = localBrain(q, s);
  if (fast) return reply(fast);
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
