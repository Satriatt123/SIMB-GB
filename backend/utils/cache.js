/**
 * Simple in-memory TTL cache for volcano telemetry and advisory responses.
 */
class MemoryCache {
  constructor(defaultTtlMs = 180_000) {
    this.defaultTtlMs = defaultTtlMs;
    this.store = new Map();
  }

  get(key) {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  set(key, value, ttlMs = this.defaultTtlMs) {
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
      storedAt: new Date().toISOString(),
    });
    return value;
  }

  del(key) {
    this.store.delete(key);
  }

  delByPrefix(prefix) {
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
      }
    }
  }

  clear() {
    this.store.clear();
  }

  stats() {
    const now = Date.now();
    let activeEntries = 0;
    for (const [key, entry] of this.store.entries()) {
      if (now <= entry.expiresAt) {
        activeEntries += 1;
      } else {
        this.store.delete(key);
      }
    }
    return {
      activeEntries,
      defaultTtlSeconds: Math.round(this.defaultTtlMs / 1000),
    };
  }
}

module.exports = new MemoryCache(3 * 60 * 1000);
