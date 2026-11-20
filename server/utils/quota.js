import User from "../models/usermodel.js";

// Per-user daily caps so a single account can't drain the OpenRouter key.
export const LIMITS = {
  generations: Number(process.env.DAILY_GENERATION_LIMIT) || 10,
  updates: Number(process.env.DAILY_UPDATE_LIMIT) || 30,
};

const today = () => new Date().toISOString().slice(0, 10); // UTC day

/**
 * Atomically reserves one unit of quota. Returns the remaining count, or null if the
 * limit is reached. Call releaseQuota() if the AI request fails so the user isn't charged.
 * @param {import("mongoose").Types.ObjectId} userId
 * @param {"generations" | "updates"} kind
 */
export const reserveQuota = async (userId, kind) => {
  const day = today();
  // Reset counters on the first request of a new day.
  await User.updateOne(
    { _id: userId, "usage.day": { $ne: day } },
    { $set: { "usage.day": day, "usage.generations": 0, "usage.updates": 0 } }
  );
  const user = await User.findOneAndUpdate(
    { _id: userId, "usage.day": day, [`usage.${kind}`]: { $lt: LIMITS[kind] } },
    { $inc: { [`usage.${kind}`]: 1 } },
    { returnDocument: "after" }
  );
  if (!user) return null;
  return LIMITS[kind] - user.usage[kind];
};

export const releaseQuota = async (userId, kind) => {
  await User.updateOne(
    { _id: userId, "usage.day": today(), [`usage.${kind}`]: { $gt: 0 } },
    { $inc: { [`usage.${kind}`]: -1 } }
  );
};

/** Remaining quota for display; does not modify anything. */
export const getRemaining = (user) => {
  const sameDay = user?.usage?.day === today();
  return {
    generations: LIMITS.generations - (sameDay ? user.usage.generations || 0 : 0),
    updates: LIMITS.updates - (sameDay ? user.usage.updates || 0 : 0),
    limits: LIMITS,
  };
};
