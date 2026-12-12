import { isAppwriteConfigured, isRemoteContentConfigured, parsePublicEnv } from '@/config/env';

describe('public env parsing', () => {
  it('treats empty values as not configured (local mode)', () => {
    const e = parsePublicEnv({ appwriteEndpoint: '', appwriteProjectId: '', contentManifestUrl: '' });
    expect(isAppwriteConfigured(e)).toBe(false);
    expect(isRemoteContentConfigured(e)).toBe(false);
  });

  it('accepts the Appwrite Cloud endpoint and project', () => {
    const e = parsePublicEnv({ appwriteEndpoint: 'https://fra.cloud.appwrite.io/v1', appwriteProjectId: 'abc123' });
    expect(isAppwriteConfigured(e)).toBe(true);
  });

  it('drops non-HTTPS content URLs instead of crashing', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const e = parsePublicEnv({ contentManifestUrl: 'http://insecure.example/latest.json' });
    expect(e.contentManifestUrl).toBeUndefined();
    warn.mockRestore();
  });
});
