const API_URL = "https://timonews-backend.onrender.com/api/articles";

const newsList = document.getElementById("news-list");
const newsGrid = document.getElementById("published-news-grid");
const breakingNewsList = document.getElementById("breaking-news-list");

let allArticles = [];

// RELATIVE TIME
function getRelativeTime(date) {
    if (!date) return "";

    const published = new Date(date);

    if (isNaN(published.getTime())) return "";

    const seconds = Math.floor((new Date() - published) / 1000);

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


// DISPLAY NEWS ARTICLES
function renderArticles(container, articles) {
    if (!container) return;

    if (articles.length === 0) {
        container.innerHTML = "<p>No matching articles found.</p>";
        return;
    }

    container.innerHTML = articles.map((article, index) => `
        <article class="news-card">

            ${(article.image_url || article.image) ? `
                <img
                    src="${article.image_url || article.image}"
                    alt="${article.title || "News image"}"
                    width="600"
                    height="400"
                    loading="${index === 0 ? "eager" : "lazy"}"
                    fetchpriority="${index === 0 ? "high" : "auto"}"
                    decoding="async"
                    style="width:100%; height:200px; object-fit:cover; display:block;"
                >
            ` : ""}

            <div class="news-info">

                <span>${article.category || ""}</span>

                <h3>${article.title || ""}</h3>

                <p>${(article.content || "").substring(0, 120)}...</p>

                <small class="publish-time"
                    data-date="${article.created_at || ""}">
                    ${getRelativeTime(article.created_at)}
                </small>

                <br>

                <a href="article.html?id=${encodeURIComponent(article.id)}">
                    Read More
                </a>

            </div>

        </article>
    `).join("");
}


// LOAD PUBLISHED ARTICLES
async function loadArticles() {
    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Failed to load articles");
        }

        allArticles = await response.json();

        if (newsGrid) {
            renderArticles(newsGrid, allArticles);
        }

        if (newsList) {
            const params = new URLSearchParams(window.location.search);
            const category = params.get("name");

            const filteredArticles = allArticles.filter(article =>
                !category ||
                (article.category || "").toLowerCase() === category.toLowerCase()
            );

            renderArticles(newsList, filteredArticles);
        }

    } catch (error) {
        console.error("News loading error:", error);

        if (newsGrid) {
            newsGrid.innerHTML =
                "<p>Unable to load news. Please try again.</p>";
        }

        if (newsList) {
            newsList.innerHTML =
                "<p>Unable to load news. Please try again.</p>";
        }
    }
}


// LOAD BREAKING NEWS
async function loadBreakingNews() {
    if (!breakingNewsList) return;

    try {
        const response = await fetch(`${API_URL}/breaking`);

        if (!response.ok) {
            throw new Error("Failed to load breaking news");
        }

        const breakingArticles = await response.json();

        breakingNewsList.replaceChildren();

        if (!Array.isArray(breakingArticles) || breakingArticles.length === 0) {
            const message = document.createElement("span");
            message.textContent = "No breaking news at the moment.";
            breakingNewsList.appendChild(message);
            return;
        }

        breakingArticles.forEach((article, index) => {

            const link = document.createElement("a");

            link.href = `article.html?id=${encodeURIComponent(article.id)}`;
            link.textContent = article.title;
            link.className = "breaking-headline";

            link.setAttribute(
                "aria-label",
                `Read breaking news: ${article.title}`
            );

            breakingNewsList.appendChild(link);

            if (index < breakingArticles.length - 1) {
                const separator = document.createElement("span");

                separator.textContent = "  |  ";
                separator.className = "breaking-separator";

                breakingNewsList.appendChild(separator);
            }

        });

    } catch (error) {
        console.error("Breaking news loading error:", error);

        breakingNewsList.replaceChildren();

        const message = document.createElement("span");
        message.textContent = "Breaking news is temporarily unavailable.";

        breakingNewsList.appendChild(message);
    }
}


// SEARCH NEWS
function searchNews() {
    const input = document.getElementById("searchInput");

    if (!input || !newsGrid) return;

    const searchTerm = input.value.toLowerCase().trim();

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


// SEARCH USING ENTER KEY
const searchInput = document.getElementById("searchInput");

if (searchInput) {
    searchInput.addEventListener("keydown", function(event) {
        if (event.key === "Enter") {
            event.preventDefault();
            searchNews();
        }
    });
}


// LOAD NEWS
loadArticles();


// LOAD BREAKING NEWS
loadBreakingNews();


// REFRESH BREAKING NEWS EVERY 30 SECONDS
setInterval(loadBreakingNews, 30000);


// UPDATE RELATIVE PUBLISHING TIMES
setInterval(() => {

    document.querySelectorAll(".publish-time").forEach(element => {

        const date = element.getAttribute("data-date");

        if (date) {
            element.textContent = getRelativeTime(date);
        }

    });

}, 60000);