import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const mockGetDoc = vi.fn();
const mockSetDoc = vi.fn();
const mockDoc = vi.fn((_db, col, id) => ({ col, id }));
const mockCollection = vi.fn((_db, col) => ({ col }));
const mockSignInAnonymously = vi.fn();
const mockGetAuth = vi.fn(() => ({ currentUser: null }));

vi.mock('firebase/app', () => ({
  initializeApp: vi.fn(() => ({})),
}));

vi.mock('firebase/auth', () => ({
  getAuth: (...args) => mockGetAuth(...args),
  signInAnonymously: (...args) => mockSignInAnonymously(...args),
}));

vi.mock('firebase/firestore', () => ({
  getFirestore: vi.fn(() => ({})),
  collection: (...args) => mockCollection(...args),
  doc: (...args) => mockDoc(...args),
  getDoc: (...args) => mockGetDoc(...args),
  setDoc: (...args) => mockSetDoc(...args),
  getDocs: vi.fn(),
  query: vi.fn(),
  orderBy: vi.fn(),
  limit: vi.fn(),
  increment: vi.fn((n) => n),
}));

import { API, formatScoreSaveError } from '../src/api.js';
import {
  notifyScoreSaveError,
  resetScoreSaveErrorCooldown,
} from '../src/games/resultProcessor.js';

describe('Firebase score submission & error feedback', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('VITE_FIREBASE_ANON_AUTH', 'true');
    resetScoreSaveErrorCooldown();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe('formatScoreSaveError', () => {
    it('maps known auth and firestore error codes to Czech user messages', () => {
      expect(formatScoreSaveError({ code: 'auth/disabled' })).toContain('VITE_FIREBASE_ANON_AUTH');
      expect(formatScoreSaveError({ code: 'auth/operation-not-allowed' })).toContain('Firebase Console');
      expect(formatScoreSaveError({ code: 'auth/unauthorized-domain' })).toContain('Authorized domains');
      expect(formatScoreSaveError({ code: 'permission-denied' })).toContain('zamítl');
      expect(formatScoreSaveError({ code: 'auth/network-request-failed' })).toContain('připojení');
      expect(formatScoreSaveError({ code: 'unknown' })).toContain('nepodařilo uložit');
    });
  });

  describe('API.submitScore', () => {
    it('submits score with only username and anonymous auth uid (no Google sign-in)', async () => {
      mockSignInAnonymously.mockResolvedValue({ user: { uid: 'anon-123' } });
      mockGetDoc.mockResolvedValue({ exists: () => false });
      mockSetDoc.mockResolvedValue(undefined);

      const api = new API({ getLeaderboard: () => [] });
      api.isOnline = true;
      api.firestore = {};
      api.app = {};
      api.authReady = api._initAuth();

      const res = await api.submitScore('PlayerOne', 1200);

      expect(res).toEqual({ ok: true });
      expect(mockSignInAnonymously).toHaveBeenCalledTimes(1);
      expect(mockDoc).toHaveBeenCalledWith(api.firestore, 'leaderboard', 'PlayerOne');
      expect(mockSetDoc).toHaveBeenCalledWith(
        { col: 'leaderboard', id: 'PlayerOne' },
        expect.objectContaining({ castka: 1200, uid: 'anon-123' }),
        { merge: true }
      );
    });

    it('returns ok: false when anonymous auth is disabled', async () => {
      vi.stubEnv('VITE_FIREBASE_ANON_AUTH', '');
      const consoleErr = vi.spyOn(console, 'error').mockImplementation(() => {});

      const api = new API({ getLeaderboard: () => [] });
      api.isOnline = true;
      api.firestore = {};
      api.app = {};
      api.authReady = api._initAuth();

      const res = await api.submitScore('PlayerOne', 1200);

      expect(res.ok).toBe(false);
      expect(res.code).toBe('auth/disabled');
      expect(mockSetDoc).not.toHaveBeenCalled();
      consoleErr.mockRestore();
    });

    it('returns ok: false with permission-denied message when Firestore rejects write', async () => {
      mockSignInAnonymously.mockResolvedValue({ user: { uid: 'anon-123' } });
      mockGetDoc.mockResolvedValue({ exists: () => false });
      mockSetDoc.mockRejectedValue({ code: 'permission-denied', message: 'Missing permissions' });
      const consoleErr = vi.spyOn(console, 'error').mockImplementation(() => {});

      const api = new API({ getLeaderboard: () => [] });
      api.isOnline = true;
      api.firestore = {};
      api.app = {};
      api.authReady = api._initAuth();

      const res = await api.submitScore('PlayerOne', 1200);

      expect(res.ok).toBe(false);
      expect(res.code).toBe('permission-denied');
      expect(res.message).toContain('zamítl');
      consoleErr.mockRestore();
    });

    it('skips silently when balance is <= 500 or offline', async () => {
      const api = new API({ getLeaderboard: () => [] });
      api.isOnline = true;
      expect(await api.submitScore('PlayerOne', 500)).toEqual({ ok: true, skipped: true });

      api.isOnline = false;
      expect(await api.submitScore('PlayerOne', 2000)).toEqual({ ok: true, skipped: true });
      expect(mockSetDoc).not.toHaveBeenCalled();
    });
  });

  describe('notifyScoreSaveError', () => {
    it('shows warning alert to player and throttles repeated same error code', () => {
      const ui = { showAlert: vi.fn() };
      const err = { code: 'permission-denied', message: 'Firebase zápis zamítl.' };

      notifyScoreSaveError(ui, err);
      notifyScoreSaveError(ui, err);

      expect(ui.showAlert).toHaveBeenCalledTimes(1);
      expect(ui.showAlert).toHaveBeenCalledWith(
        'warning',
        'Uložení skóre selhalo',
        'Firebase zápis zamítl.',
        5000
      );
    });
  });
});
