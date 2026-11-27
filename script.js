const API_URL="https://hacker-news.firebaseio.com/v0";

let allStories = [];

const container = document.getElementById("problemsContainer");
const searchInput = document.getElementById("searchInput");
const searchButton = document.getElementById("searchButton");
const sortSelect = document.getElementById("sortSelect");
const statusMessage = document.getElementById("statusMessage");
const retryButton = document.getElementById("retryButton");

// const fetch and validate response

async function fetchData(url){
    const response = await fetch(url);

    if(!response.ok){
        throw new Error(`API request failed: ${response.status}`)
    }

    return await response.json();
}


// load community questions
async function loadProblems() {
    container.textContent = "Loading discussions...";
    statusMessage.textContent = "";
    retryButton.hidden = true;

    try {
        const ids = await fetchData(`${API_URL}/askstories.json`);

        if (!Array.isArray(ids) || ids.length === 0) {
            throw new Error("No valid story IDs received.");
        }

        const results = await Promise.allSettled(
            ids.slice(0, 30).map(id =>
                fetchData(`${API_URL}/item/${id}.json`)
            )
        );

        allStories = results
            .filter(result => result.status === "fulfilled")
            .map(result => result.value)
            .filter(story =>
                story &&
                typeof story.id === "number" &&
                typeof story.title === "string"
            );

        if (allStories.length === 0) {
            throw new Error("No discussions could be loaded.");
        }

        displayStories();

        statusMessage.textContent =
            `Successfully loaded ${allStories.length} discussions.`;

    } catch (error) {
        console.error("Loading error:", error);

        container.textContent =
            "Sorry! We couldn't load discussions. Please check your internet connection and try again.";

        statusMessage.textContent = "Unable to retrieve community data.";
        retryButton.hidden = false;
    }
}

// display, search and sort discussions

function displayStories() {
    const keyword = searchInput.value.trim().toLowerCase();

    let filteredStories = allStories.filter(story => {
        const title = story.title || "";
        const description = story.text || "";

        return(
            title.toLowerCase().includes(keyword) ||
            description.toLowerCase().includes(keyword) 
        );
    });
    
    const sortOption = sortSelect.value;

    if(sortOption === "comments"){
        filteredStories.sort(
            (a,b) =>(b.descendants || 0) - (a.descendants || 0)
        );
    }else if (sortOption === "newest"){
        filteredStories.sort(
            (a,b) =>(b.time || 0) - (a.time || 0)
        );
    }

    container.replaceChildren();

    if(filteredStories.length === 0){
        container.textContent = 
        "No discussions found. Try another keyword.";
        statusMessage.textContent = "No Matching results.";
        return;
    }

    filteredStories.forEach(story =>{
        const card = document.createElement("div");
        card.className = "problem-card";

        const title = document.createElement("h3");
        title.textContent = story.title;

        const details = document.createElement("p");
        details.textContent =
        `by ${story.by || "Unknown"} | ${story.descendants || 0} comments`;

        const link = document.createElement("a");
        link.href=
                `https://news.ycombinator.com/item?id=${story.id}`;
                link.target = "_blank";
                link.rel = "noopener norerefferer";
                link.textContent = "View Discussion";

                card.append(title, details, link);
                container.appendChild(card);

    });

    statusMessage.textContent = 
       `Showing ${filteredStories.length} discussions.`;

}

// search interaction

searchButton.addEventListener("click", displayStories);

searchInput.addEventListener("keyword", event =>{
    if (event.key == "Enter"){
        displayStories();
    }
})


// Sorting Interaction 
sortSelect.addEventListener("change, displayStories");

// retry interaction
retryButton.addEventListener("click", loadProblems);

// start application
loadProblems();

