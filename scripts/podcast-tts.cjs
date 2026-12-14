// Operator tool for Podcast 001. Never imported by the app. Default mode is offline.
//   node scripts/podcast-tts.cjs plan
//   node scripts/podcast-tts.cjs generate --approve-paid
//   node scripts/podcast-tts.cjs assemble [--verified]   (--verified only after listening to the cues)
//   POD_ROOT=<temp copy> node scripts/podcast-tts.cjs assemble --dry   (tones instead of speech, test only)
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');
const repo = path.resolve(__dirname, '..');
const root = path.resolve(process.env.POD_ROOT || path.join(repo, 'staging/podcast001'));
const work = path.join(root, '.work'), release = path.join(root, 'release');
const read = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const sha = x => crypto.createHash('sha256').update(x).digest('hex');
const write = (file, data) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.isBuffer(data) ? data : JSON.stringify(data, null, 2) + '\n');
};
const episode = read(path.join(root, 'source/EPISODE_AUTHORING.json'));
const segments = read(path.join(root, 'source/TTS_SEGMENTS.json'));
const words = read(path.join(root, 'source/VOCABULARY_AUTHORING.json'));
const [mode = 'plan', ...flags] = process.argv.slice(2);
// ElevenLabs is the default; TTS_PROVIDER=gemini keeps the original plan.
const PROVIDER = process.env.TTS_PROVIDER || 'elevenlabs';
const MODEL = PROVIDER === 'gemini' ? 'gemini-3.8-flash-tts' : 'eleven_v3';
const VOICES = { anna: 'XrExE9yKIg1WjnnlVkGX', lukas: 'JBFqnCBsd6RMkjVDRZzb' }; // Matilda, George (approved for Week 1)
// Voice directions become v3 audio tags: performed, not spoken. Calm directions need none.
const TAGS = { cheerful: '[cheerfully]', curious: '[curious]', surprised: '[surprised]', 'mildly annoyed': '[annoyed]',
  amused: '[amused]', 'amused, light natural chuckle before speech': '[chuckles]', grateful: '[happy]', pleased: '[happy]',
  reassuring: '[warmly]', warm: '[warmly]', thinking: '[thoughtfully]' };
const RATE = 24000, MEDIA = 'media/podcasts/' + episode.id + '/v1';
// Words already published in another feed keep their IDs.
const REUSE = { 'a1-cafe': 'cafe-001-w08', 'a1-kaffee': 'cafe-001-w01', 'a1-tee': 'cafe-001-w02', 'a1-kuchen': 'cafe-001-w04' };

// One request per sentence: exact cue timestamps without a speech aligner.
const payload = s => PROVIDER === 'gemini' ? geminiPayload(s) : {
  voice: VOICES[s.speakerId], text: (TAGS[s.direction] ? TAGS[s.direction] + ' ' : '') + s.de, model_id: MODEL, language_code: 'de',
};
const geminiPayload = s => ({
  model: MODEL,
  input: [{ type: 'user_input', content: [{ type: 'text', text: s.de,
    annotations: [{ type: 'speech_metadata', style: 'Standard German (de-DE), natural conversation, clear for A1 learners; ' + s.direction }] }] }],
  response_format: { type: 'audio', mime_type: 'audio/l16', sample_rate: RATE },
  generation_config: { speech_config: [{ voice: s.voice }] },
});
const pcmFile = s => path.join(work, sha(JSON.stringify(payload(s))) + '.pcm');

async function generate() {
  assert(flags.includes('--approve-paid'), 'Explicit paid approval required (--approve-paid)');
  const env = require('node:util').parseEnv(fs.readFileSync(path.join(repo, 'staging/week01/.env.tts'), 'utf8'));
  const keyName = PROVIDER === 'gemini' ? 'GEMINI_API_KEY' : 'ELEVENLABS_API_KEY';
  assert(env[keyName], 'Missing ' + keyName);
  fs.mkdirSync(work, { recursive: true });
  for (const s of segments) {
    const file = pcmFile(s), flag = file + '.request';
    if (fs.existsSync(file)) continue;
    assert(!fs.existsSync(flag), 'Uncertain previous request. Check provider history before removing ' + flag);
    fs.writeFileSync(flag, s.id);
    const { voice, ...body } = payload(s);
    const r = await fetch(PROVIDER === 'gemini' ? 'https://generativelanguage.googleapis.com/v1beta/interactions'
      : 'https://api.elevenlabs.io/v1/text-to-speech/' + voice + '?output_format=pcm_24000', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(90000),
      headers: { 'Content-Type': 'application/json', [PROVIDER === 'gemini' ? 'x-goog-api-key' : 'xi-api-key']: env[keyName] },
      body: JSON.stringify(PROVIDER === 'gemini' ? payload(s) : body),
    });
    if (!r.ok) {
      fs.unlinkSync(flag); // A refused request is not billed. Stop; rerun resumes from cache.
      throw Error(s.id + ': HTTP ' + r.status + ' ' + (await r.text()).slice(0, 300));
    }
    let bytes, usage;
    if (PROVIDER === 'gemini') {
      const result = await r.json();
      const audio = result.steps?.flatMap(x => x.content ?? []).find(v => v.type === 'audio' && v.data) ?? result.output_audio;
      assert(audio?.data && /^audio\/l16/i.test(audio.mime_type), 'No PCM returned for ' + s.id);
      bytes = Buffer.from(audio.data, 'base64'); usage = result.usage;
    } else {
      bytes = Buffer.from(await r.arrayBuffer()); usage = { characters: Number(r.headers.get('character-cost')) };
    }
    assert(bytes.length > 2400 && bytes.length % 2 === 0, 'No usable PCM for ' + s.id);
    write(file, bytes);
    fs.unlinkSync(flag);
    fs.appendFileSync(path.join(work, 'usage.jsonl'), JSON.stringify({ id: s.id, provider: PROVIDER, at: new Date().toISOString(), usage }) + '\n');
    console.log(s.id);
    await new Promise(done => setTimeout(done, PROVIDER === 'gemini' ? 7000 : 800));
  }
}

// Drop leading and trailing silence (keeping 40 ms) so cues start with the speech.
function trim(buf) {
  const n = buf.length >> 1, pad = RATE * 0.04;
  let a = 0, b = n - 1;
  while (a < n && Math.abs(buf.readInt16LE(a * 2)) < 300) a++;
  while (b > a && Math.abs(buf.readInt16LE(b * 2)) < 300) b--;
  assert(b - a > RATE * 0.15, 'Silent or truncated clip');
  return buf.subarray(Math.max(0, a - pad) * 2, Math.min(n, b + 1 + pad) * 2);
}
function tone(s) {
  const buf = Buffer.alloc(Math.round(RATE * (0.3 + s.de.length / 15)) * 2);
  for (let i = 0; i < buf.length / 2; i++) buf.writeInt16LE(Math.round(6000 * Math.sin(i / 9)), i * 2);
  return buf;
}

function assemble() {
  const dry = flags.includes('--dry');
  assert(!dry || !root.startsWith(path.join(repo, 'staging')), 'Dry run needs POD_ROOT outside staging');
  const parts = [], cues = [];
  let samples = 0;
  segments.forEach((s, i) => {
    if (i) {
      const gap = Math.round(RATE * (segments[i - 1].speakerId === s.speakerId ? 0.4 : 0.6));
      parts.push(Buffer.alloc(gap * 2)); samples += gap;
    }
    if (!dry) assert(fs.existsSync(pcmFile(s)), 'Missing audio for ' + s.id);
    const clip = dry ? tone(s) : trim(fs.readFileSync(pcmFile(s)));
    cues.push({ id: s.id, speaker: s.speaker, speakerId: s.speakerId, de: s.de, en: s.en, ar: s.ar,
      start: +(samples / RATE).toFixed(3), end: +((samples + clip.length / 2) / RATE).toFixed(3) });
    parts.push(clip); samples += clip.length / 2;
  });
  const audio = MEDIA + '/episode.mp3', file = path.join(release, audio);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 's16le', '-ar', String(RATE), '-ac', '1', '-i', 'pipe:0',
    '-c:a', 'libmp3lame', '-b:a', '80k', file], { input: Buffer.concat(parts) });
  const duration = +Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], { encoding: 'utf8' })).toFixed(3);
  assert(cues.at(-1).end <= duration, 'Cues exceed measured duration');
  const cover = MEDIA + '/cover.jpg';
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(repo, 'staging/speak/cafe-001/v1/media/speak/cafe/cafe-001/v1/cover.png'),
    '-vf', 'scale=1200:-2', '-q:v', '4', path.join(release, cover)]);

  const publishedAt = new Date().toISOString();
  const categories = [{ id: episode.category, title: { en: 'Everyday Life', ar: 'الحياة اليومية' } }];
  const feed = stream => ({ schema: 1, stream, version: 1, categories, pages: 1 });
  const libs = path.join(release, 'libraries');
  write(path.join(libs, 'vocabulary/v1/1.json'), words.map(w => ({ ...w, id: REUSE[w.id] || w.id, status: 'published', publishedAt })));
  write(path.join(libs, 'vocabulary/latest.json'), feed('vocabulary'));
  write(path.join(libs, 'podcasts/v1/1.json'), [{ ...episode, wordIds: episode.wordIds.map(id => REUSE[id] || id),
    status: 'published', publishedAt, cover, audio, durationSeconds: duration, cues, timingsVerified: flags.includes('--verified') }]);
  write(path.join(libs, 'podcasts/latest.json'), feed('podcasts'));
  execFileSync(process.execPath, [path.join(__dirname, 'validate-libraries.cjs'), release], { stdio: 'inherit' });
  console.log('Duration', duration, 's, cues', cues.length);
}

(async () => {
  assert.equal(segments.map(s => s.de).join(' '),
    episode.transcript.de.split('\n').map(l => l.replace(/^\w+: /, '')).join(' '), 'Segments differ from transcript');
  if (mode === 'generate') return generate();
  if (mode === 'assemble') return assemble();
  const chars = segments.reduce((n, s) => n + s.de.length, 0);
  console.log({ model: MODEL, requests: segments.length, cached: segments.filter(s => fs.existsSync(pcmFile(s))).length,
    characters: chars, estimatedSeconds: Math.round(chars / 15 + segments.length * 0.5) });
})().catch(e => { console.error(e.message); process.exitCode = 1; });
