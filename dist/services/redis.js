"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.clearState = exports.setState = exports.getState = void 0;
const ioredis_1 = __importDefault(require("ioredis"));
const client = new ioredis_1.default(process.env.REDIS_URL || 'redis://localhost:6379');
const key = (phone) => `conv:${phone}`;
const getState = async (phone) => {
    const raw = await client.get(key(phone));
    return raw ? JSON.parse(raw) : null;
};
exports.getState = getState;
const setState = async (phone, state) => {
    await client.set(key(phone), JSON.stringify(state), 'EX', 600);
};
exports.setState = setState;
const clearState = async (phone) => {
    await client.del(key(phone));
};
exports.clearState = clearState;
