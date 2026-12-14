const API_URL = "https://timonews-backend.onrender.com/api/articles";
const newsList = document.getElementById("news-list");
const newsGrid = document.getElementById("published-news-grid");

let allArticles = [];

// Convert publishing date into relative time
function getRelativeTime(date) {
    if (!date) return "";

    const published = new Date(date);

    if (isNaN(published.getTime())) return "";

    const now = new Date();
    const seconds = Math.floor((now - published) / 1000);

    if (seconds < 60) return "Just now";

    const minutes = Math.floor(seconds / 60);

    if (minutes < 60) {
        return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
    }

    const hours = Math.floor(minutes / 60);

    if (hours < 24) {
        return `${hours} hour${hours === 1 ? "" : "s"} ago`;
    }

    const days = Math.floor(hours / 24);

    if (days === 1) return "Yesterday";

    if (days < 7) return `${days} days ago`;

    return published.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

// Display articles
function renderArticles(container, articles) {
    if (!container) return;

    if (articles.length === 0) {
        container.innerHTML = "<p>No matching articles found.</p>";
        return;
    }

    container.innerHTML = articles.map(article => `
        <article class="news-card">

            ${(article.image_url || article.image) ? `
                <img
                    src="${article.image_url || article.image}"
                    alt="${article.title}"
                    style="width:100%; height:200px; object-fit:cover;"
                >
            ` : ""}

            <div class="news-info">
                <span>${article.category}</span>

                <h3>${article.title}</h3>

                <p>${(article.content || "").substring(0, 120)}...</p>

                <small class="publish-time"
                    data-date="${article.created_at || ""}">
                    ${getRelativeTime(article.created_at)}
                </small>

                <br>

                <a href="article.html?id=${article.id}">Read More</a>

            </div>

        </article>
    `).join("");
}

// Load articles from backend
async function loadArticles() {
    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Failed to load articles");
        }

        allArticles = await response.json();

        // Homepage
        if (newsGrid) {
            renderArticles(newsGrid, allArticles);
        }

        // Category page
        if (newsList) {
            const params = new URLSearchParams(window.location.search);
            const category = params.get("name");

            const filteredArticles = allArticles.filter(article =>
                !category ||
                article.category.toLowerCase() === category.toLowerCase()
            );

            renderArticles(newsList, filteredArticles);
        }

    } catch (error) {
        console.error("News loading error:", error);

        if (newsGrid) {
            newsGrid.innerHTML = "<p>Unable to load news. Please try again.</p>";
        }

        if (newsList) {
            newsList.innerHTML = "<p>Unable to load news. Please try again.</p>";
        }
    }
}

// Search articles by headline, category or content
function searchNews() {
    const input = document.getElementById("searchInput");

    if (!input) return;

    const searchTerm = input.value.toLowerCase().trim();

    if (!newsGrid) return;

    const results = allArticles.filter(article => {
        const title = (article.title || "").toLowerCase();
        const category = (article.category || "").toLowerCase();
        const content = (article.content || "").toLowerCase();

        return (
            title.includes(searchTerm) ||
            category.includes(searchTerm) ||
            content.includes(searchTerm)
        );
    });

    renderArticles(newsGrid, results);
}

// Search when visitor presses Enter
const searchInput = document.getElementById("searchInput");

if (searchInput) {
    searchInput.addEventListener("keydown", function(event) {
        if (event.key === "Enter") {
            event.preventDefault();
            searchNews();
        }
    });
}

// Load articles when page opens
loadArticles();

// Automatically update publishing times every minute
setInterval(() => {
    document.querySelectorAll(".publish-time").forEach(element => {
        const date = element.getAttribute("data-date");

        if (date) {
            element.textContent = getRelativeTime(date);
        }
    });
}, 60000);