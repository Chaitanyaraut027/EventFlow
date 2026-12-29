import {
  buildEventDetailKey,
  buildEventListKey,
  eventCache,
} from '../../src/cache/event-cache.js';

describe('Event Cache (Redis Cache-Aside)', () => {
  it('builds deterministic list keys regardless of query key order', () => {
    const k1 = buildEventListKey({ page: 1, city: 'Mumbai' });
    const k2 = buildEventListKey({ city: 'Mumbai', page: 1 });
    expect(k1).toBe(k2);
  });

  it('gets, sets, and invalidates event cache', async () => {
    const store = new Map();
    const mockRedis = {
      get: async (k) => store.get(k) ?? null,
      set: async (k, v) => store.set(k, v),
      del: async (...keys) => keys.forEach((k) => store.delete(k)),
      keys: async () => [...store.keys()].filter((k) => k.startsWith('events:list:')),
    };

    const detailKey = buildEventDetailKey('evt-1');
    await eventCache.set(detailKey, { id: 'evt-1', status: 'PUBLISHED' }, 60, () => mockRedis);
    await eventCache.set('events:list:page=1', { items: [] }, 60, () => mockRedis);

    const cached = await eventCache.get(detailKey, () => mockRedis);
    expect(cached).toEqual({ id: 'evt-1', status: 'PUBLISHED' });

    await eventCache.invalidateEvent('evt-1', () => mockRedis);
    expect(await eventCache.get(detailKey, () => mockRedis)).toBeNull();
    expect(await eventCache.get('events:list:page=1', () => mockRedis)).toBeNull();
  });

  it('gracefully degrades when Redis is unavailable', async () => {
    const failingRedis = {
      get: async () => {
        throw new Error('Redis down');
      },
      set: async () => {
        throw new Error('Redis down');
      },
    };

    await expect(eventCache.get('k', () => failingRedis)).resolves.toBeNull();
    await expect(eventCache.set('k', {}, 60, () => failingRedis)).resolves.toBeUndefined();
  });
});
