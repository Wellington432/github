import { Request, Response } from 'express';
import { interpretText } from '../services/openai';

export const aiTestHandler = async (req: Request, res: Response) => {
  const text = String(req.body.text || req.body.message || '');
  if (!text) return res.status(400).json({ error: 'missing text' });
  const result = await interpretText(text);
  return res.json({ text: result });
};
