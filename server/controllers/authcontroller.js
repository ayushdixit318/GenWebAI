import jwt from "jsonwebtoken";
import { verifyFirebaseIdToken } from "../config/firebaseAdmin.js";
import User from "../models/usermodel.js";
import { toPublicUser } from "./usercontroller.js";

const SESSION_MS = 7 * 24 * 60 * 60 * 1000;

// In production the client (Vercel) and API (Render) are on different sites, so the cookie
// must be SameSite=None; Secure. Locally we stay on http with SameSite=Lax.
const cookieOptions = () => {
  const isProd = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    path: "/",
  };
};

export const googleauth = async (req, res) => {
  const { idToken } = req.body || {};
  if (!idToken || typeof idToken !== "string") {
    return res.status(400).json({ message: "Missing Google sign-in token" });
  }

  let decoded;
  try {
    decoded = await verifyFirebaseIdToken(idToken);
  } catch (error) {
    console.warn("Firebase ID token verification failed:", error.code || error.message);
    return res.status(401).json({ message: "Google sign-in could not be verified. Please try again." });
  }

  // Identity comes ONLY from the verified token, never from the request body.
  const { uid, email, email_verified: emailVerified, name, picture } = decoded;
  if (!email || !emailVerified) {
    return res.status(401).json({ message: "Your Google account email is not verified." });
  }

  try {
    const normalizedEmail = email.toLowerCase();
    const user = await User.findOneAndUpdate(
      { email: normalizedEmail },
      {
        $set: {
          firebaseUid: uid,
          name: name || normalizedEmail.split("@")[0],
          ...(picture ? { avatar: picture } : {}),
        },
        $setOnInsert: { email: normalizedEmail },
      },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
    res.cookie("token", token, { ...cookieOptions(), maxAge: SESSION_MS });

    return res.status(200).json({ message: "Login successful", user: toPublicUser(user) });
  } catch (error) {
    console.error("Google auth error:", error);
    return res.status(500).json({ message: "Sign-in failed. Please try again." });
  }
};

export const logout = (req, res) => {
  res.clearCookie("token", cookieOptions());
  return res.status(200).json({ message: "Logout successful" });
};
