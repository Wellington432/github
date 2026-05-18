import { authMiddleware } from './auth';
import { rateLimitMiddleware } from './rateLimit';
import { payloadValidator } from './validator';
import { antiSpamMiddleware } from './antiSpam';
import { auditMiddleware } from './audit';

export const whatsappFirewall = [
 
  authMiddleware,
  rateLimitMiddleware,
  payloadValidator,
  antiSpamMiddleware,
  auditMiddleware,
];
