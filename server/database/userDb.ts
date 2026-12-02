import fs from 'node:fs';
import path from 'node:path';
import type { SavedPCBuild } from '../../shared/types.ts';

export interface PersistedUserRecord {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  role: 'USER' | 'ADMIN';
  createdAt: string;
  updatedAt: string;
}

export interface PersistedAuthState {
  users: PersistedUserRecord[];
  savedByUser: Record<string, string[]>;
  savedBuilds: SavedPCBuild[];
  claimedAdminEmail: string | null;
  claimedAdminHash: string | null;
}

const DATA_DIR = path.resolve(process.cwd(), 'server', 'data');
const DATA_FILE = path.join(DATA_DIR, 'zanfest-auth.json');

const EMPTY_STATE: PersistedAuthState = {
  users: [],
  savedByUser: {},
  savedBuilds: [],
  claimedAdminEmail: null,
  claimedAdminHash: null,
};

export function loadPersistedAuthState(): PersistedAuthState {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      return { ...EMPTY_STATE, users: [], savedByUser: {}, savedBuilds: [] };
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedAuthState>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      savedByUser: parsed.savedByUser && typeof parsed.savedByUser === 'object' ? parsed.savedByUser : {},
      savedBuilds: Array.isArray(parsed.savedBuilds) ? parsed.savedBuilds : [],
      claimedAdminEmail: typeof parsed.claimedAdminEmail === 'string' ? parsed.claimedAdminEmail : null,
      claimedAdminHash: typeof parsed.claimedAdminHash === 'string' ? parsed.claimedAdminHash : null,
    };
  } catch {
    return { ...EMPTY_STATE, users: [], savedByUser: {}, savedBuilds: [] };
  }
}

export function savePersistedAuthState(state: PersistedAuthState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpFile = `${DATA_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), { mode: 0o600 });
    fs.renameSync(tmpFile, DATA_FILE);
  } catch (err) {
    console.error('[ZanFest Auth Persistence] Failed to write state:', err);
  }
}
