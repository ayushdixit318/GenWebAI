import express from "express";
import dotenv from "dotenv";
import connectDb from "./config/db.js";
import cookieParser from "cookie-parser";
import authRouter from "./routes/authroutes.js";
import userRouter from "./routes/userroutes.js";
import cors from "cors";
import websiteRouter from "./routes/websiteroutes.js";

dotenv.config();

const app = express();

app.use(express.json());
app.use(cookieParser());
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use((req, res, next) => {
  res.header('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.header('Cross-Origin-Embedder-Policy', 'require-corp');
  next();
});

app.use("/api/auth", authRouter);
app.use("/api/user", userRouter);
app.use("/api/website", websiteRouter);

connectDb();

const port = process.env.PORT || 5000;
app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});

app.post("/api/website/generate", async (req, res) => {
  const prompt = req.body.prompt || req.body.description;
  if (!prompt || !prompt.trim()) {
    return res.status(400).json({ error: "Website prompt is required" });
  }

  try {
    // ... generate website logic ...
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || "Generate failed" });
  }
});
