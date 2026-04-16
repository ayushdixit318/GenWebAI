import express from "express";
import { googleauth, logout } from "../controllers/authcontroller.js";

const authRouter = express.Router();
authRouter.post("/google",googleauth);
authRouter.post("/logout",logout);  


export default authRouter;