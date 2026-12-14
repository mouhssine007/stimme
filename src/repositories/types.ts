/**
 * Repository contracts (spec section 4). Screens depend on these interfaces,
 * never on SQLite, Appwrite or R2 directly. Guest users get local
 * implementations; authenticated users add remote sync through SyncService.
 *
 * Phase 1 implements CurriculumRepository/LessonRepository (ContentCache) and
 * PreferencesRepository. The others are implemented in the phase that first
 * needs them (see docs/IMPLEMENTATION_STATUS.md).
 */
import type { Lesson } from '@/schemas/lesson';
import type { CurriculumManifest } from '@/schemas/manifest';
import type { VocabularyEntry } from '@/features/curriculum/vocabularyIndex';

export type InterfaceLanguage = 'en' | 'ar';
export type ContentSource = 'bundled' | 'remote' | 'cache';

export type LoadResult<T> =
  | { ok: true; value: T; source: ContentSource }
  | { ok: false; error: ContentError };

export type ContentError =
  | { kind: 'not_available'; id: string }
  | { kind: 'invalid_content'; id: string; issues: string[] }
  | { kind: 'network'; id: string; message: string };

export interface CurriculumRepository {
  getCatalog(manifest: CurriculumManifest, localOnly?: boolean): Promise<import('@/schemas/catalog').Catalog | null>;
  /** Bundled or cached manifest, immediately; never waits for the network. */
  getLocalManifest(): Promise<CurriculumManifest>;
  /** Fetch, validate and cache the remote manifest if configured. */
  refreshManifest(): Promise<LoadResult<CurriculumManifest>>;
}

export interface LessonRepository {
  getLesson(lessonId: string): Promise<LoadResult<Lesson>>;
}

export interface VocabularyRepository {
  search(query: string, language: InterfaceLanguage): Promise<VocabularyEntry[]>;
  getById(vocabularyId: string): Promise<VocabularyEntry | null>;
  count(): Promise<number>;
}

export interface PreferencesRepository {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
}

export type AuthUser = { id: string; email?: string; name?: string };

export interface AuthRepository {
  isAvailable(): boolean;
  getCurrentUser(): Promise<AuthUser | null>;
  signOut(): Promise<void>;
}

export type LessonStatus = 'not_started' | 'in_progress' | 'completed';

export interface ProgressRepository {
  getLessonProgress(lessonId: string): Promise<{ status: LessonStatus; completedActivityIds: string[] } | null>;
  recordActivityCompleted(lessonId: string, contentVersion: string, activityId: string): Promise<void>;
}

export interface ProfileRepository {
  getDisplayName(): Promise<string | null>;
  setDisplayName(name: string | null): Promise<void>;
}

export interface AssessmentRepository {
  startAttempt(assessmentId: string): Promise<string>;
}

export interface AudioRepository {
  /** Local file URI for a remote audio asset, downloading lazily. */
  resolve(remotePath: string): Promise<string | null>;
}

export interface SyncService {
  enqueue(entity: string, entityId: string, payload: unknown): Promise<void>;
  flush(): Promise<void>;
}
