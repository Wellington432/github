"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.antiSpamMiddleware = void 0;
const ioredis_1 = __importDefault(require("ioredis"));
const redis = process.env.REDIS_URL ? new ioredis_1.default(process.env.REDIS_URL) : null;
const memory = new Map();
const WINDOW = 5000;
const getEntry = async (key) => {
    if (redis) {
        const data = await redis.hgetall(key);
        if (!data || !data.ts)
            return null;
        return {
            text: data.text || '',
            ts: Number(data.ts) || 0,
            count: Number(data.count) || 0,
            blacklistUntil: Number(data.blacklistUntil) || 0,
        };
    }
    return memory.get(key) || null;
};
const saveEntry = async (key, entry) => {
    if (redis) {
        await redis.hmset(key, {
            text: entry.text,
            ts: String(entry.ts),
            count: String(entry.count),
            blacklistUntil: String(entry.blacklistUntil),
        });
        await redis.expire(key, 60);
        return;
    }
    memory.set(key, entry);
};
const antiSpamMiddleware = async (req, res, next) => {
    const user = String(req.body?.message?.from || req.body?.from || req.ip);
    const message = String(req.body?.message?.text?.body || req.body?.text || req.body?.body || '').trim();
    const now = Date.now();
    const key = `spam:${user}`;
    const entry = (await getEntry(key)) || { text: '', ts: 0, count: 0, blacklistUntil: 0 };
    if (entry.blacklistUntil > now) {
        return res.status(429).json({ error: 'spam_blocked' });
    }
    if (entry.text === message && now - entry.ts < WINDOW) {
        entry.count += 1;
        entry.ts = now;
        if (entry.count >= 3) {
            entry.blacklistUntil = now + 60000;
        }
        await saveEntry(key, entry);
        return res.status(429).json({ error: 'spam_detected' });
    }
    entry.text = message;
    entry.ts = now;
    entry.count = 1;
    entry.blacklistUntil = 0;
    await saveEntry(key, entry);
    next();
};
exports.antiSpamMiddleware = antiSpamMiddleware;
