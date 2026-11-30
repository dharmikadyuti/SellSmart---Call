// Static file server + optional cloud text-to-speech proxy (keeps the API key off the browser).
const http = require('http'), fs = require('fs'), path = require('path');
const KEY = process.env.GOOGLE_TTS_KEY;
const PUB = path.join(__dirname, 'public');
const LANGS = ['te-IN', 'hi-IN', 'mr-IN'];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };

http.createServer(async (req, res) => {
  if (req.method === 'POST' && req.url === '/tts') {
    try {
      if (!KEY) throw new Error('GOOGLE_TTS_KEY not set');
      let body = '';
      for await (const c of req) body += c;
      const { text, lang } = JSON.parse(body);
      if (!LANGS.includes(lang) || typeof text !== 'string' || !text || text.length > 500) throw new Error('bad request');
      const r = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize?key=' + KEY, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: { text }, voice: { languageCode: lang }, audioConfig: { audioEncoding: 'MP3', speakingRate: 0.9 } }),
      });
      const j = await r.json();
      if (!j.audioContent) throw new Error(JSON.stringify(j).slice(0, 300));
      res.writeHead(200, { 'Content-Type': 'audio/mpeg' });
      return res.end(Buffer.from(j.audioContent, 'base64'));
    } catch (e) {
      console.error('tts:', e.message);
      res.writeHead(503);
      return res.end();
    }
  }
  const f = path.join(PUB, req.url === '/' ? 'index.html' : decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(PUB)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
    res.end(data);
  });
}).listen(3000, () => console.log('http://localhost:3000' + (KEY ? ' (cloud voice on)' : ' (browser voices only)')));
