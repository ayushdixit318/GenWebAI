import { getRemaining } from "../utils/quota.js";

export const toPublicUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  avatar: user.avatar,
  usage: getRemaining(user),
});

export const getCurrentUser = (req, res) => {
  return res.json({ user: toPublicUser(req.user) });
};
