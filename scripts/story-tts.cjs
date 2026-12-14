// Operator tool: narrates story chapters with ElevenLabs, one request and one MP3 per chapter, with timestamps.
// Usage: node scripts/story-tts.cjs plan | generate 1 [2 3 4] --approve-paid | assemble 1 [2 3 4]
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');

const repo = path.resolve(__dirname, '..');
const root = path.join(repo, 'staging/story001');
const work = path.join(root, '.work');
const VOICE = 'JBFqnCBsd6RMkjVDRZzb'; // George: warm storyteller
const SETTINGS = { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true, speed: 0.9 };
const story = JSON.parse(fs.readFileSync(path.join(root, 'story.json'), 'utf8'));
const textOf = c => [c.title + '.', ...c.paragraphs.map(p => p.de)].join('\n\n');
const rawOf = (c, i) => path.join(work, 'chapter-' + (i + 1) + '-' +
  crypto.createHash('sha256').update(JSON.stringify([VOICE, SETTINGS, textOf(c)])).digest('hex').slice(0, 12) + '.json');
// A speech tag (", fragt Lukas." / "she asks.") stays with its quote, and "Mr." does not end a sentence.
const sentences = value => (value.replace(/Mr\./g, 'Mr\u0000').match(/[^.!?؟]+[.!?؟]+[“”»"]*\s*|[^.!?؟]+$/g) || [])
  .reduce((out, s) => (out.length && /^(,|(Lukas|she|he) (asks|cries|says))/.test(s) ? out.push(out.pop() + s) : out.push(s), out), [])
  .map(s => s.replace(/\u0000/g, '.').trim()).filter(Boolean);

async function generate(c, i) {
  if (fs.existsSync(rawOf(c, i))) return console.log('chapter', i + 1, 'already generated (no new credits)');
  const env = require('node:util').parseEnv(fs.readFileSync(path.join(repo, 'staging/week01/.env.tts'), 'utf8'));
  if (!env.ELEVENLABS_API_KEY) throw Error('ELEVENLABS_API_KEY missing');
  const res = await fetch('https://api.elevenlabs.io/v1/text-to-speech/' + VOICE + '/with-timestamps?output_format=mp3_44100_128', {
    method: 'POST', signal: AbortSignal.timeout(300000),
    headers: { 'xi-api-key': env.ELEVENLABS_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ text: textOf(c), model_id: 'eleven_multilingual_v2', voice_settings: SETTINGS }),
  });
  if (!res.ok) throw Error('ElevenLabs ' + res.status + ' ' + (await res.text()).slice(0, 300));
  fs.mkdirSync(work, { recursive: true });
  fs.writeFileSync(rawOf(c, i), await res.text());
  console.log('chapter', i + 1, 'generated, characters', textOf(c).length, 'credits charged', res.headers.get('character-cost') ?? 'unknown');
}

function assemble(c, i) {
  const data = JSON.parse(fs.readFileSync(rawOf(c, i), 'utf8'));
  const { characters, character_start_times_seconds: from, character_end_times_seconds: to } = data.alignment;
  const spoken = characters.join('');
  const source = path.join(work, 'chapter-' + (i + 1) + '.source.mp3');
  const out = path.join(root, 'media', 'chapter-' + (i + 1) + '.mp3');
  fs.writeFileSync(source, Buffer.from(data.audio_base64, 'base64'));
  // Loudness only: it does not move timestamps.
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', source, '-af', 'highpass=f=60,loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '44100', '-ac', '1', '-b:a', '128k', out]);
  const duration = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out]));
  const cues = [];
  let cursor = 0;
  for (const p of c.paragraphs) {
    const de = sentences(p.de), en = sentences(p.en), ar = sentences(p.ar);
    const split = de.length === en.length && de.length === ar.length;
    for (const [n, line] of (split ? de : [p.de]).entries()) {
      const at = spoken.indexOf(line, cursor);
      if (at < 0) throw Error('Sentence not found in alignment: ' + line);
      cursor = at + line.length;
      const start = Math.max(from[at], cues.at(-1)?.end ?? 0), end = Math.min(to[cursor - 1], duration);
      cues.push({ id: 'k' + (i + 1) + '-' + (cues.length + 1), de: line, en: split ? en[n] : p.en, ar: split ? ar[n] : p.ar,
        start: Math.round(start * 1000) / 1000, end: Math.round(end * 1000) / 1000 });
    }
  }
  const recording = { audio: 'media/stories/story-001/v1/chapter-' + (i + 1) + '.mp3', durationSeconds: Math.floor(duration * 1000) / 1000, cues };
  fs.writeFileSync(path.join(work, 'recording-' + (i + 1) + '.json'), JSON.stringify(recording, null, 2));
  console.log('chapter', i + 1, 'seconds', recording.durationSeconds, 'sentences', cues.length, 'last end', cues.at(-1).end);
}

(async () => {
  const [mode, ...args] = process.argv.slice(2);
  const picked = args.filter(a => /^[1-4]$/.test(a)).map(a => a - 1);
  if (mode === 'plan') return story.chapters.forEach((c, i) => console.log('chapter', i + 1, 'characters', textOf(c).length));
  if (mode === 'generate' && args.includes('--approve-paid') && picked.length) {
    for (const i of picked) await generate(story.chapters[i], i);
    return;
  }
  if (mode === 'assemble' && picked.length) return picked.forEach(i => assemble(story.chapters[i], i));
  throw Error('See usage at the top of this file');
})().catch(e => { console.error(e.message); process.exit(1); });
