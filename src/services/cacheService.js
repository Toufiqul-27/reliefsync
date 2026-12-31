const memory = new Map();

export function createCache({ now = () => Date.now() } = {}) {
  return {
    get(key) {
      const item = memory.get(key);
      return item ? { value: item.value, ageMs: Math.max(0, now() - item.savedAt) } : null;
    },
    set(key, value) { memory.set(key, { value, savedAt: now() }); return value; },
    clear() { memory.clear(); },
  };
}

export const defaultCache = createCache();
