/* =========================================
   CATTLECARE - DASHBOARD.JS
========================================= */

if (localStorage.getItem("loggedIn") !== "true") {
    window.location.href = "index.html";
}

const $ = id => document.getElementById(id);

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function readArray(key) {
    try {
        const value = JSON.parse(localStorage.getItem(key));
        return Array.isArray(value) ? value : [];
    } catch {
        return [];
    }
}

/* ---------- CATTLE DATA ---------- */

let cattle = readArray("cattleData");

if (localStorage.getItem("cattleInitialized") !== "true") {
    cattle = [
        { id: "C001", name: "Lakshmi", temperature: 38.5, activity: 25, milk: 12, status: "Healthy" },
        { id: "C002", name: "Ganga", temperature: 40.2, activity: 70, milk: 8, status: "Needs Attention" },
        { id: "C003", name: "Kamadhenu", temperature: 38.6, activity: 85, milk: 15, status: "Healthy" },
        { id: "C004", name: "Radha", temperature: 39.8, activity: 60, milk: 9, status: "Needs Attention" },
        { id: "C005", name: "Sita", temperature: 38.4, activity: 90, milk: 6, status: "Healthy" }
    ];

    localStorage.setItem("cattleInitialized", "true");
}

cattle = cattle.map((cow, index) => ({
    id: cow.id ?? `C${String(index + 1).padStart(3, "0")}`,
    name: cow.name ?? "Unknown",
    temperature: Number(cow.temperature ?? cow.temp ?? 38.5),
    activity: Number(cow.activity ?? 70),
    milk: Number(cow.milk ?? 0),
    status: cow.status ?? "Healthy"
}));

function saveCattle() {
    localStorage.setItem("cattleData", JSON.stringify(cattle));
}

/* ---------- PROFILE ---------- */

function loadProfile() {
    const name = localStorage.getItem("farmerName") || "Farmer";

    $("profileDisplay").textContent = name;
    $("welcomeText").textContent = `Welcome back, ${name}!`;
}

/* ---------- LANGUAGE ---------- */

const translations = {
    en: {
        dashboard: "🏠 Dashboard",
        alerts: "🔔 Alerts",
        analytics: "📊 Milk Analytics",
        cattle: "🐄 Cattle Management",
        health: "❤️ Health Monitoring",
        overview: "Dashboard Overview",
        recentAlerts: "🔔 Recent Health Alerts"
    },
    te: {
        dashboard: "🏠 డాష్‌బోర్డ్",
        alerts: "🔔 అలర్ట్స్",
        analytics: "📊 పాల విశ్లేషణ",
        cattle: "🐄 పశువుల నిర్వహణ",
        health: "❤️ ఆరోగ్య పర్యవేక్షణ",
        overview: "డాష్‌బోర్డ్ వివరాలు",
        recentAlerts: "🔔 ఇటీవలి ఆరోగ్య అలర్ట్స్"
    },
    hi: {
        dashboard: "🏠 डैशबोर्ड",
        alerts: "🔔 अलर्ट",
        analytics: "📊 दूध विश्लेषण",
        cattle: "🐄 पशु प्रबंधन",
        health: "❤️ स्वास्थ्य निगरानी",
        overview: "डैशबोर्ड विवरण",
        recentAlerts: "🔔 हाल के स्वास्थ्य अलर्ट"
    }
};

function applyDashboardLanguage() {
    const language = localStorage.getItem("cattleLanguage") || "en";
    const t = translations[language] || translations.en;

    const labels = {
        overview: t.dashboard,
        alerts: t.alerts,
        analytics: t.analytics,
        cattle: t.cattle,
        health: t.health
    };

    document.querySelectorAll(".sidebar nav a").forEach(link => {
        const href = link.getAttribute("href") || "";

        if (!href.startsWith("#")) return;

        const id = href.substring(1);
        if (labels[id]) link.textContent = labels[id];
    });

    $("overview").querySelector("h1").textContent = t.overview;
    $("alerts").querySelector("h2").textContent = t.recentAlerts;
}

/* ---------- DASHBOARD STATISTICS ---------- */

function getHealthyCount() {
    return cattle.filter(cow => cow.status === "Healthy").length;
}

function updateDashboard() {
    const healthy = getHealthyCount();
    const attention = cattle.length - healthy;

    const totalMilk = cattle.reduce(
        (sum, cow) => sum + Number(cow.milk || 0), 0
    );

    $("totalCattle").textContent = cattle.length;
    $("healthyCattle").textContent = healthy;
    $("healthAlerts").textContent = attention;
    $("totalMilk").textContent = totalMilk.toFixed(1) + " L";

    updateMilkChart();
    updateHealthChart();
}

/* =========================================
   ALERTS
========================================= */

function generateAlerts() {
    const container = $("recentAlerts");

    const enabled = localStorage.getItem("notificationsEnabled") !== "false";
    const healthEnabled = localStorage.getItem("healthNotifications") !== "false";
    const milkEnabled = localStorage.getItem("milkNotifications") !== "false";

    const feedback = readArray("alertFeedback");
    const alerts = [];

    if (enabled) {
        cattle.forEach(cow => {
            const name = escapeHTML(cow.name);

            if (healthEnabled && cow.temperature >= 40) {
                alerts.push({
                    id: `${cow.id}-temperature`,
                    type: "Health Alert",
                    message: `${name} has high body temperature (${cow.temperature}°C).`
                });
            }

            if (healthEnabled && cow.activity <= 30) {
                alerts.push({
                    id: `${cow.id}-activity`,
                    type: "Health Alert",
                    message: `${name} has low activity level (${cow.activity}%).`
                });
            }

            if (milkEnabled && cow.milk <= 9) {
                alerts.push({
                    id: `${cow.id}-milk`,
                    type: "Milk Alert",
                    message: `${name} has low milk production (${cow.milk} L).`
                });
            }
        });
    }

    const visibleAlerts = alerts.filter(alert =>
        !feedback.some(item => item.id === alert.id)
    );

    if (visibleAlerts.length === 0) {
        container.innerHTML = `
            <div class="no-alerts">
                No new alerts. Your cattle records are up to date!
            </div>
        `;
        return;
    }

    container.innerHTML = visibleAlerts.map(alert => `
        <article class="alert-card">
            <h4>${escapeHTML(alert.type)}</h4>

            <p>${alert.message}</p>

            <div class="alert-actions">
                <button type="button"
                    class="confirm-btn"
                    data-alert-id="${escapeHTML(alert.id)}"
                    data-result="Confirmed">
                    Confirm
                </button>

                <button type="button"
                    class="reject-btn"
                    data-alert-id="${escapeHTML(alert.id)}"
                    data-result="Rejected">
                    Reject
                </button>
            </div>
        </article>
    `).join("");
}

$("recentAlerts").addEventListener("click", event => {
    const button = event.target.closest("[data-alert-id]");
    if (!button) return;

    const feedback = readArray("alertFeedback");

    feedback.push({
        id: button.dataset.alertId,
        status: button.dataset.result
    });

    localStorage.setItem("alertFeedback", JSON.stringify(feedback));
    generateAlerts();
});

/* =========================================
   MILK LINE CHART
========================================= */

let milkChart = null;
let healthChart = null;

function createMilkChart() {
    const canvas = $("milkChart");
    if (!canvas || typeof Chart === "undefined") return;

    const totalMilk = cattle.reduce(
        (sum, cow) => sum + Number(cow.milk || 0), 0
    );

    milkChart = new Chart(canvas, {
        type: "line",
        data: {
            labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
            datasets: [{
                label: "Milk Production (L)",
                data: [
                    totalMilk * 0.72,
                    totalMilk * 0.82,
                    totalMilk * 0.76,
                    totalMilk * 0.90,
                    totalMilk * 0.85,
                    totalMilk * 0.94,
                    totalMilk
                ],
                borderColor: "#26965b",
                backgroundColor: "rgba(38,150,91,0.12)",
                fill: true,
                tension: 0.4,
                borderWidth: 2.5,
                pointRadius: 3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { maxTicksLimit: 5 }
                }
            }
        }
    });
}

function updateMilkChart() {
    if (!milkChart) return;

    const totalMilk = cattle.reduce(
        (sum, cow) => sum + Number(cow.milk || 0), 0
    );

    milkChart.data.datasets[0].data = [
        totalMilk * 0.72,
        totalMilk * 0.82,
        totalMilk * 0.76,
        totalMilk * 0.90,
        totalMilk * 0.85,
        totalMilk * 0.94,
        totalMilk
    ];

    milkChart.update();
}

/* =========================================
   CATTLE HEALTH DOUGHNUT CHART
========================================= */

function createHealthChart() {
    const canvas = $("healthChart");
    if (!canvas || typeof Chart === "undefined") return;

    healthChart = new Chart(canvas, {
        type: "doughnut",
        data: {
            labels: ["Healthy", "Needs Attention"],
            datasets: [{
                data: [getHealthyCount(), cattle.length - getHealthyCount()],
                backgroundColor: ["#26965b", "#e5a52e"],
                borderWidth: 0,
                hoverOffset: 5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "68%",
            plugins: {
                legend: {
                    position: "bottom",
                    labels: {
                        boxWidth: 11,
                        padding: 12,
                        font: { size: 11 }
                    }
                }
            }
        }
    });

    updateHealthSummary();
}

function updateHealthSummary() {
    const summary = $("healthChartSummary");
    const healthy = getHealthyCount();
    const attention = cattle.length - healthy;

    const healthyPercent = cattle.length
        ? Math.round(healthy / cattle.length * 100)
        : 0;

    const attentionPercent = 100 - healthyPercent;

    summary.textContent =
        `Healthy ${healthyPercent}% | Needs Attention ${attentionPercent}%`;
}

function updateHealthChart() {
    if (!healthChart) return;

    const healthy = getHealthyCount();
    const attention = cattle.length - healthy;

    healthChart.data.datasets[0].data = [healthy, attention];
    healthChart.update();

    updateHealthSummary();
}

/* =========================================
   CATTLE TABLE
========================================= */

function displayCattle() {
    const body = $("cattleTableBody");

    if (!cattle.length) {
        body.innerHTML = `
            <tr><td colspan="7">No cattle records found.</td></tr>
        `;
    } else {
        body.innerHTML = cattle.map((cow, index) => {
            const statusClass = cow.status === "Healthy"
                ? "healthy"
                : "needs-attention";

            return `
                <tr>
                    <td>${escapeHTML(cow.id)}</td>
                    <td>${escapeHTML(cow.name)}</td>
                    <td>${cow.temperature.toFixed(1)}°C</td>
                    <td>${cow.activity}%</td>
                    <td>${cow.milk} L</td>
                    <td>
                        <span class="${statusClass}">
                            ${escapeHTML(cow.status)}
                        </span>
                    </td>
                    <td>
                        <button type="button" data-edit="${index}">Edit</button>
                        <button type="button" data-delete="${index}">Delete</button>
                    </td>
                </tr>
            `;
        }).join("");
    }

    displayHealthRecords();
    updateDashboard();
    generateAlerts();
}

$("cattleTableBody").addEventListener("click", event => {
    const editButton = event.target.closest("[data-edit]");
    const deleteButton = event.target.closest("[data-delete]");

    if (editButton) editCattle(Number(editButton.dataset.edit));
    if (deleteButton) deleteCattle(Number(deleteButton.dataset.delete));
});

/* =========================================
   ADD / EDIT CATTLE
========================================= */

function openForm() {
    $("cattleFormBox").classList.remove("hidden");
    $("cattleFormBox").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

function closeForm() {
    $("cattleForm").reset();
    $("editIndex").value = "";
    $("formTitle").textContent = "Add New Cattle";
    $("cattleFormBox").classList.add("hidden");
}

$("addCattleBtn").addEventListener("click", () => {
    closeForm();
    openForm();
});

$("cancelForm").addEventListener("click", closeForm);

function editCattle(index) {
    const cow = cattle[index];
    if (!cow) return;

    $("editIndex").value = index;
    $("cowId").value = cow.id;
    $("cowName").value = cow.name;
    $("cowTemp").value = cow.temperature;
    $("cowActivity").value = cow.activity;
    $("cowMilk").value = cow.milk;
    $("cowStatus").value = cow.status;

    $("formTitle").textContent = "Edit Cattle Details";
    openForm();
}

function deleteCattle(index) {
    if (!cattle[index]) return;

    if (!confirm(`Delete ${cattle[index].name}?`)) return;

    cattle.splice(index, 1);
    saveCattle();
    displayCattle();
}

$("cattleForm").addEventListener("submit", event => {
    event.preventDefault();

    const id = $("cowId").value.trim();
    const name = $("cowName").value.trim();
    const temperature = Number($("cowTemp").value);
    const activity = Number($("cowActivity").value);
    const milk = Number($("cowMilk").value);
    const status = $("cowStatus").value;

    if (!id || !name) {
        alert("Please enter cattle ID and name.");
        return;
    }

    if (
        !Number.isFinite(temperature) ||
        !Number.isFinite(activity) ||
        !Number.isFinite(milk) ||
        temperature <= 0 ||
        activity < 0 ||
        activity > 100 ||
        milk < 0
    ) {
        alert("Please enter valid cattle details.");
        return;
    }

    const index = $("editIndex").value === ""
        ? -1
        : Number($("editIndex").value);

    const duplicate = cattle.some((cow, i) =>
        cow.id.toLowerCase() === id.toLowerCase() && i !== index
    );

    if (duplicate) {
        alert("This Cattle ID already exists!");
        return;
    }

    const cow = { id, name, temperature, activity, milk, status };

    if (index >= 0 && index < cattle.length) {
        cattle[index] = cow;
    } else {
        cattle.push(cow);
    }

    saveCattle();
    closeForm();
    displayCattle();
});

/* =========================================
   HEALTH RECORDS
========================================= */

function displayHealthRecords() {
    const body = $("healthTableBody");

    if (!cattle.length) {
        body.innerHTML = `
            <tr><td colspan="5">No health records available.</td></tr>
        `;
        return;
    }

    body.innerHTML = cattle.map(cow => {
        let observation = "Normal";

        if (cow.temperature >= 40) {
            observation = "High Temperature";
        } else if (cow.activity <= 30) {
            observation = "Low Activity";
        }

        const statusClass = cow.status === "Healthy"
            ? "healthy"
            : "needs-attention";

        return `
            <tr>
                <td>${escapeHTML(cow.id)}</td>
                <td>${escapeHTML(cow.name)}</td>
                <td>${cow.temperature.toFixed(1)}°C</td>
                <td>${observation}</td>
                <td>
                    <span class="${statusClass}">
                        ${escapeHTML(cow.status)}
                    </span>
                </td>
            </tr>
        `;
    }).join("");
}

/* =========================================
   NAVIGATION
========================================= */

const navLinks = document.querySelectorAll(".sidebar nav a");

const sections = [
    "overview",
    "alerts",
    "analytics",
    "cattle",
    "health"
].map(id => $(id));

function setActiveLink(id) {
    navLinks.forEach(link => {
        link.classList.toggle(
            "active",
            link.getAttribute("href") === `#${id}`
        );
    });
}

navLinks.forEach(link => {
    link.addEventListener("click", event => {
        const href = link.getAttribute("href") || "";

        // Settings is a separate page. Let browser open it.
        if (!href.startsWith("#")) return;

        event.preventDefault();

        const id = href.substring(1);
        const section = $(id);

        if (!section) return;

        section.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

        history.replaceState(null, "", href);
        setActiveLink(id);
    });
});

if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
        const visible = entries
            .filter(entry => entry.isIntersecting)
            .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visible.length) {
            setActiveLink(visible[0].target.id);
        }
    }, {
        rootMargin: "-15% 0px -65% 0px",
        threshold: [0, 0.1, 0.25, 0.5]
    });

    sections.forEach(section => observer.observe(section));
}

/* =========================================
   LOGOUT
========================================= */

$("logoutBtn").addEventListener("click", () => {
    if (confirm("Are you sure you want to logout?")) {
        localStorage.removeItem("loggedIn");
        window.location.href = "index.html";
    }
});

/* =========================================
   INITIALIZE DASHBOARD
========================================= */

saveCattle();
loadProfile();
applyDashboardLanguage();

createMilkChart();
createHealthChart();
displayCattle();

if (location.hash) {
    const target = $(location.hash.substring(1));

    if (target) {
        setTimeout(() => {
            target.scrollIntoView({ behavior: "smooth" });
            setActiveLink(target.id);
        }, 200);
    }
}