
/* =====================================
   CATTLECARE - LOGIN SCRIPT
===================================== */

const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const username = document.getElementById("username").value.trim();
        const password = document.getElementById("password").value;
        const errorMessage = document.getElementById("errorMessage");

        const savedPassword =
            localStorage.getItem("farmerPassword") || "1234";

        if (username === "farmer" && password === savedPassword) {
            localStorage.setItem("loggedIn", "true");
            window.location.href = "dashboard.html";
        } else {
            errorMessage.textContent =
                "Invalid username or password. Please try again.";
        }
    });
}
