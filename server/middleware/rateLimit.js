import rateLimit, { ipKeyGenerator } from "express-rate-limit";

const keyByUser = (req) => (req.user?._id ? `user:${req.user._id}` : ipKeyGenerator(req.ip));

const json = (message) => (req, res) => res.status(429).json({ message });

// Burst protection for expensive AI endpoints (the daily cap lives in utils/quota.js).
export const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 3,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  keyGenerator: keyByUser,
  handler: json("Too many AI requests. Please wait a minute and try again."),
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: json("Too many sign-in attempts. Please try again later."),
});

export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: json("Too many requests. Please slow down."),
});
