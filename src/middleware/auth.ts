import { Request, Response, NextFunction } from "express";

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const apiKey = req.headers["x-api-key"];

  const validKey = process.env.AUTHENTICATION_API_KEY || "YARI123";

  if (!apiKey || apiKey !== validKey) {
    return res.status(401).json({ error: "unauthorized" });
  }

  next();
}