const helmet = require("helmet");
const express = require("express");
const { Pool } = require("pg");
const cors = require("cors");
require("dotenv").config();

const app = express();

// SECURITY
app.use(helmet({
    contentSecurityPolicy: false
}));

// ROUTES
const articlesRouter = require("./routes/articles");
const authRouter = require("./routes/auth");
const aiRouter = require("./routes/ai");
// CORS CONFIGURATION
app.use(cors({
    origin: [
        process.env.FRONTEND_URL,
        "https://timonews.vercel.app",
        "https://kscope-news.vercel.app",
        "http://127.0.0.1:5500",
        "http://localhost:5500"
    ].filter(Boolean),
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

// JSON CONFIGURATION
app.use(express.json({ limit: "10mb" }));

// API ROUTES
app.use("/api/articles", articlesRouter);
app.use("/api/auth", authRouter);
app.use("/api/ai", aiRouter);
// STATIC UPLOADS
app.use("/uploads", express.static("uploads"));

// DATABASE CONNECTION
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
        rejectUnauthorized: false
    }
});

// TEST ROUTES
app.get("/test-route", (req, res) => {
    res.send("K SCOPE routes are working!");
});

app.get("/", (req, res) => {
    res.send("K SCOPE Backend is running!");
});

// TEST DATABASE
app.get("/test-db", async (req, res) => {
    try {
        const result = await pool.query("SELECT NOW()");

        res.json({
            message: "Supabase connected successfully!",
            time: result.rows[0].now
        });

    } catch (error) {
        console.error("DATABASE ERROR:", error.message);

        res.status(500).json({
            message: "Database connection failed.",
            error: error.message
        });
    }
});

// START SERVER
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`K SCOPE server running on port ${PORT}`);
});