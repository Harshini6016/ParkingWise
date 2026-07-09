/* =========================================================================
   ParkWise — Intelligent State Architecture and Isolated Telemetry Router
   ========================================================================= */

// Global App Reactive Core State Tree Node
let applicationCoreState = {
  profileData: null,
  activeRole: null, // "user" or "admin"
  walletBalance: 500.00,
  revenueAnalyticsPool: 14250.00,
  userCurrentActiveBooking: null,
  selectedUserSlotId: null,
  
  // Base Shared Infrastructure Grid Map Memory Architecture
  parkingSlotsDatabase: [
    { id: "P-01", type: "Car", status: "Available", rate: 60, isTemporary: false },
    { id: "P-02", type: "Car", status: "Occupied", rate: 60, isTemporary: false },
    { id: "P-03", type: "SUV", status: "Available", rate: 80, isTemporary: false },
    { id: "P-04", type: "EV", status: "Occupied", rate: 70, isTemporary: false },
    { id: "P-05", type: "Bike", status: "Available", rate: 30, isTemporary: false },
    { id: "P-06", type: "Car", status: "Booked", rate: 60, isTemporary: false },
    { id: "P-07", type: "Truck", status: "Available", rate: 120, isTemporary: false },
    { id: "P-08", type: "Car", status: "Maintenance", rate: 60, isTemporary: false },
    { id: "P-09", type: "EV", status: "Available", rate: 70, isTemporary: false },
    { id: "P-10", type: "SUV", status: "Available", rate: 80, isTemporary: false },
    { id: "P-11", type: "Bike", status: "Available", rate: 30, isTemporary: false },
    { id: "P-12", type: "Van", status: "Available", rate: 90, isTemporary: false }
  ],
  adminFocusedSlotId: null,

  // Persisted admin modules (hydrated from localStorage in initializeLocalDataLayer)
  pricingConfig: null,
  coupons: null,
  walletStore: null,
  usersStore: null,
  bookingsLog: null,
  currentReportRange: "daily"
};

/* =========================================================================
   MODULE ZERO: LIGHTWEIGHT LOCALSTORAGE DATA LAYER
   Persists admin pricing, wallet, users, and bookings history across
   sessions so the admin panel behaves like it has a real backend.
   ========================================================================= */
const PARKWISE_LS_KEYS = {
  PRICING: "parkwise_pricing_v1",
  COUPONS: "parkwise_coupons_v1",
  WALLET: "parkwise_wallet_v1",
  USERS: "parkwise_users_v1",
  BOOKINGS: "parkwise_bookings_log_v1"
};

function lsGetItem(key, fallbackValue) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) {
      lsSetItem(key, fallbackValue);
      return fallbackValue;
    }
    return JSON.parse(raw);
  } catch (err) {
    console.error("ParkWise storage read failed for", key, err);
    return fallbackValue;
  }
}

function lsSetItem(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error("ParkWise storage write failed for", key, err);
  }
}

function buildSeedBookingsLog() {
  // Generates ~6 months of sparse, semi-random booking activity so
  // Daily/Weekly/Monthly reports have realistic data to render on first run.
  const slotIds = ["P-01","P-02","P-03","P-04","P-05","P-06","P-07","P-08","P-09","P-10","P-11","P-12"];
  const log = [];
  const now = new Date();
  let seedCursor = 42; // deterministic pseudo-random seed
  const pseudoRandom = () => {
    seedCursor = (seedCursor * 9301 + 49297) % 233280;
    return seedCursor / 233280;
  };

  for (let daysAgo = 179; daysAgo >= 0; daysAgo--) {
    const day = new Date(now);
    day.setDate(day.getDate() - daysAgo);
    if (pseudoRandom() > 0.55) continue; // skip some days entirely for realism

    const bookingsToday = Math.floor(pseudoRandom() * 5) + 1; // 1-5 bookings
    for (let i = 0; i < bookingsToday; i++) {
      const slot = slotIds[Math.floor(pseudoRandom() * slotIds.length)];
      const amount = Math.floor(pseudoRandom() * 100) + 30; // ₹30 - ₹130
      const eventTime = new Date(day);
      eventTime.setHours(8 + Math.floor(pseudoRandom() * 12), Math.floor(pseudoRandom() * 60));
      log.push({
        id: `BK-SEED-${daysAgo}-${i}`,
        date: eventTime.toISOString(),
        slotId: slot,
        amount: amount,
        status: "completed",
        user: "Seed Activity"
      });
    }
  }
  return log;
}

function initializeLocalDataLayer() {
  applicationCoreState.pricingConfig = lsGetItem(PARKWISE_LS_KEYS.PRICING, {
    hourly: 60,
    daily: 400,
    weekend: 75,
    festival: 100
  });

  applicationCoreState.coupons = lsGetItem(PARKWISE_LS_KEYS.COUPONS, [
    { code: "WELCOME10", percent: 10, active: true },
    { code: "FEST20", percent: 20, active: true }
  ]);

  applicationCoreState.walletStore = lsGetItem(PARKWISE_LS_KEYS.WALLET, {
    balance: 14250.00,
    transactions: [
      { id: "TXN-SEED-1", type: "Booking Payment", amount: 60, date: new Date(Date.now() - 86400000).toISOString(), note: "Slot P-02" },
      { id: "TXN-SEED-2", type: "Booking Payment", amount: 80, date: new Date(Date.now() - 172800000).toISOString(), note: "Slot P-03" },
      { id: "TXN-SEED-3", type: "Withdrawal", amount: -2000, date: new Date(Date.now() - 259200000).toISOString(), note: "Bank transfer" }
    ]
  });

  applicationCoreState.usersStore = lsGetItem(PARKWISE_LS_KEYS.USERS, [
    { id: "U-1001", name: "Aarav Sharma", email: "aarav.sharma@example.com", phone: "9876543210", vehicle: "MH12AB1234", joined: "2026-01-14", status: "active" },
    { id: "U-1002", name: "Priya Nair", email: "priya.nair@example.com", phone: "9845098450", vehicle: "KA05CJ7890", joined: "2026-02-02", status: "active" },
    { id: "U-1003", name: "Rohan Mehta", email: "rohan.mehta@example.com", phone: "9900112233", vehicle: "DL8CAF5566", joined: "2026-02-19", status: "blocked" },
    { id: "U-1004", name: "Ishita Verma", email: "ishita.verma@example.com", phone: "9765432190", vehicle: "GJ01XY4321", joined: "2026-03-05", status: "active" },
    { id: "U-1005", name: "Karan Singh", email: "karan.singh@example.com", phone: "9822334455", vehicle: "PB11RT9988", joined: "2026-04-11", status: "active" },
    { id: "U-1006", name: "Ananya Iyer", email: "ananya.iyer@example.com", phone: "9911223344", vehicle: "TN09KL6712", joined: "2026-05-27", status: "active" }
  ]);

  applicationCoreState.bookingsLog = lsGetItem(PARKWISE_LS_KEYS.BOOKINGS, buildSeedBookingsLog());

  // Keep the top-level revenue counter in sync with the persisted wallet balance
  applicationCoreState.revenueAnalyticsPool = applicationCoreState.walletStore.balance;
}

// Application Init Sequence Bootloader Listener 
document.addEventListener("DOMContentLoaded", () => {
  initializeThemeEngine();
  initializeLocalDataLayer();
  initializeMultiStageFormEngine();
  wireProfileFormLiveValidation();
  wireAdminModuleFormListeners();
  wireGlobalRippleMicroInteraction();
  wireCardTiltMicroInteraction();
});

/* =========================================================================
   MODULE ZERO-A: LIGHT / DARK THEME ENGINE
   ========================================================================= */
const PARKWISE_THEME_KEY = "parkwise_theme_v1";

function initializeThemeEngine() {
  const savedTheme = localStorage.getItem(PARKWISE_THEME_KEY) ||
    (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  applyAppTheme(savedTheme);
}

function applyAppTheme(themeName) {
  document.documentElement.setAttribute("data-theme", themeName);
  const btn = document.getElementById("global-theme-toggle");
  if (btn) btn.textContent = themeName === "dark" ? "☀️" : "🌙";
  localStorage.setItem(PARKWISE_THEME_KEY, themeName);
}

function toggleAppTheme() {
  const current = document.documentElement.getAttribute("data-theme") || "light";
  applyAppTheme(current === "dark" ? "light" : "dark");
}

/* =========================================================================
   MODULE ZERO-D: SUBTLE MOUSE TILT ON GLASS / ROLE CARDS
   ========================================================================= */
function wireCardTiltMicroInteraction() {
  document.addEventListener("mousemove", (e) => {
    const card = e.target.closest(".role-premium-card, .terminal-block-card");
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    card.style.transform = `perspective(600px) rotateX(${(-py * 6).toFixed(2)}deg) rotateY(${(px * 6).toFixed(2)}deg)`;
  });
  document.addEventListener("mouseout", (e) => {
    const card = e.target.closest(".role-premium-card, .terminal-block-card");
    if (card) card.style.transform = "";
  });
}

/* =========================================================================
   MODULE ZERO-E: LIGHTWEIGHT CONFETTI BURST (booking success)
   ========================================================================= */
function fireConfettiBurst() {
  const canvas = document.createElement("canvas");
  canvas.className = "confetti-canvas";
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");

  const colors = ["#7C5CFC", "#22D3EE", "#17B892", "#F5A524", "#D866EA"];
  const pieces = Array.from({ length: 90 }).map(() => ({
    x: canvas.width / 2 + (Math.random() - 0.5) * 120,
    y: canvas.height / 2,
    vx: (Math.random() - 0.5) * 12,
    vy: Math.random() * -12 - 4,
    size: Math.random() * 7 + 4,
    color: colors[Math.floor(Math.random() * colors.length)],
    rotation: Math.random() * 360,
    spin: (Math.random() - 0.5) * 18
  }));

  let frame = 0;
  function tick() {
    frame++;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach(p => {
      p.vy += 0.35;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.spin;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rotation * Math.PI) / 180);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
      ctx.restore();
    });
    if (frame < 110) {
      requestAnimationFrame(tick);
    } else {
      canvas.remove();
    }
  }
  requestAnimationFrame(tick);
}

/* =========================================================================
   MODULE ZERO-F: AUTO-GENERATED INITIAL AVATAR (gradient + first letter)
   ========================================================================= */
function generateInitialAvatarDataUrl(fullName) {
  const initial = (fullName || "?").trim().charAt(0).toUpperCase() || "?";
  const gradients = [
    ["#7C5CFC", "#22D3EE"],
    ["#D866EA", "#7C5CFC"],
    ["#17B892", "#22D3EE"],
    ["#F5A524", "#D866EA"],
    ["#22D3EE", "#17B892"]
  ];
  const idx = initial.charCodeAt(0) % gradients.length;
  const [c1, c2] = gradients[idx];

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="160" height="160">
      <defs>
        <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${c1}"/>
          <stop offset="100%" stop-color="${c2}"/>
        </linearGradient>
      </defs>
      <rect width="160" height="160" fill="url(#g)"/>
      <text x="50%" y="53%" font-family="Space Grotesk, Inter, sans-serif" font-size="72" font-weight="800"
            fill="#ffffff" text-anchor="middle" dominant-baseline="middle">${initial}</text>
    </svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}

/* =========================================================================
   MODULE ZERO-B: PREMIUM MICRO-INTERACTIONS (Ripple + Animated Counters)
   ========================================================================= */
function wireGlobalRippleMicroInteraction() {
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".btn");
    if (!btn) return;

    const rect = btn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const ripple = document.createElement("span");
    ripple.className = "ripple-el";
    ripple.style.width = `${size}px`;
    ripple.style.height = `${size}px`;
    ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
    ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
    btn.appendChild(ripple);
    setTimeout(() => ripple.remove(), 650);
  });
}

function animateCounterTo(el, targetValue, options = {}) {
  if (!el) return;
  const { prefix = "", decimals = 2, duration = 750 } = options;
  const startValue = parseFloat(el.dataset.rawValue || "0");
  const startTime = performance.now();

  function tick(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
    const current = startValue + (targetValue - startValue) * eased;
    el.textContent = `${prefix}${current.toLocaleString("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
    if (progress < 1) {
      requestAnimationFrame(tick);
    } else {
      el.dataset.rawValue = targetValue;
    }
  }
  requestAnimationFrame(tick);
}

/* =========================================================================
   MODULE ZERO-C: BOOKING SUCCESS POPUP (Animated Checkmark)
   ========================================================================= */
function showSuccessPopup(title, message) {
  document.getElementById("success-popup-title").textContent = title;
  document.getElementById("success-popup-message").textContent = message;

  const overlay = document.getElementById("success-popup-overlay");
  const circle = overlay.querySelector(".success-checkmark-circle");
  const check = overlay.querySelector(".success-checkmark-check");
  // Force reflow so the draw-in animation replays every time the popup opens
  [circle, check].forEach(el => { el.style.animation = "none"; void el.offsetWidth; el.style.animation = ""; });

  overlay.classList.add("active");
  fireConfettiBurst();
}

function closeSuccessPopup() {
  document.getElementById("success-popup-overlay").classList.remove("active");
}

/* =========================================================================
   MODULE A: MULTI-STAGE STEP PROFILE FORM REGISTRATION ENGINE
   ========================================================================= */
function initializeMultiStageFormEngine() {
  const form = document.getElementById("profile-form");
  
  // Navigation trigger listeners
  document.querySelectorAll(".next-stage-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const targetStage = btn.getAttribute("data-target");
      if (validateCurrentStageContext(targetStage - 1)) {
        transitionFormStageView(targetStage);
      }
    });
  });

  document.querySelectorAll(".prev-stage-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const targetStage = btn.getAttribute("data-target");
      transitionFormStageView(targetStage);
    });
  });

  // Avatar conversion pipeline processing to data URLs
  const avatarInput = document.getElementById("profile-photo-input");
  avatarInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = function(event) {
        document.getElementById("avatar-placeholder").classList.add("hidden");
        const img = document.getElementById("avatar-img-preview");
        img.src = event.target.result;
        img.classList.remove("hidden");
        runGlobalFormStateValidationCheck();
      };
      reader.readAsDataURL(file);
    }
  });

  // Live-updating generated initial avatar while no photo has been uploaded
  document.getElementById("full-name").addEventListener("input", (e) => {
    if (avatarInput.files.length > 0) return; // uploaded photo always wins
    const placeholder = document.getElementById("avatar-placeholder");
    const initial = e.target.value.trim().charAt(0).toUpperCase();
    placeholder.textContent = initial || "?";
  });

  // Submission pipeline
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (runGlobalFormStateValidationCheck(true)) {
      // Package gathered entities into active state tree
      const fullNameValue = document.getElementById("full-name").value.trim();
      const uploadedAvatarImg = document.getElementById("avatar-img-preview");
      const hasUploadedPhoto = !uploadedAvatarImg.classList.contains("hidden") && !!uploadedAvatarImg.src;

      applicationCoreState.profileData = {
        fullName: fullNameValue,
        email: document.getElementById("email-address").value.trim(),
        phone: document.getElementById("mobile-number").value.trim(),
        vehicleNo: document.getElementById("vehicle-number").value.trim().toUpperCase(),
        vehicleType: document.getElementById("vehicle-type").value,
        avatarData: hasUploadedPhoto ? uploadedAvatarImg.src : generateInitialAvatarDataUrl(fullNameValue),
        paymentPreference: document.getElementById("preferred-payment").value
      };
      
      triggerSystemOverlayToast("Profile telemetry saved. Processing premium transit...");
      setTimeout(() => {
        switchScreenInterfaceRoute("role-selection-screen");
      }, 800);
    }
  });
}

function transitionFormStageView(stageId) {
  // Toggle Visibility Arrays
  document.querySelectorAll(".form-stage").forEach(stage => stage.classList.add("hidden"));
  document.querySelector(`.form-stage[data-stage="${stageId}"]`).classList.remove("hidden");
  
  // Update status bar element widths
  const fillWidth = stageId == "1" ? "33.3%" : stageId == "2" ? "66.6%" : "100%";
  document.getElementById("setup-progress").style.width = fillWidth;
  
  // Sync step tag statuses
  const labels = document.querySelectorAll(".step-lbl");
  labels.forEach((lbl, idx) => {
    if (idx < stageId) lbl.classList.add("active");
    else lbl.classList.remove("active");
  });
}

/* =========================================================================
   MODULE B: DYNAMIC LIVE VALIDATION & FORMATTING PIPELINES
   ========================================================================= */
function wireProfileFormLiveValidation() {
  const nameInp = document.getElementById("full-name");
  const emailInp = document.getElementById("email-address");
  const phoneInp = document.getElementById("mobile-number");
  const vehNoInp = document.getElementById("vehicle-number");
  const emergencyInp = document.getElementById("emergency-contact");

  // Format listener mapping for real-time validation checks
  nameInp.addEventListener("input", () => {
    toggleFieldStateCSS(nameInp.closest(".floating-group"), nameInp.value.trim().length >= 3);
    runGlobalFormStateValidationCheck();
  });

  emailInp.addEventListener("input", () => {
    const rx = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    toggleFieldStateCSS(emailInp.closest(".floating-group"), rx.test(emailInp.value.trim()));
    runGlobalFormStateValidationCheck();
  });

  phoneInp.addEventListener("input", (e) => {
    e.target.value = e.target.value.replace(/\D/g, ""); // strip non-digits
    toggleFieldStateCSS(phoneInp.closest(".floating-group"), e.target.value.length === 10);
    runGlobalFormStateValidationCheck();
  });

  emergencyInp.addEventListener("input", (e) => {
    e.target.value = e.target.value.replace(/\D/g, "");
    runGlobalFormStateValidationCheck();
  });

  // Smart Vehicle Number Capitalization and Structural Regex Matching
  vehNoInp.addEventListener("input", (e) => {
    let cursor = e.target.selectionStart;
    let originalVal = e.target.value;
    let capitalized = originalVal.toUpperCase().replace(/[^A-Z0-9]/g, ""); // strict alphanumeric tracking
    e.target.value = capitalized;
    
    // Maintain structural cursor coordinates safely
    e.target.setSelectionRange(cursor, cursor);

    // standard regional configuration schema regex match parameter mapping
    const basicLicenseSchema = /^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{4}$/;
    const relaxedMatch = capitalized.length >= 6; // base sanity evaluation fallback
    toggleFieldStateCSS(vehNoInp.closest(".floating-group"), relaxedMatch);
    runGlobalFormStateValidationCheck();
  });

  // Track select parameters changes updates
  document.getElementById("vehicle-type").addEventListener("change", () => runGlobalFormStateValidationCheck());
  document.getElementById("preferred-payment").addEventListener("change", () => runGlobalFormStateValidationCheck());
}

function toggleFieldStateCSS(elementContext, isValidFlag) {
  if (!elementContext) return;
  if (isValidFlag) {
    elementContext.classList.remove("validated-error");
    elementContext.classList.add("validated-success");
  } else {
    elementContext.classList.remove("validated-success");
    elementContext.classList.add("validated-error");
  }
}

function validateCurrentStageContext(stageIndex) {
  if (stageIndex === 1) {
    // Profile photo is optional — a generated initial avatar is always available as a fallback.
    const nameValid = document.getElementById("full-name").value.trim().length >= 3;
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(document.getElementById("email-address").value.trim());
    const phoneValid = document.getElementById("mobile-number").value.trim().length === 10;
    return nameValid && emailValid && phoneValid;
  }
  if (stageIndex === 2) {
    const numValid = document.getElementById("vehicle-number").value.trim().length >= 5;
    const typeValid = document.getElementById("vehicle-type").value !== "";
    const modelValid = document.getElementById("vehicle-model").value.trim().length > 0;
    return numValid && typeValid && modelValid;
  }
  return true;
}

function runGlobalFormStateValidationCheck(isSubmitExecution = false) {
  // Profile photo, vehicle brand/color, and emergency contact are optional fields.
  const nameValid = document.getElementById("full-name").value.trim().length >= 3;
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(document.getElementById("email-address").value.trim());
  const phoneValid = document.getElementById("mobile-number").value.trim().length === 10;
  const vehNoValid = document.getElementById("vehicle-number").value.trim().length >= 5;
  const typeValid = document.getElementById("vehicle-type").value !== "";
  const modelValid = document.getElementById("vehicle-model").value.trim().length > 0;
  const cityValid = document.getElementById("loc-city").value.trim().length > 0;
  const addressValid = document.getElementById("loc-address").value.trim().length > 0;
  const emgRaw = document.getElementById("emergency-contact").value.trim();
  const emgValid = emgRaw.length === 0 || emgRaw.length === 10;
  const payValid = document.getElementById("preferred-payment").value !== "";

  const globalFormIsValid = nameValid && emailValid && phoneValid && vehNoValid && typeValid && modelValid && cityValid && addressValid && emgValid && payValid;
  
  const submitBtn = document.getElementById("submit-profile-btn");
  if (globalFormIsValid) {
    submitBtn.removeAttribute("disabled");
  } else {
    submitBtn.setAttribute("disabled", "true");
  }
  return globalFormIsValid;
}

/* =========================================================================
   MODULE C: ROLE SELECTION ROUTER & VIEWPORT CONTROL
   ========================================================================= */
function selectRoleRoute(chosenRoleString) {
  // Visual Feedback Selection Card Animations toggles
  document.querySelectorAll(".role-premium-card").forEach(c => {
    c.classList.remove("selected-user-glow", "selected-admin-glow");
  });

  const cardTarget = document.getElementById(`card-role-${chosenRoleString}`);
  cardTarget.classList.add(`selected-${chosenRoleString}-glow`);
  
  applicationCoreState.activeRole = chosenRoleString;

  // Render separate dashboards with independent access rights
  triggerSystemOverlayToast(`Role configured: routing to isolated ${chosenRoleString.toUpperCase()} panel...`);
  
  setTimeout(() => {
    if (chosenRoleString === "user") {
      bootAndRenderUserSpace(true);
      switchScreenInterfaceRoute("user-dashboard-screen");
    } else {
      bootAndRenderAdminSpace(true);
      switchScreenInterfaceRoute("admin-dashboard-screen");
    }
  }, 900);
}

function switchScreenInterfaceRoute(screenDomId) {
  document.querySelectorAll(".screen").forEach(scr => {
    scr.classList.remove("active");
  });
  const activeScr = document.getElementById(screenDomId);
  activeScr.classList.add("active");
}

/* =========================================================================
   MODULE D: ISOLATED USER SPACE CONTROLS
   ========================================================================= */
function bootAndRenderUserSpace(useSkeletonIntro = false) {
  // Bind verified user parameters from state context safe from admin manipulation
  document.getElementById("user-display-name").textContent = applicationCoreState.profileData.fullName;
  document.getElementById("user-display-photo").src = applicationCoreState.profileData.avatarData;
  animateCounterTo(document.getElementById("user-wallet-val"), applicationCoreState.walletBalance, { prefix: "₹" });

  if (useSkeletonIntro) {
    renderSkeletonSlotGrid("user-parking-grid");
    setTimeout(() => {
      syncAndBuildUserSlotsGrid();
      evaluateUserLiveBookingWidgetState();
    }, 380);
  } else {
    syncAndBuildUserSlotsGrid();
    evaluateUserLiveBookingWidgetState();
  }
}

function renderSkeletonSlotGrid(containerId, count = 8) {
  const container = document.getElementById(containerId);
  container.innerHTML = Array.from({ length: count })
    .map(() => `<div class="terminal-block-card skeleton-block"></div>`)
    .join("");
}

function syncAndBuildUserSlotsGrid() {
  const container = document.getElementById("user-parking-grid");
  container.innerHTML = "";

  applicationCoreState.parkingSlotsDatabase.forEach(slot => {
    const slotCard = document.createElement("div");
    
    // Set dynamic custom layout state logic colors classes mapping
    let computedStateClass = `state-${slot.status.toLowerCase()}`;
    if (applicationCoreState.selectedUserSlotId === slot.id) {
      computedStateClass = "state-selected";
    }

    slotCard.className = `terminal-block-card ${computedStateClass}`;
    slotCard.innerHTML = `
      <span class="status-led" style="background:currentColor;"></span>
      <div>${slot.id}</div>
      <div class="slot-rate-tag">₹${slot.rate}/hr</div>
    `;

    // Only allow selection loops on fully clear states nodes
    if (slot.status === "Available" || slot.status === "Temporary") {
      slotCard.onclick = () => selectSlotForUserReservation(slot.id);
    } else {
      slotCard.onclick = () => triggerSystemOverlayToast(`Terminal ${slot.id} locked: status code ${slot.status}`);
    }

    container.appendChild(slotCard);
  });
}

function selectSlotForUserReservation(slotId) {
  if (applicationCoreState.userCurrentActiveBooking) {
    triggerSystemOverlayToast("Active reservation limitation parameter met. Clear active session first.", "alert");
    return;
  }
  
  applicationCoreState.selectedUserSlotId = slotId;
  syncAndBuildUserSlotsGrid();

  const slotObject = applicationCoreState.parkingSlotsDatabase.find(s => s.id === slotId);
  document.getElementById("preview-slot-id").textContent = slotObject.id;
  document.getElementById("preview-slot-rate").textContent = `₹${slotObject.rate}/hr`;
  document.getElementById("booking-wizard-actions").classList.remove("hidden");
}

function executeUserSlotReservation() {
  const targetId = applicationCoreState.selectedUserSlotId;
  const slotObj = applicationCoreState.parkingSlotsDatabase.find(s => s.id === targetId);

  if (applicationCoreState.walletBalance < slotObj.rate) {
    triggerSystemOverlayToast("Insufficient liquidity tokens inside wallet node balance.", "alert");
    return;
  }

  // Transaction processing operations parameters loops
  applicationCoreState.walletBalance -= slotObj.rate;
  slotObj.status = "Booked"; // Dynamic status updates without page refreshing
  
  applicationCoreState.userCurrentActiveBooking = {
    slotId: targetId,
    startTime: new Date(),
    allocatedHours: 1,
    rateApplied: slotObj.rate
  };

  applicationCoreState.selectedUserSlotId = null;
  document.getElementById("booking-wizard-actions").classList.add("hidden");

  // Sync admin-side revenue, wallet ledger, and analytics bookings log
  recordAdminRevenueEvent(slotObj.rate, `Slot ${targetId}`, targetId);
  
  // Real-time notification array stream tracking updates loop insertion
  pushUserNotificationItem(`Reservation confirmation locked successfully on Terminal ${targetId}. Account charged ₹${slotObj.rate}.`, "success");
  logHistoricalItemUser(`Booked space unit terminal ${targetId} for 1 hour duration.`, "Processed");

  bootAndRenderUserSpace();
  showSuccessPopup("Booking Confirmed! 🎉", `Terminal ${targetId} is reserved. ₹${slotObj.rate} was charged from your wallet.`);
}

function evaluateUserLiveBookingWidgetState() {
  const activeWidget = document.getElementById("active-booking-infobox");
  if (applicationCoreState.userCurrentActiveBooking) {
    const b = applicationCoreState.userCurrentActiveBooking;
    document.getElementById("live-booking-desc").textContent = `Slot Core Reference: ${b.slotId} | Strategic Tariff Tier Base: ₹${b.rateApplied}/hr`;
    activeWidget.classList.remove("hidden");
  } else {
    activeWidget.classList.add("hidden");
  }
}

function extendUserBookingTime() {
  if (!applicationCoreState.userCurrentActiveBooking) return;
  const b = applicationCoreState.userCurrentActiveBooking;
  
  if (applicationCoreState.walletBalance < b.rateApplied) {
    triggerSystemOverlayToast("Insufficient dynamic assets for parameter extension.", "alert");
    return;
  }

  applicationCoreState.walletBalance -= b.rateApplied;
  b.allocatedHours += 1;
  
  recordAdminRevenueEvent(b.rateApplied, `Extension on ${b.slotId}`, b.slotId);

  pushUserNotificationItem(`Session timeline extended for Terminal ${b.slotId} (+1 Hr added). Wallet synchronized.`, "success");
  bootAndRenderUserSpace();
  triggerSystemOverlayToast("Parking framework session lifecycle extended successfully.");
}

function cancelActiveUserBooking() {
  if (!applicationCoreState.userCurrentActiveBooking) return;
  const targetSlotId = applicationCoreState.userCurrentActiveBooking.slotId;
  
  // Clean resource records allocation states
  const slotObj = applicationCoreState.parkingSlotsDatabase.find(s => s.id === targetSlotId);
  if (slotObj) {
    slotObj.status = slotObj.isTemporary ? "Available" : "Available"; 
  }

  applicationCoreState.userCurrentActiveBooking = null;
  pushUserNotificationItem(`Active reservation connection on Terminal ${targetSlotId} aborted explicitly.`, "alert");
  
  bootAndRenderUserSpace();
  triggerSystemOverlayToast("Session terminal released into resource allocation matrix.");
}

function pushUserNotificationItem(messageText, itemType) {
  const stack = document.getElementById("user-notif-stack");
  if (stack.querySelector(".empty-placeholder")) stack.innerHTML = "";
  
  const node = document.createElement("div");
  node.className = `stream-item-node ${itemType === 'success' ? 'type-success' : 'type-alert'}`;
  node.textContent = `[${new Date().toLocaleTimeString()}] ${messageText}`;
  stack.prepend(node);
}

function logHistoricalItemUser(actionLog, statusString) {
  const logContainer = document.getElementById("user-history-log");
  if (logContainer.querySelector(".empty-placeholder")) logContainer.innerHTML = "";
  
  const node = document.createElement("div");
  node.className = "stream-item-node";
  node.textContent = `${actionLog} — Status: ${statusString}`;
  logContainer.prepend(node);
}

/* =========================================================================
   MODULE E: ISOLATED ADMIN CONTROL DASHBOARD ENGINE
   ========================================================================= */
function bootAndRenderAdminSpace(useSkeletonIntro = false) {
  if (useSkeletonIntro) {
    renderSkeletonSlotGrid("admin-parking-grid");
    setTimeout(() => {
      syncAndBuildAdminSlotsGrid();
      evaluateAdminGlobalMetricsTelemetry();
      evaluateSystemCapacityAnomalies();
    }, 380);
  } else {
    syncAndBuildAdminSlotsGrid();
    evaluateAdminGlobalMetricsTelemetry();
    evaluateSystemCapacityAnomalies();
  }
}

function syncAndBuildAdminSlotsGrid() {
  const container = document.getElementById("admin-parking-grid");
  container.innerHTML = "";

  applicationCoreState.parkingSlotsDatabase.forEach(slot => {
    const card = document.createElement("div");
    let stateClass = `state-${slot.status.toLowerCase()}`;
    if (applicationCoreState.adminFocusedSlotId === slot.id) {
      stateClass += " selected-admin-glow";
    }

    card.className = `terminal-block-card ${stateClass}`;
    card.innerHTML = `
      <span class="status-led" style="background:currentColor;"></span>
      <div>${slot.id}</div>
      <div style="font-size:0.65rem; opacity:0.7;">${slot.status}</div>
    `;

    card.onclick = () => loadAdminTerminalConfigurationEditor(slot.id);
    container.appendChild(card);
  });
}

function loadAdminTerminalConfigurationEditor(slotId) {
  applicationCoreState.adminFocusedSlotId = slotId;
  syncAndBuildAdminSlotsGrid();

  document.getElementById("editor-selection-prompt").classList.add("hidden");
  const formArea = document.getElementById("editor-active-form");
  formArea.classList.remove("hidden");

  document.getElementById("editor-target-id").textContent = slotId;
}

function setAdminSlotState(newStatusState) {
  const targetId = applicationCoreState.adminFocusedSlotId;
  const slotObj = applicationCoreState.parkingSlotsDatabase.find(s => s.id === targetId);
  
  if (!slotObj) return;
  slotObj.status = newStatusState;

  triggerSystemOverlayToast(`Infrastructure target ${targetId} forced into state ${newStatusState}`);
  bootAndRenderAdminSpace();
}

function adminExtendTargetSessionTime() {
  const targetId = applicationCoreState.adminFocusedSlotId;
  triggerSystemOverlayToast(`Administrative override sequence extended user reservation parameters for slot ${targetId}`);
}

function adminForceCheckoutSession() {
  const targetId = applicationCoreState.adminFocusedSlotId;
  const slotObj = applicationCoreState.parkingSlotsDatabase.find(s => s.id === targetId);
  
  if (slotObj) {
    slotObj.status = "Available";
    triggerSystemOverlayToast(`Forced administrative disconnection compiled on Terminal ${targetId}.`);
    
    // Remote eviction telemetry simulation loop cross-sync
    if (applicationCoreState.userCurrentActiveBooking && applicationCoreState.userCurrentActiveBooking.slotId === targetId) {
      applicationCoreState.userCurrentActiveBooking = null;
    }
    
    bootAndRenderAdminSpace();
  }
}

function deleteTargetParkingSlot() {
  const targetId = applicationCoreState.adminFocusedSlotId;
  applicationCoreState.parkingSlotsDatabase = applicationCoreState.parkingSlotsDatabase.filter(s => s.id !== targetId);
  
  document.getElementById("editor-active-form").classList.add("hidden");
  document.getElementById("editor-selection-prompt").classList.remove("hidden");
  applicationCoreState.adminFocusedSlotId = null;

  triggerSystemOverlayToast(`Terminal infrastructure block ${targetId} vaporized successfully.`);
  bootAndRenderAdminSpace();
}

function executeAdminNewSlotDeployment(event) {
  event.preventDefault();
  const inp = document.getElementById("new-slot-id-input");
  const desiredId = inp.value.trim().toUpperCase();

  if (applicationCoreState.parkingSlotsDatabase.some(s => s.id === desiredId)) {
    triggerSystemOverlayToast("Element hash collisions recorded. Slot code exists.", "alert");
    return;
  }

  applicationCoreState.parkingSlotsDatabase.push({
    id: desiredId,
    type: "Car",
    status: "Available",
    rate: 60,
    isTemporary: false
  });

  inp.value = "";
  triggerSystemOverlayToast(`Deployed new infrastructure asset terminal element: ${desiredId}`);
  bootAndRenderAdminSpace();
}

function evaluateSystemCapacityAnomalies() {
  // If every single slot is Occupied, Booked, or Maintenance -> Parking Full
  const fullySaturatedCondition = applicationCoreState.parkingSlotsDatabase.every(s => 
    s.status === "Occupied" || s.status === "Booked" || s.status === "Maintenance"
  );

  const alertBanner = document.getElementById("admin-capacity-warning");
  if (fullySaturatedCondition && applicationCoreState.parkingSlotsDatabase.length > 0) {
    alertBanner.classList.remove("hidden");
  } else {
    alertBanner.classList.add("hidden");
  }
}

function triggerAdminTemporarySlotCreation() {
  // Generate programmatic sequence tracking number
  const tempIdCode = `TEMP-${Math.floor(100 + Math.random() * 900)}`;
  
  // Instant dynamic un-refreshed element aggregation injection
  applicationCoreState.parkingSlotsDatabase.push({
    id: tempIdCode,
    type: "EV",
    status: "Temporary", // Specialized purple color node status configuration state mapping
    rate: 100,
    isTemporary: true
  });

  triggerSystemOverlayToast(`Temporary emergency overflow matrix node initialized: ${tempIdCode}`);
  bootAndRenderAdminSpace();
}

function evaluateAdminGlobalMetricsTelemetry() {
  const db = applicationCoreState.parkingSlotsDatabase;
  const loadedCount = db.filter(s => s.status === "Occupied" || s.status === "Booked").length;
  const maintCount = db.filter(s => s.status === "Maintenance").length;

  document.getElementById("stat-occupancy").textContent = `${loadedCount} / ${db.length}`;
  document.getElementById("stat-maint").textContent = `${maintCount} Slots`;
  animateCounterTo(document.getElementById("stat-revenue"), applicationCoreState.revenueAnalyticsPool, { prefix: "₹" });
}

/* =========================================================================
   MODULE F: UTILITY NOTIFIER & SESSION OVERRIDES
   ========================================================================= */
function triggerSystemOverlayToast(toastMessageBody, toastType = "success") {
  const box = document.getElementById("toast-overlay");
  document.getElementById("toast-message-string").textContent = toastMessageBody;
  document.getElementById("toast-icon-span").textContent = toastType === "alert" ? "⚠" : "✓";
  box.classList.remove("broadcast-active");
  void box.offsetWidth; // force reflow so the entrance animation replays every time
  box.classList.add("broadcast-active");
  
  setTimeout(() => {
    box.classList.remove("broadcast-active");
  }, 3200);
}

function logoutSession() {
  applicationCoreState.activeRole = null;
  switchScreenInterfaceRoute("role-selection-screen");
  triggerSystemOverlayToast("Session authorization cleared. Routing back to Role Matrix Core.");
}

/* =========================================================================
   MODULE G: ADMIN TAB ROUTER (Overview / Pricing / Wallet / Users / Reports)
   ========================================================================= */
function switchAdminTab(tabName) {
  document.querySelectorAll(".admin-tab-btn").forEach(btn => {
    btn.classList.toggle("active", btn.getAttribute("data-tab") === tabName);
  });
  document.querySelectorAll(".admin-tab-pane").forEach(pane => {
    pane.classList.toggle("hidden", pane.getAttribute("data-pane") !== tabName);
  });

  if (tabName === "pricing") renderAdminPricingPane();
  if (tabName === "wallet") renderAdminWalletPane();
  if (tabName === "users") renderAdminUsersTable();
  if (tabName === "reports") renderAdminReports();
}

function wireAdminModuleFormListeners() {
  // Allow Enter-key submission on the coupon percent field for convenience
  const couponPctInput = document.getElementById("coupon-percent-input");
  if (couponPctInput) {
    couponPctInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") addAdminCoupon();
    });
  }
  const withdrawInput = document.getElementById("withdraw-amount-input");
  if (withdrawInput) {
    withdrawInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") executeAdminWithdrawal();
    });
  }
}

/* =========================================================================
   MODULE H: ADMIN PRICING & COUPON MANAGEMENT
   ========================================================================= */
function renderAdminPricingPane() {
  const p = applicationCoreState.pricingConfig;
  document.getElementById("price-hourly").value = p.hourly;
  document.getElementById("price-daily").value = p.daily;
  document.getElementById("price-weekend").value = p.weekend;
  document.getElementById("price-festival").value = p.festival;
  renderAdminCouponsList();
}

function saveAdminPricingConfig() {
  const p = applicationCoreState.pricingConfig;
  const hourly = Number(document.getElementById("price-hourly").value);
  const daily = Number(document.getElementById("price-daily").value);
  const weekend = Number(document.getElementById("price-weekend").value);
  const festival = Number(document.getElementById("price-festival").value);

  if ([hourly, daily, weekend, festival].some(v => isNaN(v) || v < 0)) {
    triggerSystemOverlayToast("Enter valid non-negative values for all pricing fields.", "alert");
    return;
  }

  p.hourly = hourly;
  p.daily = daily;
  p.weekend = weekend;
  p.festival = festival;

  lsSetItem(PARKWISE_LS_KEYS.PRICING, p);
  triggerSystemOverlayToast("Pricing rules updated and persisted to the local data layer.");
}

function renderAdminCouponsList() {
  const box = document.getElementById("admin-coupon-list");
  const coupons = applicationCoreState.coupons;

  if (!coupons.length) {
    box.innerHTML = `<div class="empty-placeholder">No coupons configured yet.</div>`;
    return;
  }

  box.innerHTML = coupons.map((c, idx) => `
    <div class="coupon-row-item">
      <div><strong>${c.code}</strong> — ${c.percent}% off
        <span class="${c.active ? "coupon-active-tag" : "coupon-inactive-tag"}">${c.active ? "Active" : "Disabled"}</span>
      </div>
      <div class="coupon-row-actions">
        <button class="btn btn-secondary btn-sm" onclick="toggleAdminCoupon(${idx})">${c.active ? "Disable" : "Enable"}</button>
        <button class="btn btn-secondary btn-sm btn-warn-theme" onclick="deleteAdminCoupon(${idx})">Delete</button>
      </div>
    </div>
  `).join("");
}

function addAdminCoupon() {
  const codeInput = document.getElementById("coupon-code-input");
  const pctInput = document.getElementById("coupon-percent-input");
  const code = codeInput.value.trim().toUpperCase();
  const percent = Number(pctInput.value);

  if (!code || !percent || percent <= 0 || percent > 100) {
    triggerSystemOverlayToast("Enter a valid coupon code and a percentage between 1-100.", "alert");
    return;
  }
  if (applicationCoreState.coupons.some(c => c.code === code)) {
    triggerSystemOverlayToast("A coupon with this code already exists.", "alert");
    return;
  }

  applicationCoreState.coupons.push({ code, percent, active: true });
  lsSetItem(PARKWISE_LS_KEYS.COUPONS, applicationCoreState.coupons);

  codeInput.value = "";
  pctInput.value = "";
  renderAdminCouponsList();
  triggerSystemOverlayToast(`Coupon ${code} created successfully.`);
}

function toggleAdminCoupon(idx) {
  const coupon = applicationCoreState.coupons[idx];
  if (!coupon) return;
  coupon.active = !coupon.active;
  lsSetItem(PARKWISE_LS_KEYS.COUPONS, applicationCoreState.coupons);
  renderAdminCouponsList();
  triggerSystemOverlayToast(`Coupon ${coupon.code} ${coupon.active ? "enabled" : "disabled"}.`);
}

function deleteAdminCoupon(idx) {
  const coupon = applicationCoreState.coupons[idx];
  applicationCoreState.coupons.splice(idx, 1);
  lsSetItem(PARKWISE_LS_KEYS.COUPONS, applicationCoreState.coupons);
  renderAdminCouponsList();
  triggerSystemOverlayToast(`Coupon ${coupon ? coupon.code : ""} removed.`);
}

/* =========================================================================
   MODULE I: ADMIN WALLET, REVENUE & PAYMENT HISTORY
   ========================================================================= */
function recordAdminRevenueEvent(amount, note, slotId) {
  // Called whenever a user booking or extension generates revenue, so the
  // admin Wallet and Reports tabs reflect real activity, not just seed data.
  const wallet = applicationCoreState.walletStore;
  wallet.balance += amount;
  wallet.transactions.unshift({
    id: `TXN-${Date.now()}`,
    type: "Booking Payment",
    amount: amount,
    date: new Date().toISOString(),
    note: note
  });
  lsSetItem(PARKWISE_LS_KEYS.WALLET, wallet);

  applicationCoreState.revenueAnalyticsPool = wallet.balance;

  applicationCoreState.bookingsLog.push({
    id: `BK-${Date.now()}`,
    date: new Date().toISOString(),
    slotId: slotId,
    amount: amount,
    status: "completed",
    user: applicationCoreState.profileData ? applicationCoreState.profileData.fullName : "Guest User"
  });
  lsSetItem(PARKWISE_LS_KEYS.BOOKINGS, applicationCoreState.bookingsLog);

  // Keep the overview stat card fresh if it's currently visible
  const revenueStatEl = document.getElementById("stat-revenue");
  if (revenueStatEl) animateCounterTo(revenueStatEl, wallet.balance, { prefix: "₹" });
}

function renderAdminWalletPane() {
  const w = applicationCoreState.walletStore;
  animateCounterTo(document.getElementById("admin-wallet-balance-stat"), w.balance, { prefix: "₹" });
  animateCounterTo(document.getElementById("admin-wallet-revenue-stat"), applicationCoreState.revenueAnalyticsPool, { prefix: "₹" });
  renderAdminPaymentHistory();
}

function executeAdminWithdrawal() {
  const input = document.getElementById("withdraw-amount-input");
  const amount = Number(input.value);
  const wallet = applicationCoreState.walletStore;

  if (!amount || amount <= 0) {
    triggerSystemOverlayToast("Enter a valid withdrawal amount.", "alert");
    return;
  }
  if (amount > wallet.balance) {
    triggerSystemOverlayToast("Insufficient wallet balance for this withdrawal.", "alert");
    return;
  }

  wallet.balance -= amount;
  wallet.transactions.unshift({
    id: `TXN-${Date.now()}`,
    type: "Withdrawal",
    amount: -amount,
    date: new Date().toISOString(),
    note: "Bank transfer initiated"
  });
  lsSetItem(PARKWISE_LS_KEYS.WALLET, wallet);
  applicationCoreState.revenueAnalyticsPool = wallet.balance;

  input.value = "";
  renderAdminWalletPane();
  triggerSystemOverlayToast(`₹${amount.toFixed(2)} withdrawal processed to your linked bank account.`);
}

function renderAdminPaymentHistory() {
  const box = document.getElementById("admin-payment-history-list");
  const txns = applicationCoreState.walletStore.transactions;

  if (!txns.length) {
    box.innerHTML = `<div class="empty-placeholder">No transactions recorded yet.</div>`;
    return;
  }

  box.innerHTML = txns.slice(0, 25).map(t => `
    <div class="stream-item-node ${t.amount < 0 ? "type-alert" : "type-success"}">
      <strong>${t.type}</strong> ${t.amount < 0 ? "-" : "+"}₹${Math.abs(t.amount).toFixed(2)}
      <div style="font-size:0.7rem; opacity:0.7; margin-top:2px;">${new Date(t.date).toLocaleString()} · ${t.note || ""}</div>
    </div>
  `).join("");
}

/* =========================================================================
   MODULE J: ADMIN USER MANAGEMENT
   ========================================================================= */
function renderAdminUsersTable() {
  const searchInput = document.getElementById("user-search-input");
  const searchTerm = (searchInput ? searchInput.value : "").trim().toLowerCase();
  const wrap = document.getElementById("admin-users-table-wrap");

  const filteredUsers = applicationCoreState.usersStore.filter(u =>
    u.name.toLowerCase().includes(searchTerm) ||
    u.email.toLowerCase().includes(searchTerm) ||
    u.vehicle.toLowerCase().includes(searchTerm)
  );

  if (!filteredUsers.length) {
    wrap.innerHTML = `<div class="empty-placeholder">No matching users found.</div>`;
    return;
  }

  wrap.innerHTML = filteredUsers.map(u => `
    <div class="user-row-card ${u.status === "blocked" ? "user-row-blocked" : ""}">
      <div class="user-row-main">
        <strong>${u.name}</strong>
        <span class="user-row-meta">${u.email} · ${u.phone}</span>
        <span class="user-row-meta">🚗 ${u.vehicle} · Joined ${u.joined}</span>
      </div>
      <div>
        <span class="${u.status === "active" ? "status-tag-active" : "status-tag-blocked"}">${u.status === "active" ? "Active" : "Blocked"}</span>
      </div>
      <div class="user-row-actions">
        <button class="btn btn-secondary btn-sm" onclick="toggleAdminUserBlock('${u.id}')">${u.status === "active" ? "Block" : "Unblock"}</button>
        <button class="btn btn-secondary btn-sm btn-warn-theme" onclick="deleteAdminUser('${u.id}')">Delete</button>
      </div>
    </div>
  `).join("");
}

function toggleAdminUserBlock(userId) {
  const user = applicationCoreState.usersStore.find(u => u.id === userId);
  if (!user) return;

  user.status = user.status === "active" ? "blocked" : "active";
  lsSetItem(PARKWISE_LS_KEYS.USERS, applicationCoreState.usersStore);
  renderAdminUsersTable();
  triggerSystemOverlayToast(`User ${user.name} ${user.status === "blocked" ? "blocked" : "unblocked"} successfully.`);
}

function deleteAdminUser(userId) {
  const user = applicationCoreState.usersStore.find(u => u.id === userId);
  applicationCoreState.usersStore = applicationCoreState.usersStore.filter(u => u.id !== userId);
  lsSetItem(PARKWISE_LS_KEYS.USERS, applicationCoreState.usersStore);
  renderAdminUsersTable();
  triggerSystemOverlayToast(`User ${user ? user.name : ""} removed from platform records.`);
}

/* =========================================================================
   MODULE K: ADMIN REPORTS & ANALYTICS (Revenue + Usage Bar Charts)
   ========================================================================= */
function setAdminReportRange(range) {
  applicationCoreState.currentReportRange = range;
  document.querySelectorAll(".range-btn").forEach(btn => {
    btn.classList.toggle("active-range", btn.getAttribute("data-range") === range);
  });
  renderAdminReports();
}

function sumAmounts(arr) {
  return arr.reduce((total, val) => total + val, 0);
}

function groupBookingsByRange(range) {
  const log = applicationCoreState.bookingsLog;
  const now = new Date();
  const buckets = [];

  if (range === "daily") {
    for (let i = 6; i >= 0; i--) {
      const day = new Date(now);
      day.setDate(day.getDate() - i);
      const dayKey = day.toISOString().slice(0, 10);
      const dayBookings = log.filter(b => b.date.slice(0, 10) === dayKey);
      buckets.push({
        label: day.toLocaleDateString("en-IN", { weekday: "short" }),
        revenue: sumAmounts(dayBookings.map(b => b.amount)),
        count: dayBookings.length
      });
    }
    document.getElementById("admin-revenue-chart-subtitle").textContent = "Revenue collected over the last 7 days.";
  } else if (range === "weekly") {
    for (let i = 3; i >= 0; i--) {
      const end = new Date(now);
      end.setDate(end.getDate() - (i * 7));
      const start = new Date(end);
      start.setDate(start.getDate() - 6);
      const weekBookings = log.filter(b => {
        const bd = new Date(b.date);
        return bd >= start && bd <= end;
      });
      buckets.push({
        label: `W${4 - i}`,
        revenue: sumAmounts(weekBookings.map(b => b.amount)),
        count: weekBookings.length
      });
    }
    document.getElementById("admin-revenue-chart-subtitle").textContent = "Revenue collected over the last 4 weeks.";
  } else {
    for (let i = 5; i >= 0; i--) {
      const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthKey = `${monthDate.getFullYear()}-${monthDate.getMonth()}`;
      const monthBookings = log.filter(b => {
        const bd = new Date(b.date);
        return `${bd.getFullYear()}-${bd.getMonth()}` === monthKey;
      });
      buckets.push({
        label: monthDate.toLocaleDateString("en-IN", { month: "short" }),
        revenue: sumAmounts(monthBookings.map(b => b.amount)),
        count: monthBookings.length
      });
    }
    document.getElementById("admin-revenue-chart-subtitle").textContent = "Revenue collected over the last 6 months.";
  }

  return buckets;
}

function groupBookingsBySlotUsage() {
  const log = applicationCoreState.bookingsLog;
  const counts = {};
  log.forEach(b => { counts[b.slotId] = (counts[b.slotId] || 0) + 1; });

  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([slotId, count]) => ({ label: slotId, value: count }));
}

function renderMiniBarChart(containerId, dataArr, valueFormatter) {
  const container = document.getElementById(containerId);
  if (!dataArr.length) {
    container.innerHTML = `<div class="empty-placeholder">No activity recorded for this range yet.</div>`;
    return;
  }

  const maxVal = Math.max(...dataArr.map(d => d.value), 1);
  container.innerHTML = `<div class="mini-bar-chart">` + dataArr.map(d => `
    <div class="bar-col">
      <div class="bar-value-lbl">${valueFormatter(d.value)}</div>
      <div class="bar-fill" style="height:${Math.max(6, (d.value / maxVal) * 140)}px;"></div>
      <div class="bar-axis-lbl">${d.label}</div>
    </div>
  `).join("") + `</div>`;
}

function renderAdminReports() {
  const range = applicationCoreState.currentReportRange;
  const revenueBuckets = groupBookingsByRange(range);
  renderMiniBarChart("admin-revenue-chart", revenueBuckets.map(b => ({ label: b.label, value: b.revenue })), v => `₹${Math.round(v)}`);

  const usageData = groupBookingsBySlotUsage();
  renderMiniBarChart("admin-usage-chart", usageData, v => `${v}`);
}
/* =========================================================================
   ParkWise — UI Enhancement Layer
   Purely additive: does not read/modify any booking, wallet, or admin
   logic in script.js. Only (a) hides the boot loader once the app is
   ready, and (b) watches a few display elements so their numbers get a
   short "pulse" animation whenever script.js updates them.
   ========================================================================= */
(function () {
  "use strict";

  /* ---- 1. Boot loader ------------------------------------------------- */
  function hideLoader() {
    var loader = document.getElementById("app-loader");
    if (!loader) return;
    loader.classList.add("loader-hidden");
    window.setTimeout(function () { loader.remove(); }, 700);
  }
  // Give the premium loader a minimum on-screen time so it reads as
  // intentional rather than a flash, but never block longer than needed.
  var minDisplay = new Promise(function (resolve) { window.setTimeout(resolve, 650); });
  var domReady = new Promise(function (resolve) {
    if (document.readyState === "complete" || document.readyState === "interactive") resolve();
    else document.addEventListener("DOMContentLoaded", resolve);
  });
  Promise.all([minDisplay, domReady]).then(hideLoader);
  // Safety net in case something upstream throws before the promises settle
  window.addEventListener("load", function () { window.setTimeout(hideLoader, 900); });

  /* ---- 2. Live-number pulse -------------------------------------------- */
  var watchIds = [
    "stat-revenue", "stat-occupancy", "stat-maint",
    "user-wallet-val", "admin-wallet-balance-stat", "admin-wallet-revenue-stat"
  ];

  function pulse(el) {
    el.classList.remove("live-number-pulse");
    // force reflow so the animation can re-trigger on rapid updates
    void el.offsetWidth;
    el.classList.add("live-number-pulse");
  }

  function attachWatcher(id) {
    var el = document.getElementById(id);
    if (!el) return;
    var lastText = el.textContent;
    var observer = new MutationObserver(function () {
      if (el.textContent !== lastText) {
        lastText = el.textContent;
        pulse(el);
      }
    });
    observer.observe(el, { characterData: true, childList: true, subtree: true });
  }

  function initWatchers() {
    watchIds.forEach(attachWatcher);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initWatchers);
  } else {
    initWatchers();
  }
})();