import { Request, Response, NextFunction } from 'express';
import { createHash } from 'crypto';

export const auditMiddleware = (req: Request, _res: Response, next: NextFunction) => {
  const payload = JSON.stringify(req.body || {});
  const hash = createHash('sha256').update(payload).digest('hex');
  const log = {
    timestamp: new Date().toISOString(),
    ip: String(req.ip || req.connection.remoteAddress || ''),
    user: String(req.body?.message?.from || req.body?.from || ''),
    path: req.path,
    hash,
  };
  console.log(JSON.stringify(log));
  next();
};
