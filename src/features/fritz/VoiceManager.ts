import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { Directory, File, Paths } from 'expo-file-system';
import { AccessibilityInfo, AppState, Platform } from 'react-native';
import { env } from '@/config/env';
import { VOICE_LINES, type VoiceLineId } from './voiceLines';

const effects = {
  week: require('../../../assets/audio/week.wav'),
  fritz: require('../../../assets/audio/fritz.wav'),
  advance: require('../../../assets/audio/advance.wav'),
};
type Effect = { kind: 'effect'; id: keyof typeof effects };

export type AudioRequest = { kind: 'line'; id: VoiceLineId } | { kind: 'content'; path: string };

/** Relative R2 path for a request (under EXPO_PUBLIC_CONTENT_BASE_URL), unencoded. */
export function remotePath(req: AudioRequest): string {
  return req.kind === 'line' ? `audio/fritz/${VOICE_LINES[req.id].file}` : req.path.replace(/^\/+/, '');
}

/** URL-encode each path segment (file names contain spaces, umlauts, ’ and !). */
export function encodePath(rel: string): string {
  return rel.split('/').map(encodeURIComponent).join('/');
}

/**
 * Local cache location. Voice lines use their ASCII id (`audio/fritz/correct1.wav`)
 * so file names with punctuation never reach the file system.
 */
export function localPath(req: AudioRequest): string {
  if (req.kind === 'content') return remotePath(req);
  const ext = VOICE_LINES[req.id].file.split('.').pop() ?? 'wav';
  return `audio/fritz/${req.id}.${ext}`;
}

/**
 * One audio channel for Fritz and lesson audio:
 * - a single player, so two sounds never overlap (a new request stops the old one);
 * - each file is downloaded once, on first use, into the document directory and
 *   played from there afterwards (offline after the first play, no bulk downloads);
 * - concurrent requests for the same file share one download;
 * - a missing file, no network or no content URL means silence, never an error.
 */
class VoiceManagerImpl {
  private player: AudioPlayer | null = null;
  private stopMedia?: () => void;

  private foreground = true;
  private focused = true;
  private adVisible = false;
  private token = 0;
  private owner?: symbol;
  private downloads = new Map<string, Promise<string | null>>();
  private mode?: Promise<void>;
  // Story and podcast playback may continue with the screen off; nothing else may.
  private background = false;
  private modeChain: Promise<unknown> = Promise.resolve();

  get available() { return this.foreground && this.focused && !this.adVisible; }
  get generation() { return this.token; }

  // Installed once by RootLayout. Returning focus only unlocks future explicit requests.
  attach() {
    this.foreground = AppState.currentState === 'active' || AppState.currentState == null;
    this.focused = true;
    const listeners = [AppState.addEventListener('change', state => {
      this.foreground = state === 'active';
      if (!this.foreground && !this.background) this.stop();
    })];
    if (Platform.OS === 'android') {
      listeners.push(AppState.addEventListener('blur', () => { this.focused = false; if (!this.background) this.stop(); }));
      listeners.push(AppState.addEventListener('focus', () => { this.focused = true; }));
    }
    void this.configure().catch(() => {});
    return () => {
      listeners.forEach(listener => listener.remove());
      this.foreground = false;
      this.release();
    };
  }

  // The fullscreen presenter must acquire this guard before show() and release in finally.
  setFullscreenAd(visible: boolean) {
    this.adVisible = visible;
    if (visible) this.stop();
  }

  private listeners = new Set<()=>void>();
  recording=false;
  get mediaActive(){return !!this.stopMedia||!!this.player?.playing}
  observeRecording=(fn:()=>void)=>{this.listeners.add(fn);return ()=>{this.listeners.delete(fn)}};
  private record(value:boolean){if(this.recording!==value){this.recording=value;this.listeners.forEach(fn=>fn())}}
  claimMedia(stop: () => void, recording=false, background=false) {
    if (!this.available) return false;
    if (this.stopMedia !== stop) this.stop();
    this.stopMedia = stop; this.record(recording);
    if (background && !recording && !this.background) { this.background = true; this.setMode(true); }
    return true;
  }

  /** Waits briefly for window focus to return (Android blurs while an Alert is closing). */
  whenAvailable(timeout = 1500) {
    if (this.available) return Promise.resolve(true);
    return new Promise<boolean>(resolve => {
      const started = Date.now();
      const timer = setInterval(() => {
        if (this.available || Date.now() - started > timeout) { clearInterval(timer); resolve(this.available); }
      }, 50);
    });
  }

  /** Resolves once the audio session matches the current owner (background or not). */
  settled() { return this.modeChain; }
  private setMode(background: boolean) {
    this.modeChain = this.modeChain.then(() => setAudioModeAsync({
      playsInSilentMode: background, interruptionMode: 'doNotMix', shouldPlayInBackground: background,
    })).catch(() => {});
  }

  releaseMedia(stop: () => void) {
    if (this.stopMedia === stop) this.stop();
  }

  configure() {
    return this.mode ??= setAudioModeAsync({
      playsInSilentMode: false, interruptionMode: 'doNotMix', shouldPlayInBackground: false,
    }).catch(error => { this.mode = undefined; throw error; });
  }

  /** Local file URI for the request, downloading it once if needed. */
  async resolve(req: AudioRequest): Promise<string | null> {
    const absolute = req.kind === 'content' && req.path.startsWith('https://');
    if (req.kind === 'content' && !absolute && /(^|\/)(\.|\.\.)(\/|$)|[:%?\\]/.test(req.path)) return null;
    const rel = remotePath(req);
    if (!absolute && rel.split('/').some(segment => !segment || segment === '..' || segment.includes('\\'))) return null;
    let hash = 2166136261;
    for (const char of rel) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
    const local = absolute ? ['audio', 'remote', (hash >>> 0).toString(16) + '.' +
      (rel.split('?')[0]?.match(/\.(mp3|wav|m4a|ogg|aac)$/i)?.[1] ?? 'mp3')] : localPath(req).split('/');
    const dir = new Directory(Paths.document, ...local.slice(0, -1));
    const file = new File(dir, local[local.length - 1]!);
    if (file.exists && file.size) return file.uri;
    const base = env.contentBaseUrl;
    if (!base && !absolute) return null;

    const pending = this.downloads.get(rel);
    if (pending) return pending;
    const job = Promise.resolve().then(async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 18000);
      try {
        if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
        const url = absolute ? rel : `${base!.replace(/\/+$/, '')}/${encodePath(rel)}`;
        const temp = new File(dir, file.name + '.part');
        const out = await File.downloadFileAsync(url, temp, { idempotent: true, signal: controller.signal });
        if (!out.exists || !out.size) return null;
        out.move(file);
        return file.uri;
      } catch {
        // Offline or not delivered yet: stay silent, and never leave a partial download behind.
        try { const partial = new File(dir, file.name + '.part'); if (partial.exists) partial.delete(); } catch { /* nothing to clean */ }
        return null;
      } finally {
        clearTimeout(timeout);
        this.downloads.delete(rel);
      }
    });
    this.downloads.set(rel, job);
    return job;
  }

  /** Play a request if voice is enabled; a newer request always wins. */
  async play(req: AudioRequest | Effect, { enabled, owner }: { enabled: boolean; owner?:symbol }) {
    if (!enabled || !this.available) return false;
    if (req.kind !== 'content' && this.stopMedia) return false;
    this.stop();
    this.owner = owner;
    const token = this.token;
    try {
      if (await AccessibilityInfo.isScreenReaderEnabled() || token !== this.token) return false;
      const uri = req.kind === 'effect' ? effects[req.id] : await this.resolve(req);
      if (!uri || token !== this.token) return false;
      await this.configure();
      if (token !== this.token || !this.available) return false;
      if (!this.player) this.player = createAudioPlayer(uri);
      else this.player.replace(uri);
      this.player.play();
      return true;
    } catch {
      return false;
    }
  }

  stop(owner?:symbol) {
    if (owner && owner!==this.owner) return;
    this.owner=undefined;
    if (this.background) { this.background = false; this.setMode(false); }
    ++this.token;
    const stop = this.stopMedia;
    this.stopMedia = undefined; this.record(false);
    try { stop?.(); } catch { /* Native owner may already be released. */ }
    try { this.player?.pause(); } catch { this.player = null; }
  }

  release() {
    this.stop();
    this.player?.remove();
    this.player = null;
  }
}

export const VoiceManager = new VoiceManagerImpl();
