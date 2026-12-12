/**
 * Appwrite Cloud client (react-native-appwrite 4.x, TablesDB API).
 * Created lazily and only when endpoint + project ID are configured, so the
 * app keeps working as a guest app without any backend.
 *
 * Only public identifiers are used here. The admin API key lives in the
 * developer's local .env for scripts and is never imported by app code.
 */
import { Account, Client, TablesDB } from 'react-native-appwrite';
import { APP_IDENTIFIER, env, isAppwriteConfigured } from '@/config/env';

let client: Client | null = null;

export function getAppwriteClient(): Client | null {
  if (!isAppwriteConfigured()) return null;
  if (!client) {
    client = new Client()
      .setEndpoint(env.appwriteEndpoint as string)
      .setProject(env.appwriteProjectId as string)
      .setPlatform(APP_IDENTIFIER);
  }
  return client;
}

export function getAccount(): Account | null {
  const c = getAppwriteClient();
  return c ? new Account(c) : null;
}

export function getTablesDB(): TablesDB | null {
  const c = getAppwriteClient();
  return c && env.appwriteDatabaseId ? new TablesDB(c) : null;
}

/**
 * Development-only reachability check (logged, never shown in the UI).
 * Confirms the native SDK module loads and the platform is registered.
 */
export async function devPingAppwrite(): Promise<void> {
  if (!__DEV__) return;
  const c = getAppwriteClient();
  if (!c) {
    console.log('[appwrite] not configured, running in local guest mode');
    return;
  }
  try {
    await c.ping();
    console.log('[appwrite] ping ok');
  } catch (e) {
    console.log('[appwrite] ping failed:', (e as Error).message);
  }
}
