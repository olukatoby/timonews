const express = require("express");
const router = express.Router();
const OpenAI = require("openai");
const pool = require("../config/db");
const { rateLimit } = require("express-rate-limit");

// Initialise OpenAI only when an API key is available.
const openai = process.env.OPENAI_API_KEY
    ? new OpenAI({
        apiKey: process.env.OPENAI_API_KEY
    })
    : null;

// AI rate limiter
const aiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: {
        message: "Too many AI requests. Try again later."
    }
});

// Check whether OpenAI is configured
function checkOpenAI(req, res, next) {
    if (!openai) {
        return res.status(503).json({
            status: "UNAVAILABLE",
            message: "K SCOPE AI is temporarily unavailable. Please try again later."
        });
    }

    next();
}

// TEST OPENAI
router.get("/test", checkOpenAI, async (req, res) => {
    try {
        const response = await openai.responses.create({
            model: "gpt-6.2-sol",
            input: "Say hello to K SCOPE in one sentence.",
            max_output_tokens: 100
        });

        res.json({
            status: "SUCCESS",
            answer: response.output_text
        });

    } catch (error) {
        console.error("OPENAI TEST ERROR:", error);

        res.status(error.status || 500).json({
            status: "FAILED",
            message: "OpenAI test failed."
        });
    }
});

// K SCOPE AI CHAT
router.post("/chat", aiLimiter, checkOpenAI, async (req, res) => {
    try {
        const { message } = req.body;

        if (!message || typeof message !== "string" || !message.trim()) {
            return res.status(400).json({
                message: "Please enter a question."
            });
        }

        if (message.length > 1500) {
            return res.status(400).json({
                message: "Maximum message length is 1500 characters."
            });
        }

        // GET PUBLISHED NEWS
        const result = await pool.query(
            `SELECT title, category, content, created_at
             FROM articles
             WHERE published = TRUE
             ORDER BY created_at DESC
             LIMIT 8`
        );

        const newsContext = result.rows.map(article => `
Headline: ${article.title}
Category: ${article.category}
Content: ${(article.content || "").substring(0, 1500)}
Published: ${article.created_at}
        `).join("\n");

        // SEND REQUEST TO OPENAI
        const response = await openai.responses.create({
            model: "gpt-6.2-sol",

            instructions: `
You are K SCOPE AI, the official assistant for K SCOPE,
a Kenyan digital news platform.

Answer questions about published K SCOPE news using the
provided articles.

You can also answer general questions about education,
technology, science, history, business and other subjects.

Never invent news or pretend an article contains information
that it does not.

Be helpful, accurate, neutral and easy to understand.

PUBLISHED K SCOPE NEWS:
${newsContext || "No published articles are available."}
            `,

            input: message.trim(),
            max_output_tokens: 500
        });

        res.json({
            answer: response.output_text
        });

    } catch (error) {
        console.error("K SCOPE AI CHAT ERROR:", error);

        res.status(error.status || 500).json({
            message: "AI request failed."
        });
    }
});

module.exports = router;