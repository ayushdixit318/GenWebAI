import express from "express";
import isAuth from "../middleware/isAuth.js";
import { aiLimiter } from "../middleware/rateLimit.js";
import {
  changes,
  deleteWebsite,
  deploy,
  generateWebsite,
  getAll,
  getBySlug,
  getWebsiteById,
  saveCode,
} from "../controllers/websitecontroller.js";

const websiteRouter = express.Router();

// Public: deployed sites are viewable by anyone.
websiteRouter.get("/get-by-slug/:slug", getBySlug);

websiteRouter.post("/generate", isAuth, aiLimiter, generateWebsite);
websiteRouter.post("/update/:id", isAuth, aiLimiter, changes);
websiteRouter.get("/get-by-id/:id", isAuth, getWebsiteById);
websiteRouter.get("/get-all", isAuth, getAll);
websiteRouter.put("/save/:id", isAuth, saveCode);
websiteRouter.post("/deploy/:id", isAuth, deploy);
websiteRouter.delete("/delete/:id", isAuth, deleteWebsite);

export default websiteRouter;
