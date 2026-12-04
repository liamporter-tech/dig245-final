// [AI-Assisted: Copilot | 2026-11-10]
// Intent: Request nearby ALPR locations from the Node API and render them safely.
const searchForm = document.getElementById("camera-search");
const postalCodeInput = document.getElementById("postal-code");
const postalCodeField = document.getElementById("postal-code-field");
const searchMethodSelect = document.getElementById("search-method");
const radiusInput = document.getElementById("radius");
const statusMessage = document.getElementById("api-status");
const searchStatus = document.getElementById("search-status");
const resultsList = document.getElementById("camera-results");
const cameraResultsHeading = document.getElementById("camera-results-heading");
const cameraTotal = document.getElementById("camera-total-count");
const manufacturerCounts = document.getElementById("manufacturer-counts");
const backButton = document.getElementById("back-button");
const smallLogoLink = document.getElementById("small-logo-link");
const mainContent = document.querySelector("main");
const pageSections = Array.from(document.querySelectorAll("main > section"));
const pageButtons = Array.from(document.querySelectorAll("[data-page]"));
const pageHistory = [];
let activePage = null;
let isNavigatingBack = false;

// [AI-Assisted: Copilot | 2026-12-03]
// Intent: Track in-app navigation and update the selected page and header controls.
function showCurrentPage() {
    const requestedPage = window.location.hash.slice(1);
    const nextPage = pageSections.some((section) => section.id === requestedPage)
        ? requestedPage
        : "home";

    if (activePage && nextPage !== activePage) {
        if (isNavigatingBack) {
            isNavigatingBack = false;
        } else {
            pageHistory.push(activePage);
        }
    }

    activePage = nextPage;

    pageSections.forEach((section) => {
        section.hidden = section.id !== activePage;
    });

    backButton.hidden = activePage === "home";
    smallLogoLink.hidden = activePage === "home";
    mainContent.classList.toggle("pt-5", activePage !== "home");

    pageButtons.forEach((button) => {
        if (button.dataset.page === activePage) {
            button.setAttribute("aria-pressed", "true");
        } else {
            button.setAttribute("aria-pressed", "false");
        }
    });

    if (window.location.hash !== `#${activePage}`) {
        window.history.replaceState(null, "", `#${activePage}`);
    }
}

// [AI-Assisted: Copilot | 2026-11-10]
// Intent: Update the accessible status message during searches.
function setStatus(message) {
    statusMessage.textContent = message;
}

// [AI-Assisted: Copilot | 2026-11-30]
// Intent: Show and require the ZIP field only when that search method is selected.
function updatePostalCodeVisibility() {
    const usesPostalCode = searchMethodSelect.value === "zipcode";
    postalCodeField.hidden = !usesPostalCode;
    postalCodeField.classList.toggle("d-flex", usesPostalCode);
    postalCodeInput.required = usesPostalCode;
}

// [AI-Assisted: Copilot | 2026-11-10]
// Intent: Display returned OSM camera data without inserting untrusted HTML.
function renderCamera(camera) {
    const coordinates = camera.lat !== undefined && camera.lon !== undefined
        ? { lat: camera.lat, lon: camera.lon }
        : camera.center;

    if (!coordinates) {
        return null;
    }

    const item = document.createElement("li");
    const title = document.createElement("h3");
    const details = document.createElement("p");
    const mapLink = document.createElement("a");
    const tags = camera.tags || {};
    const cameraType = tags["surveillance:type"] || "ALPR/ANPR";
    const elementType = camera.type || "node";
    const cameraName = tags.name || tags.operator || tags.manufacturer
        || `${cameraType} camera (${elementType} ${camera.id})`;

    title.textContent = cameraName;
    details.textContent = `${cameraType} | ${Number(coordinates.lat).toFixed(5)}, ${Number(coordinates.lon).toFixed(5)}`;
    mapLink.href = `https://www.openstreetmap.org/${encodeURIComponent(elementType)}/${encodeURIComponent(camera.id)}`;
    mapLink.textContent = "View on OpenStreetMap";
    mapLink.target = "_blank";
    mapLink.rel = "noopener noreferrer";

    item.append(title, details, mapLink);
    return item;
}

// [AI-Assisted: Copilot | 2026-11-30]
// Intent: Summarize manufacturers and show only a selected manufacturer's camera details.
function renderResults(cameras) {
    resultsList.replaceChildren();
    cameraResultsHeading.hidden = true;
    cameraResultsHeading.textContent = "";
    manufacturerCounts.replaceChildren();
    let renderedCount = 0;
    const countsByManufacturer = new Map();
    const camerasByManufacturer = new Map();

    cameras.forEach((camera) => {
        const item = renderCamera(camera);
        if (item) {
            renderedCount += 1;

            const tags = camera.tags || {};
            const manufacturer = typeof tags.manufacturer === "string" && tags.manufacturer.trim()
                ? tags.manufacturer.trim()
                : "ALPR";
            countsByManufacturer.set(
                manufacturer,
                (countsByManufacturer.get(manufacturer) || 0) + 1
            );
            if (!camerasByManufacturer.has(manufacturer)) {
                camerasByManufacturer.set(manufacturer, []);
            }
            camerasByManufacturer.get(manufacturer).push(item);
        }
    });

    cameraTotal.textContent = String(renderedCount);

    if (renderedCount === 0) {
        const emptyResult = document.createElement("li");
        emptyResult.textContent = "No mapped ALPR/ANPR cameras were found in this area.";
        resultsList.append(emptyResult);

        const emptyRow = document.createElement("tr");
        const emptyCell = document.createElement("td");
        emptyCell.colSpan = 2;
        emptyCell.textContent = "No cameras found.";
        emptyRow.append(emptyCell);
        manufacturerCounts.append(emptyRow);
    } else {
        const selectionPrompt = "Select a manufacturer above to view its cameras.";
        cameraResultsHeading.textContent = selectionPrompt;
        cameraResultsHeading.hidden = false;
        let selectedManufacturerButton = null;

        Array.from(countsByManufacturer.entries())
            .sort((first, second) => second[1] - first[1] || first[0].localeCompare(second[0]))
            .forEach(([manufacturer, count]) => {
                const row = document.createElement("tr");
                const manufacturerCell = document.createElement("th");
                const countCell = document.createElement("td");
                const manufacturerButton = document.createElement("button");

                manufacturerCell.scope = "row";
                manufacturerButton.type = "button";
                manufacturerButton.className = "btn btn-link text-reset text-decoration-underline p-0";
                manufacturerButton.textContent = manufacturer;
                manufacturerButton.setAttribute("aria-pressed", "false");
                manufacturerButton.addEventListener("click", () => {
                    if (selectedManufacturerButton === manufacturerButton) {
                        selectedManufacturerButton = null;
                        manufacturerButton.setAttribute("aria-pressed", "false");
                        cameraResultsHeading.textContent = selectionPrompt;
                        resultsList.replaceChildren();
                        return;
                    }
                    if (selectedManufacturerButton) {
                        selectedManufacturerButton.setAttribute("aria-pressed", "false");
                    }
                    selectedManufacturerButton = manufacturerButton;
                    manufacturerButton.setAttribute("aria-pressed", "true");
                    cameraResultsHeading.textContent = `${manufacturer} cameras`;
                    resultsList.replaceChildren(...camerasByManufacturer.get(manufacturer));
                });
                manufacturerCell.append(manufacturerButton);
                countCell.textContent = `${count} ${count === 1 ? "camera" : "cameras"}`;
                row.append(manufacturerCell, countCell);
                manufacturerCounts.append(row);
            });
    }

    return renderedCount;
}

// [AI-Assisted: Copilot | 2026-11-18]
// Intent: Validate the selected search radius before geocoding a postal code or searching by location.
function getSearchRadius() {
    const radius = Number(radiusInput.value);

    if (!Number.isFinite(radius) || radius < 100 || radius > 25000) {
        throw new Error("Enter a search radius between 100 and 25,000 meters.");
    }

    return radius;
}

// [AI-Assisted: Copilot | 2026-11-18]
// Intent: Look up a postal code through the same-origin API before searching nearby cameras.
async function findPostalCodeLocation(postalCode) {
    const params = new URLSearchParams({ postalCode });
    const response = await fetch(`/api/geocode?${params}`);
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
        throw new Error("The location lookup returned an unexpected response.");
    }

    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.error || `Location lookup failed (${response.status}).`);
    }

    const lat = Number(data.lat);
    const lon = Number(data.lon);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90
        || !Number.isFinite(lon) || lon < -180 || lon > 180
        || typeof data.locationName !== "string" || !data.locationName.trim()) {
        throw new Error("The location lookup returned invalid location data.");
    }

    return { lat, lon, locationName: data.locationName.trim() };
}

// [AI-Assisted: Copilot | 2026-12-02]
// Intent: Keep connection errors actionable for local and Vercel deployments.
async function searchByPostalCode() {
    const postalCode = postalCodeInput.value.trim();
    let radius;

    try {
        if (!/^\d{5}(?:-\d{4})?$/.test(postalCode)) {
            throw new Error("Enter a 5-digit ZIP code, or a ZIP+4 code.");
        }
        radius = getSearchRadius();
    } catch (error) {
        searchStatus.textContent = error.message;
        return;
    }

    searchStatus.textContent = "";
    searchForm.querySelector('button[type="submit"]').disabled = true;

    try {
        searchStatus.textContent = "Looking up postal code...";
        const coordinates = await findPostalCodeLocation(postalCode);
        await searchCameras(
            { lat: coordinates.lat, lon: coordinates.lon, radius },
            `${coordinates.locationName} (${postalCode})`
        );
    } catch (error) {
        console.error("Could not look up postal code:", error);
        const message = error instanceof TypeError && error.message === "Failed to fetch"
            ? "Could not reach the API. If running locally, start it with `node server.mjs`."
            : error.message;
        searchStatus.textContent = `Could not find that postal code: ${message}`;
    } finally {
        searchForm.querySelector('button[type="submit"]').disabled = false;
    }
}

// [AI-Assisted: Copilot | 2026-12-02]
// Intent: Keep camera API connection errors actionable for local and Vercel deployments.
async function searchCameras(area, locationLabel) {
    searchStatus.textContent = "";
    window.location.hash = "results";

    const params = new URLSearchParams({
        lat: area.lat,
        lon: area.lon,
        radius: area.radius
    });

    resultsList.replaceChildren();
    cameraResultsHeading.hidden = true;
    cameraResultsHeading.textContent = "";
    cameraTotal.textContent = "0";
    manufacturerCounts.replaceChildren();
    setStatus("Searching for mapped cameras...");
    searchForm.querySelector('button[type="submit"]').disabled = true;

    try {
        const response = await fetch(`/api/cameras?${params}`);
        const contentType = response.headers.get("content-type") || "";
        if (!contentType.includes("application/json")) {
            throw new Error("The camera API returned a web page instead of JSON. Check your API server URL and deployment.");
        }
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || `Camera search failed (${response.status}).`);
        }
        if (!Array.isArray(data.elements)) {
            throw new Error("The camera API returned an unexpected response.");
        }

        const cameraCount = renderResults(data.elements);
        setStatus(`Found ${cameraCount} mapped cameras within ${area.radius.toLocaleString()} meters of ${locationLabel}.`);
    } catch (error) {
        console.error("Could not retrieve OpenStreetMap camera data:", error);
        const message = error instanceof TypeError && error.message === "Failed to fetch"
            ? "Could not reach the API. If running locally, start it with `node server.mjs`."
            : error.message;
        setStatus(`Could not load camera data: ${message}`);
    } finally {
        searchForm.querySelector('button[type="submit"]').disabled = false;
    }
}

// [AI-Assisted: Copilot | 2026-12-03]
// Intent: Search around browser-provided coordinates with a 20-second location timeout.
function searchAtCurrentLocation() {
    if (!navigator.geolocation) {
        searchStatus.textContent = "This browser does not support location access. Select Zipcode to search instead.";
        return;
    }

    let radius;
    try {
        radius = getSearchRadius();
    } catch (error) {
        searchStatus.textContent = error.message;
        return;
    }

    const submitButton = searchForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    searchStatus.textContent = "Getting your location...";
    navigator.geolocation.getCurrentPosition(
        (position) => {
            searchCameras({
                lat: position.coords.latitude,
                lon: position.coords.longitude,
                radius
            }, "your current location");
        },
        (error) => {
            submitButton.disabled = false;
            const message = error.code === error.PERMISSION_DENIED
                ? "Location access was denied. Select Zipcode to search instead."
                : error.code === error.TIMEOUT
                    ? "Getting your location timed out. Select Zipcode to search instead."
                    : "Your location could not be determined. Select Zipcode to search instead.";
            searchStatus.textContent = message;
        },
        { enableHighAccuracy: false, timeout: 20000, maximumAge: 300000 }
    );
}

// [AI-Assisted: Copilot | 2026-12-03]
// Intent: Return to the previous page and connect navigation and search controls.
window.addEventListener("hashchange", showCurrentPage);
showCurrentPage();
backButton.addEventListener("click", () => {
    const previousPage = pageHistory.pop() || "home";
    if (previousPage !== activePage) {
        isNavigatingBack = true;
        window.location.hash = previousPage;
    }
});
pageButtons.forEach((button) => {
    button.addEventListener("click", () => {
        window.location.hash = button.dataset.page;
    });
});
searchMethodSelect.addEventListener("change", () => {
    updatePostalCodeVisibility();
    searchStatus.textContent = "";
});
updatePostalCodeVisibility();
searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (searchMethodSelect.value === "current-location") {
        searchAtCurrentLocation();
    } else if (searchMethodSelect.value === "zipcode") {
        searchByPostalCode();
    } else {
        searchStatus.textContent = "Select a valid search method.";
    }
});
