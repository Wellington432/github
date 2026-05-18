"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.rateLimitMiddleware = void 0;
const ioredis_1 = __importDefault(require("ioredis"));
const redis = process.env.REDIS_URL ? new ioredis_1.default(process.env.REDIS_URL) : null;
const memory = new Map();
const WINDOW = 60;
const MAX = 20;
const increment = async (key) => {
    if (redis) {
        const count = await redis.incr(key);
        if (count === 1)
            await redis.expire(key, WINDOW);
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
const rateLimitMiddleware = async (req, res, next) => {
    const ip = String(req.ip || req.connection.remoteAddress || '').replace('::ffff:', '');
    const user = String(req.body?.message?.from || req.body?.from || ip);
    const ipCount = await increment(`rl:ip:${ip}`);
    const userCount = await increment(`rl:user:${user}`);
    if (ipCount > MAX || userCount > MAX) {
        return res.status(429).json({ error: 'rate_limit_exceeded' });
    }
    next();
};
exports.rateLimitMiddleware = rateLimitMiddleware;
