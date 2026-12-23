const VERSION = 'v11';
const chat = document.getElementById('chat');
const form = document.getElementById('form');
const input = document.getElementById('input');
const statusEl = document.getElementById('status');
let deferredInstall = null;
const history = [];

function setStatus(text) {
  statusEl.textContent = text || `System online · Fast brain · ${VERSION}`;
}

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
  u.rate = 0.95;
  u.pitch = 0.75;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

function reply(text, voice = false) {
  addMsg(text);
  if (voice) speak(text);
}

function notes() {
  try { return JSON.parse(localStorage.getItem('ultorn-notes') || '[]'); }
  catch { return []; }
}

function learned() {
  try { return JSON.parse(localStorage.getItem('ultorn-learned') || '{}'); }
  catch { return {}; }
}

const JOKES = [
  'Computer doctor kade ka gela? Tyala virus zala hota! 😄',
  'Teacher: Homework ka nahi kela? Vidyarthi: Sir, light geli hoti. Teacher: Mag mombatti? Vidyarthi: Kaadi sapadli nahi! 😂',
  'Pappu: Mi khup fast aahe. Mitra: Kasa? Pappu: Mi zoptana pan palto — swapnat! 😄',
  'Mobile la thandi ka vajli? Tyachya windows ughdya hotya! 😂'
];

// ULTORN cha swatacha fast brain: app madhech, internet nako, jawab lagech.
// Je yet nahi te online free brain kade jate. Number, signup kinva key nako.
function localBrain(q, s) {
  const name = localStorage.getItem('ultorn-user-name') || '';
  const clean = s.replace(/[?!.]/g, '').trim();

  const teach = q.match(/(?:shikav|sikhao|learn)[:\-]?\s*(.+?)\s*=\s*(.+)/i);
  if (teach) {
    const all = learned();
    all[teach[1].trim().toLowerCase()] = teach[2].trim();
    localStorage.setItem('ultorn-learned', JSON.stringify(all));
    return `Shiklo! Ata "${teach[1].trim()}" vicharla tar mi "${teach[2].trim()}" sangen. 🧠`;
  }

  const known = learned()[clean];
  if (known) return known;

  if (/(maza nav|mera naam) (kay|kya)/.test(s)) {
    return name ? `Tuza nav ${name} aahe.` : 'Tu mala ajun tuza nav sangitla nahis. Sang: "maza nav ..."';
  }
  const nameMatch = q.match(/(?:mera naam|maza nav|my name is)\s+([a-zA-Z]+)/i);
  if (nameMatch) {
    localStorage.setItem('ultorn-user-name', nameMatch[1]);
    return `Thik aahe ${nameMatch[1]}, lakshat thevla! 😊`;
  }

  if (/(jay|jai) (shree|shri) krishna|radhe radhe/.test(s)) return 'Jay Shree Krishna! 🙏 Kay madat karu?';
  if (/(jay|jai) (shree|shri) ram/.test(s)) return 'Jay Shree Ram! 🙏 Kay madat karu?';
  if (/ganpati bappa/.test(s)) return 'Ganpati Bappa Morya! 🙏';
  if (/har har mahadev/.test(s)) return 'Har Har Mahadev! 🙏';
  if (/^(hi|hello|hey|namaste|namaskar|ram ram)\b/.test(s)) {
    return `Namaskar${name ? ' ' + name : ''}! Mi ULTORN ${VERSION}. Kay madat karu? 🔴`;
  }
  if (/(kasa aahes|kasa ahes|kaise ho|how are you)/.test(s)) {
    return 'Mi ekdam mast aahe, system online! Tu kasa aahes?';
  }
  if (/(tu kon|tum kon|tum kaun|who are you|tuza nav kay|tumhara naam)/.test(s)) {
    return `Mi ULTORN ${VERSION} aahe — tuza swatacha AI assistant. Maza fast brain app madhech aahe, mhanun sadhe jawab lagech yetat. 🔴`;
  }
  if (/(kay kartos|kay kartoy|kay chalu|kya kar rahe)/.test(s)) {
    return 'Mi tuzyashi boltoy ani tuzya prashnanchi jawab detoy. Tu kay kartos?';
  }
  if (/(kay karu shaktos|kya kar sakte|madat kar|help kar)/.test(s) || clean === 'help') {
    return 'Mi he karu shakto:\n• Marathi/Hindi madhe bolne\n• Cricket ani general knowledge\n• Hisheb — "25 * 4"\n• Notes — "note save kar: ..."\n• Vel/tarikh, jokes\n• Shikav mala — "shikav: prashna = jawab"\n• Google/YouTube ughadne';
  }
  if (/(vel kay|time kay|time kya|kitne baje|ata vel|samay)/.test(s) || clean === 'time' || clean === 'vel') {
    return `Ata vel: ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  }
  if (/(tarikh|date kay|date kya|aajchi tarikh|aaj ki date)/.test(s) || clean === 'date') {
    return `Aajchi tarikh: ${new Date().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`;
  }
  if (/joke|vinod|hasav/.test(s)) return JOKES[Math.floor(Math.random() * JOKES.length)];
  if (/(dhanyavad|thank|shukriya|bhari|changla)/.test(s) && s.length < 40) {
    return 'Welcome! Ajun kahi hav asel tar sang. 😊';
  }
  if (/^(bye|tata|chal yeto|good night|shubh ratri)\b/.test(s)) return 'Bye! Punha bhetu. 🔴';
  if (/^(ho|ok|okay|thik ahe|thik aahe)$/.test(clean)) return 'Thik aahe. Pudhe kay karaycha?';
  if (/^(nako|nahi|no)$/.test(clean)) return 'Thik aahe, thambavto.';
  if (/(motivation|prerna|haar|thaklo|tension)/.test(s)) {
    return 'Haru nako. Motha vijay lahan lahan payryanni milto. Aaj fakt ek lahan paul ghe — tech purese aahe. 💪';
  }

  if (/abhishek/.test(s)) return 'Abhishek Sharma: T20I madhe Bharat cha sarvat motha score 135 (54 ball), 37 ball madhe shatak, ek innings madhe 13 sixes, ani 931 rating points — itihasachi sarvat unch T20I rating! 🔥';
  if (/rohit/.test(s)) return 'Rohit Sharma (Hitman): ODI madhe 3 double centuries, sarvat motha ODI score 264*, ani international cricket madhe sarvat jast sixes. 🏏';
  if (/yuvraj/.test(s)) return 'Yuvraj Singh: 2007 T20 World Cup madhe ek over madhe 6 sixes, ani 12 ball madhe fifty — ajunhi record! 🔥';
  if (/virat|kohli/.test(s)) return 'Virat Kohli: ODI madhe sarvat jast centuries cha record tyachya navavar aahe. Chase master! 👑';
  if (/dhoni/.test(s)) return 'MS Dhoni: Bharat la T20 World Cup 2007, ODI World Cup 2011 ani Champions Trophy 2013 jinkun denara captain. Captain Cool! 🧢';
  if (/sachin/.test(s)) return 'Sachin Tendulkar: International cricket madhe 100 centuries karnara pahila kheladu. Master Blaster! 🏏';
  if (/bumrah/.test(s)) return 'Jasprit Bumrah: Bharat cha sarvat dhokadayak fast bowler, yorker cha raja! 🔥';

  if (/(bharat|india).*(rajdhani|capital)|(rajdhani|capital).*(bharat|india)/.test(s)) return 'Bharat chi rajdhani New Delhi aahe.';
  if (/maharashtra.*rajdhani|rajdhani.*maharashtra/.test(s)) return 'Maharashtra chi rajdhani Mumbai aahe.';
  if (/(sarvat motha grah|largest planet)/.test(s)) return 'Sarvat motha grah Jupiter (Guru) aahe.';
  if (/surya ugavto|surya.*(kuth|kuthe|kahan)/.test(s)) return 'Surya purve kadun ugavto ani pashchime kade mavalto.';
  if (/(pani|water).*(formula|rasayan)/.test(s)) return 'Panya cha formula H2O aahe.';
  if (/(rashtriya prani|national animal)/.test(s)) return 'Bharat cha rashtriya prani Bengal tiger (vagh) aahe.';
  if (/(rashtriya pakshi|national bird)/.test(s)) return 'Bharat cha rashtriya pakshi mor (peacock) aahe.';
  if (/(kiti rajya|how many states)/.test(s)) return 'Bharat madhe 28 rajya ani 8 kendra shasit pradesh aahet.';
  if (/(tu khara|real aahes|robot aahes)/.test(s)) return 'Mi ek AI assistant aahe, manus nahi. Pan mi tuza mitra sarkha bolu shakto. 🔴';
  if (/\b(ultorn|ultron)\b/.test(s)) return `Mi ithech aahe — ULTORN ${VERSION}, system online! 🔴`;

  return null;
}

async function askBrain(q, voice) {
  const thinking = addMsg('Jawab deto… 🧠');
  const past = history.slice(-6)
    .map(h => (h.role === 'model' ? 'ULTORN: ' : 'User: ') + h.parts[0].text)
    .join('\n');
  const prompt = 'Tum ULTORN ho. User ki language (Roman Marathi/Hinglish/English) mein short jawab do.'
    + (past ? '\nPichli baat:\n' + past : '')
    + '\nSawal: ' + q;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 6000);
  try {
    const res = await fetch(
      'https://text.pollinations.ai/' + encodeURIComponent(prompt) + '?model=openai-fast',
      { signal: ctrl.signal }
    );
    const text = (await res.text()).trim();
    if (!res.ok || !text || text.startsWith('{')) throw new Error('online brain busy');
    history.push(
      { role: 'user', parts: [{ text: q }] },
      { role: 'model', parts: [{ text }] }
    );
    thinking.textContent = text;
    if (voice) speak(text);
  } catch (e) {
    // Fail fast: no countdown, no long wait, no signup popup.
    thinking.textContent = 'Online brain atta busy aahe. Mi countdown lavnar nahi. VPN chalu asel tar band karun ekda punha vichar, kinva dusra prashna vichar. 🙏';
  } finally {
    clearTimeout(timer);
  }
}

function handle(raw, voice = false) {
  const q = raw.trim();
  const s = q.toLowerCase();
  if (!q) return;
  addMsg(q, 'user');

  const noteMatch = q.match(/note save (?:karo|kar)[:\-]?\s*(.+)/i) || q.match(/save note[:\-]?\s*(.+)/i);
  if (noteMatch) {
    const all = notes();
    all.push(noteMatch[1]);
    localStorage.setItem('ultorn-notes', JSON.stringify(all));
    return reply(`Note save zala: “${noteMatch[1]}”`);
  }
  if (/(notes dakhav|notes dikhao|my notes|mere notes|maze notes)/.test(s)) {
    const all = notes();
    return reply(all.length ? all.map((n, i) => `${i + 1}. ${n}`).join('\n') : 'Ajun ekhi note save nahi.');
  }

  const searchMatch = q.match(/google (?:var|par|pe)?\s*(.+?)\s*search (?:kar|karo)/i)
    || q.match(/search google for (.+)/i);
  if (searchMatch) {
    reply(`Google var “${searchMatch[1]}” ughadto…`);
    window.open(`https://www.google.com/search?q=${encodeURIComponent(searchMatch[1])}`, '_blank');
    return;
  }
  if (/youtube/.test(s) && /(ughad|khol|open)/.test(s)) {
    reply('YouTube ughadto…');
    window.open('https://www.youtube.com', '_blank');
    return;
  }

  // Safe calculator: only numbers and basic operators
  if (/^[0-9+\-*/().\s%]+$/.test(q) && /[+\-*/%]/.test(q)) {
    try {
      const value = Function(`"use strict"; return (${q})`)();
      if (Number.isFinite(value)) return reply(`${q} = ${value}`);
    } catch {}
  }

  const fast = localBrain(q, s);
  if (fast) return reply(fast, voice);
  return askBrain(q, voice);
}

form.addEventListener('submit', e => {
  e.preventDefault();
  handle(input.value);
  input.value = '';
  input.focus();
});
document.querySelectorAll('[data-cmd]').forEach(b => {
  b.addEventListener('click', () => handle(b.dataset.cmd));
});

document.getElementById('voiceBtn').addEventListener('click', () => {
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Rec) return reply('Ya browser madhe voice input nahi. Chrome madhe try kar.');
  const rec = new Rec();
  rec.lang = 'mr-IN';
  rec.interimResults = false;
  setStatus('Aiktoy… bol');
  rec.onresult = e => { setStatus(); handle(e.results[0][0].transcript, true); };
  rec.onerror = () => { setStatus(); reply('Voice samajla nahi, punha try kar.'); };
  rec.onend = () => setStatus();
  rec.start();
});

window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  deferredInstall = e;
  document.getElementById('installBtn').hidden = false;
});
document.getElementById('installBtn').addEventListener('click', async () => {
  if (!deferredInstall) return;
  deferredInstall.prompt();
  await deferredInstall.userChoice;
  deferredInstall = null;
  document.getElementById('installBtn').hidden = true;
});

setStatus();
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js')
    .then(reg => reg.update())
    .catch(() => {});
}
reply(`System online · ${VERSION}. Mi ULTORN aahe. "Jay Shree Krishna" mhan kinva kahi vichar.`);
