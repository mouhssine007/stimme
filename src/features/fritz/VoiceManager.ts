import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { Directory, File, Paths } from 'expo-file-system';
import { AccessibilityInfo } from 'react-native';
import { env } from '@/config/env';
import { VOICE_LINES, type VoiceLineId } from './voiceLines';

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
    const rel = remotePath(req);
    const local = localPath(req).split('/');
    const dir = new Directory(Paths.document, ...local.slice(0, -1));
    const file = new File(dir, local[local.length - 1]!);
    if (file.exists) return file.uri;
    const base = env.contentBaseUrl;
    if (!base) return null;

    const pending = this.downloads.get(rel);
    if (pending) return pending;
    const job = (async () => {
      try {
        if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
        const url = `${base.replace(/\/+$/, '')}/${encodePath(rel)}`;
        const out = await File.downloadFileAsync(url, file);
        return out.exists ? out.uri : null;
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
  async play(req: AudioRequest, { enabled }: { enabled: boolean }): Promise<void> {
    if (!enabled) return;
    // A screen reader is speaking the interface; don't talk over it.
    if (await AccessibilityInfo.isScreenReaderEnabled()) return;
    const token = ++this.token;
    const uri = await this.resolve(req);
    if (!uri || token !== this.token) return; // superseded while downloading
    await this.configure();
    if (!this.player) this.player = createAudioPlayer(uri);
    else {
      this.player.pause();
      this.player.replace(uri);
    }
    this.player.play();
  }

  stop() {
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
