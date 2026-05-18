import Redis from 'ioredis';

export type ConversationState =
  | { stage: 'ASK_NAME' }
  | { stage: 'ASK_SCHOOL'; name: string }
  | { stage: 'ASK_DESCRIPTION'; name: string; schoolCode: string };

const client = process.env.NODE_ENV === 'test' ? null : new Redis(process.env.REDIS_URL || 'redis://localhost:6379');
const memoryStore = new Map<string, ConversationState>();
const key = (phone: string) => `conv:${phone}`;

export const getState = async (phone: string): Promise<ConversationState | null> => {
  if (process.env.NODE_ENV === 'test') {
    return memoryStore.get(key(phone)) || null;
  }
  const raw = await client!.get(key(phone));
  return raw ? JSON.parse(raw) : null;
};

export const setState = async (phone: string, state: ConversationState) => {
  if (process.env.NODE_ENV === 'test') {
    memoryStore.set(key(phone), state);
    return;
  }
  await client!.set(key(phone), JSON.stringify(state), 'EX', 600);
};

export const clearState = async (phone: string) => {
  if (process.env.NODE_ENV === 'test') {
    memoryStore.delete(key(phone));
    return;
  }
  await client!.del(key(phone));
};
