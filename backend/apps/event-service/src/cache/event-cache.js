import { env } from '../config/env.js';
import { getRedisClient } from './redis.js';

export function buildEventListKey(query) {
  const normalized = Object.keys(query)
    .sort()
    .map((k) => `${k}=${query[k] ?? ''}`)
    .join('&');
  return `events:list:${normalized}`;
}

export function buildEventDetailKey(eventId) {
  return `events:detail:${eventId}`;
}

export const eventCache = {
  async get(key, clientProvider = getRedisClient) {
    const redis = clientProvider();
    if (!redis) return null;
    try {
      const raw = await redis.get(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  async set(key, value, ttlSeconds = env.CACHE_TTL_SECONDS, clientProvider = getRedisClient) {
    const redis = clientProvider();
    if (!redis) return;
    try {
      await redis.set(key, JSON.stringify(value), 'EX', ttlSeconds);
    } catch {
      // Ignore cache write errors
    }
  },

  async invalidateEvent(eventId, clientProvider = getRedisClient) {
    const redis = clientProvider();
    if (!redis) return;
    try {
      await redis.del(buildEventDetailKey(eventId));
      const listKeys = await redis.keys('events:list:*');
      if (listKeys.length > 0) {
        await redis.del(...listKeys);
      }
    } catch {
      // Ignore cache invalidation errors
    }
  },
};
