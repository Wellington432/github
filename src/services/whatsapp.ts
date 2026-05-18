import axios from 'axios';

const base = (process.env.EVOLUTION_API_URL || '').replace(/\/+$/g, '');
const token = process.env.EVOLUTION_API_TOKEN || '';

export const sendMessage = async (to: string, text: string) => {
  if (process.env.NODE_ENV === 'test') {
    return { status: 'sent' };
  }
  await axios.post(
    `${base}/messages`,
    {
      to,
      text,
    },
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    }
  );
};
