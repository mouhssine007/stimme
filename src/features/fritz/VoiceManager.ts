import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { Directory, File, Paths } from 'expo-file-system';
import { AccessibilityInfo } from 'react-native';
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

  claimMedia(stop: () => void) {
    this.stop();
    this.stopMedia = stop;
  }

  releaseMedia(stop: () => void) {
    if (this.stopMedia === stop) this.stopMedia = undefined;
  }

  private configured = false;
  private downloads = new Map<string, Promise<string | null>>();
  private token = 0;

  private async configure() {
    if (this.configured) return;
    this.configured = true;
    // iOS: respect the silent switch. Android has no silent switch; media volume applies.
    await setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'duckOthers', shouldPlayInBackground: false });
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
    if (file.exists) return file.uri;
    const base = env.contentBaseUrl;
    if (!base && !absolute) return null;

    const pending = this.downloads.get(rel);
    if (pending) return pending;
    const job = (async () => {
      try {
        if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
        const url = absolute ? rel : `${base!.replace(/\/+$/, '')}/${encodePath(rel)}`;
        const temp = new File(dir, file.name + '.part');
        const out = await File.downloadFileAsync(url, temp, { idempotent: true });
        if (!out.exists || !out.size) return null;
        out.move(file);
        return file.uri;
      } catch {
        return null; // offline or not delivered yet: stay silent
      } finally {
        this.downloads.delete(rel);
      }
    })();
    this.downloads.set(rel, job);
    return job;
  }

  /** Play a request if voice is enabled; a newer request always wins. */
  async play(req: AudioRequest | Effect, { enabled }: { enabled: boolean }) {
    if (!enabled) return false;
    // A screen reader is speaking the interface; don't talk over it.
    if (await AccessibilityInfo.isScreenReaderEnabled()) return;
    const token = ++this.token;
    const uri = req.kind === 'effect' ? effects[req.id] : await this.resolve(req);
    if (!uri || token !== this.token) return; // superseded while downloading
    await this.configure();
    if (token !== this.token) return;
    if (!this.player) this.player = createAudioPlayer(uri);
    else {
      this.player.pause();
      this.player.replace(uri);
    }
    this.stopMedia?.();
    this.player.play();
    return true;
  }

  stop() {
    this.stopMedia?.();
    this.stopMedia = undefined;
    this.token++;
    this.player?.pause();
  }

  release() {
    this.stop();
    this.player?.remove();
    this.player = null;
  }
}

export const VoiceManager = new VoiceManagerImpl();
