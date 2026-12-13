const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const verifyAdmin = require("../middleware/auth");
const { body, validationResult } = require("express-validator");

const validateArticle = [
    body("title")
        .trim()
        .notEmpty()
        .withMessage("Article title is required.")
        .isLength({ max: 200 })
        .withMessage("Title must not exceed 200 characters."),

    body("category")
        .isIn(["Politics", "Sports", "Technology", "Business", "Opinion", "Counties"])
        .withMessage("Invalid article category."),

    body("content")
        .trim()
        .notEmpty()
        .withMessage("Article content is required.")
];

function checkValidation(req, res, next) {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            errors: errors.array()
        });
    }

    next();
}

// GET ALL PUBLISHED ARTICLES (PUBLIC)
router.get("/", async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM articles WHERE published = TRUE ORDER BY created_at DESC"
        );

        res.json(result.rows);
    } catch (error) {
        console.error("GET ARTICLES ERROR:", error.message);
        res.status(500).json({ message: error.message });
    }
});

// GET ONE ARTICLE (PUBLIC)
router.get("/:id", async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM articles WHERE id = $1 AND published = TRUE",
            [req.params.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: "Article not found" });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error("GET ARTICLE ERROR:", error.message);
        res.status(500).json({ message: error.message });
    }
});

// PUBLISH ARTICLE (ADMIN ONLY)
router.post("/", verifyAdmin, validateArticle, checkValidation, async (req, res) => {
    try {
        const { title, category, content, image_url, author } = req.body;

        const result = await pool.query(
            `INSERT INTO articles
            (title, category, content, image_url, author)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING *`,
            [title, category, content, image_url || null, author || "K SCOPE"]
        );

        res.status(201).json({
            message: "Article published successfully!",
            article: result.rows[0]
        });
    } catch (error) {
        console.error("PUBLISH ERROR:", error.message);
        res.status(500).json({ message: error.message });
    }
});

// EDIT ARTICLE (ADMIN ONLY)
router.put("/:id", verifyAdmin, validateArticle, checkValidation, async (req, res) => {
    try {
        const { title, category, content, image_url } = req.body;

        const result = await pool.query(
            `UPDATE articles
             SET title = $1,
                 category = $2,
                 content = $3,
                 image_url = $4
             WHERE id = $5
             RETURNING *`,
            [title, category, content, image_url || null, req.params.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: "Article not found" });
        }

        res.json({
            message: "Article updated successfully!",
            article: result.rows[0]
        });
    } catch (error) {
        console.error("UPDATE ERROR:", error.message);
        res.status(500).json({ message: error.message });
    }
});

// DELETE ARTICLE (ADMIN ONLY)
router.delete("/:id", verifyAdmin, async (req, res) => {
    try {
        const result = await pool.query(
            "DELETE FROM articles WHERE id = $1 RETURNING *",
            [req.params.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: "Article not found" });
        }

        res.json({ message: "Article deleted successfully!" });
    } catch (error) {
        console.error("DELETE ERROR:", error.message);
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;