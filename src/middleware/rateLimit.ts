import { Request, Response, NextFunction } from 'express';
import Redis from 'ioredis';

const redis = process.env.REDIS_URL ? new Redis(process.env.REDIS_URL) : null;
const memory = new Map<string, { count: number; expires: number }>();
const WINDOW = 60;
const MAX = 20;

const increment = async (key: string) => {
  if (redis) {
    const count = await redis.incr(key);
    if (count === 1) await redis.expire(key, WINDOW);
    return count;
  }
  const now = Date.now();
  const entry = memory.get(key);
  if (!entry || entry.expires <= now) {
    memory.set(key, { count: 1, expires: now + WINDOW * 1000 });
    return 1;
  }
  entry.count += 1;
  memory.set(key, entry);
  return entry.count;
};

export const rateLimitMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  const ip = String(req.ip || req.connection.remoteAddress || '').replace('::ffff:', '');
  const user = String(req.body?.message?.from || req.body?.from || ip);
  const ipCount = await increment(`rl:ip:${ip}`);
  const userCount = await increment(`rl:user:${user}`);
  if (ipCount > MAX || userCount > MAX) {
    return res.status(429).json({ error: 'rate_limit_exceeded' });
  }
  next();
};
