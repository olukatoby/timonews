document.querySelectorAll(".news-card, .latest-item").forEach(card => {
    card.addEventListener("click", () => {

        const title = card.querySelector("h3")?.textContent || "Latest News";
        const category = card.querySelector("span")?.textContent || "News";

        window.location.href =
            `article.html?title=${encodeURIComponent(title)}&category=${encodeURIComponent(category)}`;

    });
});