jest.mock('react-native', () => ({ Alert: { alert: jest.fn() }, ActivityIndicator: 'x', View: 'v', AppState: { currentState: 'active', addEventListener: jest.fn() }, Platform: { OS: 'android' }, TurboModuleRegistry: { get: () => ({}) } }));
jest.mock('react-native-google-mobile-ads', () => ({}));
jest.mock('expo-router', () => ({ useFocusEffect: jest.fn(), usePathname: jest.fn() }));
jest.mock('expo-sqlite', () => ({ useSQLiteContext: jest.fn() }));
jest.mock('react-i18next', () => ({ useTranslation: jest.fn() }));
jest.mock('@/components/ui', () => ({ AppText: 'x' }));
jest.mock('@/components/journey/LibraryKit', () => ({ green: '#0', paper: '#f' }));
jest.mock('@/features/fritz/VoiceManager', () => ({ VoiceManager: { available: true, recording: false, whenAvailable: async () => true, setFullscreenAd: jest.fn() } }));
jest.mock('@/stores/preferencesStore', () => ({ usePreferencesStore: jest.fn() }));
jest.mock('@/features/onboarding/preferences', () => ({ localDateKey: () => '2026-01-01' }));
jest.mock('expo-constants', () => ({ expoConfig: { extra: {} } }));
jest.mock('zustand', () => ({ create: (init: () => object) => { let s = init(); const get = () => s; const f = () => s; f.getState = get; const l = new Set<() => void>(); f.setState = (p: object) => { s = { ...s, ...p }; l.forEach((fn) => fn()); }; f.subscribe = (fn: () => void) => { l.add(fn); return () => l.delete(fn); }; return f; } }));
const mockRecord = new Map<string, unknown>();
jest.mock('@/repositories/learningRecords', () => ({
  readRecord: async (_d: unknown, k: string, fallback: unknown) => (mockRecord.has(k) ? mockRecord.get(k) : fallback),
  writeRecord: async (_d: unknown, k: string, v: unknown) => { mockRecord.set(k, v); },
}));
import { Alert } from 'react-native';
import { gated, requestAccess } from '../src/components/ads/gate';
import { useAds } from '../src/components/ads/manager';
import { RewardEntitlementService } from '../src/components/ads/policy';

const t = ((k: string) => k) as never;
const story = { kind: 'stories', id: 's1', title: 'Story' } as never;
const lesson = { kind: 'vocabulary', id: 'w1' } as never;
const podcast = { kind: 'podcasts', id: 'p1', format: 'podcast', title: 'Pod' } as never;
const assisted = { kind: 'podcasts', id: 'p2', format: 'assisted', title: 'Assisted' } as never;
const conversation = { kind: 'conversations', id: 'c1', lines: [], title: 'Talk' } as never;
const db = {} as never;
const tick = () => new Promise((r) => setTimeout(r, 0));

beforeEach(() => { mockRecord.clear(); (Alert.alert as jest.Mock).mockClear(); });

describe('rewarded access control', () => {
  it('gates stories, podcasts, conversations and shadowing but never curriculum or assisted audio', () => {
    expect([story, podcast, conversation].every((e) => gated(e))).toBe(true);
    expect(gated(lesson)).toBe(false);
    expect(gated(assisted)).toBe(false);
  });
  it('opens free content immediately without any prompt', () => {
    const proceed = jest.fn();
    requestAccess(db, t, lesson, proceed);
    expect(proceed).toHaveBeenCalledTimes(1);
    expect(Alert.alert).not.toHaveBeenCalled();
  });
  it('opens already-unlocked content without a prompt, including after a restart', async () => {
    await new RewardEntitlementService(db).earn('stories', 's1');
    const proceed = jest.fn();
    requestAccess(db, t, story, proceed);
    await tick();
    expect(proceed).toHaveBeenCalledTimes(1);
    expect(Alert.alert).not.toHaveBeenCalled();
  });
  it('does not open locked content when no rewarded ad is loaded', async () => {
    const proceed = jest.fn();
    requestAccess(db, t, story, proceed);
    await tick();
    expect(proceed).not.toHaveBeenCalled();
    expect(Alert.alert).toHaveBeenCalledTimes(1);
  });
  it('offers the ad before opening when a rewarded ad is ready, and ignores repeated taps', async () => {
    useAds.setState({ ready: true, foreground: true, busy: false, reward: 'loaded' });
    const proceed = jest.fn();
    requestAccess(db, t, story, proceed);
    requestAccess(db, t, story, proceed);
    await tick();
    expect(Alert.alert).toHaveBeenCalledTimes(1);
    expect(proceed).not.toHaveBeenCalled();
    const buttons = (Alert.alert as jest.Mock).mock.calls[0][2] as { text: string; onPress: () => void }[];
    buttons[0]!.onPress(); // Back
    requestAccess(db, t, story, proceed);
    await tick();
    expect(Alert.alert).toHaveBeenCalledTimes(2);
    (Alert.alert as jest.Mock).mock.calls[1][2][0].onPress(); // close the second offer
  });
  it('after a failed load, still offers the ad and waits for the new load instead of refusing', async () => {
    useAds.setState({ ready: true, foreground: true, busy: false, reward: 'failed' });
    const proceed = jest.fn();
    requestAccess(db, t, podcast, proceed);
    await tick();
    expect((Alert.alert as jest.Mock).mock.calls[0][0]).toBe('Pod');
    useAds.setState({ reward: 'loading' });
    const buttons = (Alert.alert as jest.Mock).mock.calls[0][2] as { onPress: () => void }[];
    buttons[1]!.onPress(); // Watch
    await tick();
    expect(Alert.alert).toHaveBeenCalledTimes(1);
    useAds.setState({ reward: 'failed' });
    await tick();
    expect((Alert.alert as jest.Mock).mock.calls[1][0]).toBe('ads.failed');
    expect(proceed).not.toHaveBeenCalled();
  });
  it('grants a single 24 hour entitlement even when the reward callback repeats', async () => {
    const service = new RewardEntitlementService(db);
    const [a, b] = await Promise.all([service.earn('podcasts', 'p1'), service.earn('podcasts', 'p1')]);
    expect(a.expires).toBe(b.expires);
    expect(a.expires - a.at).toBe(24 * 3600000);
    expect((await service.earn('podcasts', 'p1')).at).toBe(a.at);
    expect(await service.read('podcasts', 'p2')).toBeNull();
  });
});
