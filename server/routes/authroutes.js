import express from "express";
import { googleauth, logout } from "../controllers/authcontroller.js";
import { authLimiter } from "../middleware/rateLimit.js";

const authRouter = express.Router();

authRouter.post("/google", authLimiter, googleauth);
authRouter.post("/logout", logout);

export default authRouter;
