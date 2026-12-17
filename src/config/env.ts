/**
 * Public runtime configuration. Every value here is bundled into the app
 * (EXPO_PUBLIC_*), so nothing in this file is a secret.
 *
 * Missing values never crash the app: Appwrite and remote content are
 * optional layers, and the app runs on bundled content and local storage.
 */
import { z } from 'zod';

const optionalUrl = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : undefined))
  .pipe(z.url({ protocol: /^https$/ }).optional());

const optionalString = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : undefined));

const EnvSchema = z.object({
  appwriteEndpoint: optionalUrl,
  appwriteProjectId: optionalString,
  appwriteDatabaseId: optionalString,
  contentBaseUrl: optionalUrl,
  contentManifestUrl: optionalUrl,
  admobAndroidAppId: optionalString,
  admobIosAppId: optionalString,
});

export type PublicEnv = z.infer<typeof EnvSchema>;

export function parsePublicEnv(raw: Record<string, string | undefined>): PublicEnv {
  const result = EnvSchema.safeParse(raw);
  if (result.success) return result.data;
  // Invalid values (for example an http:// URL) are dropped, not fatal.
  if (__DEV__) {
    console.warn('[env] Ignoring invalid public config:', result.error.issues.map((i) => i.path.join('.')));
  }
  const cleaned: Record<string, string | undefined> = { ...raw };
  for (const issue of result.error.issues) {
    const key = issue.path[0];
    if (typeof key === 'string') cleaned[key] = undefined;
  }
  return EnvSchema.parse(cleaned);
}

// Expo inlines EXPO_PUBLIC_* only when accessed as static properties.
export const env: PublicEnv = parsePublicEnv({
  appwriteEndpoint: process.env.EXPO_PUBLIC_APPWRITE_ENDPOINT,
  appwriteProjectId: process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID,
  appwriteDatabaseId: process.env.EXPO_PUBLIC_APPWRITE_DATABASE_ID,
  contentBaseUrl: process.env.EXPO_PUBLIC_CONTENT_BASE_URL,
  contentManifestUrl: (__DEV__ ? process.env.EXPO_PUBLIC_CONTENT_PREVIEW_MANIFEST_URL?.trim() : undefined)
    || process.env.EXPO_PUBLIC_CONTENT_MANIFEST_URL,
  admobAndroidAppId: process.env.EXPO_PUBLIC_ADMOB_ANDROID_APP_ID,
  admobIosAppId: process.env.EXPO_PUBLIC_ADMOB_IOS_APP_ID,
});

/** Android package / iOS bundle identifier registered as an Appwrite platform. */
export const APP_IDENTIFIER = 'com.stimme.mrlazarus';

export const isAppwriteConfigured = (e: PublicEnv = env) =>
  Boolean(e.appwriteEndpoint && e.appwriteProjectId);

export const isRemoteContentConfigured = (e: PublicEnv = env) => Boolean(e.contentManifestUrl);

export const isCurriculumPreview = __DEV__ && Boolean(env.contentManifestUrl) &&
  env.contentManifestUrl === process.env.EXPO_PUBLIC_CONTENT_PREVIEW_MANIFEST_URL?.trim();
