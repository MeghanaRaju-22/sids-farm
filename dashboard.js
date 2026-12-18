
// =====================================
// CATTLECARE - DASHBOARD JAVASCRIPT
// =====================================


// 1. LOGIN PROTECTION

if (localStorage.getItem("loggedIn") !== "true") {
    window.location.href = "index.html";
}


// 2. INITIAL CATTLE DATA

const savedData = localStorage.getItem("cattleData");

let cattle = savedData ? JSON.parse(savedData) : [];

if (!Array.isArray(cattle)) {
    cattle = [];
}

if (
    cattle.length === 0 &&
    localStorage.getItem("cattleDataInitialized") !== "true"
) {
    cattle = [
        { id: "C001", name: "Lakshmi", temp: 38.5, milk: 12, status: "Healthy" },
        { id: "C002", name: "Ganga", temp: 40.2, milk: 8, status: "Needs Attention" },
        { id: "C003", name: "Kamadhenu", temp: 38.6, milk: 15, status: "Healthy" },
        { id: "C004", name: "Radha", temp: 39.8, milk: 9, status: "Needs Attention" }
    ];
}

 cattle.forEach(function(cow) {

    if (cow.activity === undefined) {
        cow.activity = 70;
    }

    if (cow.id === "C003") {
        cow.activityChange = 35;
    } else if (cow.activityChange === undefined) {
        cow.activityChange = 0;
    }

});

localStorage.setItem("cattleData", JSON.stringify(cattle));



// 3. SAVE DATA

function saveCattleData() {
    localStorage.setItem("cattleData", JSON.stringify(cattle));
}


// 4. HTML SAFETY

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, function(char) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[char];
    });
}


// 5. GET HTML ELEMENTS

const cattleTableBody = document.getElementById("cattleTableBody");
const cattleFormBox = document.getElementById("cattleFormBox");
const cattleForm = document.getElementById("cattleForm");
const healthTable = document.getElementById("healthTableBody");
const alertsContainer = document.getElementById("recentAlerts");


// CHART INSTANCES

let milkChartInstance = null;
let healthChartInstance = null;


// 6. DYNAMIC ALERTS


function generateAlerts() {

    if (!alertsContainer) return [];

    alertsContainer.innerHTML = "";

    let alerts = [];

    cattle.forEach(function(cow) {

        let temp = Number(cow.temp);
        let milk = Number(cow.milk);
        let activity = Number(cow.activity);
        let activityChange = Number(cow.activityChange);

        let reasons = [];
        let priority = "MEDIUM";

        // Temperature alert
        if (temp > 39.5) {
            reasons.push("High temperature: " + temp + "°C");
            priority = "CRITICAL";
        }

        // Health status alert
        else if (cow.status === "Needs Attention") {
            reasons.push("Health check required");

            if (priority !== "CRITICAL") {
                priority = "HIGH";
            }
        }

        // Low activity alert
        if (activity < 40) {
            reasons.push("Low activity: " + activity + "%");

            if (priority !== "CRITICAL") {
                priority = "HIGH";
            }
        }

        // Low milk alert
        if (milk < 5) {
            reasons.push("Low milk production: " + milk + " litres");
        }

        // Possible heat-cycle alert
        if (activityChange >= 30) {
            reasons.push(
                "Possible heat cycle: activity increased by " +
                activityChange + "%"
            );
        }

        // Create only ONE alert for each cow
        if (reasons.length > 0) {
            alerts.push({
                priority: priority,
                reason: reasons.join(" | "),
                cow: cow
            });
        }

    });

    // Sort alerts by priority
    const priorityOrder = {
        "CRITICAL": 1,
        "HIGH": 2,
        "MEDIUM": 3
    };

    alerts.sort(function(a, b) {
        return priorityOrder[a.priority] -
               priorityOrder[b.priority];
    });

    // Display alerts
    if (alerts.length === 0) {

        alertsContainer.innerHTML =
            "<p>✅ No health alerts. All records look good!</p>";

    } else {

        alerts.forEach(function(alert) {

            const item = document.createElement("div");
            item.className = "dynamic-alert warning";

            const message = document.createElement("p");

            message.textContent =
                alert.priority + " | Cow " +
                alert.cow.id + " (" +
                alert.cow.name + ") - " +
                alert.reason;

            const confirmBtn = document.createElement("button");
            confirmBtn.textContent = "Confirm";

            const rejectBtn = document.createElement("button");
            rejectBtn.textContent = "Reject";

            confirmBtn.style.backgroundColor = "#198754";
confirmBtn.style.color = "white";

rejectBtn.style.backgroundColor = "#dc3545";
rejectBtn.style.color = "white";

            function saveFeedback(decision) {

                let feedback = JSON.parse(
                    localStorage.getItem("alertFeedback") || "[]"
                );

                feedback.push({
                    cowId: alert.cow.id,
                    reason: alert.reason,
                    decision: decision,
                    date: new Date().toLocaleString()
                });

                localStorage.setItem(
                    "alertFeedback",
                    JSON.stringify(feedback)
                );

                message.textContent +=
                    " | Vet Feedback: " + decision;

                confirmBtn.disabled = true;
                rejectBtn.disabled = true;
            }

            confirmBtn.addEventListener("click", function() {
                saveFeedback("Confirmed");
            });

            rejectBtn.addEventListener("click", function() {
                saveFeedback("Rejected");
            });

            const buttonContainer = document.createElement("div");

buttonContainer.style.display = "flex";
buttonContainer.style.gap = "10px";
buttonContainer.style.width = "100%";

confirmBtn.style.flex = "1";
rejectBtn.style.flex = "1";

buttonContainer.appendChild(confirmBtn);
buttonContainer.appendChild(rejectBtn);

item.appendChild(message);
item.appendChild(buttonContainer);

            alertsContainer.appendChild(item);

        });

    }

    return alerts.map(function(alert) {
        return alert.priority + " | Cow " +
            alert.cow.id + " - " + alert.reason;
    });

}



// 7. UPDATE DASHBOARD STATISTICS

function updateDashboard() {

    const total = cattle.length;

    const healthy = cattle.filter(function(cow) {
        return cow.status === "Healthy" &&
            Number(cow.temp) <= 39.5;
    }).length;

    const alerts = generateAlerts();

    const milk = cattle.reduce(function(sum, cow) {
        return sum + Number(cow.milk || 0);
    }, 0);

    document.getElementById("totalCattle").innerText = total;

    document.getElementById("healthyCattle").innerText = healthy;

    document.getElementById("healthAlerts").innerText = alerts.length;

    document.getElementById("totalMilk").innerText =
        milk.toFixed(1) + " L";

    updateMilkChart();
    updateHealthChart();
}


// 8. DISPLAY CATTLE TABLE

function displayCattle() {

    cattleTableBody.innerHTML = "";

    if (cattle.length === 0) {

        cattleTableBody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align:center;">
                    No cattle records available.
                    Click Add New Cattle to begin.
                </td>
            </tr>
        `;

    }

    cattle.forEach(function(cow, index) {

        const row = document.createElement("tr");

        const statusClass =
            cow.status === "Healthy" && Number(cow.temp) <= 39.5
                ? "healthy"
                : "warning";

        row.innerHTML = `
            <td>${escapeHTML(cow.id)}</td>
            <td>${escapeHTML(cow.name)}</td>
            <td>${escapeHTML(cow.temp)}°C</td>
            <td>${escapeHTML(cow.milk)} L</td>
            <td>
                <span class="${statusClass}">
                    ${escapeHTML(cow.status)}
                </span>
            </td>
            <td>
                <button class="action-btn edit-btn"
                    data-action="edit" data-index="${index}">
                    Edit
                </button>

                <button class="action-btn delete-btn"
                    data-action="delete" data-index="${index}">
                    Delete
                </button>
            </td>
        `;

        cattleTableBody.appendChild(row);

    });

    saveCattleData();
    updateDashboard();
    displayHealthRecords();
}


// 9. ADD CATTLE FORM

document.getElementById("addCattleBtn")
.addEventListener("click", function() {

    cattleForm.reset();

    document.getElementById("editIndex").value = "";
    document.getElementById("cowId").disabled = false;

    document.getElementById("formTitle").innerText =
        "Add New Cattle";

    cattleFormBox.hidden = false;

    cattleFormBox.scrollIntoView({
        behavior: "smooth"
    });

});


// 10. ADD OR UPDATE CATTLE

cattleForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const editIndex =
        document.getElementById("editIndex").value;

    const cow = {
    id: document.getElementById("cowId").value.trim(),
    name: document.getElementById("cowName").value.trim(),
    temp: Number(document.getElementById("cowTemp").value),
    activity: Number(document.getElementById("cowActivity").value),
    milk: Number(document.getElementById("cowMilk").value),
    status: document.getElementById("cowStatus").value,
    activityChange: editIndex === ""
        ? 0
        : (cattle[Number(editIndex)].activityChange || 0)
};

    const duplicate = cattle.some(function(item, index) {
        return item.id.toLowerCase() === cow.id.toLowerCase()
            && index !== Number(editIndex);
    });

    if (duplicate) {
        alert("Cow ID already exists!");
        return;
    }

    if (
        !cow.id ||
        !cow.name ||
        !Number.isFinite(cow.temp) ||
!Number.isFinite(cow.activity) ||
!Number.isFinite(cow.milk) ||
cow.activity < 0 ||
cow.activity > 100 ||
        cow.temp < 30 ||
        cow.temp > 45 ||
        cow.milk < 0
    ) {
        alert("Please enter valid cattle details!");
        return;
    }

    if (editIndex === "") {
        cattle.push(cow);
        alert("Cattle added successfully!");
    } else {
        cattle[Number(editIndex)] = cow;
        alert("Cattle updated successfully!");
    }

    saveCattleData();
    displayCattle();

    cattleForm.reset();
    cattleFormBox.hidden = true;
    document.getElementById("cowId").disabled = false;

});


// 11. EDIT AND DELETE

cattleTableBody.addEventListener("click", function(event) {

    const button = event.target.closest("button");

    if (!button) return;

    const index = Number(button.dataset.index);

    if (button.dataset.action === "edit") {

        const cow = cattle[index];

        document.getElementById("editIndex").value = index;
        document.getElementById("cowId").value = cow.id;
        document.getElementById("cowName").value = cow.name;
        document.getElementById("cowTemp").value = cow.temp;
        document.getElementById("cowActivity").value = cow.activity ?? 70;
        document.getElementById("cowMilk").value = cow.milk;
        document.getElementById("cowStatus").value = cow.status;

        document.getElementById("cowId").disabled = true;

        document.getElementById("formTitle").innerText =
            "Edit Cattle Details";

        cattleFormBox.hidden = false;

        cattleFormBox.scrollIntoView({
            behavior: "smooth"
        });

    }

    if (button.dataset.action === "delete") {

        if (confirm("Are you sure you want to delete this cattle record?")) {

            cattle.splice(index, 1);

            saveCattleData();
            displayCattle();

            alert("Cattle deleted successfully!");

        }

    }

});


// 12. CANCEL FORM

document.getElementById("cancelForm")
.addEventListener("click", function() {

    cattleForm.reset();

    cattleFormBox.hidden = true;

    document.getElementById("cowId").disabled = false;

});


// 13. CREATE MILK ANALYTICS CHART

function createMilkChart() {

    if (typeof Chart === "undefined") return;

    const canvas = document.getElementById("milkChart");

    if (!canvas) return;

    milkChartInstance = new Chart(canvas, {

        type: "bar",

        data: {

            labels: [],

            datasets: [{

                label: "Daily Milk Production (Litres)",

                data: [],

                backgroundColor: "#198754",

                borderRadius: 6

            }]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            plugins: {

                legend: {
                    display: true
                },

                title: {
                    display: true,
                    text: "Milk Production Per Cow"
                }

            },

            scales: {

                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: "Milk (Litres)"
                    }
                },

                x: {
                    title: {
                        display: true,
                        text: "Cattle"
                    }
                }

            }

        }

    });

}


// 14. UPDATE MILK ANALYTICS CHART

function updateMilkChart() {

    if (!milkChartInstance) return;

    const cowNames = cattle.map(function(cow) {
        return cow.name + " (" + cow.id + ")";
    });

    const milkValues = cattle.map(function(cow) {
        return Number(cow.milk) || 0;
    });

    milkChartInstance.data.labels = cowNames;

    milkChartInstance.data.datasets[0].data = milkValues;

    milkChartInstance.update();

}


// 15. CREATE HEALTH CHART

function createHealthChart() {

    if (typeof Chart === "undefined") return;

    const canvas = document.getElementById("healthChart");

    if (!canvas) return;

    healthChartInstance = new Chart(canvas, {

        type: "doughnut",

        data: {

            labels: ["Healthy", "Needs Attention"],

            datasets: [{

                data: [0, 0],

                backgroundColor: ["#198754", "#ffc107"]

            }]

        },

        options: {
            responsive: true,
            maintainAspectRatio: false
        }

    });

}


// 16. UPDATE HEALTH CHART

function updateHealthChart() {

    if (!healthChartInstance) return;

    const healthy = cattle.filter(function(cow) {
        return cow.status === "Healthy" &&
            Number(cow.temp) <= 39.5;
    }).length;

    const attention = cattle.length - healthy;

    healthChartInstance.data.datasets[0].data = [
        healthy,
        attention
    ];

    healthChartInstance.update();

}


// 17. HEALTH MONITORING

function displayHealthRecords() {

    if (!healthTable) return;

    healthTable.innerHTML = "";

    if (cattle.length === 0) {

        healthTable.innerHTML = `
            <tr>
                <td colspan="6" style="text-align:center;">
                    No health records available.
                </td>
            </tr>
        `;

        return;

    }

    cattle.forEach(function(cow, index) {

        const row = document.createElement("tr");

        const needsAttention =
            cow.status !== "Healthy" || Number(cow.temp) > 39.5;

        const statusClass =
            needsAttention ? "warning" : "healthy";

        const displayStatus =
            needsAttention ? "Needs Attention" : "Healthy";

        row.innerHTML = `
            <td>${escapeHTML(cow.id)}</td>
            <td>${escapeHTML(cow.name)}</td>
            <td>${escapeHTML(cow.temp)} °C</td>
            <td>Not recorded</td>
            <td>
                <span class="${statusClass}">
                    ${displayStatus}
                </span>
            </td>
            <td>
                <button class="health-check-btn"
                    data-health-index="${index}">
                    View Details
                </button>
            </td>
        `;

        healthTable.appendChild(row);

    });

}


// 18. HEALTH DETAILS BUTTON

if (healthTable) {

    healthTable.addEventListener("click", function(event) {

        const button = event.target.closest("button");

        if (!button) return;

        const index = Number(button.dataset.healthIndex);

        const cow = cattle[index];

        if (!cow) return;

        alert(
            "Cattle Health Details\n\n" +
            "Cow ID: " + cow.id + "\n" +
            "Name: " + cow.name + "\n" +
            "Temperature: " + cow.temp + " °C\n" +
            "Milk Production: " + cow.milk + " Litres\n" +
            "Recorded Status: " + cow.status
        );

    });

}


// 19. LOGOUT

document.getElementById("logoutBtn")
.addEventListener("click", function() {

    localStorage.removeItem("loggedIn");

    window.location.href = "index.html";

});


// 20. INITIALIZE DASHBOARD

createMilkChart();

createHealthChart();

displayCattle();
