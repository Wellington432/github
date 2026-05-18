import { Request, Response } from 'express';
import { sendMessage } from '../services/whatsapp';

export const sendWhatsappHandler = async (req: Request, res: Response) => {
  const to = String(req.body.to || '');
  const text = String(req.body.text || '');
  if (!to || !text) return res.status(400).json({ error: 'missing to or text' });
  await sendMessage(to, text).catch(() => null);
  return res.json({ status: 'sent' });
};
