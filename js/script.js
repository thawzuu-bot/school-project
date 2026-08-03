// ==========================================
// 1. POPUP OPEN / CLOSE CONTROLS
// ==========================================
document.getElementById("login-button").addEventListener("click", function (e) {
  e.preventDefault();
  document.querySelector(".popup").style.display = "flex";
  showLoginForm();
});

// ==========================================
// 2. DYNAMIC CONTENT SWITCHING
// ==========================================

function showLoginForm() {
  const container = document.querySelector(".popup-content");

  // Re-structured HTML to let flexbox vertically distribute elements nicely
  container.innerHTML = `
    <img src="/img/close.png" alt="Close" class="close">
    
    <div class="login-text">
      <p class="login" style = "font-size: 32px;">Log in</p>
      <p>Don't have an account? <a href="#" id="go-to-signup">Create here</a></p>
    </div>
    
    <div style="width: 100%; margin: auto 0;">
      <input type="text" id="username-input" placeholder="Enter user name or email address">
      <input type="password" id="password-input" placeholder="Enter password">
      <a href="#" id="submit-login" class="button">Log in</a>
    </div>

    <div class="forget-links">
      <p>Forget <a href="#">User name</a>?</p>
      <p>Forget <a href="#">Password</a>?</p>
    </div>
  `;

  attachCloseEvent();

  // Switch to Signup view
  document.getElementById("go-to-signup").addEventListener("click", function (e) {
    e.preventDefault();
    showSignupForm();
  });

  // Submit Login data
  document.getElementById("submit-login").addEventListener("click", function (e) {
    e.preventDefault();
    const user = document.getElementById("username-input").value.trim();
    const pass = document.getElementById("password-input").value.trim();
    if (!user || !pass) {
      alert("Please fill in all fields.");
      return;
    }
    window.location.href = "home.html";
  });
}

function showSignupForm() {
  const container = document.querySelector(".popup-content");

  container.innerHTML = `
    <img src="/img/close.png" alt="Close" class="close">
    
    <div class="login-text">
      <p class="login" style = "font-size: 32px;">Sign Up</p>
      <p>Already have an account? <a href="#" id="go-to-login">Log in</a></p>
    </div>
    
    <div style="width: 100%; margin: auto 0;">
      <input type="text" id="reg-name" placeholder="Enter user name">
      <input type="email" id="reg-email" placeholder="Enter email address">
      <input type="password" id="reg-pass" placeholder="Enter password">
      <input type="password" id="reg-confirm" placeholder="Confirm password">
      <a href="#" id="submit-signup" class="button">Create</a>
    </div>
  `;

  attachCloseEvent();

  // Switch back to Login view
  document.getElementById("go-to-login").addEventListener("click", function (e) {
    e.preventDefault();
    showLoginForm();
  });

  // Submit Signup data
  document.getElementById("submit-signup").addEventListener("click", function (e) {
    e.preventDefault();
    const name = document.getElementById("reg-name").value.trim();
    const email = document.getElementById("reg-email").value.trim();
    const pass = document.getElementById("reg-pass").value.trim();
    const confirm = document.getElementById("reg-confirm").value.trim();

    if (!name || !email || !pass || !confirm) {
      alert("Please fill out all fields.");
      return;
    }
    if (pass !== confirm) {
      alert("Passwords do not match!");
      return;
    }

    alert("Account created successfully!");
    window.location.href = "home.html";
  });
}

// Helper utility to keep event listener declarations dry
function attachCloseEvent() {
  document.querySelector(".close").addEventListener("click", function () {
    document.querySelector(".popup").style.display = "none";
  });
}