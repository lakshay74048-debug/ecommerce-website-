import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import authRouter from "./routes/auth";
import accountRouter from "./routes/account";
import catalogRouter from "./routes/catalog";
import ordersRouter from "./routes/orders";
import adminRouter from "./routes/admin";
import miscRouter from "./routes/misc";

const app = express();
app.set("trust proxy", 1);
const port = Number(process.env.PORT || 4000);

const allowedOrigins = (
  process.env.CORS_ORIGINS || "http://localhost:3000,http://127.0.0.1:3000"
)
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      }
    },
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization"],
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.get("/", (_req, res) => {
  res.json({
    service: "KAIRA E-Commerce API",
    status: "running",
    health: "/api/health",
  });
});

app.use("/api/auth", authRouter);
app.use("/api", accountRouter);
app.use("/api", catalogRouter);
app.use("/api", ordersRouter);
app.use("/api/admin", adminRouter);
app.use("/api", miscRouter);

app.use((_req, res) => {
  res.status(404).json({ error: "API route not found" });
});

app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error("Unhandled API error:", err);
    res.status(500).json({ error: err.message || "Internal server error" });
  }
);

app.listen(port, () => {
  console.log(`KAIRA Backend API listening on http://localhost:${port}`);
});
