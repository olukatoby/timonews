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
        .isIn([
            "Politics",
            "Entertainment",
            "Sports",
            "Technology",
            "Business",
            "Opinion",
            "Counties",
            "World"
        ])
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


// GET ACTIVE BREAKING NEWS
router.get("/breaking", async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, title, created_at, breaking_until
             FROM articles
             WHERE published = TRUE
             AND is_breaking = TRUE
             AND breaking_until > NOW()
             ORDER BY created_at DESC`
        );

        res.json(result.rows);

    } catch (error) {
        console.error("GET BREAKING NEWS ERROR:", error.message);
        res.status(500).json({ message: "Unable to load breaking news." });
    }
});


// GET TRENDING NEWS
router.get("/trending", async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT *
             FROM articles
             WHERE published = TRUE
             ORDER BY views DESC, created_at DESC
             LIMIT 4`
        );

        res.json(result.rows);

    } catch (error) {
        console.error("GET TRENDING NEWS ERROR:", error.message);
        res.status(500).json({ message: "Unable to load trending news." });
    }
});


// GET ALL PUBLISHED ARTICLES
router.get("/", async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT *
             FROM articles
             WHERE published = TRUE
             ORDER BY created_at DESC`
        );

        res.json(result.rows);

    } catch (error) {
        console.error("GET ARTICLES ERROR:", error.message);
        res.status(500).json({ message: "Unable to load articles." });
    }
});


// GET ONE ARTICLE AND COUNT ITS VIEW
router.get("/:id", async (req, res) => {
    try {
        const result = await pool.query(
            `UPDATE articles
             SET views = COALESCE(views, 0) + 1
             WHERE id = $1
             AND published = TRUE
             RETURNING *`,
            [req.params.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Article not found"
            });
        }

        res.json(result.rows[0]);

    } catch (error) {
        console.error("GET ARTICLE ERROR:", error.message);
        res.status(500).json({ message: "Unable to load article." });
    }
});


// PUBLISH ARTICLE
router.post("/", verifyAdmin, validateArticle, checkValidation, async (req, res) => {
    try {
        const {
            title,
            category,
            content,
            image_url,
            author,
            is_breaking
        } = req.body;

        const breaking = is_breaking === true;

        const result = await pool.query(
            `INSERT INTO articles
            (
                title,
                category,
                content,
                image_url,
                author,
                is_breaking,
                breaking_until,
                views
            )
            VALUES (
                $1, $2, $3, $4, $5, $6,
                CASE WHEN $6 = TRUE
                THEN NOW() + INTERVAL '6 hours'
                ELSE NULL END,
                0
            )
            RETURNING *`,
            [
                title,
                category,
                content,
                image_url || null,
                author || "K SCOPE",
                breaking
            ]
        );

        res.status(201).json({
            message: "Article published successfully!",
            article: result.rows[0]
        });

    } catch (error) {
        console.error("PUBLISH ERROR:", error.message);
        res.status(500).json({ message: "Unable to publish article." });
    }
});


// EDIT ARTICLE
router.put("/:id", verifyAdmin, validateArticle, checkValidation, async (req, res) => {
    try {
        const {
            title,
            category,
            content,
            image_url,
            is_breaking
        } = req.body;

        const breaking = is_breaking === true;

        const result = await pool.query(
            `UPDATE articles
             SET title = $1,
                 category = $2,
                 content = $3,
                 image_url = $4,
                 is_breaking = $5,
                 breaking_until = CASE
                    WHEN $5 = TRUE
                    THEN NOW() + INTERVAL '6 hours'
                    ELSE NULL
                 END
             WHERE id = $6
             RETURNING *`,
            [
                title,
                category,
                content,
                image_url || null,
                breaking,
                req.params.id
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Article not found"
            });
        }

        res.json({
            message: "Article updated successfully!",
            article: result.rows[0]
        });

    } catch (error) {
        console.error("UPDATE ERROR:", error.message);
        res.status(500).json({ message: "Unable to update article." });
    }
});


// DELETE ARTICLE
router.delete("/:id", verifyAdmin, async (req, res) => {
    try {
        const result = await pool.query(
            "DELETE FROM articles WHERE id = $1 RETURNING *",
            [req.params.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Article not found"
            });
        }

        res.json({
            message: "Article deleted successfully!"
        });

    } catch (error) {
        console.error("DELETE ERROR:", error.message);
        res.status(500).json({ message: "Unable to delete article." });
    }
});


module.exports = router;