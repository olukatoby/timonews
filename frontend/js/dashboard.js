const newsForm = document.getElementById("newsForm");
const message = document.getElementById("message");
const articlesList = document.getElementById("articles-list");

const API_URL = "https://timonews-backend.onrender.com/api/articles";
const adminToken = sessionStorage.getItem("adminToken");

// Check admin session
if (!adminToken) {
    window.location.replace("admin.html");
}

// Show messages
function showMessage(text, color = "green") {
    if (!message) return;

    message.textContent = text;
    message.style.color = color;
}

// Headers for protected requests
function getAuthHeaders() {
    return {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${adminToken}`
    };
}

// Handle expired or invalid sessions
function handleAuthError(response) {
    if (response.status === 401) {
        sessionStorage.removeItem("adminToken");
        window.location.replace("admin.html");
        throw new Error("Your login session has expired.");
    }
}

// PUBLISH ARTICLE
if (newsForm) {
    newsForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const title = document.getElementById("title").value.trim();
        const category = document.getElementById("category").value;
        const content = document.getElementById("content").value.trim();
        const imageFile = document.getElementById("image")?.files[0];

        // Check whether Breaking News is selected
        const isBreaking = document.getElementById("isBreaking")?.checked || false;

        try {
            let image_url = null;

            if (imageFile) {
                image_url = await new Promise((resolve, reject) => {
                    const reader = new FileReader();

                    reader.onload = () => resolve(reader.result);
                    reader.onerror = () => reject(
                        new Error("Image could not be read.")
                    );

                    reader.readAsDataURL(imageFile);
                });
            }

            showMessage("Publishing article...", "white");

            const response = await fetch(API_URL, {
                method: "POST",
                headers: getAuthHeaders(),
                body: JSON.stringify({
                    title,
                    category,
                    content,
                    image_url,
                    author: "K SCOPE",
                    is_breaking: isBreaking
                })
            });

            handleAuthError(response);

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Publishing failed.");
            }

            showMessage(
                isBreaking
                    ? "Breaking News published successfully! It will remain in the ticker for six hours."
                    : "Article published successfully!"
            );

            newsForm.reset();
            loadArticles();

        } catch (error) {
            console.error(error);
            showMessage(error.message, "red");
        }
    });
}

// EDIT ARTICLE
async function editArticle(article) {
    const title = prompt("Enter new headline:", article.title);

    if (title === null) return;

    const category = prompt("Enter new category:", article.category);

    if (category === null) return;

    const content = prompt("Enter new article content:", article.content);

    if (content === null) return;

    try {
        const response = await fetch(`${API_URL}/${article.id}`, {
            method: "PUT",
            headers: getAuthHeaders(),
            body: JSON.stringify({
                title: title.trim(),
                category: category.trim(),
                content: content.trim(),
                image_url: article.image_url || null,
                is_breaking: article.is_breaking === true
            })
        });

        handleAuthError(response);

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Update failed.");
        }

        showMessage("Article updated successfully!");
        loadArticles();

    } catch (error) {
        showMessage(error.message, "red");
    }
}

// DELETE ARTICLE
async function deleteArticle(id) {
    const confirmDelete = confirm(
        "Are you sure you want to permanently delete this article?"
    );

    if (!confirmDelete) return;

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: "DELETE",
            headers: getAuthHeaders()
        });

        handleAuthError(response);

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Delete failed.");
        }

        showMessage("Article deleted successfully!");
        loadArticles();

    } catch (error) {
        showMessage(error.message, "red");
    }
}

// LOAD ARTICLES AND STATISTICS
async function loadArticles() {
    if (!articlesList) return;

    articlesList.textContent = "Loading articles...";

    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Could not retrieve articles.");
        }

        const articles = await response.json();

        document.getElementById("totalArticles").textContent =
            articles.length;

        document.getElementById("publishedArticles").textContent =
            articles.length;

        document.getElementById("draftArticles").textContent = 0;

        articlesList.innerHTML = "";

        if (articles.length === 0) {
            articlesList.textContent = "No published articles yet.";
            return;
        }

        articles.forEach(article => {
            const item = document.createElement("div");

            item.style.padding = "20px";
            item.style.margin = "15px 0";
            item.style.border = "1px solid #444";
            item.style.borderRadius = "8px";

            const title = document.createElement("h3");
            title.textContent = article.title;

            const category = document.createElement("p");
            category.textContent = "Category: " + article.category;

            const author = document.createElement("p");
            author.textContent = "Author: " +
                (article.author || "K SCOPE");

            const date = document.createElement("p");
            date.textContent = new Date(
                article.created_at
            ).toLocaleDateString();

            const breakingStatus = document.createElement("p");

            if (
                article.is_breaking === true &&
                article.breaking_until &&
                new Date(article.breaking_until) > new Date()
            ) {
                breakingStatus.textContent = "BREAKING NEWS - Active";
                breakingStatus.style.color = "#ff3333";
                breakingStatus.style.fontWeight = "bold";
            } else {
                breakingStatus.textContent = "Regular News";
                breakingStatus.style.color = "#aaa";
            }

            const editButton = document.createElement("button");
            editButton.textContent = "Edit Article";
            editButton.onclick = () => editArticle(article);

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Delete Article";
            deleteButton.style.background = "#b00020";
            deleteButton.style.marginLeft = "10px";
            deleteButton.onclick = () => deleteArticle(article.id);

            item.append(
                title,
                category,
                author,
                date,
                breakingStatus,
                editButton,
                deleteButton
            );

            articlesList.appendChild(item);
        });

    } catch (error) {
        console.error(error);
        articlesList.textContent = "Failed to load articles.";
    }
}

loadArticles();