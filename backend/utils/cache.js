// utils/cache.js — Redis with in-memory fallback
const { logger } = require('./logger');

let redisClient = null;
const memCache = new Map();

const initRedis = async () => {
  if (!process.env.REDIS_URL) return;
  try {
    const { createClient } = require('redis');
    redisClient = createClient({ url: process.env.REDIS_URL });
    redisClient.on('error', (err) => logger.warn('Redis error:', err.message));
    await redisClient.connect();
    logger.info('Redis connected');
  } catch (err) {
    logger.warn('Redis unavailable, using memory cache:', err.message);
    redisClient = null;
  }
};

initRedis();

const getCache = async (key) => {
  try {
    if (redisClient?.isReady) {
      const val = await redisClient.get(key);
      return val ? JSON.parse(val) : null;
    }
    const entry = memCache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expires) { memCache.delete(key); return null; }
    return entry.value;
  } catch { return null; }
};

const setCache = async (key, value, ttlSeconds = 3600) => {
  try {
    if (redisClient?.isReady) {
      await redisClient.setEx(key, ttlSeconds, JSON.stringify(value));
    } else {
      memCache.set(key, { value, expires: Date.now() + ttlSeconds * 1000 });
    }
  } catch {}
};

const delCache = async (key) => {
  try {
    if (redisClient?.isReady) await redisClient.del(key);
    else memCache.delete(key);
  } catch {}
};

module.exports = { getCache, setCache, delCache };
