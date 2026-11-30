'use strict';
// SellSmart Call: voice-only mandi assistant prototype.
// Uses the browser's speech recognition + synthesis. No keys, no backend.

const RATE = 1.5;          // transport rupees per quintal per km
const CONF = 0.6;          // minimum recognition confidence
const SILENCE_MS = 6000;   // silence timeout
const MAX_FAILS = 2;       // retries before spoken choices

const MANDIS = {
  Sinnar:    { price: 1500, km: 20,  hist: [1400, 1420, 1440, 1460, 1470, 1490, 1500] },
  Nashik:    { price: 1800, km: 40,  hist: [1700, 1720, 1740, 1760, 1780, 1790, 1800] },
  Lasalgaon: { price: 2000, km: 100, hist: [1850, 1870, 1900, 1920, 1950, 1980, 2000] },
};
const LANGS = { te: 'te-IN', hi: 'hi-IN', mr: 'mr-IN' };
const LANG_WORDS = {
  te: ['telugu', 'తెలుగు', 'तेलुगु', 'तेलुगू'],
  hi: ['hindi', 'हिंदी', 'हिन्दी', 'హింది'],
  mr: ['marathi', 'मराठी', 'మరాఠీ'],
};
const ONION = ['onion', 'onions', 'ullipaya', 'ullipayalu', 'kanda', 'pyaaz', 'pyaz', 'pyaj', 'ఉల్లిపాయలు', 'ఉల్లి', 'प्याज', 'प्याज़', 'कांदा', 'कांदे'];
const OTHER_CROPS = ['tomato', 'tamata', 'chilli', 'mirchi', 'mirapakayalu', 'cotton', 'paddy', 'టమాటా', 'మిరపకాయలు', 'टमाटर', 'मिर्च', 'कापूस'];
const CROP_NAME = { te: 'ఉల్లిపాయలు', hi: 'प्याज़', mr: 'कांदा' };
const VILLAGE = ['pimpalgaon', 'pimpalgav', 'pimpalgao', 'पिंपळगाव', 'पिंपलगांव', 'పింపల్గావ్'];
const YES = ['yes', 'ok', 'avunu', 'avnu', 'అవును', 'sare', 'సరే', 'haan', 'han', 'हाँ', 'हां', 'हो', 'होय', 'theek', 'ठीक', 'बरोबर'];
const NO = ['no', 'nope', 'kadu', 'కాదు', 'ledu', 'ledhu', 'laedu', 'లేదు', 'లేదండి', 'లేవు', 'vaddu', 'వద్దు', 'chalu', 'చాలు', 'nothing',
  'nahi', 'nahin', 'नहीं', 'नही', 'नाही', 'नको', 'बस', 'नको', 'nako', 'enough', 'done'];
const OFFTOPIC = /weather|rain|news|loan|వాన|వాతావరణం|मौसम|बारिश|पाऊस|हवामान/i;
const WORDNUM = { padi: 10, das: 10, ten: 10, iravai: 20, bees: 20, twenty: 20, tees: 30, thirty: 30, yabhai: 50, pachas: 50, fifty: 50, hundred: 100, 'పది': 10, 'ఇరవై': 20, 'ముప్పై': 30, 'నలభై': 40, 'యాభై': 50, 'వంద': 100, 'दस': 10, 'बीस': 20, 'तीस': 30, 'चालीस': 40, 'पचास': 50, 'सौ': 100, 'दहा': 10, 'वीस': 20, 'चाळीस': 40, 'पन्नास': 50, 'शंभर': 100 };
const REPEAT = ['repeat', 'again', 'malli', 'మళ్ళీ', 'दोबारा', 'फिर', 'पुन्हा', 'परत'];
const SELLWAIT = ['ammeyala', 'aagala', 'ఆగాలా', 'అమ్మాలా', 'ruk', 'रुकूँ', 'रुकू', 'bechun', 'बेचूँ', 'थांबू', 'विकू', 'wait', 'sell'];

const STR = {
  te: {
    lang: "తెలుగు కోసం 'తెలుగు' అనండి.",
    crop: 'ఏ పంట, ఎన్ని క్వింటాళ్లు ఉన్నాయి?',
    conf: (c, q) => `${q} క్వింటాళ్ల ${c}, సరేనా?`,
    vil: 'మీ ఊరి పేరు ఏమిటి?',
    res: (b, d, e, t, g) => `${b} లో క్వింటాల్‌కి ₹${d} ఎక్కువ. ${e} రూపాయలు అదనం. రవాణా ₹${t} ఎక్కువ, కాబట్టి మీకు ₹${g} లాభం.`,
    near: 'దగ్గరి మార్కెట్‌లోనే అమ్మడం మంచిది, తేడా తక్కువ.',
    alert: 'ధర ఎంత అయితే చెప్పాలి?',
    set: (p) => `సరే, ధర ₹${p} అయినప్పుడు కాల్ చేస్తాను.`,
    hit: (m, p) => `${m} లో ధర ₹${p} కి చేరింది.`,
    wait: 'ధరలు సగటు కంటే ఎక్కువ. రెండు రోజులు ఆగండి.',
    sell: 'ఈ రోజే అమ్మండి.',
    more: 'ఇంకేమైనా కావాలా?',
    bye: 'ధన్యవాదాలు.',
    noise: 'శబ్దం స్పష్టంగా లేదు. ఫోన్ చెవి దగ్గర పెట్టి, మెల్లగా చెప్పండి.',
    silence: 'మళ్ళీ కాల్ చేస్తాను.',
    off: 'నేను మండి ధరల గురించే చెప్పగలను.',
    novil: 'ఈ ఊరు ఇంకా లేదు. పింపల్‌గావ్ చెప్పండి.',
    nocrop: 'ఆ పంట ధరలు ఇంకా లేవు. ఉల్లిపాయలు మాత్రమే.',
    choose: 'ఉల్లిపాయలు, టమాటా, లేదా మిరపకాయలు?',
  },
  hi: {
    lang: "हिंदी के लिए 'हिंदी' बोलिए।",
    crop: 'कौन सी फसल है और कितने क्विंटल?',
    conf: (c, q) => `${q} क्विंटल ${c}, ठीक है?`,
    vil: 'आपके गाँव का नाम क्या है?',
    res: (b, d, e, t, g) => `${b} में प्रति क्विंटल ₹${d} ज़्यादा। ${e} रुपये अतिरिक्त। परिवहन ₹${t} ज़्यादा, फिर भी आपको ₹${g} का फायदा।`,
    near: 'पास की मंडी में बेचना ठीक है, फर्क कम है।',
    alert: 'कितना भाव होने पर बताऊँ?',
    set: (p) => `ठीक है, भाव ₹${p} होने पर कॉल करूँगा।`,
    hit: (m, p) => `${m} में भाव ₹${p} पर पहुँच गया।`,
    wait: 'भाव औसत से ऊपर है। दो दिन रुकिए।',
    sell: 'आज ही बेच दीजिए।',
    more: 'और कुछ चाहिए?',
    bye: 'धन्यवाद।',
    noise: 'आवाज़ साफ़ नहीं है। फ़ोन कान के पास रखकर धीरे बोलिए।',
    silence: 'मैं दोबारा कॉल करूँगा।',
    off: 'मैं सिर्फ़ मंडी भाव बता सकता हूँ।',
    novil: 'यह गाँव अभी उपलब्ध नहीं है। पिंपलगाँव बोलिए।',
    nocrop: 'इस फसल के भाव अभी नहीं हैं। सिर्फ़ प्याज़।',
    choose: 'प्याज़, टमाटर या मिर्च?',
  },
  mr: {
    lang: "मराठीसाठी 'मराठी' म्हणा.",
    crop: 'कोणते पीक आणि किती क्विंटल?',
    conf: (c, q) => `${q} क्विंटल ${c}, बरोबर?`,
    vil: 'तुमच्या गावाचे नाव काय?',
    res: (b, d, e, t, g) => `${b} मध्ये प्रति क्विंटल ₹${d} जास्त. ${e} रुपये अतिरिक्त. वाहतूक ₹${t} जास्त, तरीही तुम्हाला ₹${g} फायदा.`,
    near: 'जवळच्या बाजारात विकणे योग्य, फरक कमी आहे.',
    alert: 'किती भाव झाल्यावर सांगू?',
    set: (p) => `ठीक आहे, भाव ₹${p} झाल्यावर कॉल करेन.`,
    hit: (m, p) => `${m} मध्ये भाव ₹${p} वर पोहोचला.`,
    wait: 'भाव सरासरीपेक्षा जास्त आहे. दोन दिवस थांबा.',
    sell: 'आजच विका.',
    more: 'आणखी काही हवे आहे का?',
    bye: 'धन्यवाद.',
    noise: 'आवाज स्पष्ट नाही. फोन कानाजवळ धरून हळू बोला.',
    silence: 'मी पुन्हा कॉल करतो.',
    off: 'मी फक्त बाजारभाव सांगू शकतो.',
    novil: 'हे गाव अजून उपलब्ध नाही. पिंपळगाव म्हणा.',
    nocrop: 'या पिकाचे भाव अजून नाहीत. फक्त कांदा.',
    choose: 'कांदा, टोमॅटो की मिरची?',
  },
};

// ---------- state and UI helpers ----------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const S = { lang: 'te', alive: false, gen: 0, alertPrice: null, lastBest: 'Lasalgaon' };
const HANG = Symbol('hangup'); // thrown inside a call flow once the caller hangs up, so nothing more is said or heard
const $ = (id) => document.getElementById(id);
const T = (key, ...args) => {
  const v = STR[S.lang][key];
  return typeof v === 'function' ? v(...args) : v;
};

function show(id) {
  ['start', 'calling', 'incoming', 'call', 'callback'].forEach((s) => { $(s).hidden = s !== id; });
}
function setState(state) {
  $('orb').className = 'orb ' + state;
  $('status').textContent = { listening: 'Listening...', speaking: 'Speaking...', idle: '' }[state] || '';
}
function caption(who, text) {
  const p = document.createElement('p');
  p.className = who;
  p.textContent = text;
  $('captions').appendChild(p);
  $('captions').scrollTop = 1e6;
  return p;
}
function debug(info) {
  $('dbg').textContent = JSON.stringify({ lang: S.lang, ...info }, null, 1);
}

// ---------- amounts spoken as words in the caller's language ----------
const mk = (x) => x.split(',');
const teU = mk('సున్నా,ఒకటి,రెండు,మూడు,నాలుగు,ఐదు,ఆరు,ఏడు,ఎనిమిది,తొమ్మిది');
const teTeen = mk('పది,పదకొండు,పన్నెండు,పదమూడు,పద్నాలుగు,పదిహేను,పదహారు,పదిహేడు,పద్దెనిమిది,పంతొమ్మిది');
const teTens = mk('ఇరవై,ముప్పై,నలభై,యాభై,అరవై,డెబ్బై,ఎనభై,తొంభై');
const teW = Array.from({ length: 100 }, (_, i) => (i < 10 ? teU[i] : i < 20 ? teTeen[i - 10] : teTens[Math.floor(i / 10) - 2] + (i % 10 ? ' ' + teU[i % 10] : '')));
const hiW = mk('शून्य,एक,दो,तीन,चार,पाँच,छह,सात,आठ,नौ,दस,ग्यारह,बारह,तेरह,चौदह,पंद्रह,सोलह,सत्रह,अठारह,उन्नीस,बीस,इक्कीस,बाईस,तेईस,चौबीस,पच्चीस,छब्बीस,सत्ताईस,अट्ठाईस,उनतीस,तीस,इकतीस,बत्तीस,तैंतीस,चौंतीस,पैंतीस,छत्तीस,सैंतीस,अड़तीस,उनतालीस,चालीस,इकतालीस,बयालीस,तैंतालीस,चवालीस,पैंतालीस,छियालीस,सैंतालीस,अड़तालीस,उनचास,पचास,इक्यावन,बावन,तिरपन,चौवन,पचपन,छप्पन,सत्तावन,अट्ठावन,उनसठ,साठ,इकसठ,बासठ,तिरसठ,चौंसठ,पैंसठ,छियासठ,सड़सठ,अड़सठ,उनहत्तर,सत्तर,इकहत्तर,बहत्तर,तिहत्तर,चौहत्तर,पचहत्तर,छिहत्तर,सतहत्तर,अठहत्तर,उन्यासी,अस्सी,इक्यासी,बयासी,तिरासी,चौरासी,पचासी,छियासी,सत्तासी,अट्ठासी,नवासी,नब्बे,इक्यानवे,बानवे,तिरानवे,चौरानवे,पंचानवे,छियानवे,सत्तानवे,अट्ठानवे,निन्यानवे');
const mrW = mk('शून्य,एक,दोन,तीन,चार,पाच,सहा,सात,आठ,नऊ,दहा,अकरा,बारा,तेरा,चौदा,पंधरा,सोळा,सतरा,अठरा,एकोणीस,वीस,एकवीस,बावीस,तेवीस,चोवीस,पंचवीस,सव्वीस,सत्तावीस,अठ्ठावीस,एकोणतीस,तीस,एकतीस,बत्तीस,तेहतीस,चौतीस,पस्तीस,छत्तीस,सदतीस,अडतीस,एकोणचाळीस,चाळीस,एक्केचाळीस,बेचाळीस,त्रेचाळीस,चव्वेचाळीस,पंचेचाळीस,सेहेचाळीस,सत्तेचाळीस,अठ्ठेचाळीस,एकोणपन्नास,पन्नास,एकावन्न,बावन्न,त्रेपन्न,चोपन्न,पंचावन्न,छप्पन्न,सत्तावन्न,अठ्ठावन्न,एकोणसाठ,साठ,एकसष्ठ,बासष्ठ,त्रेसष्ठ,चौसष्ठ,पासष्ठ,सहासष्ठ,सदुसष्ठ,अडुसष्ठ,एकोणसत्तर,सत्तर,एकाहत्तर,बाहत्तर,त्र्याहत्तर,चौऱ्याहत्तर,पंच्याहत्तर,शहात्तर,सत्त्याहत्तर,अठ्ठ्याहत्तर,एकोणऐंशी,ऐंशी,एक्क्याऐंशी,ब्याऐंशी,त्र्याऐंशी,चौऱ्याऐंशी,पंच्याऐंशी,शहाऐंशी,सत्त्याऐंशी,अठ्ठ्याऐंशी,एकोणनव्वद,नव्वद,एक्क्याण्णव,ब्याण्णव,त्र्याण्णव,चौऱ्याण्णव,पंच्याण्णव,शहाण्णव,सत्त्याण्णव,अठ्ठ्याण्णव,नव्व्याण्णव');
const NUM = {
  te: { w: teW, h: teW.slice(0, 10).map((x, i) => (i === 1 ? 'వంద' : x + ' వందలు')), lakh: 'లక్షలు', lakh1: 'లక్ష', th: 'వేలు', th1: 'వెయ్యి', rs: 'రూపాయలు' },
  hi: { w: hiW, h: hiW.slice(0, 10).map((x) => x + ' सौ'), lakh: 'लाख', th: 'हज़ार', rs: 'रुपये' },
  mr: { w: mrW, h: ['', 'शंभर', 'दोनशे', 'तीनशे', 'चारशे', 'पाचशे', 'सहाशे', 'सातशे', 'आठशे', 'नऊशे'], lakh: 'लाख', th: 'हजार', rs: 'रुपये' },
};
function numWords(n, L) {
  if (n === 0) return L.w[0];
  const lakh = Math.floor(n / 100000), th = Math.floor(n / 1000) % 100, hu = Math.floor(n / 100) % 10, r = n % 100;
  const p = [];
  if (lakh) p.push(lakh === 1 && L.lakh1 ? L.lakh1 : numWords(lakh, L) + ' ' + L.lakh);
  if (th) p.push(th === 1 && L.th1 ? L.th1 : L.w[th] + ' ' + L.th);
  if (hu) p.push(L.h[hu]);
  if (r) p.push(L.w[r]);
  return p.join(' ');
}
// captions keep digits (₹7,200); speech gets words
function speakable(text) {
  const L = NUM[S.lang];
  return text.replace(/(₹\s?)?(\d[\d,]*)/g, (m, rs, d) => numWords(parseInt(d.replace(/,/g, ''), 10), L) + (rs ? ' ' + L.rs : ''));
}

// ---------- speech in and out ----------
function pickVoice(code) {
  const vs = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
  const norm = (v) => v.lang.replace('_', '-').toLowerCase();
  const c = code.toLowerCase(), p = c.slice(0, 2);
  // exact match, then same language, then Hindi voice for Marathi (same script)
  return vs.find((v) => norm(v) === c) || vs.find((v) => norm(v).startsWith(p)) || (p === 'mr' ? vs.find((v) => norm(v).startsWith('hi')) : undefined);
}
async function cloudAudio(text, code) {
  if (S.cloud === false) return null;
  try {
    const r = await fetch('/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, lang: code }) });
    if (!r.ok) throw new Error(r.status);
    S.cloud = true;
    return new Audio(URL.createObjectURL(await r.blob()));
  } catch (e) { S.cloud = false; return null; } // no server key: fall back to browser voices
}
async function say(text, lang, stream, force) {
  // stream = true: the chat text types out in step with the voice (used in the sample call)
  // force = true: speak even when no call is active (price-alert callback)
  const gen = S.gen;
  const dead = () => !force && (!S.alive || gen !== S.gen);
  if (dead()) throw HANG;
  const code = lang || LANGS[S.lang];
  const el = caption('app', stream ? '' : text);
  setState('speaking');
  const audio = await cloudAudio(speakable(text), code);
  if (dead()) throw HANG; // hung up while the audio was being fetched: never play it
  await new Promise((resolve) => {
    let ticker = null, guard = null, seen = false, pace = 70;
    const t0 = Date.now();
    const upto = (n) => {
      let i = text.indexOf(' ', Math.max(0, n));
      if (i < 0) i = text.length;
      el.textContent = text.slice(0, i);
      $('captions').scrollTop = 1e6;
    };
    const done = () => { clearTimeout(guard); clearInterval(ticker); el.textContent = text; resolve(); };
    S.cancelSay = done; // lets stopVoice() release this promise immediately
    if (stream) ticker = setInterval(() => { if (!seen) upto((Date.now() - t0) / pace); }, 60);
    if (audio) {
      S.audio = audio;
      audio.onloadedmetadata = () => { pace = (audio.duration * 1000) / text.length; };
      audio.onended = done;
      audio.onerror = done;
      audio.play().catch(done);
      return;
    }
    if (!window.speechSynthesis) return stream ? setTimeout(done, text.length * 60) : done();
    const u = new SpeechSynthesisUtterance(speakable(text));
    u.lang = code;
    const voice = pickVoice(u.lang);
    if (voice) u.voice = voice;
    if (!voice && window.speechSynthesis.getVoices().length) {
      if (u.lang === LANGS[S.lang] && !S.warned) {
        S.warned = true;
        caption('app', `⚠ No ${LANG_NAME[S.lang]} voice on this device, so this plays as text only. Try Edge or Android Chrome, or add a Google TTS key (see README).`);
      }
      return setTimeout(done, Math.min(4000, 800 + text.length * 40));
    }
    u.rate = 0.85;
    u.volume = 1;
    S.utt = u; // keep a reference so the browser does not garbage-collect it mid-speech
    guard = setTimeout(done, 20000);
    u.onend = done;
    u.onerror = (e) => {
      if (e.error && !['canceled', 'interrupted'].includes(e.error) && !S.errShown) {
        S.errShown = true;
        caption('app', '⚠ Voice error: ' + e.error + '. Check tab sound and system volume, or use Chrome/Edge.');
      }
      done();
    };
    u.onboundary = (e) => { if (stream) { seen = true; upto(e.charIndex / u.text.length * text.length); } };
    window.speechSynthesis.resume();
    window.speechSynthesis.speak(u);
  });
  if (dead()) throw HANG;
}

async function listen(lang) {
  const gen = S.gen;
  if (!S.alive) throw HANG;
  const r = await listenRaw(lang);
  if (!S.alive || gen !== S.gen) throw HANG;
  return r;
}
function listenRaw(lang) {
  return new Promise((resolve) => {
    if (!SR) return resolve({ text: '', conf: 0, silent: true });
    const rec = new SR();
    rec.lang = lang || LANGS[S.lang];
    rec.interimResults = true;
    let finished = false;
    const finish = (v) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      try { rec.stop(); } catch (e) { /* already stopped */ }
      setState('idle');
      resolve(v);
    };
    const timer = setTimeout(() => finish({ text: '', conf: 0, silent: true }), SILENCE_MS);
    rec.onresult = (e) => {
      clearTimeout(timer);
      const r = e.results[e.results.length - 1];
      if (r.isFinal) {
        const conf = r[0].confidence || 0.9;
        caption('you', r[0].transcript);
        finish({ text: r[0].transcript, conf });
      }
    };
    rec.onerror = () => finish({ text: '', conf: 0, silent: true });
    rec.onend = () => finish({ text: '', conf: 0, silent: true });
    S.rec = rec;
    S.cancelListen = () => finish({ text: '', conf: 0, silent: true });
    rec.start();
    setState('listening');
  });
}

// ---------- parsing what the farmer says ----------
const words = (t) => t.toLowerCase().split(/[\s,.?!।]+/).filter(Boolean);
const hasAny = (t, list) => words(t).some((w) => list.some((x) => w === x || (x.length >= 4 && w.startsWith(x))));

function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return d[a.length][b.length];
}

// Spoken numbers in Telugu / Hindi / Marathi / English, digits or words, and mixes of both:
// "2,200", "రెండు వేల రెండు వందలు", "రెండు వేల రెండొందలు", "दो हज़ार दो सौ", "बाईस सौ", "twenty two hundred"
const nz = (s) => s.normalize('NFC').replace(/\u093C/g, '').toLowerCase();
const NW = {};
const addNW = (list, start = 0, step = 1) => list.forEach((w, i) => { if (!(nz(w) in NW)) NW[nz(w)] = start + i * step; });
addNW(teU); addNW(teTeen, 10); addNW(teTens, 20, 10); addNW(hiW); addNW(mrW);
Object.entries(WORDNUM).forEach(([k, v]) => { if (v !== 100) NW[nz(k)] = v; });
Object.entries({
  'ఒక': 1, 'ఒక్క': 1, 'అయిదు': 5, 'ఇరవయ్యి': 20, 'ముప్ఫై': 30, 'నలబై': 40, 'ఏభై': 50, 'యాభయ్యి': 50, 'ఎనబై': 80, 'తొంభయ్యి': 90,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14,
  fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, forty: 40, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  okati: 1, oka: 1, rendu: 2, moodu: 3, mudu: 3, nalugu: 4, aidu: 5, aaru: 6, edu: 7, enimidi: 8, tommidi: 9,
  muppai: 30, nalabhai: 40, aravai: 60, debbai: 70, enabhai: 80, tombhai: 90,
}).forEach(([k, v]) => { NW[nz(k)] = v; });
// "రెండొందలు" = 200, "దోనశే" style one-word hundreds
const COMB = { 'రెండొంద': 2, 'మూడొంద': 3, 'నాలుగొంద': 4, 'ఐదొంద': 5, 'అయిదొంద': 5, 'ఆరొంద': 6, 'ఏడొంద': 7, 'ఎనిమిదొంద': 8, 'తొమ్మిదొంద': 9,
  'दोनशे': 2, 'तीनशे': 3, 'चारशे': 4, 'पाचशे': 5, 'सहाशे': 6, 'सातशे': 7, 'आठशे': 8, 'नऊशे': 9 };
const isHund = (w) => /^(వంద|నూరు|सौ|सैकड|शंभर|hundred|vanda|nooru)/.test(w);
const isThou = (w) => /^(వేల|వెయ్య|हजार|thousand|vela|velu|veyyi|hazar|hazaar|hajar)/.test(w);
const isLakh = (w) => /^(లక్ష|लाख|lakh|laksha)/.test(w);

function parseNumber(text) {
  const s = nz(text)
    .replace(/[౦-౯]/g, (c) => c.charCodeAt(0) - 0xC66)      // Telugu digits
    .replace(/[०-९]/g, (c) => c.charCodeAt(0) - 0x966)      // Devanagari digits
    .replace(/(\d),(?=\d)/g, '$1')                           // 2,200 and 1,00,000
    .replace(/([\u0C00-\u0C7F])(వేల|వెయ్యి|వందల|వంద)/g, '$1 $2'); // "రెండువేల" -> "రెండు వేల"
  let total = 0, cur = 0, started = false;
  for (const w of s.split(/[\s,.?!।₹]+/)) {
    if (!w) continue;
    const comb = Object.keys(COMB).find((k) => w.startsWith(nz(k)));
    let ok = true;
    if (/^\d+$/.test(w)) cur += parseInt(w, 10);
    else if (isHund(w)) cur = (cur || 1) * 100;
    else if (isThou(w)) { total += (cur || 1) * 1000; cur = 0; }
    else if (isLakh(w)) { total += (cur || 1) * 100000; cur = 0; }
    else if (comb) cur += COMB[comb] * 100;
    else if (w in NW) cur += NW[w];
    else ok = false;
    if (ok) started = true;
    else if (started) break; // only the first run of number words counts
  }
  return started ? total + cur : null;
}

function parseLang(text) {
  const t = text.toLowerCase();
  return Object.keys(LANG_WORDS).find((k) => LANG_WORDS[k].some((w) => t.includes(w)));
}

function parseCrop(text) {
  if (hasAny(text, OTHER_CROPS)) return { bad: 'nocrop' };
  if (!hasAny(text, ONION)) return undefined;
  const qty = parseNumber(text);
  return qty && qty <= 1000 ? { crop: 'onion', qty } : undefined;
}

function parseYesNo(text) {
  if (hasAny(text, NO)) return false;
  if (hasAny(text, YES)) return true;
  return undefined;
}

function parseVillage(text) {
  const near = words(text).some((w) => VILLAGE.some((v) => lev(w, v) <= 2 || (w.length > 5 && v.includes(w))));
  return near ? 'Pimpalgaon' : { bad: 'novil' };
}

// ---------- one question with retries, noise and silence handling ----------
async function turn(step, prompt, parse, lang) {
  let fails = 0;
  let silent = 0;
  let q = prompt;
  while (S.alive) {
    if (fails >= MAX_FAILS * 2) {
      if (!['alert', 'more'].includes(step)) await say(T('silence'));
      return null;
    }
    await say(q, lang);
    if (!S.alive) return null;
    const r = await listen(lang === undefined ? undefined : 'en-IN');
    debug({ step, heard: r.text, confidence: r.conf, fails });
    if (r.silent) {
      if (++silent > 1) { await say(T('silence')); return null; }
      continue;
    }
    if (r.conf < CONF) { fails++; q = T('noise'); continue; }
    if (step !== 'more' && hasAny(r.text, REPEAT)) { q = prompt; continue; }
    if (OFFTOPIC.test(r.text)) { q = T('off') + ' ' + prompt; continue; }
    const v = parse(r.text);
    if (v && v.bad) { await say(T(v.bad)); fails++; q = prompt; continue; }
    if (v !== undefined && v !== null) return v;
    fails++;
    q = fails >= MAX_FAILS && step === 'crop' ? T('choose') : prompt;
  }
  return null;
}

// ---------- the money maths ----------
function compare(qty) {
  const rows = Object.entries(MANDIS).map(([name, m]) => ({
    name, ...m, net: m.price * qty - m.km * RATE * qty,
  }));
  const nearest = rows.reduce((a, b) => (b.km < a.km ? b : a));
  const best = rows.reduce((a, b) => (b.net > a.net ? b : a));
  return {
    best, nearest,
    diff: best.price - nearest.price,
    extra: (best.price - nearest.price) * qty,
    transport: (best.km - nearest.km) * RATE * qty,
    gain: Math.round(best.net - nearest.net),
  };
}

function trendAdvice(mandi) {
  const h = MANDIS[mandi].hist;
  const avg = h.reduce((a, b) => a + b, 0) / h.length;
  return h[h.length - 1] > avg ? T('wait') : T('sell');
}

// ---------- call screen extras: language label, timer, result card ----------
const LANG_NAME = { te: 'తెలుగు', hi: 'हिंदी', mr: 'मराठी' };
let tick = null;
function startTimer() {
  S.warned = false;
  S.errShown = false;
  const t0 = Date.now();
  clearInterval(tick);
  $('timer').textContent = '0:00';
  tick = setInterval(() => {
    const n = Math.floor((Date.now() - t0) / 1000);
    $('timer').textContent = Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
  }, 1000);
}
const rupee = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
function showCard(c, qty) {
  const h = MANDIS[c.best.name].hist;
  const lo = Math.min(...h), hi = Math.max(...h);
  const pts = h.map((v, i) => `${(i * 100 / (h.length - 1)).toFixed(1)},${(30 - (v - lo) * 28 / (hi - lo || 1)).toFixed(1)}`).join(' ');
  const rows = Object.entries(MANDIS).map(([n, m]) => `<tr${n === c.best.name ? ' class="best"' : ''}><td>${n}</td><td>${m.price}</td><td>${m.km}</td><td>${rupee(m.price * qty - m.km * RATE * qty)}</td></tr>`).join('');
  $('card').innerHTML = `<div class="gain">+${rupee(c.gain)}</div><div class="sub">extra on ${qty} quintals at ${c.best.name}, after transport</div><table><tr><th>Mandi</th><th>₹/quintal</th><th>km</th><th>You get</th></tr>${rows}</table><div class="spark"><svg viewBox="0 0 100 32" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="1.5"/></svg><span>Last 7 days, ${c.best.name}</span></div><div id="badge" class="badge" hidden></div>`;
  $('card').hidden = false;
}
function setBadge(p) {
  const el = $('badge');
  if (el) { el.textContent = 'Alert set: ' + rupee(p); el.hidden = false; }
}

// ---------- the call ----------
async function runCall() {
  try { await runCallInner(); } catch (e) { if (e !== HANG) throw e; }
}
async function runCallInner() {
  S.alive = true;
  S.alertPrice = null;
  $('captions').innerHTML = '';
  $('card').hidden = true;
  $('clang').textContent = '';
  startTimer();
  show('call');
  const langPrompts = Object.keys(LANGS).map((k) => ({ k, text: STR[k].lang }));
  let chosen = null;
  for (let tries = 0; tries < 2 && !chosen && S.alive; tries++) {
    for (const p of langPrompts) await say(p.text, LANGS[p.k]);
    const r = await listen('en-IN');
    debug({ step: 'language', heard: r.text, confidence: r.conf });
    chosen = r.silent ? null : parseLang(r.text);
  }
  if (!chosen) { S.lang = 'hi'; await say(T('silence')); return endCall(); }
  S.lang = chosen;
  $('clang').textContent = LANG_NAME[chosen];

  let order = null;
  while (S.alive && !order) {
    const got = await turn('crop', T('crop'), parseCrop);
    if (!got) return endCall();
    const ok = await turn('confirm', T('conf', CROP_NAME[S.lang], got.qty), parseYesNo);
    if (ok === null) return endCall();
    if (ok) order = got;
  }
  if (!S.alive) return;
  const village = await turn('village', T('vil'), parseVillage);
  if (!village) return endCall();

  const c = compare(order.qty);
  S.lastBest = c.best.name;
  S.lastResult = c.gain < 500 ? T('near') : T('res', c.best.name, c.diff, c.extra, c.transport, c.gain);
  if (c.gain >= 500) showCard(c, order.qty);
  await say(S.lastResult);

  const target = await turn('alert', T('alert'), (t) => { const n = parseNumber(t); return n >= 500 && n <= 10000 ? n : undefined; });
  if (target) {
    S.alertPrice = target;
    setBadge(target);
    await say(T('set', target));
  }
  await moreLoop(c.best.name);
  endCall();
}

async function moreLoop(mandi) {
  while (S.alive) {
    const r = await turn('more', T('more'), (t) => {
      if (hasAny(t, NO)) return 'done';
      return hasAny(t, REPEAT) ? 'repeat' : undefined;
    });
    if (!r || r === 'done') { await say(T('bye')); return; }
    await say(S.lastResult);
  }
}

function stopVoice() {
  if (S.audio) { try { S.audio.pause(); S.audio.removeAttribute('src'); S.audio.load(); } catch (e) { /* ignore */ } S.audio = null; }
  try { if (S.rec) S.rec.abort(); } catch (e) { /* ignore */ }
  if (window.speechSynthesis) window.speechSynthesis.cancel();
  if (S.cancelSay) S.cancelSay();
  if (S.cancelListen) S.cancelListen();
}
function endCall() {
  S.alive = false;
  S.gen++; // invalidates every pending say()/listen() of the call that just ended
  clearInterval(tick);
  stopVoice();
  // Chrome sometimes keeps an utterance that was queued a moment ago: cancel again shortly after
  [120, 400].forEach((ms) => setTimeout(() => { if (!S.alive && window.speechSynthesis) window.speechSynthesis.cancel(); }, ms));
  setState('idle');
  show('start');
}

// ---------- sample call: scripted, no mic needed ----------
const YOU = {
  te: { lang: 'తెలుగు', crop: 'నా దగ్గర 20 క్వింటాళ్ల ఉల్లిపాయలు ఉన్నాయి', yes: 'అవును', vil: 'పింపల్గావ్', no: 'లేదు' },
  hi: { lang: 'हिंदी', crop: 'मेरे पास 20 क्विंटल प्याज़ है', yes: 'हाँ', vil: 'पिंपलगाँव', no: 'नहीं' },
  mr: { lang: 'मराठी', crop: 'माझ्याकडे 20 क्विंटल कांदा आहे', yes: 'होय', vil: 'पिंपळगाव', no: 'नाही' },
};
async function runSample(lang) {
  try { await runSampleInner(lang); } catch (e) { if (e !== HANG) throw e; }
}
async function runSampleInner(lang) {
  lang = lang || 'hi';
  S.alive = true;
  const gen = S.gen;
  S.lang = lang;
  $('captions').innerHTML = '';
  $('card').hidden = true;
  $('clang').textContent = LANG_NAME[lang];
  startTimer();
  show('call');
  const vs = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
  if (vs.length && !vs.some((v) => v.lang.replace('_', '-').startsWith(lang))) {
    caption('app', `No ${LANG_NAME[lang]} voice on this device, so this plays as text only. Try Hindi, or install the language's speech pack.`);
  }
  const y = YOU[lang];
  const c = compare(20);
  S.lastBest = c.best.name;
  const steps = [
    ...Object.keys(LANGS).map((k) => ['app', STR[k].lang, LANGS[k]]),
    ['you', y.lang], ['app', T('crop')], ['you', y.crop],
    ['app', T('conf', CROP_NAME[lang], 20)], ['you', y.yes], ['app', T('vil')], ['you', y.vil],
    ['do', () => showCard(c, 20)],
    ['app', T('res', c.best.name, c.diff, c.extra, c.transport, c.gain)],
    ['app', T('alert')], ['you', '2200'],
    ['do', () => setBadge(2200)], ['app', T('set', 2200)],
    ['app', T('more')], ['you', y.no], ['app', T('bye')],
  ];
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  for (const [who, text, l] of steps) {
    if (!S.alive || gen !== S.gen) return;
    if (who === 'app') await say(text, l, true);
    else if (who === 'do') text();
    else {
      setState('listening');
      await wait(700);
      const el = caption('you', '');
      const ws = text.split(' ');
      for (let i = 1; i <= ws.length && S.alive && gen === S.gen; i++) { el.textContent = ws.slice(0, i).join(' '); await wait(Math.max(250, 1000 / ws.length)); }
      setState('idle');
      await wait(500);
    }
  }
  endCall();
}

// ---------- wiring ----------
$('missed').onclick = () => {
  show('calling');
  setTimeout(() => show('incoming'), 3000);
};
$('accept').onclick = runCall;
$('sample').onclick = () => runSample('hi');
document.querySelectorAll('.lnk[data-l]').forEach((el) => { el.onclick = () => runSample(el.dataset.l); });
$('hang').onclick = endCall;
$('sim').onclick = async () => {
  try {
  const price = S.alertPrice || 2200;
  const text = T('hit', S.lastBest, price);
  $('cbtext').textContent = text;
  show('callback');
  await say(text, undefined, false, true);
  } catch (e) { if (e !== HANG) throw e; }
};
$('cbok').onclick = () => { stopVoice(); show(S.alive ? 'call' : 'start'); };
window.addEventListener('pagehide', stopVoice);
window.addEventListener('beforeunload', stopVoice);
document.addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() === 'd') $('debug').hidden = !$('debug').hidden;
});
if (!SR) $('support').textContent = 'Speech recognition is not supported here. Open this page in Chrome or Edge.';
$('vtest').onclick = () => {
  const ss = window.speechSynthesis;
  if (!ss) { $('vinfo').textContent = 'This browser has no speech synthesis. Use Chrome or Edge.'; return; }
  const vs = ss.getVoices();
  const indic = vs.filter((v) => /^(hi|te|mr)/i.test(v.lang)).map((v) => v.name + ' (' + v.lang + ')');
  const hi = pickVoice('hi-IN');
  $('vinfo').textContent = !vs.length ? 'No voices loaded yet. Click again in a few seconds.'
    : (indic.length ? 'Indian-language voices: ' + indic.join(', ') : `No Hindi, Telugu or Marathi voice among ${vs.length} installed voices.`);
  const u = new SpeechSynthesisUtterance(hi ? 'नमस्ते, यह आवाज़ की जाँच है' : 'Voice test. No Hindi voice was found, so this is English.');
  u.lang = hi ? 'hi-IN' : 'en-IN';
  if (hi) u.voice = hi;
  u.onerror = (e) => { $('vinfo').textContent += ' Error: ' + e.error; };
  S.utt = u;
  ss.cancel();
  setTimeout(() => ss.speak(u), 150);
};
