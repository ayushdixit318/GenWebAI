import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import connectDb from "./config/db.js";
import authRouter from "./routes/authroutes.js";
import userRouter from "./routes/userroutes.js";
import websiteRouter from "./routes/websiteroutes.js";
import { apiLimiter } from "./middleware/rateLimit.js";

const REQUIRED_ENV = ["MONGODB_URL", "JWT_SECRET", "OPENROUTER_API_KEY", "FRONTEND_URL", "FIREBASE_PROJECT_ID"];
const missing = REQUIRED_ENV.filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`Missing required environment variables: ${missing.join(", ")}`);
  process.exit(1);
}

const app = express();

// Render (and most PaaS) sit behind a proxy; needed for secure cookies and correct client IPs.
// Use TRUST_PROXY=2 if requests also pass through the Vercel /api proxy.
app.set("trust proxy", Number(process.env.TRUST_PROXY) || 1);

// FRONTEND_URL may be a comma-separated list, e.g. "https://app.vercel.app,http://localhost:5173"
const allowedOrigins = process.env.FRONTEND_URL.split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin(origin, cb) {
      // Allow same-origin / server-to-server requests (no Origin header) and listed origins.
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      return cb(null, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Body limit is large enough for a full generated HTML page saved from the code editor.
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", uptime: Math.round(process.uptime()) });
});

app.use("/api", apiLimiter);
app.use("/api/auth", authRouter);
app.use("/api/user", userRouter);
app.use("/api/website", websiteRouter);

app.use("/api", (req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Central error handler (malformed JSON, payload too large, uncaught async errors).
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === "entity.too.large") {
    return res.status(413).json({ message: "Request is too large" });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid JSON body" });
  }
  console.error("Unhandled error:", err);
  res.status(500).json({ message: "Internal server error" });
});

const port = process.env.PORT || 8000;

connectDb()
  .then(() => {
    app.listen(port, () => {
      console.log(`Server is running on port ${port}`);
    });
  })
  .catch((error) => {
    console.error("Failed to connect to MongoDB:", error.message);
    process.exit(1);
  });
