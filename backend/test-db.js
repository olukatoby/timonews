const pool = require("./config/db");

async function testConnection() {
    try {
        const result = await pool.query("SELECT NOW()");

        console.log("SUCCESS! Supabase is connected.");
        console.log("Database time:", result.rows[0].now);

    } catch (error) {
        console.error("CONNECTION FAILED:", error);

    } finally {
        await pool.end();
    }
}

testConnection();