import type { AuthRepository } from '@/repositories/types';
import { getAccount } from './client';

/**
 * Foundation only: reads the current Appwrite session if one exists.
 * Sign-in/sign-up flows arrive in Phase 5. A missing session or network
 * failure means "guest", never an error screen.
 */
export function createAuthRepository(): AuthRepository {
  return {
    isAvailable: () => getAccount() !== null,
    async getCurrentUser() {
      const account = getAccount();
      if (!account) return null;
      try {
        const user = await account.get();
        return { id: user.$id, email: user.email || undefined, name: user.name || undefined };
      } catch {
        return null;
      }
    },
    async signOut() {
      const account = getAccount();
      if (!account) return;
      try {
        await account.deleteSession({ sessionId: 'current' });
      } catch {
        // Already signed out or offline: local state is cleared by the caller.
      }
    },
  };
}
