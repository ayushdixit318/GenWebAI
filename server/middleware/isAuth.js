import jwt from "jsonwebtoken";
import User from "../models/usermodel.js";

const isAuth = async (req, res, next) => {
  const token = req.cookies?.token;
  if (!token) {
    return res.status(401).json({ message: "Please sign in to continue" });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: "Your session has expired. Please sign in again." });
  }

  try {
    const user = await User.findById(decoded.id).select("-__v");
    if (!user) {
      return res.status(401).json({ message: "Account not found. Please sign in again." });
    }
    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
};

export default isAuth;
