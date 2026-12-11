import fs from "fs";
import path from "path";
import { INITIAL_STORE_STATE } from "./seed-data";
import { StoreState } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");

// Global singleton cache for hot reload & serverless read-only fallback
const globalForStore = globalThis as unknown as {
  __ccCambodiaStore?: StoreState;
};

function cloneInitial(): StoreState {
  return JSON.parse(JSON.stringify(INITIAL_STORE_STATE)) as StoreState;
}

export function readStore(): StoreState {
  if (globalForStore.__ccCambodiaStore) {
    return globalForStore.__ccCambodiaStore;
  }

  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, "utf-8");
      const parsed = JSON.parse(raw) as StoreState;
      if (parsed && Array.isArray(parsed.members) && Array.isArray(parsed.administrators)) {
        if (!Array.isArray(parsed.telegramAlerts)) {
          parsed.telegramAlerts = JSON.parse(
            JSON.stringify(INITIAL_STORE_STATE.telegramAlerts)
          );
        }
        if (!Array.isArray(parsed.deals)) {
          parsed.deals = JSON.parse(JSON.stringify(INITIAL_STORE_STATE.deals));
        }
        if (!Array.isArray(parsed.events)) {
          parsed.events = JSON.parse(JSON.stringify(INITIAL_STORE_STATE.events));
        }
        if (!Array.isArray(parsed.opportunities)) {
          parsed.opportunities = JSON.parse(JSON.stringify(INITIAL_STORE_STATE.opportunities));
        }
        if (!parsed.opportunitySubscriptions || typeof parsed.opportunitySubscriptions !== "object") {
          parsed.opportunitySubscriptions = JSON.parse(
            JSON.stringify(INITIAL_STORE_STATE.opportunitySubscriptions)
          );
        }
        if (!parsed.lastOpportunityScanAt) {
          parsed.lastOpportunityScanAt = INITIAL_STORE_STATE.lastOpportunityScanAt;
        }
        globalForStore.__ccCambodiaStore = parsed;
        return parsed;
      }
    }
  } catch {
    // Fall back to seed state if file is unreadable
  }

  const seeded = cloneInitial();
  globalForStore.__ccCambodiaStore = seeded;
  persistStore(seeded);
  return seeded;
}

export function persistStore(state: StoreState): void {
  globalForStore.__ccCambodiaStore = state;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(state, null, 2), "utf-8");
  } catch {
    // In read-only serverless environments (like Vercel), in-memory cache still persists per warm instance
  }
}

export function updateStore(mutator: (state: StoreState) => StoreState | void): StoreState {
  const current = readStore();
  const maybeNext = mutator(current);
  const next = maybeNext ?? current;
  persistStore(next);
  return next;
}

export function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
