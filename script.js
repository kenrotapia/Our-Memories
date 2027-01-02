import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore, collection, addDoc, getDocs, deleteDoc, doc, setDoc, getDoc, updateDoc, query, where, onSnapshot, runTransaction
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {
  getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut,
  setPersistence, browserLocalPersistence, browserSessionPersistence
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// ==========================================
// 1. YOUR CONFIG (EDIT HERE)
// ==========================================
const ADMIN_EMAIL = "kenrotapia4@gmail.com"; // Your login email (lowercase)

const CLOUDINARY_CLOUD_NAME = "nc4fxae4";
const CLOUDINARY_UPLOAD_PRESET = "gift_album";

const firebaseConfig = {
  apiKey: "AIzaSyC2F9qrqlYt_72k4dmTVOAaYesDN5hBzfI",
  authDomain: "our-gift-album.firebaseapp.com",
  projectId: "our-gift-album",
  storageBucket: "our-gift-album.firebasestorage.app",
  messagingSenderId: "804041444876",
  appId: "1:804041444876:web:55ffd49eb3c6e3d430e829"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

let ANNIVERSARY_DATE = "2025-04-22"; // Default only; change it in the admin panel
let HER_BIRTHDAY = "";
let themeChoice = "auto";
let allMemories = [];
let highlightMemories = [];
let currentSlideIndex = 0;
let slideInterval = null;

// ==========================================
// 2. LOGIN SCREEN
// ==========================================
const lockScreen = document.getElementById("lock-screen");
const mainApp = document.getElementById("main-app");
const emailInput = document.getElementById("email-input");
const passwordInput = document.getElementById("password-input");
const lockError = document.getElementById("lock-error");
const unlockBtn = document.getElementById("unlock-btn");
let isAdmin = false;

async function login() {
  lockError.textContent = "";
  unlockBtn.disabled = true;
  try {
    await setPersistence(auth, document.getElementById("stay-logged").checked
      ? browserLocalPersistence : browserSessionPersistence);
    await signInWithEmailAndPassword(auth, emailInput.value.trim(), passwordInput.value);
  } catch (err) {
    console.error(err);
    lockError.textContent = "Could not log in. Check your email and password ❤️";
  }
  unlockBtn.disabled = false;
}
unlockBtn.addEventListener("click", login);
[emailInput, passwordInput].forEach(function(input) {
  input.addEventListener("keydown", function(e) {
    if (e.key === "Enter") login();
  });
});

// Runs on page load and after logging in, so you stay logged in on your device
let opened = false;
onAuthStateChanged(auth, function(user) {
  document.getElementById("splash").classList.add("hidden");
  if (!user) {
    lockScreen.classList.remove("hidden");
    return;
  }
  if (opened) return;
  opened = true;
  isAdmin = user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
  document.getElementById("admin-toggle-btn").hidden = !isAdmin;
  document.getElementById("partner-toggle-btn").hidden = isAdmin;
  passwordInput.value = "";
  lockScreen.classList.add("hidden");
  mainApp.classList.remove("hidden");
  showLoader();
  initApp();
});

document.getElementById("logout-btn").addEventListener("click", async function() {
  await signOut(auth);
  location.reload();
});

// ==========================================
// 3. LOAD SETTINGS & MEMORIES
// ==========================================
async function initApp() {
  await loadSiteSettings();
  setProgress(35);
  startParticles();
  try {
    await Promise.all([loadMemories(), loadSongs()]);
    if (!navigator.onLine) throw new Error("offline");
    finishLoading();
    loadNotes();
    loadContent();
    watchWheel();
    loadBucket();
    loadCoupons();
    queueCover();
    showMiniTree();
    handlePendingPlay();
  } catch (err) {
    console.error("Error loading content:", err);
    loadingFailed();
    document.getElementById("album-grid").innerHTML = '<p class="empty-msg">Could not load our memories. Please check your internet and refresh.</p>';
  }
}

async function loadSiteSettings() {
  try {
    const snap = await getDoc(doc(db, "settings", "main"));
    document.getElementById("edit-anniversary-input").value = ANNIVERSARY_DATE;
    if (snap.exists()) {
      const data = snap.data();
      if (data.anniversary) {
        ANNIVERSARY_DATE = data.anniversary;
        document.getElementById("edit-anniversary-input").value = data.anniversary;
        updateRelationshipTimer();
        updateCountdown();
      }
      themeChoice = data.themeChoice || "auto";
      HER_BIRTHDAY = data.herBirthday || "";
      document.getElementById("love-letter-text").textContent = data.letter || "Every moment with you is my favorite gift. ❤️";
      document.getElementById("theme-select").value = themeChoice;
      document.getElementById("edit-herbday-input").value = HER_BIRTHDAY;
      document.getElementById("edit-title-input").value = data.title || "";
      document.getElementById("edit-letter-input").value = data.letter || "";
    } else {
      document.getElementById("love-letter-text").textContent = "Every moment with you is my favorite gift. ❤️";
    }
    showTheme(snap.exists() ? snap.data().title : "");
  } catch (err) {
    console.error("Error loading settings:", err);
  }
}

const GREETINGS = {
  christmas: "Merry Christmas, My Love", valentine: "Happy Valentine's, My Love",
  mybirthday: "It's My Birthday Month 💙", herbirthday: "Happy Birthday, My Love 🩷",
  halloween: "Happy Halloween, Boo 🎃", newyear: "Happy New Year, My Love",
  birthday: "Happy Birthday!", romantic: "Our Memories", anniversary: "Happy Anniversary, My Love"
};

// Birthdays as [month, day]. Faith's comes from the admin settings.
const MY_BIRTHDAY = [7, 4];
function herBirthdayParts() {
  const p = HER_BIRTHDAY.split("-").map(Number);
  return p.length === 3 ? [p[1], p[2]] : [7, 10];
}

function daysUntil(monthDay, now) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const next = new Date(today.getFullYear(), monthDay[0] - 1, monthDay[1]);
  if (next < today) next.setFullYear(next.getFullYear() + 1);
  return Math.round((next - today) / 86400000);
}

// On the last day the countdown is in hours, and in minutes during the final hour
function hoursLeft(now) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const mins = Math.max(1, Math.ceil((start - now) / 60000));
  return mins >= 60 ? { n: Math.ceil(mins / 60), unit: "hour", days: mins / 1440 } : { n: mins, unit: "minute", days: mins / 1440 };
}
function plural(n, unit) { return unit + (n === 1 ? "" : "s"); }
function timeLeft(e, now) {
  return e.days === 1 ? hoursLeft(now) : { n: e.days, unit: "day", days: e.days };
}

function anniversaryParts() {
  const p = ANNIVERSARY_DATE.split("-").map(Number);
  return [p[1], p[2]];
}

// Everything that has a countdown at the top today, nearest first
function comingEvents(now) {
  return [
    { kind: "birthday", name: "Kenro", theme: "mybirthday", date: MY_BIRTHDAY, from: 10 },
    { kind: "birthday", name: "Faith", theme: "herbirthday", date: herBirthdayParts(), from: 10 },
    { kind: "anniversary", theme: "anniversary", date: anniversaryParts(), from: 5 },
    { kind: "valentine", theme: "valentine", date: [2, 14], from: 10 },
    { kind: "christmas", theme: "christmas", date: [12, 25], from: 27 },
    { kind: "newyear", theme: "newyear", date: [1, 1], from: 4 }
  ].map(function(e) { e.days = daysUntil(e.date, now); return e; })
   .filter(function(e) { return e.days <= e.from; })
   .sort(function(a, b) { return a.days - b.days; });
}

// Picks the theme from today's date
function autoTheme(now = new Date()) {
  const month = now.getMonth() + 1;
  const md = month * 100 + now.getDate();
  // Our own days come before holidays
  const ours = comingEvents(now).filter(function(e) { return e.kind === "birthday" || e.kind === "anniversary"; });
  if (ours.length) return ours[0].theme;
  if (md >= 1128 && md <= 1227) return "christmas";
  if (md >= 1228 || md <= 105) return "newyear";
  return { 2: "valentine", 10: "halloween" }[month] || "romantic";
}

const SOON_TITLES = {
  mybirthday: "Kenro's Birthday Is Coming 💙", herbirthday: "Faith's Birthday Is Coming 🩷",
  anniversary: "Our Anniversary Is Coming 💞", newyear: "New Year Is Almost Here 🎆"
};

function greetingFor(theme) {
  const event = comingEvents(new Date()).find(function(e) { return e.theme === theme; });
  if (themeChoice === "auto" && event && event.days > 0 && SOON_TITLES[theme]) return SOON_TITLES[theme];
  if (theme === "mybirthday") return "Happy Birthday, Kenro 💙";
  return GREETINGS[theme];
}

function updateBirthdayCard() {
  const card = document.getElementById("bday-card");
  const now = new Date();
  const list = comingEvents(now);
  const newYear = !list.length && themeChoice === "auto" && autoTheme(now) === "newyear";
  card.classList.toggle("hidden", !list.length && !newYear);
  card.innerHTML = "";
  // The lower anniversary line moves to the top during the last 5 days
  document.getElementById("countdown-text").classList.toggle("hidden",
    list.some(function(e) { return e.kind === "anniversary"; }));

  function add(text, css) {
    const el = document.createElement("div");
    el.textContent = text;
    el.style.cssText = css || "";
    card.appendChild(el);
    return el;
  }
  const heading = "font-size:2.2rem;font-weight:800;line-height:1.15;margin:6px 0";

  if (newYear) {
    add("🎆", "font-size:3rem");
    add("Happy New Year, My Love", heading);
    add("Here's to another year of us 🥂");
    return;
  }
  if (!list.length) return;

  function labelOf(e) {
    return { birthday: e.name + "'s birthday", anniversary: "Our anniversary",
      valentine: "Valentine's Day", christmas: "Christmas", newyear: "New Year" }[e.kind];
  }
  function dateOf(e) {
    return new Date(2000, e.date[0] - 1, e.date[1]).toLocaleDateString("en-US", { month: "long", day: "numeric" });
  }
  const first = list[0];
  if (first.days === 0) {
    const years = now.getFullYear() - Number(ANNIVERSARY_DATE.slice(0, 4));
    add({ birthday: "🎂", anniversary: "💞", valentine: "💘", christmas: "🎄", newyear: "🎆" }[first.kind], "font-size:3rem");
    add({ birthday: "Happy Birthday, " + first.name + "!", anniversary: "Happy Anniversary, My Love",
      valentine: "Happy Valentine's, My Love", christmas: "Merry Christmas, My Love", newyear: "Happy New Year, My Love" }[first.kind], heading);
    if (first.kind === "anniversary" && years > 0) add(years + (years === 1 ? " year of us" : " years of us"));
  } else {
    const left = timeLeft(first, now);
    const lastDay = first.days === 1;
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
    add({ birthday: "🎁 ", anniversary: "💍 ", valentine: "💘 ", christmas: "🎄 ", newyear: "🎆 " }[first.kind] + labelOf(first) + " in");
    if (lastDay) {
      // On the last day: a live clock, HH:MM:SS until midnight
      const clock = add("", "font-size:3.2rem;font-weight:800;line-height:1.15;font-variant-numeric:tabular-nums;letter-spacing:1px");
      clock.dataset.clock = String(midnight);
      add(dateOf(first), "font-size:.95rem");
    } else {
      add(String(left.n), "font-size:4.5rem;font-weight:800;line-height:1.1");
      add(plural(left.n, left.unit) + ", " + dateOf(first));
    }
    const track = add("", "height:8px;border-radius:8px;background:var(--card-border);margin:12px 0 0;overflow:hidden");
    const fill = document.createElement("div");
    fill.style.cssText = "height:100%;background:var(--gold);width:" + Math.round((first.from - left.days) / first.from * 100) + "%";
    if (lastDay) { fill.dataset.fill = String(first.from); }
    track.appendChild(fill);
    if (lastDay) tickClock();
  }
  list.slice(1).forEach(function(e) {
    const t = timeLeft(e, now);
    add(e.days === 0 ? labelOf(e) + " is today!" : labelOf(e) + " in " + t.n + " " + plural(t.n, t.unit) + ", " + dateOf(e),
      "font-size:.9rem;margin-top:10px");
  });
}
function pad2(n) { return String(n).padStart(2, "0"); }
// Runs every second while the card shows the last-day clock
function tickClock() {
  const clock = document.querySelector("#bday-card [data-clock]");
  if (!clock) return;
  const ms = Number(clock.dataset.clock) - Date.now();
  if (ms <= 0) {
    // Midnight: the day has arrived
    shownDay = new Date().toDateString();
    showTheme(lastCustomTitle);
    return;
  }
  const total = Math.ceil(ms / 1000);
  clock.textContent = pad2(Math.floor(total / 3600)) + ":" + pad2(Math.floor(total % 3600 / 60)) + ":" + pad2(total % 60);
  const fill = document.querySelector("#bday-card [data-fill]");
  if (fill) {
    const from = Number(fill.dataset.fill);
    fill.style.width = Math.round((from - ms / 86400000) / from * 100) + "%";
  }
}
setInterval(tickClock, 1000);
// While something is less than a day away, keep the other lines fresh
setInterval(function() {
  if (comingEvents(new Date()).some(function(e) { return e.days === 1; })) updateBirthdayCard();
}, 60000);

// An empty title means "use the greeting that matches the theme"
let lastCustomTitle = "";
let shownDay = new Date().toDateString();
function showTheme(customTitle) {
  lastCustomTitle = customTitle;
  const theme = themeChoice === "auto" ? autoTheme() : themeChoice;
  const isGreeting = !customTitle || customTitle === "It's My Birthday Month 💙" ||
    Object.values(GREETINGS).concat(Object.values(SOON_TITLES), "Happy Birthday, Kenro 💙").includes(customTitle);
  updateBirthdayCard();
  applyTheme(theme);
  document.getElementById("site-title").textContent = isGreeting ? greetingFor(theme) : customTitle;
  document.getElementById("edit-title-input").value = isGreeting ? "" : customTitle;
}

const STICKERS = {
  christmas: "🎅 🎄 🎁 ⛄ 🦌", valentine: "💘 🌹 🍫 🧸 💌", mybirthday: "🎂 💙 🎮 🎈 👑",
  herbirthday: "🎀 🩷 🎂 🌸 👸", halloween: "🎃 👻 🍬 🦇 🕸️", newyear: "🎆 🥂 🎉 🕛 ✨",
  birthday: "🎂 🎈 🎁 🎉 🥳", anniversary: "💍 💞 🌹 🥂 💌", romantic: "🌹 💞 🧸 🌙 💌"
};

// Secret messages: one per sticker. Edit these in your own words.
const STICKER_MESSAGES = [
  `You're my favorite notification. 💌`,
  `I'm so lucky I get to make memories with you. 🥰`,
  `Reminder: you are loved, today and every day. ❤️`,
  `I hope something makes you smile today. If not, come find me. 😊`,
  `Thank you for being you. 🌷`
];
// Unlocked after all five stickers are tapped
let SECRET_LETTER = `🎁 You found them all!

My love, you took the time to open every little surprise. Thank you for every laugh, every story and every day you've shared with me.

I want to keep filling this album with you.

I love you. ❤️`;

function placeStickers(theme) {
  const strip = document.getElementById("sticker-strip");
  const hint = document.getElementById("sticker-hint");
  const box = document.getElementById("sticker-message");
  const found = new Set();
  strip.innerHTML = "";
  box.classList.add("hidden");
  hint.textContent = "Tap the stickers, each one hides a secret 🤫";
  (STICKERS[theme] || STICKERS.romantic).split(" ").forEach(function(icon, i) {
    const s = document.createElement("button");
    s.type = "button";
    s.textContent = icon;
    s.setAttribute("aria-label", "Secret sticker " + (i + 1));
    s.addEventListener("click", function() {
      s.classList.remove("pop");
      void s.offsetWidth;
      s.classList.add("pop", "found");
      const isNew = !found.has(i);
      found.add(i);
      const complete = found.size === STICKER_MESSAGES.length;
      box.textContent = complete && isNew ? STICKER_MESSAGES[i] + "\n\n" + SECRET_LETTER : STICKER_MESSAGES[i];
      box.classList.remove("hidden");
      hint.textContent = complete ? "All secrets found! 🎉" : "Secrets found: " + found.size + " of " + STICKER_MESSAGES.length;
    });
    strip.appendChild(s);
  });
}

let stickerTheme = null;

function applyTheme(theme) {
  if (theme !== stickerTheme) {
    stickerTheme = theme;
    placeStickers(theme);
  }
  document.documentElement.setAttribute("data-theme", theme);
  startParticles();
}

async function loadMemories() {
  const snap = await getDocs(collection(db, "memories"));
  allMemories = [];
  snap.forEach(function(docSnap) {
    allMemories.push(Object.assign({ id: docSnap.id }, docSnap.data()));
  });

  allMemories.sort(function(a, b) {
    return (a.date || "9999").localeCompare(b.date || "9999");
  });

  populateOccasionFilter();
  renderAlbum(document.getElementById("occasion-filter").value);
  setupSlideshow();
  setupMemoryGame();
  if (!document.getElementById("admin-panel").classList.contains("hidden")) renderAdminMediaList();
  showOnThisDay();
  renderStory();
  // Tells offline.js which photos to keep on the phone (newest first)
  window.omPhotoUrls = allMemories.filter(function(m) { return m.type !== "video" && m.url; })
    .map(function(m) { return m.url; }).reverse();
  window.dispatchEvent(new Event("om-photos-ready"));
}

// Makes typed text safe to place inside HTML
function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, function(c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

// "2024-11-01" -> "Nov 1, 2024"
function niceDate(value) {
  if (!value) return "No date yet";
  return new Date(value + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

// Asks Cloudinary for a smaller copy of a photo. Originals are never changed.
function thumb(url, width) {
  return String(url).replace("/image/upload/", "/image/upload/c_limit,w_" + width + ",q_auto:good,f_auto/");
}
// If a small copy cannot load, show the original instead
document.addEventListener("error", function(e) {
  const img = e.target;
  if (img.tagName === "IMG" && img.src.indexOf(",f_auto/") > -1) {
    img.src = img.src.replace(/c_(limit|fill)[^/]*,f_auto\//, "");
  }
}, true);

const preloaded = new Set();
function preload(items) {
  items.forEach(function(item) {
    if (item.type === "video" || preloaded.has(item.url)) return;
    preloaded.add(item.url);
    new Image().src = thumb(item.url, 600);
  });
}

const GRID_STEP = 20;
let gridLimit = GRID_STEP;
let gridFilter = "ALL";

// Shrinks a large JPEG or WebP photo before upload: longest side 3072px, very high quality.
// Videos, GIFs, PNGs and anything that cannot be read are uploaded unchanged.
const MAX_PHOTO_SIDE = 3072;
async function shrinkPhoto(file) {
  if (!/^image\/(jpeg|webp)$/.test(file.type) || file.size < 500 * 1024) return file;
  try {
    const picture = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_PHOTO_SIDE / Math.max(picture.width, picture.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(picture.width * scale);
    canvas.height = Math.round(picture.height * scale);
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(picture, 0, 0, canvas.width, canvas.height);
    picture.close();
    const blob = await new Promise(function(done) { canvas.toBlob(done, "image/jpeg", 0.92); });
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch (err) {
    console.warn("Uploading the original:", err);
    return file;
  }
}

function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function populateOccasionFilter() {
  const filter = document.getElementById("occasion-filter");
  const occasions = [...new Set(allMemories.map(function(m) { return m.occasion; }).filter(Boolean))];
  const selected = filter.value;
  filter.innerHTML = '<option value="ALL">All Memories (' + allMemories.length + ')</option>';
  occasions.forEach(function(occ) {
    filter.add(new Option(occ, occ));
  });
  filter.value = occasions.includes(selected) ? selected : "ALL";
}

let currentBookPage = 1;
let isBookMode = true;
const wideScreen = window.matchMedia("(min-width: 650px)");
let PHOTOS_PER_PAGE = 4; // 2 photos on each page, 4 in the open book (phone and computer)
wideScreen.addEventListener("change", function() {
  PHOTOS_PER_PAGE = 4;
  currentBookPage = 1;
  renderAlbum(document.getElementById("occasion-filter").value);
});

document.getElementById("occasion-filter").addEventListener("change", function(e) {
  currentBookPage = 1;
  renderAlbum(e.target.value);
});

document.getElementById("toggle-view-btn").addEventListener("click", function() {
  isBookMode = !isBookMode;
  const grid = document.getElementById("album-grid");
  const controls = document.getElementById("book-controls");
  if (isBookMode) {
    grid.classList.add("book-mode");
    controls.classList.remove("hidden");
    this.textContent = "📖 Book View";
  } else {
    grid.classList.remove("book-mode");
    controls.classList.add("hidden");
    this.textContent = "⊞ Grid View";
  }
  renderAlbum(document.getElementById("occasion-filter").value);
});

// Turns only one page of the book, around the middle spine
function turnPage(direction, render) {
  const grid = document.getElementById("album-grid");
  grid.querySelectorAll(".sheet, .held").forEach(function(el) { el.remove(); });
  const copy = function() { return Array.from(grid.querySelectorAll(":scope > .memory-card")).map(function(c) { return c.cloneNode(true); }); };
  const before = copy();
  render();
  const after = copy();
  if (!isBookMode || liteMode || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const half = PHOTOS_PER_PAGE / 2;
  const next = direction === "next";
  const page = function(className, cards, side) {
    const el = document.createElement("div");
    el.className = className;
    const items = side === "left" ? cards.slice(0, half) : cards.slice(half);
    items.forEach(function(c) { el.appendChild(c.cloneNode(true)); });
    return el;
  };
  const held = page("held " + (next ? "on-left" : "on-right"), before, next ? "left" : "right");
  const sheet = document.createElement("div");
  sheet.className = "sheet " + (next ? "turn-next" : "turn-prev");
  sheet.append(page("face front", before, next ? "right" : "left"), page("face back", after, next ? "left" : "right"));
  grid.append(held, sheet);
  grid.classList.add("turning");
  sheet.addEventListener("animationend", function() { held.remove(); sheet.remove(); grid.classList.remove("turning"); });
}

document.getElementById("prev-page-btn").addEventListener("click", function() {
  if (currentBookPage > 1) {
    currentBookPage--;
    turnPage("prev", function() { renderAlbum(document.getElementById("occasion-filter").value); });
  }
});

document.getElementById("next-page-btn").addEventListener("click", function() {
  const filterOccasion = document.getElementById("occasion-filter").value;
  const filtered = filterOccasion === "ALL"
    ? allMemories
    : allMemories.filter(function(m) { return m.occasion === filterOccasion; });
  const totalPages = Math.ceil(filtered.length / PHOTOS_PER_PAGE);

  if (currentBookPage < totalPages) {
    currentBookPage++;
    turnPage("next", function() { renderAlbum(filterOccasion); });
  }
});


function renderAlbum(filterOccasion) {
  const grid = document.getElementById("album-grid");
  const filtered = filterOccasion === "ALL"
    ? allMemories
    : allMemories.filter(function(m) { return m.occasion === filterOccasion; });

  if (filtered.length === 0) {
    const old = document.getElementById("load-more-btn");
    if (old) old.hidden = true;
    grid.innerHTML = '<p class="empty-msg">No memories here yet.</p>';
    document.getElementById("page-indicator").textContent = "Page 0 of 0";
    return;
  }

  if (filterOccasion !== gridFilter) {
    gridFilter = filterOccasion;
    gridLimit = GRID_STEP;
  }
  let more = document.getElementById("load-more-btn");
  if (!more) {
    more = document.createElement("button");
    more.id = "load-more-btn";
    more.className = "primary-btn";
    more.textContent = "Load more photos";
    more.addEventListener("click", function() {
      gridLimit += GRID_STEP;
      renderAlbum(gridFilter);
    });
    grid.after(more);
  }
  more.hidden = isBookMode || filtered.length <= gridLimit;

  let itemsToShow = isBookMode ? filtered : filtered.slice(0, gridLimit);
  if (isBookMode) {
    const totalPages = Math.ceil(filtered.length / PHOTOS_PER_PAGE);
    if (currentBookPage > totalPages) currentBookPage = totalPages;
    const startIdx = (currentBookPage - 1) * PHOTOS_PER_PAGE;
    itemsToShow = filtered.slice(startIdx, startIdx + PHOTOS_PER_PAGE);
    document.getElementById("page-indicator").textContent = "Page " + currentBookPage + " of " + totalPages;
  }

  if (isBookMode) {
    const start = (currentBookPage - 1) * PHOTOS_PER_PAGE;
    preload(filtered.slice(start + PHOTOS_PER_PAGE, start + 2 * PHOTOS_PER_PAGE));
    preload(filtered.slice(Math.max(0, start - PHOTOS_PER_PAGE), start));
  }

  grid.innerHTML = "";
  itemsToShow.forEach(function(item) {
    const card = document.createElement("div");
    card.className = "memory-card";
    const mediaTag = item.type === "video"
      ? '<video src="' + esc(item.url) + '" muted playsinline preload="metadata"></video>'
      : '<img src="' + esc(thumb(item.url, 600)) + '" alt="Memory" decoding="async"' + (isBookMode ? "" : ' loading="lazy"') + ' />';

    card.innerHTML = mediaTag +
      '<div class="memory-info">' +
        '<div class="memory-meta">' +
          '<span>📅 ' + esc(niceDate(item.date)) + '</span>' +
          '<span>' + esc(item.occasion) + '</span>' +
        '</div>' +
        '<p class="memory-caption">' + esc(item.caption) + '</p>' +
      '</div>';
    card.addEventListener("click", function() { openLightbox(item); });
    if (canEdit(item)) {
      const edit = document.createElement("button");
      edit.className = "edit-btn";
      edit.textContent = "✏️ Edit";
      edit.addEventListener("click", function(e) { e.stopPropagation(); openEdit(item); });
      card.querySelector(".memory-info").appendChild(edit);
    }
    grid.appendChild(card);
  });
}
// ==========================================
// 4. LIGHTBOX & SLIDESHOW
// ==========================================
let lightboxItem = null;

function openLightbox(item) {
  lightboxItem = item;
  loadSocial(item);
  const lb = document.getElementById("lightbox");
  const container = document.getElementById("lightbox-media");
  container.innerHTML = item.type === "video"
    ? '<video src="' + esc(item.url) + '" controls autoplay></video>'
    : '<img src="' + esc(thumb(item.url, 1600)) + '" alt="Memory" style="background: center / contain no-repeat url(&quot;' + esc(thumb(item.url, 600)) + '&quot;); min-width: 240px; min-height: 240px; object-fit: contain" />';
  document.getElementById("lightbox-caption").textContent = (item.date || "No date yet") + " — " + (item.caption || "");
  if (item.type === "video") audioEl.pause();
  lb.classList.remove("hidden");
}

function closeLightbox() {
  document.getElementById("lightbox").classList.add("hidden");
  document.getElementById("lightbox-media").innerHTML = "";
}
document.getElementById("close-lightbox").addEventListener("click", closeLightbox);
document.getElementById("lightbox").addEventListener("click", function(e) {
  if (e.target === this) closeLightbox();
});
document.addEventListener("keydown", function(e) {
  if (e.key === "Escape") closeLightbox();
});

function setupSlideshow() {
  highlightMemories = allMemories.filter(function(m) { return m.isHighlight; });
  currentSlideIndex = 0;
  renderSlide();
}

// Auto-advance only while the Best Moments tab is open
function scheduleSlide() {
  clearTimeout(slideInterval);
  const hidden = document.getElementById("highlights-tab").classList.contains("hidden");
  const item = highlightMemories[currentSlideIndex];
  if (hidden || highlightMemories.length < 2 || !item || item.type === "video") return;
  slideInterval = setTimeout(function() { changeSlide(1); }, 5000);
}

function renderSlide() {
  const stage = document.getElementById("slideshow-stage");
  const cap = document.getElementById("slide-caption");
  if (highlightMemories.length === 0) {
    stage.innerHTML = '<p class="empty-msg">Mark photos or videos as "Best Moment" in Admin Mode to feature them here!</p>';
    cap.textContent = "";
    return;
  }
  const item = highlightMemories[currentSlideIndex];
  stage.innerHTML = item.type === "video"
    ? '<video src="' + esc(item.url) + '" controls muted playsinline></video>'
    : '<img src="' + esc(thumb(item.url, 1000)) + '" alt="Highlight" />';
  const video = stage.querySelector("video");
  if (video && !document.getElementById("highlights-tab").classList.contains("hidden")) {
    video.play().catch(function() {});
    video.onended = function() { if (highlightMemories.length > 1) changeSlide(1); };
  }
  cap.textContent = (item.date || "Our memory") + " • " + (item.caption || "Best Moment");
  scheduleSlide();
}

function changeSlide(dir) {
  if (highlightMemories.length === 0) return;
  currentSlideIndex = (currentSlideIndex + dir + highlightMemories.length) % highlightMemories.length;
  renderSlide();
}

document.getElementById("prev-slide").addEventListener("click", function() { changeSlide(-1); });
document.getElementById("next-slide").addEventListener("click", function() { changeSlide(1); });
// ==========================================
// 5. PHOTO MEMORY MATCHING GAME
// ==========================================
let flippedCards = [];
let matchedPairs = 0;
let moves = 0;
let flipTimeout = null;
let currentPairs = 0;

function setupMemoryGame() {
  const board = document.getElementById("memory-board");
  const winMsg = document.getElementById("game-win-msg");
  winMsg.classList.add("hidden");
  clearTimeout(flipTimeout);
  moves = 0;
  matchedPairs = 0;
  flippedCards = [];
  document.getElementById("move-count").textContent = "0";

  const photos = allMemories.filter(function(m) { return m.type !== "video"; });
  renderLevels(photos.length);
  if (photos.length < 2) {
    board.innerHTML = '<p class="empty-msg">Upload at least 2 photos to unlock the Memory Matching Game!</p>';
    return;
  }

  const chosen = shuffle(photos).slice(0, levelPairs); // different photos each game
  currentPairs = chosen.length;
  showBestScore();
  const deck = shuffle(chosen.concat(chosen));

  board.innerHTML = "";
  deck.forEach(function(photo) {
    const card = document.createElement("div");
    card.className = "game-card";
    card.dataset.id = photo.id;
    card.innerHTML = '<div class="card-front">🎁</div><div class="card-back"><img src="' + esc(thumb(photo.url, 200)) + '" alt="Card" loading="lazy" /></div>';
    card.addEventListener("click", function() { handleCardFlip(card, chosen.length); });
    board.appendChild(card);
  });
}

function handleCardFlip(card, totalPairs) {
  if (flippedCards.length === 2 || card.classList.contains("flipped") || card.classList.contains("matched")) return;

  card.classList.add("flipped");
  flippedCards.push(card);

  if (flippedCards.length === 2) {
    moves++;
    document.getElementById("move-count").textContent = moves;
    const c1 = flippedCards[0];
    const c2 = flippedCards[1];
    if (c1.dataset.id === c2.dataset.id) {
      c1.classList.add("matched");
      c2.classList.add("matched");
      flippedCards = [];
      matchedPairs++;
      if (matchedPairs === totalPairs) {
        document.getElementById("game-win-msg").classList.remove("hidden");
        saveScore(totalPairs, moves);
      }
    } else {
      flipTimeout = setTimeout(function() {
        c1.classList.remove("flipped");
        c2.classList.remove("flipped");
        flippedCards = [];
      }, 800);
    }
  }
}

document.getElementById("restart-game-btn").addEventListener("click", setupMemoryGame);

// ==========================================
// 6. MUSIC PLAYER & SONG UPLOADS
// ==========================================
const audioEl = document.getElementById("bg-audio");
const playPauseBtn = document.getElementById("play-pause-btn");
const songSelector = document.getElementById("song-selector");

async function loadSongs() {
  const snap = await getDocs(collection(db, "songs"));
  songSelector.innerHTML = "";
  const songs = [];
  snap.forEach(function(d) {
    songs.push(Object.assign({ id: d.id }, d.data()));
  });

  if (songs.length === 0) {
    document.getElementById("current-song-title").textContent = "No songs yet 🎵";
    return;
  }

  songs.forEach(function(s, idx) {
    const opt = document.createElement("option");
    opt.value = s.url;
    opt.textContent = s.title;
    songSelector.appendChild(opt);
    if (idx === 0) setSong(s.url, s.title);
  });
  autoPlaySong();
}

// The first song starts by itself, at half volume
let songStarted = false;
function autoPlaySong() {
  if (songStarted || !audioEl.src) return;
  audioEl.volume = 0.5;
  audioEl.play().catch(function() {}); // some browsers wait for a tap first
}
audioEl.addEventListener("play", function() { songStarted = true; });
document.addEventListener("click", autoPlaySong);

// Quiet when the app is in the background, and carry on when it comes back
let pausedByLeaving = false;
document.addEventListener("visibilitychange", function() {
  if (document.hidden) {
    pausedByLeaving = !audioEl.paused;
    audioEl.pause();
  } else if (pausedByLeaving) {
    audioEl.play().catch(function() {});
  }
});

function setSong(url, title) {
  audioEl.src = url;
  document.getElementById("current-song-title").textContent = title;
}

songSelector.addEventListener("change", function() {
  const selectedText = songSelector.options[songSelector.selectedIndex].text;
  setSong(songSelector.value, selectedText);
  audioEl.play().catch(console.error);
});

playPauseBtn.addEventListener("click", function() {
  if (!audioEl.src) return;
  if (audioEl.paused) {
    audioEl.play().catch(console.error);
  } else {
    audioEl.pause();
  }
});
// Keep the button in step with what the audio is really doing
audioEl.addEventListener("play", function() { playPauseBtn.textContent = "⏸️"; });
audioEl.addEventListener("pause", function() { playPauseBtn.textContent = "▶️"; });

// ==========================================
// 7. ADMIN PANEL & PARTICLES
// ==========================================
document.getElementById("admin-toggle-btn").addEventListener("click", function() {
  if (!isAdmin) return;
  const panel = document.getElementById("admin-panel");
  panel.classList.remove("closing");
  panel.classList.remove("hidden");
  renderAdminMediaList();
});
function closePanel(id) {
  const panel = document.getElementById(id);
  if (panel.classList.contains("hidden") || panel.classList.contains("closing")) return;
  // Slides down and fades out first, then hides (no wait with Lite mode or reduced motion)
  if (liteMode || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { panel.classList.add("hidden"); return; }
  panel.classList.add("closing");
  setTimeout(function() { panel.classList.add("hidden"); panel.classList.remove("closing"); }, 300);
}
document.getElementById("close-admin-btn").addEventListener("click", function() { closePanel("admin-panel"); });
document.getElementById("close-partner-btn").addEventListener("click", function() { closePanel("partner-panel"); });

// ---------- Faith's panel: only the title, the note and the wheel ideas ----------
document.getElementById("partner-toggle-btn").addEventListener("click", function() {
  const panel = document.getElementById("partner-panel");
  document.getElementById("partner-title").value = document.getElementById("edit-title-input").value;
  document.getElementById("partner-letter").value = document.getElementById("love-letter-text").textContent;
  document.getElementById("partner-dates").value = dateIdeas.join("\n");
  document.getElementById("partner-status").textContent = "";
  panel.classList.remove("closing");
  panel.classList.remove("hidden");
});
document.getElementById("partner-save-btn").addEventListener("click", async function() {
  const status = document.getElementById("partner-status");
  const title = document.getElementById("partner-title").value.trim();
  const letter = document.getElementById("partner-letter").value.trim();
  const ideas = splitLines(document.getElementById("partner-dates").value);
  if (ideas.length < 2 || ideas.length > 10) { status.textContent = "The wheel needs between 2 and 10 ideas."; return; }
  const button = this;
  button.disabled = true;
  status.textContent = "Saving…";
  try {
    // updateDoc touches only these fields, never the rest of the settings
    await updateDoc(doc(db, "settings", "main"), { title: title, letter: letter });
    await updateDoc(doc(db, "settings", "content"), { dates: ideas.join("\n") });
  } catch (err) {
    console.error(err);
    status.textContent = "Could not save. Tell Kenro, he may need to switch your editing on.";
    button.disabled = false;
    return;
  }
  document.getElementById("edit-title-input").value = title;
  document.getElementById("edit-letter-input").value = letter;
  document.getElementById("love-letter-text").textContent = letter || "Every moment with you is my favorite gift. ❤️";
  dateIdeas.splice(0, dateIdeas.length, ...ideas);
  buildWheel();
  showTheme(title);
  status.textContent = "Saved! 💌";
  button.disabled = false;
});

document.getElementById("save-settings-btn").addEventListener("click", async function() {
  const choice = document.getElementById("theme-select").value;
  const title = document.getElementById("edit-title-input").value.trim();
  const letter = document.getElementById("edit-letter-input").value.trim();
  const anniversary = document.getElementById("edit-anniversary-input").value || ANNIVERSARY_DATE;
  const herBirthday = document.getElementById("edit-herbday-input").value;
  try {
    await setDoc(doc(db, "settings", "main"), { themeChoice: choice, title: title, letter: letter, anniversary: anniversary, herBirthday: herBirthday });
  } catch (err) {
    console.error(err);
    alert("Could not save. Please try again.");
    return;
  }
  themeChoice = choice;
  HER_BIRTHDAY = herBirthday;
  ANNIVERSARY_DATE = anniversary;
  updateRelationshipTimer();
  updateCountdown();
  showTheme(title);
  document.getElementById("love-letter-text").textContent = letter;
  alert("Settings updated!");
});

// ---------- Add photos (both accounts) ----------
function show(id, visible) { document.getElementById(id).classList.toggle("hidden", !visible); }
document.getElementById("add-photos-btn").addEventListener("click", function() {
  document.getElementById("upload-status").textContent = "";
  show("upload-modal", true);
});
document.getElementById("close-upload-btn").addEventListener("click", function() { show("upload-modal", false); });

document.getElementById("upload-media-btn").addEventListener("click", async function() {
  const fileInput = document.getElementById("media-file-input");
  const statusEl = document.getElementById("upload-status");
  const files = Array.from(fileInput.files);
  if (!files.length) {
    statusEl.textContent = "Please select at least one photo or video!";
    return;
  }
  const details = {
    date: document.getElementById("media-date-input").value,
    occasion: document.getElementById("media-occasion-input").value.trim() || "Special Moment",
    caption: document.getElementById("media-caption-input").value.trim(),
    isHighlight: document.getElementById("media-highlight-input").checked
  };
  this.disabled = true;
  let done = 0;
  for (let i = 0; i < files.length; i++) {
    statusEl.textContent = "Uploading " + (i + 1) + " of " + files.length + "... ⏳";
    const formData = new FormData();
    const file = document.getElementById("media-compress-input").checked ? await shrinkPhoto(files[i]) : files[i];
    formData.append("file", file);
    formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
    try {
      const res = await fetch("https://api.cloudinary.com/v1_1/" + CLOUDINARY_CLOUD_NAME + "/auto/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!data.secure_url) throw new Error(data.error?.message || "Upload rejected");
      await addDoc(collection(db, "memories"), Object.assign({
        url: data.secure_url,
        type: files[i].type.startsWith("video/") ? "video" : "image",
        addedBy: auth.currentUser.email
      }, details));
      done++;
    } catch (err) {
      console.error("Failed on file:", files[i].name, err);
    }
  }
  statusEl.textContent = "Done! Uploaded " + done + " of " + files.length + " ❤️";
  this.disabled = false;
  fileInput.value = "";
  document.getElementById("media-caption-input").value = "";
  await loadMemories();
});

// ---------- Edit a memory ----------
let editingId = null;
function canEdit(item) { return isAdmin || item.addedBy === auth.currentUser.email; }
function openEdit(item) {
  editingId = item.id;
  document.getElementById("edit-date-input").value = item.date || "";
  document.getElementById("edit-occasion-input").value = item.occasion || "";
  document.getElementById("edit-caption-input").value = item.caption || "";
  document.getElementById("edit-highlight-input").checked = !!item.isHighlight;
  document.getElementById("edit-status").textContent = "";
  show("edit-modal", true);
}
document.getElementById("close-edit-btn").addEventListener("click", function() { show("edit-modal", false); });
async function changeMemory(action) {
  try {
    await action(doc(db, "memories", editingId));
    show("edit-modal", false);
    await loadMemories();
  } catch (err) {
    console.error(err);
    document.getElementById("edit-status").textContent = "Could not save. Please try again.";
  }
}
document.getElementById("save-edit-btn").addEventListener("click", function() {
  changeMemory(function(ref) {
    return updateDoc(ref, {
      date: document.getElementById("edit-date-input").value,
      occasion: document.getElementById("edit-occasion-input").value.trim(),
      caption: document.getElementById("edit-caption-input").value.trim(),
      isHighlight: document.getElementById("edit-highlight-input").checked
    });
  });
});
document.getElementById("delete-edit-btn").addEventListener("click", function() {
  if (confirm("Delete this memory? This cannot be undone.")) changeMemory(deleteDoc);
});

document.getElementById("upload-song-btn").addEventListener("click", async function() {
  const title = document.getElementById("song-title-input").value.trim();
  const file = document.getElementById("song-file-input").files[0];
  const statusEl = document.getElementById("song-status");

  if (!title || !file) {
    statusEl.textContent = "Enter a song title and choose an audio file!";
    return;
  }

  const button = this;
  button.disabled = true;
  statusEl.textContent = "Uploading song... 🎵";
  const formData = new FormData();

  formData.append("file", file);
  formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

  try {
    const uploadUrl = "https://api.cloudinary.com/v1_1/" + CLOUDINARY_CLOUD_NAME + "/video/upload";
    const res = await fetch(uploadUrl, { method: "POST", body: formData });
    const data = await res.json();

    if (!data.secure_url) throw new Error(data.error?.message || "Upload rejected");
    await addDoc(collection(db, "songs"), { title: title, url: data.secure_url });
    statusEl.textContent = "Song added to playlist! 🎶";
    document.getElementById("song-title-input").value = "";
    await loadSongs();
  } catch (err) {
    statusEl.textContent = "Song upload failed.";
    console.error(err);
  } finally {
    button.disabled = false;
  }
});

function renderAdminMediaList() {
  const list = document.getElementById("admin-media-list");
  list.innerHTML = "";
  allMemories.forEach(function(item) {
    const row = document.createElement("div");
    row.className = "admin-list-item";
    row.innerHTML = "<span>" + esc(item.date || "No date") + " - " + esc(item.caption || item.occasion || "Memory") + "</span>";
    const delBtn = document.createElement("button");
    delBtn.className = "delete-btn";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", async function() {
      if (!confirm("Delete this memory? This cannot be undone.")) return;
      await deleteDoc(doc(db, "memories", item.id));
      await loadMemories();
    });
    row.appendChild(delBtn);
    list.appendChild(row);
  });
}

document.querySelectorAll(".tab-btn").forEach(function(btn) {
  btn.addEventListener("click", function() {
    document.querySelectorAll(".tab-btn").forEach(function(b) { b.classList.remove("active"); });
    document.querySelectorAll(".tab-content").forEach(function(c) { c.classList.add("hidden"); });
    btn.classList.add("active");
    document.getElementById(btn.dataset.tab).classList.remove("hidden");
    document.querySelectorAll("#slideshow-stage video").forEach(function(v) { v.pause(); });
    if (btn.dataset.tab === "highlights-tab") renderSlide(); else clearTimeout(slideInterval);
  });
});

function startParticles() {
  const container = document.getElementById("particles-container");
  container.innerHTML = "";
  const theme = document.documentElement.getAttribute("data-theme");
  const symbols = {
    christmas: ["❄️", "✨", "🎄"],
    valentine: ["❤️", "💖", "🌹"],
    birthday: ["🎉", "✨", "🎈"],
    romantic: ["✨", "💫", "🤍"],
    mybirthday: ["💙", "🎈", "✨"],
    herbirthday: ["🩷", "🌸", "🎀"],
    halloween: ["🎃", "🦇", "👻"],
    newyear: ["🎆", "✨", "🎉"],
    anniversary: ["💞", "🌹", "✨"]
  };
  const icons = symbols[theme] || symbols.christmas;

  const count = liteMode ? 0 : (window.matchMedia("(max-width: 649px)").matches ? 9 : 16);
  for (let i = 0; i < count; i++) {
    const p = document.createElement("div");
    p.className = "particle";
    p.textContent = icons[i % icons.length];
    p.style.left = Math.random() * 100 + "vw";
    p.style.animationDuration = (5 + Math.random() * 7) + "s";
    p.style.animationDelay = Math.random() * 5 + "s";
    container.appendChild(p);
  }
}

// ==========================================
// 8. INTERACTIVE SURPRISES (COUNTER, ENVELOPES, WHEEL)
// ==========================================

function updateRelationshipTimer() {
  const start = new Date(ANNIVERSARY_DATE + "T00:00:00");
  const now = new Date();
  const diff = Math.max(0, now - start);

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / 1000 / 60) % 60);
  const secs = Math.floor((diff / 1000) % 60);

  const dEl = document.getElementById("t-days");
  if (dEl) {
    dEl.textContent = days;
    document.getElementById("t-hours").textContent = hours;
    document.getElementById("t-mins").textContent = mins;
    document.getElementById("t-secs").textContent = secs;
  }
}
setInterval(updateRelationshipTimer, 1000);
updateRelationshipTimer();

// Open When Envelopes
// Edit these in your own words. Keep each letter inside the `backticks`.
const OPEN_WHEN = {
  sad: [
    `Hey, my love. I'm sorry today feels heavy.

You don't have to explain it or fix it right now. Cry if you need to. When you're ready, message me. I want to hear all of it. ❤️`,
    `If your heart is tired, let it rest.

A sad day doesn't make you weak, and you are never a burden to me. Drink some water, wrap yourself in a blanket, and let me keep you company.`,
    `Remember that you are loved, even on the days you find it hard to feel.

Look through our album for a bit. We've had so many good moments, and I want many more with you.`
  ],
  happy: [
    `Yay! I love it when you're happy. 🥳

Tell me everything, even the tiny details. Your good news is one of my favorite things to hear.`,
    `Hold on to this feeling for a moment.

You deserve it. Take a picture, add it to our album, and let's remember today together. 📸`,
    `I bet you're smiling right now, and I wish I could see it.

Go enjoy your happiness fully. I'm cheering for you, always.`
  ],
  disappointed: [
    `I'm sorry it didn't go the way you hoped.

It's okay to feel let down. You cared and you tried, and that matters. One result doesn't decide who you are.`,
    `If I'm the one who disappointed you, I want to know.

Tell me when you're ready. I'll listen without arguing first, because how you feel matters to me.`,
    `Not today doesn't mean not ever.

Rest first. Later, if you want, we can think about the next step together. I'm still proud of you.`
  ],
  angry: [
    `It's okay to be angry. Your feelings are real.

Take a slow breath in, hold it, and let it out. Take all the time you need. I'm ready to listen when you are.`,
    `If you're angry at me, you don't have to pretend you're fine.

Cool down first, then tell me honestly. I'd rather understand you than win an argument.`,
    `Whatever happened, I'm on your team.

Write it all down, take a short walk, or put on a song. Then come and rant to me if you want. 🫂`
  ],
  miss: [
    `I miss you too. 🥺

Close your eyes and think of our favorite moment. Then send me a message so I know you're thinking of me.`,
    `Distance or busy days don't change how I feel.

Open our album, press play on a song, and pretend I'm right beside you.`,
    `Let's plan the next time we see each other.

Spin the date wheel below and save the result for us. 🎡`
  ],
  sleep: [
    `Still awake, love?

Put your worries down for tonight. They can wait until morning. Breathe slowly and let your shoulders relax. 🌙`,
    `Here's your bedtime job: think of three nice things from today, even very small ones.

Then close your eyes. Goodnight, my love.`,
    `You've done enough for today.

Dim your screen, get comfortable, and rest. I hope you dream of something sweet. 💤`
  ]
};
const letterQueues = {};

// Shows every letter for a mood once, in random order, before repeating
document.querySelectorAll(".envelope-btn").forEach(function(btn) {
  btn.addEventListener("click", function() {
    const mood = btn.dataset.mood;
    const box = document.getElementById("envelope-display");
    if (!letterQueues[mood] || !letterQueues[mood].length) {
      letterQueues[mood] = shuffle(OPEN_WHEN[mood]);
      if (letterQueues[mood].length > 1 && letterQueues[mood][0] === box.textContent) letterQueues[mood].reverse();
    }
    box.textContent = letterQueues[mood].shift();
    box.classList.remove("hidden");
  });
});

// Spin the Wheel Date Picker
const dateIdeas = [
  "🍕 Pizza & Movie Night",
  "🧋 Milk Tea & Sunset Walk",
  "🎮 Gaming / Arcade Date",
  "🍦 Ice Cream & Road Trip",
  "🍝 Dinner Date",
  "👑 Queen's Choice (Anything You Want!)"
];
let currentRotation = 0;

const WHEEL_COLORS = ["#e63946", "#f4a261", "#2a9d8f", "#9d4edd", "#ff6b9a", "#457b9d"];
const wheel = document.getElementById("date-wheel");
const spinBtn = document.getElementById("spin-wheel-btn");

function buildWheel() {
  const step = 360 / dateIdeas.length;
  wheel.innerHTML = "";
  wheel.style.background = "conic-gradient(" + dateIdeas.map(function(_, i) {
    return WHEEL_COLORS[i % WHEEL_COLORS.length] + " " + i * step + "deg " + (i + 1) * step + "deg";
  }).join(",") + ")";
  dateIdeas.forEach(function(idea, i) {
    const label = document.createElement("span");
    const first = idea.split(" ")[0];
    label.textContent = /\p{Extended_Pictographic}/u.test(first) ? first : String(i + 1);
    label.style.transform = "rotate(" + (i + 0.5) * step + "deg) translateY(-80px)";
    wheel.appendChild(label);
  });
}
buildWheel();

function runSpin(index, byLove) {
  const resultText = document.getElementById("wheel-result");
  const target = 360 - (index + 0.5) * (360 / dateIdeas.length); // puts that slice under the pointer
  currentRotation += 1440 + ((target - currentRotation) % 360 + 360) % 360;
  wheel.style.transform = "rotate(" + currentRotation + "deg)";
  resultText.textContent = byLove ? "Your love is spinning the wheel... 🎲" : "Spinning... 🎲";
  spinBtn.disabled = true;
  setTimeout(function() {
    resultText.textContent = (byLove ? "Your love spun: " : "We are doing: ") + dateIdeas[index] + "!";
    spinBtn.disabled = false;
  }, 3000);
}

let lastWheelId = "";
spinBtn.addEventListener("click", function() {
  const index = Math.floor(Math.random() * dateIdeas.length);
  runSpin(index, false);
  // Tells the other phone, so it can spin along if the app is open there
  lastWheelId = Math.random().toString(36).slice(2);
  setDoc(doc(db, "settings", "wheel"), { id: lastWheelId, index: index, idea: dateIdeas[index], by: me(), at: Date.now() })
    .catch(function(err) { console.error("Could not share the spin", err); });
});

// Spins here too when your love spins while this app is open
let wheelFirst = true;
function watchWheel() {
  onSnapshot(doc(db, "settings", "wheel"), function(snap) {
    const first = wheelFirst;
    wheelFirst = false;
    if (!snap.exists()) return;
    const d = snap.data();
    if (d.id === lastWheelId) return; // that was our own spin
    lastWheelId = d.id;
    if (d.by === me()) return;
    const index = Math.min(Number(d.index) || 0, dateIdeas.length - 1);
    // The first reading only spins if it is brand new, otherwise it just shows the last result
    if (!first || Math.abs(Date.now() - (d.at || 0)) < 15000) {
      runSpin(index, true);
    } else {
      document.getElementById("wheel-result").textContent = "Last spin by your love: " + (d.idea || dateIdeas[index]) + " 💞";
    }
  }, function(err) { console.error("Wheel sharing is off", err); });
}

// ==========================================
// 9. COUNTDOWN & SURPRISE MEMORY
// ==========================================
function updateCountdown() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const parts = ANNIVERSARY_DATE.split("-").map(Number);
  const next = new Date(today.getFullYear(), parts[1] - 1, parts[2]);
  if (next < today) next.setFullYear(next.getFullYear() + 1);
  const days = Math.round((next - today) / 86400000);
  const left = days === 1 ? hoursLeft(new Date()) : { n: days, unit: "day" };
  document.getElementById("countdown-text").textContent = days === 0
    ? "🎉 Happy Anniversary, my love!"
    : "💞 " + left.n + " " + plural(left.n, left.unit) + " until our anniversary";
}
updateCountdown();
setInterval(updateCountdown, 60000);

document.getElementById("surprise-btn").addEventListener("click", function() {
  if (allMemories.length) openLightbox(shuffle(allMemories)[0]);
});

// ==========================================
// 10. SWIPING (PHONE)
// ==========================================
function stepLightbox(dir) {
  if (!lightboxItem || !allMemories.length) return;
  const chosen = document.getElementById("occasion-filter").value;
  let list = allMemories.filter(function(m) { return chosen === "ALL" || m.occasion === chosen; });
  if (!list.some(function(m) { return m.id === lightboxItem.id; })) list = allMemories;
  const i = list.findIndex(function(m) { return m.id === lightboxItem.id; });
  openLightbox(list[(i + dir + list.length) % list.length]);
}
document.getElementById("lightbox-prev").addEventListener("click", function() { stepLightbox(-1); });
document.getElementById("lightbox-next").addEventListener("click", function() { stepLightbox(1); });
document.addEventListener("keydown", function(e) {
  if (document.getElementById("lightbox").classList.contains("hidden") || e.target.tagName === "INPUT") return;
  if (e.key === "ArrowLeft") stepLightbox(-1);
  if (e.key === "ArrowRight") stepLightbox(1);
});

function onSwipe(id, action) {
  const el = document.getElementById(id);
  let x = null, y = 0;
  el.addEventListener("touchstart", function(e) {
    x = e.touches.length === 1 ? e.touches[0].clientX : null;
    y = e.touches[0].clientY;
  }, { passive: true });
  el.addEventListener("touchend", function(e) {
    if (x === null) return;
    const dx = e.changedTouches[0].clientX - x;
    const dy = e.changedTouches[0].clientY - y;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) action(dx < 0 ? 1 : -1);
  });
}
onSwipe("lightbox", stepLightbox);
onSwipe("slideshow-stage", changeSlide);
onSwipe("album-grid", function(dir) {
  if (isBookMode) document.getElementById(dir > 0 ? "next-page-btn" : "prev-page-btn").click();
});

// ==========================================
// 11. LOVE NOTES (BOTH ACCOUNTS CAN WRITE)
// ==========================================
async function loadNotes() {
  const list = document.getElementById("notes-list");
  try {
    const snap = await getDocs(collection(db, "notes"));
    const notes = [];
    snap.forEach(function(d) { notes.push(Object.assign({ id: d.id }, d.data())); });
    notes.sort(function(a, b) { return b.createdAt - a.createdAt; });
    list.innerHTML = notes.length ? "" : '<p class="empty-msg">No notes yet. Write the first one 💕</p>';
    notes.forEach(function(n) {
      const card = document.createElement("div");
      card.className = "glass-card note-card";
      const who = n.author === auth.currentUser.email ? "You" : "Your love 💖";
      card.innerHTML = "<p>" + esc(n.text) + "</p><small>" + who + " • " + esc(new Date(n.createdAt).toLocaleString()) + "</small>";
      if (isAdmin) {
        const del = document.createElement("button");
        del.className = "delete-btn";
        del.textContent = "Delete";
        del.addEventListener("click", async function() {
          if (!confirm("Delete this note?")) return;
          await deleteDoc(doc(db, "notes", n.id));
          await loadNotes();
        });
        card.appendChild(del);
      }
      list.appendChild(card);
    });
  } catch (err) {
    console.error(err);
    list.innerHTML = '<p class="empty-msg">Could not load notes.</p>';
  }
}

document.getElementById("send-note-btn").addEventListener("click", async function() {
  const input = document.getElementById("note-input");
  const status = document.getElementById("note-status");
  const text = input.value.trim();
  if (!text) return;
  this.disabled = true;
  try {
    await addDoc(collection(db, "notes"), { text: text, author: auth.currentUser.email, createdAt: Date.now() });
    input.value = "";
    status.textContent = "Sent! 💌";
    await loadNotes();
  } catch (err) {
    console.error(err);
    status.textContent = "Could not send. Please try again.";
  }
  this.disabled = false;
});

// ==========================================
// 12. HELPERS
// ==========================================
const el = function(id) { return document.getElementById(id); };
function me() { return auth.currentUser.email; }
function nameOf(email) { return email === me() ? "You" : "Your love 💖"; }
async function readAll(source) {
  const snap = await getDocs(source);
  const items = [];
  snap.forEach(function(d) { items.push(Object.assign({ id: d.id }, d.data())); });
  return items;
}
function makeButton(label, className, action) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = className;
  b.textContent = label;
  b.addEventListener("click", async function() {
    b.disabled = true;
    try { await action(); }
    catch (err) { console.error(err); alert("That did not work. Please try again."); }
    b.disabled = false;
  });
  return b;
}
function makeRow(text, buttons, className) {
  const row = document.createElement("div");
  row.className = "list-row " + (className || "");
  const span = document.createElement("span");
  span.textContent = text;
  row.append(span, ...buttons);
  return row;
}
function emptyText(box, text) {
  box.innerHTML = "";
  const p = document.createElement("p");
  p.className = "empty-msg";
  p.textContent = text;
  box.appendChild(p);
}

// ==========================================
// 13. MY WORDS (edited from the admin panel)
// ==========================================
let reasons = [
  "I love the way you make ordinary days feel special.",
  "I love hearing you laugh.",
  "I love that I can be myself with you.",
  "I love how you care about the people around you.",
  "I love every memory we've made, and the ones still coming.",
  "I love your smile.",
  "I love that you're you."
];
const DEFAULT_STICKERS = STICKER_MESSAGES.slice();
const MOOD_NAMES = { sad: "Sad", happy: "Happy", disappointed: "Disappointed", angry: "Angry", miss: "Miss me", sleep: "Can't sleep" };

function showReason() {
  const now = new Date();
  const day = Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 86400000);
  el("reason-text").textContent = "💗 Today's reason: " + reasons[day % reasons.length];
}

function splitLetters(text) {
  return text.split(/^\s*---\s*$/m).map(function(t) { return t.trim(); }).filter(Boolean);
}
function splitLines(text) {
  return text.split("\n").map(function(t) { return t.trim(); }).filter(Boolean);
}

const editorFields = Object.keys(MOOD_NAMES).map(function(mood) {
  return { key: mood, label: "Open When: " + MOOD_NAMES[mood], get: function() { return OPEN_WHEN[mood].join("\n---\n"); } };
}).concat([
  { key: "stickers", label: "Sticker secrets (5, separated by ---)", get: function() { return STICKER_MESSAGES.join("\n---\n"); } },
  { key: "secret", label: "Hidden final letter", get: function() { return SECRET_LETTER; } },
  { key: "dates", label: "Date wheel ideas (one per line, 2 to 10)", get: function() { return dateIdeas.join("\n"); } },
  { key: "reasons", label: "Reasons I love you (one per line)", get: function() { return reasons.join("\n"); } },
  { key: "xmas", label: "Christmas letter (opens Dec 25 on the tree star)", get: function() { return christmasLetter; } },
  { key: "draw", label: "Draw and guess words (one per line, at least 5)", get: function() { return DRAW_WORDS.join("\n"); } },
  { key: "wyr", label: "Would you rather (one per line, like: Option A | Option B)", get: function() { return wyrQuestions.map(function(p) { return p.join(" | "); }).join("\n"); } },
  { key: "ending", label: "Year-End Recap ending message", get: function() { return recapEnding; } }
]);

function fillEditor() {
  const box = el("content-editor");
  box.innerHTML = "";
  editorFields.forEach(function(f) {
    const details = document.createElement("details");
    const summary = document.createElement("summary");
    summary.textContent = f.label;
    const area = document.createElement("textarea");
    area.rows = 7;
    area.id = "words-" + f.key;
    area.value = f.get();
    details.append(summary, area);
    box.appendChild(details);
  });
}

function applyContent(data) {
  Object.keys(MOOD_NAMES).forEach(function(mood) {
    const list = splitLetters(data[mood] || "");
    if (list.length) { OPEN_WHEN[mood] = list; delete letterQueues[mood]; }
  });
  const stickers = splitLetters(data.stickers || "");
  DEFAULT_STICKERS.forEach(function(fallback, i) { STICKER_MESSAGES[i] = stickers[i] || fallback; });
  if (data.secret && data.secret.trim()) SECRET_LETTER = data.secret.trim();
  const ideas = splitLines(data.dates || "").slice(0, 10);
  if (ideas.length > 1) { dateIdeas.splice(0, dateIdeas.length, ...ideas); buildWheel(); }
  const own = splitLines(data.reasons || "");
  if (own.length) reasons = own;
  if (data.xmas && data.xmas.trim()) christmasLetter = data.xmas.trim();
  const asked = splitLines(data.wyr || "").map(function(l) { return l.split("|").map(function(s) { return s.trim(); }); })
    .filter(function(p) { return p.length >= 2 && p[0] && p[1]; });
  if (asked.length) wyrQuestions = asked;
  if (data.ending && data.ending.trim()) recapEnding = data.ending.trim();
  const drawOwn = (data.draw || "").split(/[\n,]/).map(function(t) { return t.trim().toLowerCase(); }).filter(Boolean);
  if (drawOwn.length >= 5) DRAW_WORDS.splice(0, DRAW_WORDS.length, ...drawOwn);
  showReason();
}

async function loadContent() {
  showReason();
  try {
    const snap = await getDoc(doc(db, "settings", "content"));
    if (snap.exists()) applyContent(snap.data());
    fillEditor();
    el("save-content-btn").disabled = false;
  } catch (err) {
    // Saving stays off so defaults can never overwrite your saved words
    console.error(err);
    el("save-content-btn").disabled = true;
    el("content-status").textContent = "Could not load your words. Refresh and try again.";
  }
}

el("save-content-btn").addEventListener("click", async function() {
  const data = {};
  editorFields.forEach(function(f) { data[f.key] = el("words-" + f.key).value; });
  try {
    await setDoc(doc(db, "settings", "content"), data);
    applyContent(data);
    el("content-status").textContent = "Saved! 💌";
  } catch (err) {
    console.error(err);
    el("content-status").textContent = "Could not save. Please try again.";
  }
});

// ==========================================
// 14. BOOK COVER & ON THIS DAY
// ==========================================
let coverShown = false;
function showCover() {
  if (coverShown) return;
  coverShown = true;
  el("open-book-btn").classList.remove("opening");
  el("book-cover").classList.remove("leaving");
  el("book-cover").classList.remove("hidden");
}
// The cover only appears after the loading screen has started to fade away,
// so "Tap to open" never pops up on top of the progress bar or the game.
let coverQueued = false;
function queueCover() {
  coverQueued = true;
  if (loadState === "idle") revealCover();
}
function revealCover() {
  if (!coverQueued) return;
  coverQueued = false;
  showCover();
}
el("open-book-btn").addEventListener("click", function() {
  this.classList.add("opening");
  el("book-cover").classList.add("leaving");
  setTimeout(function() { el("book-cover").classList.add("hidden"); }, 1300);
});

function showOnThisDay() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const past = allMemories.filter(function(m) { return m.date && Number(m.date.slice(0, 4)) < now.getFullYear(); });
  let found = past.filter(function(m) { return m.date.slice(5) === month + "-" + day; });
  let title = "🗓️ On this day";
  if (!found.length) {
    found = past.filter(function(m) { return m.date.slice(5, 7) === month; });
    title = "🗓️ This month, in past years";
  }
  el("onthisday").classList.toggle("hidden", !found.length);
  el("onthisday-title").textContent = title;
  const list = el("onthisday-list");
  list.innerHTML = "";
  found.slice(0, 10).forEach(function(item) {
    const b = document.createElement("button");
    b.type = "button";
    const media = document.createElement(item.type === "video" ? "video" : "img");
    media.src = item.type === "video" ? item.url : thumb(item.url, 200);
    media.loading = "lazy";
    const label = document.createElement("small");
    label.textContent = niceDate(item.date);
    b.append(media, label);
    b.addEventListener("click", function() { openLightbox(item); });
    list.appendChild(b);
  });
}

// ==========================================
// 15. DOWNLOAD, REACTIONS & COMMENTS
// ==========================================
const REACTIONS = ["❤️", "😍", "😂", "🥺", "🔥"];

async function loadSocial(item) {
  el("download-btn").href = item.url.replace("/upload/", "/upload/fl_attachment/");
  const bar = el("reaction-bar");
  const list = el("comment-list");
  bar.innerHTML = "";
  list.innerHTML = "";
  el("comment-input").value = "";
  try {
    const found = await Promise.all([
      readAll(query(collection(db, "reactions"), where("memoryId", "==", item.id))),
      readAll(query(collection(db, "comments"), where("memoryId", "==", item.id)))
    ]);
    if (lightboxItem.id !== item.id) return; // already moved to another photo
    bar.innerHTML = "";
    list.innerHTML = "";
    const mine = found[0].find(function(r) { return r.author === me(); });
    REACTIONS.forEach(function(emoji) {
      const count = found[0].filter(function(r) { return r.emoji === emoji; }).length;
      const active = mine && mine.emoji === emoji;
      bar.appendChild(makeButton(emoji + (count ? " " + count : ""), "react-btn" + (active ? " active" : ""), async function() {
        const ref = doc(db, "reactions", item.id + "_" + me());
        if (active) await deleteDoc(ref);
        else await setDoc(ref, { memoryId: item.id, author: me(), emoji: emoji });
        await loadSocial(item);
      }));
    });
    found[1].sort(function(a, b) { return a.createdAt - b.createdAt; }).forEach(function(c) {
      const buttons = [];
      if (isAdmin || c.author === me()) {
        buttons.push(makeButton("✖", "icon-btn", async function() {
          await deleteDoc(doc(db, "comments", c.id));
          await loadSocial(item);
        }));
      }
      list.appendChild(makeRow(nameOf(c.author) + ": " + c.text, buttons));
    });
  } catch (err) {
    console.error(err);
    list.textContent = "Reactions and comments could not load.";
  }
}

el("comment-send-btn").addEventListener("click", async function() {
  const text = el("comment-input").value.trim();
  const item = lightboxItem;
  if (!text || !item) return;
  this.disabled = true;
  try {
    await addDoc(collection(db, "comments"), { memoryId: item.id, author: me(), text: text, createdAt: Date.now() });
    await loadSocial(item);
  } catch (err) {
    console.error(err);
    alert("Could not send the comment.");
  }
  this.disabled = false;
});

// ==========================================
// 16. BUCKET LIST & LOVE COUPONS
// ==========================================
async function loadBucket() {
  const box = el("bucket-list");
  try {
    const items = await readAll(collection(db, "bucket"));
    items.sort(function(a, b) { return a.done - b.done || a.createdAt - b.createdAt; });
    if (!items.length) return emptyText(box, "Add our first dream together ✨");
    box.innerHTML = "";
    items.forEach(function(item) {
      const ref = doc(db, "bucket", item.id);
      box.appendChild(makeRow(item.text, [
        makeButton(item.done ? "Undo" : "Done ✔", "secondary-btn", async function() {
          await updateDoc(ref, { done: !item.done });
          await loadBucket();
        }),
        makeButton("✖", "icon-btn", async function() {
          if (!confirm("Remove this from our list?")) return;
          await deleteDoc(ref);
          await loadBucket();
        })
      ], item.done ? "done" : ""));
    });
  } catch (err) {
    console.error(err);
    emptyText(box, "Could not load the bucket list.");
  }
}

async function loadCoupons() {
  const box = el("coupon-list");
  el("coupon-form").classList.toggle("hidden", !isAdmin);
  try {
    const items = await readAll(collection(db, "coupons"));
    items.sort(function(a, b) { return a.createdAt - b.createdAt; });
    if (!items.length) return emptyText(box, "No coupons yet 🎟️");
    box.innerHTML = "";
    items.forEach(function(item) {
      const ref = doc(db, "coupons", item.id);
      const buttons = [];
      if (!item.redeemedAt && !isAdmin) {
        buttons.push(makeButton("Redeem", "secondary-btn", async function() {
          if (!confirm("Use this coupon now?")) return;
          await updateDoc(ref, { redeemedAt: Date.now() });
          await loadCoupons();
        }));
      }
      if (isAdmin) {
        buttons.push(makeButton("✖", "icon-btn", async function() {
          if (!confirm("Delete this coupon?")) return;
          await deleteDoc(ref);
          await loadCoupons();
        }));
      }
      const status = item.redeemedAt ? " (used " + new Date(item.redeemedAt).toLocaleDateString() + ")" : "";
      box.appendChild(makeRow("🎟️ " + item.title + status, buttons, "coupon" + (item.redeemedAt ? " done" : "")));
    });
  } catch (err) {
    console.error(err);
    emptyText(box, "Could not load the coupons.");
  }
}

function addFrom(inputId, buttonId, save) {
  el(buttonId).addEventListener("click", async function() {
    const text = el(inputId).value.trim();
    if (!text) return;
    this.disabled = true;
    try { await save(text); el(inputId).value = ""; }
    catch (err) { console.error(err); alert("Could not save. Please try again."); }
    this.disabled = false;
  });
}
addFrom("bucket-input", "bucket-add-btn", async function(text) {
  await addDoc(collection(db, "bucket"), { text: text, done: false, createdAt: Date.now() });
  await loadBucket();
});
addFrom("coupon-input", "coupon-add-btn", async function(text) {
  await addDoc(collection(db, "coupons"), { title: text, redeemedAt: 0, createdAt: Date.now() });
  await loadCoupons();
});
el("us-tab") && document.querySelector('[data-tab="us-tab"]').addEventListener("click", function() { loadBucket(); loadCoupons(); });

// ==========================================
// 17. BEST SCORE & SMALL MUSIC PLAYER
// ==========================================
function scoreRef(email, pairs) { return doc(db, "scores", email + "_" + pairs); }

async function showBestScore() {
  const pairs = currentPairs;
  try {
    const scores = (await readAll(collection(db, "scores"))).filter(function(s) { return s.pairs === pairs; });
    scores.sort(function(a, b) { return a.moves - b.moves; });
    el("best-score").textContent = scores.length
      ? "🏆 Best for " + pairs * 2 + " cards: " + scores.map(function(s) { return nameOf(s.author) + " " + s.moves + " moves"; }).join(" • ")
      : "🏆 No best score yet. Set the first one!";
  } catch (err) {
    console.error(err);
    el("best-score").textContent = "";
  }
}

async function saveScore(pairs, count) {
  try {
    const ref = scoreRef(me(), pairs);
    const old = await getDoc(ref);
    if (!old.exists() || count < old.data().moves) await setDoc(ref, { author: me(), pairs: pairs, moves: count });
    await showBestScore();
  } catch (err) {
    console.error(err);
  }
}

el("music-size-btn").addEventListener("click", function() { el("music-bar").classList.toggle("mini"); });

// ==========================================
// 18. OUR STORY: TIMELINE & YEAR-END RECAP
// ==========================================
var recapEnding = "Thank you for another year of memories.\nI can't wait for the next one with you. ❤️";

const RECAP_STYLES = [
  { name: "📼 Vintage Film", css: "vintage" },       // 2025
  { name: "📸 Falling Polaroids", css: "polaroid" }, // 2026
  { name: "🎞️ Cinematic Zoom", css: "cinema" },      // 2027
  { name: "💥 Upbeat Cuts", css: "party" }           // 2028, then repeats in new colors
];
function styleFor(year) {
  const n = year - 2025;
  const style = RECAP_STYLES[((n % 4) + 4) % 4];
  return { name: style.name, css: style.css, hue: (Math.floor(n / 4) * 70) };
}

function datedMemories() { return allMemories.filter(function(m) { return m.date; }); }

function renderStory() {
  const items = datedMemories();
  const years = Array.from(new Set(items.map(function(m) { return Number(m.date.slice(0, 4)); }))).sort(function(a, b) { return b - a; });
  const now = new Date();
  const buttons = el("recap-buttons");
  buttons.innerHTML = "";
  if (!years.length) emptyText(buttons, "Add dates to your photos to create a recap 📅");
  years.forEach(function(year) {
    const unlocked = year < now.getFullYear() || (year === now.getFullYear() && now.getMonth() === 11);
    const open = unlocked || isAdmin;
    const label = open ? "▶ Play " + year + " • " + styleFor(year).name + (unlocked ? "" : " (preview)") : "🔒 " + year + " unlocks in December";
    const b = makeButton(label, "secondary-btn", async function() { startRecap(year); });
    b.disabled = !open;
    buttons.appendChild(b);
  });

  const line = el("timeline");
  line.innerHTML = "";
  const entries = items.map(function(m) { return { date: m.date, item: m }; });
  entries.push({ date: ANNIVERSARY_DATE });
  entries.sort(function(a, b) { return a.date.localeCompare(b.date); });
  let month = "";
  let strip = null;
  entries.forEach(function(entry) {
    const key = entry.date.slice(0, 7);
    if (key !== month) {
      month = key;
      const title = document.createElement("h3");
      title.textContent = new Date(key + "-01T00:00:00").toLocaleDateString("en-US", { month: "long", year: "numeric" });
      strip = null;
      line.appendChild(title);
    }
    if (!entry.item) {
      const mark = document.createElement("p");
      mark.className = "milestone";
      mark.textContent = "💞 " + niceDate(entry.date) + ": the day our story became ours";
      line.appendChild(mark);
      strip = null;
      return;
    }
    if (!strip) {
      strip = document.createElement("div");
      strip.className = "onthisday-list wrap";
      line.appendChild(strip);
    }
    const b = document.createElement("button");
    b.type = "button";
    const media = document.createElement(entry.item.type === "video" ? "video" : "img");
    media.src = entry.item.type === "video" ? entry.item.url : thumb(entry.item.url, 200);
    media.loading = "lazy";
    const small = document.createElement("small");
    small.textContent = entry.item.occasion || niceDate(entry.date);
    b.append(media, small);
    b.addEventListener("click", function() { openLightbox(entry.item); });
    strip.appendChild(b);
  });
}
document.querySelector('[data-tab="story-tab"]').addEventListener("click", renderStory);

let recapSlides = [];
let recapIndex = 0;
let recapTimer = null;
let recapPaused = false;

// Keeps the recap short: Best Moments first, then an even spread, in date order
function pickForRecap(list, max) {
  if (list.length <= max) return list;
  const spread = function(items, count) {
    if (items.length <= count) return items;
    return Array.from({ length: count }, function(_, i) { return items[Math.floor(i * items.length / count)]; });
  };
  const best = spread(list.filter(function(m) { return m.isHighlight; }), max);
  const others = spread(list.filter(function(m) { return !m.isHighlight; }), max - best.length);
  return list.filter(function(m) { return best.includes(m) || others.includes(m); });
}

function buildSlides(year) {
  const list = datedMemories().filter(function(m) { return m.date.startsWith(String(year)); });
  const counts = {};
  list.forEach(function(m) { if (m.occasion) counts[m.occasion] = (counts[m.occasion] || 0) + 1; });
  const top = Object.keys(counts).sort(function(a, b) { return counts[b] - counts[a]; })[0];
  const videos = list.filter(function(m) { return m.type === "video"; }).length;
  const slides = [{ text: "Our " + year + " 💞", time: 3500 }];
  pickForRecap(list, 40).forEach(function(m) {
    slides.push({ item: m, time: m.type === "video" ? 8000 : (m.isHighlight ? 5000 : 3000) });
  });
  slides.push({ text: list.length + " memories\n" + (list.length - videos) + " photos • " + videos + " videos" + (top ? "\nTop moment: " + top : ""), time: 4500 });
  slides.push({ text: recapEnding, time: 0 });
  return slides;
}

function showSlide() {
  clearTimeout(recapTimer);
  const slide = recapSlides[recapIndex];
  const stage = el("recap-stage");
  stage.innerHTML = "";
  const frame = document.createElement("figure");
  frame.className = "recap-slide";
  frame.style.setProperty("--tilt", (recapIndex % 2 ? 4 : -4) + "deg");
  if (slide.item) {
    const media = document.createElement(slide.item.type === "video" ? "video" : "img");
    media.src = slide.item.type === "video" ? slide.item.url : thumb(slide.item.url, 1000);
    if (slide.item.type === "video") {
      media.muted = true;
      media.playsInline = true;
      media.autoplay = !recapPaused;
    }
    const caption = document.createElement("figcaption");
    caption.textContent = niceDate(slide.item.date) + (slide.item.caption ? " • " + slide.item.caption : "");
    frame.append(media, caption);
  } else {
    frame.classList.add("words");
    frame.textContent = slide.text;
  }
  stage.appendChild(frame);
  if (!recapPaused && slide.time) recapTimer = setTimeout(nextSlide, slide.time);
}
function nextSlide() {
  if (recapIndex < recapSlides.length - 1) { recapIndex++; showSlide(); }
}

function playRecapSong() {
  const choice = el("recap-song").value;
  if (!choice) return audioEl.pause();
  if (songSelector.value !== choice || !audioEl.src) {
    songSelector.value = choice;
    setSong(choice, songSelector.options[songSelector.selectedIndex].text);
  }
  audioEl.play().catch(console.error);
}

function startRecap(year) {
  const style = styleFor(year);
  recapSlides = buildSlides(year);
  recapIndex = 0;
  recapPaused = false;
  el("recap-pause").textContent = "⏸ Pause";
  el("recap").className = style.css;
  el("recap-stage").style.filter = "hue-rotate(" + style.hue + "deg)";
  const select = el("recap-song");
  select.innerHTML = "";
  Array.from(songSelector.options).forEach(function(o) { select.add(new Option("🎵 " + o.text, o.value)); });
  select.add(new Option("🔇 No music", ""));
  select.value = songSelector.value || "";
  playRecapSong();
  showSlide();
}

el("recap-song").addEventListener("change", playRecapSong);
el("recap-skip").addEventListener("click", nextSlide);
el("recap-pause").addEventListener("click", function() {
  recapPaused = !recapPaused;
  this.textContent = recapPaused ? "▶ Resume" : "⏸ Pause";
  const video = el("recap-stage").querySelector("video");
  el("recap").classList.toggle("paused", recapPaused);
  if (recapPaused) {
    clearTimeout(recapTimer);
    audioEl.pause();
    if (video) video.pause();
  } else {
    playRecapSong();
    if (video) video.play().catch(console.error);
    if (recapSlides[recapIndex].time) recapTimer = setTimeout(nextSlide, recapSlides[recapIndex].time);
  }
});
el("recap-close").addEventListener("click", function() {
  clearTimeout(recapTimer);
  audioEl.pause();
  el("recap-stage").innerHTML = "";
  el("recap").className = "hidden";
});

// ==========================================
// 19. CHRISTMAS TREE
// ==========================================
var christmasLetter = "Merry Christmas, my love. 🎄\n\nEvery ornament on this tree is a memory with you, and you are my favorite gift. ❤️";

function showMiniTree() {
  // Appears in December; you can always see it from your account
  el("mini-tree").classList.toggle("hidden", !(new Date().getMonth() === 11 || isNewYearSeason() || isAdmin));
  dressTree();
}

// From Dec 28 to Jan 5 the tree becomes a New Year star
function isNewYearSeason() {
  const now = new Date(), md = (now.getMonth() + 1) * 100 + now.getDate();
  return md >= 1228 || md <= 105;
}
function dressTree() {
  const star = isNewYearSeason(), button = el("mini-tree");
  button.firstChild.textContent = star ? "🌟" : "🎄";
  button.setAttribute("aria-label", star ? "Open our New Year star" : "Open our Christmas tree");
  el("tree-star").textContent = star ? "🎆" : "⭐";
  el("tree-screen").classList.toggle("new-year", star);
  const today = new Date();
  el("ornaments").dataset.year = today.getFullYear() + (today.getMonth() === 11 ? 1 : 0);
  el("tree-screen").setAttribute("aria-label", star ? "Our New Year star" : "Our Christmas tree");
}

// Five tips, five inner corners, then one along each arm
const STAR_SPOTS = [[50,11],[93,38.5],[77,90],[23,90],[7,38.5],[61,36],[68.5,58],[50,73],[31.5,58],[39,36],[50,24],[77,42],[66,77],[34,77],[23,42]];

function decorateTree() {
  const box = el("ornaments");
  box.innerHTML = "";
  const chosen = shuffle(allMemories.filter(function(m) { return m.type !== "video"; })).slice(0, 15);
  // Rows of 1, 2, 3, 4 and 5 ornaments, from top to bottom
  let used = 0;
  [1, 2, 3, 4, 5].forEach(function(size) {
    const row = document.createElement("div");
    row.className = "ornament-row";
    for (let i = 0; i < size; i++) {
      const item = chosen[used++];
      const ball = document.createElement("button");
      ball.type = "button";
      ball.className = "ornament";
      ball.style.animationDelay = (used % 5) * 0.35 + "s";
      if (item) {
        const img = document.createElement("img");
        // Ask Cloudinary for a tiny copy instead of the full-size photo
        img.src = item.url.replace("/image/upload/", "/image/upload/c_fill,w_120,h_120,q_auto,f_auto/");
        img.decoding = "async";
        img.onerror = function() { img.onerror = null; img.src = item.url; };
        img.alt = item.caption || "Memory";
        ball.appendChild(img);
        ball.addEventListener("click", function() { openLightbox(item); });
      } else {
        ball.classList.add("plain");
        ball.setAttribute("aria-label", "Empty ornament");
        ball.addEventListener("click", function() { el("tree-message").textContent = "Add more photos to fill our tree 📸"; });
      }
      // New Year: place the photos along the star instead of in tree rows
      if (isNewYearSeason()) {
        const spot = STAR_SPOTS[used - 1];
        ball.style.left = spot[0] + "%";
        ball.style.top = spot[1] + "%";
      }
      row.appendChild(ball);
    }
    box.appendChild(row);
  });
}

// Soft lights that fade in and out at random spots around the tree
function scatterLights() {
  let layer = el("tree-lights");
  if (!layer) {
    layer = document.createElement("div");
    layer.id = "tree-lights";
    layer.setAttribute("aria-hidden", "true");
    el("tree-screen").prepend(layer);
  }
  layer.innerHTML = "";
  const colors = ["255,209,102", "255,107,129", "116,192,252", "140,233,154", "229,153,247"];
  const place = function(light) {
    light.style.left = Math.random() * 100 + "%";
    light.style.top = Math.random() * 100 + "%";
  };
  for (let i = 0; i < 18; i++) {
    const light = document.createElement("span");
    const size = 28 + Math.random() * 52;
    light.style.width = light.style.height = size + "px";
    light.style.margin = -size / 2 + "px";
    light.style.setProperty("--color", colors[i % colors.length]);
    light.style.animationDuration = 2.5 + Math.random() * 3 + "s";
    light.style.animationDelay = -Math.random() * 5 + "s";
    place(light);
    // Move to a new spot each time it has faded out
    light.addEventListener("animationiteration", function() { place(light); });
    layer.appendChild(light);
  }
}

el("mini-tree").addEventListener("click", function() {
  dressTree();
  decorateTree();
  scatterLights();
  el("tree-message").textContent = isNewYearSeason() ? "Tap a light to see a memory. The fireworks hold a message 🎆"
    : "Tap an ornament to see a memory. The star holds a secret ⭐";
  el("tree-screen").classList.remove("hidden");
  document.body.classList.add("tree-open");
});
el("close-tree").addEventListener("click", function() {
  el("tree-screen").classList.add("hidden");
  document.body.classList.remove("tree-open");
});
el("shuffle-tree").addEventListener("click", decorateTree);
el("tree-star").addEventListener("click", function() {
  const now = new Date();
  if (isNewYearSeason()) {
    const early = now.getMonth() === 11;
    el("tree-message").textContent = early ? (now.getDate() === 31 ? "One more sleep until a new year of us. 🎆" : "A new year of us is almost here. 🎆")
      : "Happy New Year, my love. 🎆\n\nHere’s to another year of us. ❤️";
    el("tree-message").scrollIntoView({ behavior: "smooth", block: "nearest" });
    return;
  }
  const christmas = new Date(now.getFullYear(), 11, 25);
  const open = now.getMonth() === 11 && now.getDate() >= 25;
  const days = Math.ceil((christmas - now) / 86400000);
  if (open) el("tree-message").textContent = christmasLetter;
  else if (isAdmin) el("tree-message").textContent = "(Preview, she sees this on Dec 25)\n\n" + christmasLetter;
  else el("tree-message").textContent = "🔒 This star opens on December 25. " + days + (days === 1 ? " day" : " days") + " to go!";
  el("tree-message").scrollIntoView({ behavior: "smooth", block: "nearest" });
});

// ==========================================
// 20. KEITH'S CORNER & LITE MODE
// ==========================================
function openCorner(open) {
  el("corner-sheet").classList.toggle("hidden", !open);
  el("corner-btn").setAttribute("aria-expanded", String(open));
  el("corner-btn").textContent = open ? "✖️ Close" : "💛 Keith's Corner";
}
el("corner-btn").addEventListener("click", function() {
  openCorner(el("corner-sheet").classList.contains("hidden"));
});
el("corner-close").addEventListener("click", function() { openCorner(false); });
el("corner-sheet").addEventListener("click", function(e) { if (e.target === this) openCorner(false); });
document.querySelectorAll(".tab-btn").forEach(function(btn) {
  btn.addEventListener("click", function() {
    el("corner-btn").classList.toggle("active", !!btn.closest("#corner-sheet"));
    openCorner(false);
    window.scrollTo(0, 0);
    if (btn.closest("#corner-sheet")) el(btn.dataset.tab).scrollIntoView({ block: "start" });
  });
});

// Lite mode is deliberately not saved: closing or refreshing the site turns it off.
// You stay logged in.
var liteMode = false;
el("lite-btn").addEventListener("click", function() {
  liteMode = !liteMode;
  document.body.classList.toggle("lite", liteMode);
  this.textContent = liteMode ? "⚡ Lite: On" : "⚡ Lite: Off";
  this.setAttribute("aria-pressed", String(liteMode));
  document.querySelectorAll(".sheet, .held").forEach(function(x) { x.remove(); });
  startParticles();
});

// ==========================================
// 21. GAMES PAGE
// ==========================================
const GAME_PANELS = ["games-hub", "g-memory", "g-quiz", "g-which", "g-wyr", "g-howto", "g-hearts", "g-hang", "g-draw", "g-race", "g-board"];
function mk(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined) n.textContent = text;
  return n;
}
function showGame(id) {
  stopRound();
  GAME_PANELS.forEach(function(p) { el(p).classList.toggle("hidden", p !== id); });
  // Scroll straight to the games, below the countdown and note cards
  requestAnimationFrame(function() { el("games-tab").scrollIntoView(); });
}
// ---------- How-to screens ----------
const HOW_TO = {
  "g-hearts": ["Catch the hearts", "1 player · 30 seconds", ["Hearts fall from the top.", "Tap them before they reach the bottom.", "Gold hearts count double.", "Your best score is saved on this phone."]],
  "g-memory": ["Memory flip", "1 player · levels", ["Flip two cards to find matching photos.", "Fewer moves means a better score.", "Each level adds more pairs."]],
  "g-quiz": ["How well do we know us", "2 players", ["Start a game and send the invite link, or join with a code.", "Each of you writes 3 questions about yourself.", "Answer each other's within 20 seconds.", "See how well you know each other."]],
  "g-race": ["Heart Race", "2 players · first to the finish", ["Start a race and give your love the code.", "You both tap the same game to begin.", "Catch the hearts: first to 20 wins.", "Hangman: you both solve the same word. First to solve it wins, 6 mistakes allowed.", "Wins and losses go to our scoreboard."]],
  "g-draw": ["Draw and guess", "2 players · 5 rounds", ["Start a game and give your love the code.", "One of you draws a secret word. No letters or numbers!", "The other watches live and guesses in 60 seconds.", "A faster guess scores more, then you swap.", "Save a favourite drawing to the album."]],
  "g-hang": ["Hangman", "2 players", ["Start a game and give your love the code.", "One of you types a secret word.", "The other guesses letters, with 6 wrong guesses allowed.", "Then you swap."]],
  "g-which": ["Which memory?", "1 player · 5 rounds", ["A caption from the album is shown.", "Pick the matching photo out of four.", "It needs photos with captions."]],
  "g-wyr": ["Would you rather", "1 player · 10 questions", ["Pick A or B for each question.", "When you have both played, see how many matched."]]
};
let howtoGame = "";

function skipsHowTo(id) {
  try { return localStorage.getItem("skip-" + id) === "1"; } catch (e) { return false; }
}

function showHowTo(id) {
  howtoGame = id;
  el("howto-title").textContent = HOW_TO[id][0];
  el("howto-info").textContent = HOW_TO[id][1];
  el("howto-steps").innerHTML = "";
  HOW_TO[id][2].forEach(function(step) { el("howto-steps").appendChild(mk("li", "", step)); });
  el("howto-skip").checked = skipsHowTo(id);
  showGame("g-howto");
}

function startGame(id) {
  showGame(id);
  if (id === "g-hearts") startRound();
  if (id === "g-memory") setupMemoryGame();
  if (id === "g-quiz") quizHome();
  if (id === "g-hang") hangHome();
  if (id === "g-draw") drawHome();
  if (id === "g-race") raceHome();
  if (id === "g-which") startWhich();
  if (id === "g-wyr") startWyr();
}

document.querySelectorAll("[data-game]").forEach(function(b) {
  const id = b.dataset.game;
  b.addEventListener("click", function() {
    if (skipsHowTo(id)) startGame(id);
    else showHowTo(id);
  });
  // A way back to the rules, even after skipping them
  const help = mk("button", "secondary-btn help-btn", "❓ How to play");
  help.addEventListener("click", function() { stopRoom(); showHowTo(id); });
  el(id).querySelector("[data-back]").after(help);
});
el("howto-start").addEventListener("click", function() { startGame(howtoGame); });
el("howto-skip").addEventListener("change", function() {
  try { localStorage.setItem("skip-" + howtoGame, this.checked ? "1" : "0"); } catch (e) {}
});

// ---------- Catch the hearts (menu game) ----------
var roundSpawner = null;
var roundClock = null;

function stopRound() {
  clearInterval(roundSpawner);
  clearInterval(roundClock);
  el("round-area").innerHTML = "";
}

function startRound() {
  stopRound();
  let score = 0, left = 30;
  el("round-score").textContent = score;
  el("round-time").textContent = left;
  el("round-best").textContent = heartBest();
  el("round-start").classList.add("hidden");
  roundSpawner = setInterval(function() {
    spawnHeart(el("round-area"), function(points) {
      score += points;
      el("round-score").textContent = score;
      saveHeartBest(score, "round-best");
    });
  }, 600);
  roundClock = setInterval(function() {
    left--;
    el("round-time").textContent = left;
    if (left > 0) return;
    stopRound();
    el("round-area").appendChild(mk("p", "round-over", "Time’s up! You caught " + score + " 💗"));
    el("round-start").classList.remove("hidden");
  }, 1000);
}
el("round-start").addEventListener("click", startRound);
document.querySelectorAll(".tab-btn").forEach(function(b) { b.addEventListener("click", stopRound); });

document.querySelectorAll("[data-back]").forEach(function(b) {
  b.addEventListener("click", function() { stopRoom(); showGame("games-hub"); });
});
document.querySelector('[data-tab="games-tab"]').addEventListener("click", function() {
  if (!quizUnsub && !hangUnsub && !drawUnsub && !raceUnsub) showGame("games-hub");
});

// ---------- Memory game levels ----------
var levelPairs = 10;
function renderLevels(photoCount) {
  const box = el("level-btns");
  box.innerHTML = "";
  [["Easy", 6], ["Medium", 10], ["Hard", 15]].forEach(function(l) {
    const b = mk("button", "secondary-btn level-btn" + (levelPairs === l[1] ? " active" : ""), l[0] + " • " + l[1] * 2 + " cards");
    if (photoCount < l[1]) {
      b.disabled = true;
      b.textContent = l[0] + " (needs " + (l[1] - photoCount) + " more photos)";
    }
    b.addEventListener("click", function() { levelPairs = l[1]; setupMemoryGame(); });
    box.appendChild(b);
  });
}

// ---------- Which memory? ----------
function startWhich() {
  const body = el("which-body");
  body.innerHTML = "";
  const photos = allMemories.filter(function(m) { return m.type !== "video"; });
  const cands = photos.filter(function(m) { return m.caption || m.occasion; });
  if (photos.length < 4 || !cands.length) {
    emptyText(body, "Add at least 4 photos, and give some a caption with ✏️ Edit, to play this one 📸");
    return;
  }
  const rounds = shuffle(cands).slice(0, 5);
  let i = 0, score = 0;
  function show() {
    body.innerHTML = "";
    if (i >= rounds.length) {
      body.appendChild(mk("p", "quiz-big", "You got " + score + " of " + rounds.length + " 🎉"));
      const again = mk("button", "primary-btn", "Play again");
      again.addEventListener("click", startWhich);
      body.appendChild(again);
      return;
    }
    const item = rounds[i];
    body.appendChild(mk("h3", "", "Round " + (i + 1) + " of " + rounds.length));
    body.appendChild(mk("p", "quiz-question", "“" + (item.caption || item.occasion) + "”"));
    const grid = mk("div", "which-grid");
    const info = mk("p", "status-text", "");
    const next = mk("button", "primary-btn", "Next ❯");
    next.hidden = true;
    const options = shuffle([item].concat(shuffle(photos.filter(function(m) { return m.id !== item.id; })).slice(0, 3)));
    options.forEach(function(o) {
      const b = mk("button", "which-opt");
      const img = document.createElement("img");
      img.src = thumb(o.url, 400);
      img.alt = "Option";
      b.appendChild(img);
      b.addEventListener("click", function() {
        if (grid.dataset.done) return;
        grid.dataset.done = "1";
        const ok = o.id === item.id;
        if (ok) score++;
        b.classList.add(ok ? "right" : "wrong");
        grid.querySelectorAll(".which-opt").forEach(function(x, j) { if (options[j].id === item.id) x.classList.add("right"); });
        info.textContent = (ok ? "Yes! 🎉 " : "Not this one 😅 ") + niceDate(item.date);
        next.hidden = false;
      });
      grid.appendChild(b);
    });
    next.addEventListener("click", function() { i++; show(); });
    body.append(grid, info, next);
  }
  show();
}

// ---------- Would you rather ----------
var wyrQuestions = [
  ["Cozy movie night at home", "Fancy dinner out"],
  ["Beach holiday", "Mountain getaway"],
  ["Never eat sweets again", "Never eat salty food again"],
  ["Go back to our first date", "See our future in 10 years"],
  ["Be able to read minds", "Be able to fly"],
  ["Breakfast in bed", "Dinner by candlelight"],
  ["Surprise gifts", "Gifts you asked for"],
  ["Always be 10 minutes early", "Always be 10 minutes late"],
  ["Live in a treehouse", "Live on a boat"],
  ["Text all day", "One long call every night"],
  ["A sunrise date", "A sunset date"],
  ["Pizza forever", "Pasta forever"]
];
function wyrId(text) {
  let n = 5381;
  for (const ch of text) n = ((n * 33) ^ ch.charCodeAt(0)) >>> 0;
  return "q" + n.toString(36);
}
function startWyr() {
  const body = el("wyr-body");
  body.innerHTML = "";
  const list = shuffle(wyrQuestions).slice(0, 10);
  let i = 0, both = 0, same = 0;
  function show() {
    body.innerHTML = "";
    if (i >= list.length) {
      body.appendChild(mk("p", "quiz-big", both
        ? "You matched on " + same + " of " + both + " that you both answered 💞"
        : "Ask your love to play too, then come back to see who matched! 💌"));
      const again = mk("button", "primary-btn", "Play again");
      again.addEventListener("click", startWyr);
      body.appendChild(again);
      return;
    }
    const pair = list[i];
    const qid = wyrId(pair[0] + "|" + pair[1]);
    body.appendChild(mk("h3", "", "Would you rather... (" + (i + 1) + "/" + list.length + ")"));
    const box = mk("div", "quiz-options");
    const result = mk("p", "quiz-question", "");
    const next = mk("button", "primary-btn", "Next ❯");
    next.hidden = true;
    ["A", "B"].forEach(function(choice, j) {
      const btn = mk("button", "secondary-btn quiz-opt", pair[j]);
      btn.addEventListener("click", async function() {
        box.querySelectorAll("button").forEach(function(x) { x.disabled = true; });
        btn.classList.add("picked");
        try {
          await setDoc(doc(db, "wyr", qid + "_" + me()), { qid: qid, author: me(), choice: choice });
          const all = await readAll(query(collection(db, "wyr"), where("qid", "==", qid)));
          const other = all.find(function(x) { return x.author !== me(); });
          if (other) {
            both++;
            if (other.choice === choice) { same++; result.textContent = "💞 Your love picked the same!"; }
            else result.textContent = "😄 Your love picked: " + pair[other.choice === "A" ? 0 : 1];
          } else {
            result.textContent = "⏳ Your love hasn't answered this one yet.";
          }
        } catch (err) {
          console.error(err);
          result.textContent = "Could not save your answer.";
        }
        next.hidden = false;
      });
      box.appendChild(btn);
    });
    next.addEventListener("click", function() { i++; show(); });
    body.append(box, result, next);
  }
  show();
}

// ---------- How well do we know us? (live, two players) ----------
var quizUnsub = null, quizCode = "", quizRoom = null, quizTimer = null, quizKey = "", quizAdvancing = -1, roundStart = 0;
const QUIZ_SECONDS = 20;
var pendingPlay = (new URLSearchParams(location.search).get("play") || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
if (new URLSearchParams(location.search).has("play")) history.replaceState(null, "", location.pathname);

function stopRoom() {
  if (raceUnsub) { raceUnsub(); raceUnsub = null; }
  stopRaceTimers();
  if (drawUnsub) { drawUnsub(); drawUnsub = null; }
  clearInterval(drawClock);
  if (hangUnsub) { hangUnsub(); hangUnsub = null; }
  if (quizUnsub) quizUnsub();
  quizUnsub = null; quizCode = ""; quizRoom = null; quizKey = ""; quizAdvancing = -1;
  clearInterval(quizTimer);
}
function myKey() { return quizRoom.host === me() ? "h" : "g"; }
function newCode() {
  const c = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 6 }, function() { return c[Math.floor(Math.random() * c.length)]; }).join("");
}
// Inside the Android app the page address is https://localhost, so links must point to the real website
const SITE_URL = "https://kenrotapia.github.io/Our-Memories/";
function inviteLink(code) { return (location.hostname === "localhost" ? SITE_URL : location.origin + location.pathname) + "?play=" + code; }
function pct(n) { return Math.round(n / 3 * 100); }
function quizScores(r) {
  let h = 0, g = 0;
  for (let i = 0; i < 3; i++) {
    if (r.gQs && r["ha" + i] === r.gQs[i].c) h++;
    if (r.hQs && r["ga" + i] === r.hQs[i].c) g++;
  }
  return { h: h, g: g };
}

async function quizHome() {
  stopRoom();
  const body = el("quiz-body");
  body.innerHTML = "";
  body.appendChild(mk("p", "", "You each write 3 questions about yourself. Then you both answer the other's questions at the same time!"));
  body.appendChild(makeButton("💌 Start and invite my love", "primary-btn", startQuiz));
  const list = mk("div", "");
  body.appendChild(list);
  try {
    const rooms = (await readAll(query(collection(db, "rooms"), where("players", "array-contains", me()))))
      .filter(function(r) { return !r.game; })
      .sort(function(a, b) { return b.createdAt - a.createdAt; }).slice(0, 6);
    if (quizUnsub) return;
    if (rooms.length) list.appendChild(mk("h3", "", "Our games"));
    rooms.forEach(function(r) {
      const when = new Date(r.createdAt).toLocaleDateString();
      if (r.state === "done") {
        const sc = quizScores(r);
        const youKnow = r.host === me() ? sc.h : sc.g;
        const theyKnow = r.host === me() ? sc.g : sc.h;
        list.appendChild(makeRow(when + ": you know your love " + pct(youKnow) + "% • they know you " + pct(theyKnow) + "%", []));
      } else if (Date.now() - r.createdAt < 86400000) {
        list.appendChild(makeRow(when + ": game in progress", [makeButton("▶ Continue", "secondary-btn", function() { return joinQuiz(r.id); })]));
      }
    });
  } catch (err) {
    console.error(err);
  }
}

async function startQuiz() {
  const code = newCode();
  await setDoc(doc(db, "rooms", code), { host: me(), guest: "", players: [me()], state: "writing", cur: 0, createdAt: Date.now() });
  watchRoom(code);
}

async function joinQuiz(code) {
  const ref = doc(db, "rooms", code);
  const snap = await getDoc(ref);
  const body = el("quiz-body");
  if (!snap.exists()) { body.textContent = "That game was not found 😢"; return; }
  const r = snap.data();
  if (r.game === "race") { showGame("g-race"); return joinRace(code); }
  if (r.game === "draw") { showGame("g-draw"); return joinDraw(code); }
  if (r.game === "hangman") { showGame("g-hang"); return joinHang(code); }
  if (r.host !== me()) {
    if (r.guest && r.guest !== me()) { body.textContent = "This game already has two players."; return; }
    if (!r.guest) await updateDoc(ref, { guest: me(), players: [r.host, me()] });
  }
  watchRoom(code);
}

function watchRoom(code) {
  stopRoom();
  quizCode = code;
  quizUnsub = onSnapshot(doc(db, "rooms", code), function(snap) {
    if (!snap.exists()) return;
    quizRoom = snap.data();
    onRoom();
  }, function(err) { console.error(err); el("quiz-body").textContent = "Could not connect to the game."; });
}

function onRoom() {
  const r = quizRoom, k = myKey(), ref = doc(db, "rooms", quizCode);
  if (r.state === "writing") {
    if (k === "h" && r.hQs && r.gQs) { updateDoc(ref, { state: "playing", cur: 0 }).catch(console.error); return; }
    const mine = !!r[k + "Qs"];
    const key = "w:" + mine + ":" + !!r.guest;
    if (key !== quizKey) { quizKey = key; renderWriting(mine); }
  } else if (r.state === "playing") {
    const key = "p:" + r.cur;
    if (key !== quizKey) { quizKey = key; renderRound(); }
    updateRoundStatus();
    if (k === "h" && r["ha" + r.cur] !== undefined && r["ga" + r.cur] !== undefined) advance(r.cur, 700);
  } else if (quizKey !== "done") {
    quizKey = "done";
    clearInterval(quizTimer);
    renderDone();
  }
}

function leaveButton() {
  const b = mk("button", "secondary-btn", "❮ Leave game");
  b.addEventListener("click", quizHome);
  return b;
}

function renderWriting(done) {
  const r = quizRoom, body = el("quiz-body");
  body.innerHTML = "";
  if (!r.guest && r.host === me()) {
    body.appendChild(mk("p", "", "1) Send this link to your love:"));
    const link = mk("input", "");
    link.id = "quiz-link"; link.readOnly = true; link.value = inviteLink(quizCode);
    body.appendChild(link);
    body.appendChild(makeButton("📤 Share link", "primary-btn", async function() {
      if (navigator.share) { try { await navigator.share({ title: "Play with me 💞", text: "How well do we know us? Join my game:", url: link.value }); } catch (e) {} }
      else { await navigator.clipboard.writeText(link.value); alert("Link copied! Paste it in a message."); }
    }));
    body.appendChild(mk("p", "status-text", "2) You can already write your questions while you wait."));
  } else {
    body.appendChild(mk("p", "status-text", "💖 Your love is in the game!"));
  }
  if (done) {
    body.appendChild(mk("p", "", "✅ Your questions are saved. Waiting for your love to finish theirs..."));
    body.appendChild(leaveButton());
    return;
  }
  body.appendChild(mk("p", "", "Write 3 questions about YOU. Your love will answer them."));
  for (let i = 0; i < 3; i++) {
    const set = mk("div", "quiz-set");
    set.appendChild(mk("b", "", "Question " + (i + 1)));
    [["q", "e.g. What is my favourite food?"], ["c", "✅ The right answer"], ["w0", "❌ Wrong option 1"], ["w1", "❌ Wrong option 2"], ["w2", "❌ Wrong option 3"]].forEach(function(f) {
      const inp = mk("input", "");
      inp.type = "text"; inp.maxLength = 100; inp.placeholder = f[1];
      inp.dataset.qi = String(i); inp.dataset.f = f[0];
      set.appendChild(inp);
    });
    body.appendChild(set);
  }
  const status = mk("p", "status-text", "");
  body.appendChild(makeButton("Save my 3 questions", "primary-btn", async function() {
    const qs = [];
    for (let i = 0; i < 3; i++) {
      const get = function(f) { return body.querySelector('[data-qi="' + i + '"][data-f="' + f + '"]').value.trim(); };
      const wrong = [get("w0"), get("w1"), get("w2")];
      if (!get("q") || !get("c") || wrong.some(function(x) { return !x; })) { status.textContent = "Please fill every box 💛"; return; }
      const opts = shuffle([{ t: get("c"), ok: true }].concat(wrong.map(function(t) { return { t: t, ok: false }; })));
      qs.push({ q: get("q"), o: opts.map(function(x) { return x.t; }), c: opts.findIndex(function(x) { return x.ok; }) });
    }
    const field = {};
    field[myKey() + "Qs"] = qs;
    await updateDoc(doc(db, "rooms", quizCode), field);
  }));
  body.appendChild(status);
  body.appendChild(leaveButton());
}

function renderRound() {
  const r = quizRoom, body = el("quiz-body");
  const q = (myKey() === "h" ? r.gQs : r.hQs)[r.cur];
  body.innerHTML = "";
  body.appendChild(mk("h3", "", "Question " + (r.cur + 1) + " of 3 (about your love)"));
  const t = mk("p", "quiz-timer", "");
  t.id = "quiz-timer";
  body.appendChild(t);
  body.appendChild(mk("p", "quiz-question", q.q));
  const opts = mk("div", "quiz-options");
  q.o.forEach(function(text, i) {
    const b = mk("button", "secondary-btn quiz-opt", text);
    b.addEventListener("click", function() { pick(i); });
    opts.appendChild(b);
  });
  body.appendChild(opts);
  const st = mk("p", "status-text", "");
  st.id = "quiz-status";
  body.appendChild(st);
  roundStart = Date.now();
  clearInterval(quizTimer);
  quizTimer = setInterval(tick, 250);
  tick();
}

function tick() {
  if (!quizRoom || quizRoom.state !== "playing") return;
  const left = Math.max(0, QUIZ_SECONDS - Math.floor((Date.now() - roundStart) / 1000));
  const t = el("quiz-timer");
  if (t) t.textContent = "⏱️ " + left + "s";
  if (left === 0) {
    document.querySelectorAll(".quiz-opt").forEach(function(b) { b.disabled = true; });
    if (myKey() === "h") advance(quizRoom.cur, 0);
  }
}

async function pick(i) {
  document.querySelectorAll(".quiz-opt").forEach(function(b, j) { b.disabled = true; if (j === i) b.classList.add("picked"); });
  const field = {};
  field[myKey() + "a" + quizRoom.cur] = i;
  try { await updateDoc(doc(db, "rooms", quizCode), field); } catch (err) { console.error(err); }
  updateRoundStatus();
}

function updateRoundStatus() {
  const st = el("quiz-status");
  if (!st || !quizRoom) return;
  const k = myKey(), other = k === "h" ? "g" : "h", c = quizRoom.cur;
  const mine = quizRoom[k + "a" + c] !== undefined, theirs = quizRoom[other + "a" + c] !== undefined;
  st.textContent = mine ? (theirs ? "Both answered! ✨" : "Waiting for your love... 💭") : (theirs ? "Your love already answered! ⚡" : "");
}

function advance(cur, delay) {
  if (quizAdvancing === cur) return;
  quizAdvancing = cur;
  setTimeout(function() {
    if (!quizRoom || quizRoom.cur !== cur || quizRoom.state !== "playing") return;
    updateDoc(doc(db, "rooms", quizCode), cur >= 2 ? { state: "done" } : { cur: cur + 1 }).catch(console.error);
  }, delay);
}

function renderDone() {
  const r = quizRoom, k = myKey(), body = el("quiz-body");
  const sc = quizScores(r);
  body.innerHTML = "";
  body.appendChild(mk("h3", "", "Results 💞"));
  body.appendChild(mk("p", "quiz-big", "You know your love: " + pct(k === "h" ? sc.h : sc.g) + "%"));
  body.appendChild(mk("p", "quiz-big", "Your love knows you: " + pct(k === "h" ? sc.g : sc.h) + "%"));
  const qs = k === "h" ? r.gQs : r.hQs;
  qs.forEach(function(q, i) {
    const ans = r[k + "a" + i];
    const ok = ans === q.c;
    body.appendChild(makeRow((ok ? "✅ " : "❌ ") + q.q + " → " + q.o[q.c] + (ok ? "" : " (you: " + (ans === undefined ? "no answer" : q.o[ans]) + ")"), [], ok ? "" : "wrong"));
  });
  body.appendChild(makeButton("Play again", "primary-btn", quizHome));
}

function handlePendingPlay() {
  if (!pendingPlay) return;
  const code = pendingPlay;
  pendingPlay = "";
  coverShown = true;
  coverQueued = false;
  el("book-cover").classList.add("hidden");
  document.querySelector('[data-tab="games-tab"]').click();
  showGame("g-quiz");
  joinQuiz(code).catch(function(err) { console.error(err); el("quiz-body").textContent = "Could not open that game."; });
}

// ==========================================
// HANGMAN (live, uses the same "rooms" collection as the quiz)
// ==========================================
var hangUnsub = null;

function hangError(err) {
  console.error(err);
  el("hang-body").textContent = "Could not connect. Check your internet and try again.";
}

function hangButton(text, className, onClick) {
  const b = mk("button", className, text);
  b.addEventListener("click", onClick);
  return b;
}

async function hangHome() {
  stopRoom();
  const body = el("hang-body");
  body.innerHTML = "";
  body.appendChild(hangButton("Start a new game", "primary-btn", async function() {
    const code = Math.random().toString(36).slice(2, 7).toUpperCase();
    try {
      await setDoc(doc(db, "rooms", code), { game: "hangman", host: me(), guest: "", players: [me()],
        setter: me(), word: "", guessed: "", hostWins: 0, guestWins: 0, createdAt: Date.now() });
      watchHang(code);
    } catch (err) { hangError(err); }
  }));
  const input = mk("input");
  input.placeholder = "Game code";
  input.maxLength = 8;
  body.appendChild(input);
  body.appendChild(hangButton("Join with a code", "secondary-btn", function() {
    const code = input.value.trim().toUpperCase();
    if (code) joinHang(code).catch(hangError);
  }));
  try {
    const snap = await getDocs(query(collection(db, "rooms"), where("players", "array-contains", me())));
    const games = [];
    snap.forEach(function(d) { if (d.data().game === "hangman") games.push({ code: d.id, at: d.data().createdAt }); });
    games.sort(function(a, b) { return b.at - a.at; });
    if (games.length && !hangUnsub) body.appendChild(mk("h3", "", "Our games"));
    if (!hangUnsub) games.slice(0, 3).forEach(function(g) {
      body.appendChild(hangButton("Continue " + g.code, "secondary-btn", function() { watchHang(g.code); }));
    });
  } catch (err) { console.error(err); }
}

async function joinHang(code) {
  const ref = doc(db, "rooms", code);
  const snap = await getDoc(ref);
  const r = snap.exists() ? snap.data() : null;
  if (!r || r.game !== "hangman") { el("hang-body").appendChild(mk("p", "error-text", "That game was not found 😢")); return; }
  if (r.host !== me() && !r.guest) await updateDoc(ref, { guest: me(), players: [r.host, me()] });
  watchHang(code);
}

function watchHang(code) {
  stopRoom();
  hangUnsub = onSnapshot(doc(db, "rooms", code), function(snap) {
    if (snap.exists()) renderHang(code, snap.data());
  }, hangError);
}

function renderHang(code, r) {
  const body = el("hang-body");
  const typed = body.querySelector("#hang-word");
  const draft = typed ? typed.value : "";
  body.innerHTML = "";
  const ref = doc(db, "rooms", code);
  const iSet = r.setter === me();
  const mine = r.host === me() ? r.hostWins : r.guestWins;
  const theirs = r.host === me() ? r.guestWins : r.hostWins;
  body.appendChild(mk("p", "status-text", "Code " + code + " · You " + mine + " : " + theirs + " Your love"));
  if (!r.guest) {
    body.appendChild(mk("p", "", "Waiting for your love to join with the code " + code + "."));
    body.appendChild(hangButton("Copy invite link", "secondary-btn", function() {
      const b = this;
      navigator.clipboard.writeText(inviteLink(code)).then(function() { b.textContent = "Copied!"; }, function() { b.textContent = inviteLink(code); });
    }));
  }

  if (!r.word) {
    if (!iSet) { body.appendChild(mk("p", "", "Your love is choosing a secret word…")); return; }
    const input = mk("input");
    input.id = "hang-word";
    input.placeholder = "Secret word or short phrase";
    input.maxLength = 20;
    input.autocomplete = "off";
    input.value = draft;
    const note = mk("p", "error-text", "");
    body.appendChild(input);
    body.appendChild(hangButton("Set the word", "primary-btn", function() {
      const word = input.value.trim().replace(/ +/g, " ").toUpperCase();
      if (!/^[A-Z][A-Z ]*[A-Z]$/.test(word)) { note.textContent = "Use 2 or more letters, A to Z only."; return; }
      updateDoc(ref, { word: word, guessed: "" }).catch(hangError);
    }));
    body.appendChild(note);
    return;
  }

  const wrong = r.guessed.split("").filter(function(l) { return r.word.indexOf(l) < 0; });
  const won = r.word.split("").every(function(l) { return l === " " || r.guessed.indexOf(l) >= 0; });
  const lost = wrong.length >= 6;
  const over = won || lost;
  body.appendChild(mk("p", "hang-lives", "❤️".repeat(Math.max(0, 6 - wrong.length)) + "🤍".repeat(Math.min(6, wrong.length))));
  const word = mk("div", "hang-word");
  r.word.split(" ").forEach(function(part) {
    const group = mk("span", "hang-part");
    part.split("").forEach(function(l) { group.appendChild(mk("b", "", over || iSet || r.guessed.indexOf(l) >= 0 ? l : "")); });
    word.appendChild(group);
  });
  body.appendChild(word);
  if (wrong.length) body.appendChild(mk("p", "status-text", "Wrong: " + wrong.join(" ")));

  if (over) {
    body.appendChild(mk("h3", "", won ? (iSet ? "Your love got it! 🎉" : "You got it! 🎉") : (iSet ? "Your love ran out of hearts 💔" : "Out of hearts 💔")));
    // Only the guesser starts the next round, so a win is counted once
    if (iSet) { body.appendChild(mk("p", "", "Waiting for the next round…")); return; }
    body.appendChild(hangButton("Next round: my turn to choose", "primary-btn", function() {
      const next = { setter: me(), word: "", guessed: "" };
      const key = r.host === me() ? "hostWins" : "guestWins";
      if (won) next[key] = r[key] + 1;
      updateDoc(ref, next).catch(hangError);
    }));
    return;
  }
  if (iSet) { body.appendChild(mk("p", "", "Watch your love guess…")); return; }
  const keys = mk("div", "hang-keys");
  "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").forEach(function(l) {
    const key = hangButton(l, "secondary-btn", function() {
      keys.querySelectorAll("button").forEach(function(b) { b.disabled = true; });
      updateDoc(ref, { guessed: r.guessed + l }).catch(hangError);
    });
    key.disabled = r.guessed.indexOf(l) >= 0;
    keys.appendChild(key);
  });
  body.appendChild(keys);
}

// ==========================================
// DRAW AND GUESS (live, uses the "rooms" collection)
// ==========================================
var drawUnsub = null;
var drawClock = null;
var DRAW_WORDS = ("umbrella,heart,cake,ring,balloon,cat,dog,fish,flower,sun,moon,star,rainbow,house,tree,car,bicycle,airplane," +
  "boat,book,phone,camera,guitar,pizza,ice cream,coffee,banana,apple,mango,candle,gift,snowman,christmas tree,glasses," +
  "shoe,hat,clock,key,crown,butterfly,bee,turtle,penguin,cupcake,kite,beach,mountain,bed,teddy bear,love letter").split(",");
const DRAW_COLORS = ["#3b2a25", "#c1121f", "#2b6cb0", "#2f855a"];
const DRAW_SECONDS = 60;
const drawSeen = {}; // when this phone first saw each round start
let drawColor = DRAW_COLORS[0];
let drawView = "";
let drawRoom = null;

function newWord(old) {
  let w = old;
  while (w === old) w = DRAW_WORDS[Math.floor(Math.random() * DRAW_WORDS.length)];
  return w;
}

function drawError(err) {
  console.error(err);
  el("draw-body").textContent = "Could not connect. Check your internet and try again.";
}

async function drawHome() {
  stopRoom();
  drawView = "";
  const body = el("draw-body");
  body.innerHTML = "";
  body.appendChild(hangButton("Start a new game", "primary-btn", async function() {
    const code = Math.random().toString(36).slice(2, 7).toUpperCase();
    try {
      await setDoc(doc(db, "rooms", code), Object.assign({ game: "draw", host: me(), guest: "", players: [me()],
        hostScore: 0, guestScore: 0, createdAt: Date.now() }, roundFields(1, me(), "")));
      watchDraw(code);
    } catch (err) { drawError(err); }
  }));
  const input = mk("input", "draw-input");
  input.placeholder = "Game code";
  input.maxLength = 8;
  body.appendChild(input);
  body.appendChild(hangButton("Join with a code", "secondary-btn", function() {
    const code = input.value.trim().toUpperCase();
    if (code) joinDraw(code).catch(drawError);
  }));
}

function roundFields(round, drawer, oldWord) {
  return { round: round, drawer: drawer, word: newWord(oldWord), strokes: [], guesses: [], result: "", points: 0, startAt: 0 };
}

async function joinDraw(code) {
  const ref = doc(db, "rooms", code);
  const snap = await getDoc(ref);
  const r = snap.exists() ? snap.data() : null;
  if (!r || r.game !== "draw" || (r.host !== me() && r.guest && r.guest !== me())) {
    el("draw-body").appendChild(mk("p", "error-text", "That game was not found or is full 😢"));
    return;
  }
  if (r.host !== me() && !r.guest) await updateDoc(ref, { guest: me(), players: [r.host, me()] });
  watchDraw(code);
}

function watchDraw(code) {
  stopRoom();
  drawView = "";
  drawUnsub = onSnapshot(doc(db, "rooms", code), function(snap) {
    if (!snap.exists()) return;
    drawRoom = snap.data();
    // Only rebuild the screen when the stage changes, so typing and drawing are not interrupted
    const view = [drawRoom.round, drawRoom.drawer, !!drawRoom.guest, drawRoom.startAt, drawRoom.result].join("|");
    if (view !== drawView) { drawView = view; buildDraw(code); }
    updateDraw();
  }, drawError);
}

function paint(canvas, strokes) {
  const g = canvas.getContext("2d");
  g.fillStyle = "#fff";
  g.fillRect(0, 0, 600, 600);
  g.lineCap = g.lineJoin = "round";
  strokes.forEach(function(stroke) {
    const parts = stroke.split("|");
    g.strokeStyle = parts[0];
    g.lineWidth = parts[0] === "#ffffff" ? 40 : 8;
    g.beginPath();
    parts[1].split(" ").forEach(function(pair, i) {
      const p = pair.split(",");
      if (i === 0) g.moveTo(+p[0], +p[1]);
      g.lineTo(+p[0], +p[1]);
    });
    g.stroke();
  });
}

function enableDrawing(canvas, ref) {
  let points = null;
  function at(e) {
    const box = canvas.getBoundingClientRect();
    return Math.round((e.clientX - box.left) / box.width * 600) + "," + Math.round((e.clientY - box.top) / box.height * 600);
  }
  canvas.addEventListener("pointerdown", function(e) {
    if (!drawRoom.startAt || drawRoom.strokes.length >= 200) return;
    canvas.setPointerCapture(e.pointerId);
    points = [at(e)];
  });
  canvas.addEventListener("pointermove", function(e) {
    if (!points || points.length >= 300) return;
    points.push(at(e));
    paint(canvas, drawRoom.strokes.concat(drawColor + "|" + points.join(" ")));
  });
  // One write per finished line keeps the free Firebase limits safe
  function end() {
    if (!points) return;
    const strokes = drawRoom.strokes.concat(drawColor + "|" + points.join(" "));
    points = null;
    drawRoom.strokes = strokes;
    updateDoc(ref, { strokes: strokes }).catch(console.error);
  }
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
}

// Ends the round once and adds the points
function finishRound(ref, won, left) {
  const r = drawRoom;
  if (r.result) return;
  const points = won ? Math.max(1, Math.ceil(left / 6)) : 0;
  const change = { result: won ? "won" : "lost", points: points };
  if (won) {
    const guesserKey = r.drawer === r.host ? "guestScore" : "hostScore";
    const drawerKey = r.drawer === r.host ? "hostScore" : "guestScore";
    change[guesserKey] = r[guesserKey] + points;
    change[drawerKey] = r[drawerKey] + 5;
  }
  r.result = change.result;
  updateDoc(ref, change).catch(console.error);
}

function secondsLeft() {
  const key = drawRoom.startAt;
  if (!drawSeen[key]) drawSeen[key] = Date.now();
  return Math.max(0, DRAW_SECONDS - Math.floor((Date.now() - drawSeen[key]) / 1000));
}

function isClose(a, b) {
  let row = Array.from({ length: b.length + 1 }, function(_, i) { return i; });
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length] <= 2;
}

function buildDraw(code) {
  clearInterval(drawClock);
  const r = drawRoom, ref = doc(db, "rooms", code), body = el("draw-body");
  const iDraw = r.drawer === me(), isHost = r.host === me();
  body.innerHTML = "";
  body.appendChild(mk("p", "status-text", "Code " + code + " · Round " + r.round + " of 5 · You " +
    (isHost ? r.hostScore : r.guestScore) + " : " + (isHost ? r.guestScore : r.hostScore) + " Your love"));
  if (!r.guest) { body.appendChild(mk("p", "", "Waiting for your love to join with the code " + code + ".")); return; }

  const top = mk("p", "draw-word", "");
  top.id = "draw-word";
  body.appendChild(top);
  const canvas = mk("canvas", "draw-canvas");
  canvas.id = "draw-canvas";
  canvas.width = canvas.height = 600;
  body.appendChild(canvas);

  if (r.result) {
    top.textContent = (r.result === "won" ? "Guessed! +" + r.points + " · " : "Time’s up · ") + r.word.toUpperCase();
    paint(canvas, r.strokes);
    const save = hangButton("Save this drawing to our album", "secondary-btn", function() { saveDrawing(canvas, r.word, save); });
    body.appendChild(save);
    // The next drawer starts the next round
    if (r.round < 5) {
      if (iDraw) body.appendChild(mk("p", "", "Waiting for your love to start the next round…"));
      else body.appendChild(hangButton("Next round: I draw", "primary-btn", function() {
        updateDoc(ref, roundFields(r.round + 1, me(), r.word)).catch(drawError);
      }));
    } else {
      body.appendChild(mk("h3", "", "Game over 💞"));
      body.appendChild(hangButton("Play again", "primary-btn", function() {
        updateDoc(ref, Object.assign({ hostScore: 0, guestScore: 0 }, roundFields(1, me(), r.word))).catch(drawError);
      }));
    }
    return;
  }

  if (iDraw) {
    enableDrawing(canvas, ref);
    const tools = mk("div", "draw-tools");
    DRAW_COLORS.concat("#ffffff").forEach(function(color) {
      const erase = color === "#ffffff";
      const b = hangButton(erase ? "Erase" : "", erase ? "secondary-btn" : "draw-dot", function() {
        drawColor = color;
        tools.querySelectorAll("button").forEach(function(x) { x.classList.toggle("picked", x === b); });
      });
      if (!erase) { b.style.background = color; b.setAttribute("aria-label", "Pen colour"); }
      b.classList.toggle("picked", color === drawColor);
      tools.appendChild(b);
    });
    tools.appendChild(hangButton("Undo", "secondary-btn", function() {
      updateDoc(ref, { strokes: drawRoom.strokes.slice(0, -1) }).catch(console.error);
    }));
    body.appendChild(tools);
    if (!r.startAt) body.appendChild(hangButton("Start the 60 seconds", "primary-btn", function() {
      updateDoc(ref, { startAt: Date.now() }).catch(drawError);
    }));
    body.appendChild(hangButton("Give me another word", "secondary-btn", function() {
      updateDoc(ref, { word: newWord(drawRoom.word), strokes: [], guesses: [] }).catch(drawError);
    }));
  } else {
    const input = mk("input", "draw-input");
    input.placeholder = "Your guess";
    input.maxLength = 30;
    function send() {
      const guess = input.value.trim().toLowerCase();
      if (!guess || !drawRoom.startAt || drawRoom.result) return;
      input.value = "";
      const right = guess === drawRoom.word;
      drawRoom.guesses = drawRoom.guesses.concat((right ? "yes" : isClose(guess, drawRoom.word) ? "close" : "no") + "|" + guess);
      updateDoc(ref, { guesses: drawRoom.guesses }).catch(console.error);
      if (right) finishRound(ref, true, secondsLeft());
    }
    input.addEventListener("keydown", function(e) { if (e.key === "Enter") send(); });
    body.appendChild(input);
    body.appendChild(hangButton("Send guess", "primary-btn", send));
  }
  const list = mk("div", "draw-guesses");
  list.id = "draw-guesses";
  body.appendChild(list);
  const time = mk("p", "status-text", "");
  time.id = "draw-time";
  body.appendChild(time);
  if (r.startAt) drawClock = setInterval(function() {
    updateDraw();
    // The guesser ends the round; the drawer is the backup if the guesser left
    const left = secondsLeft();
    if (left === 0 && (!iDraw || Date.now() - drawSeen[r.startAt] > (DRAW_SECONDS + 5) * 1000)) finishRound(ref, false, 0);
  }, 500);
}

function updateDraw() {
  const r = drawRoom, canvas = el("draw-canvas");
  if (!canvas || r.result) return;
  const iDraw = r.drawer === me();
  paint(canvas, r.strokes);
  const left = r.startAt ? secondsLeft() : DRAW_SECONDS;
  el("draw-word").textContent = iDraw ? "Draw: " + r.word.toUpperCase()
    : !r.startAt ? "Your love is getting ready…"
    : r.word.split("").map(function(l, i) { return l === " " ? "\u00a0\u00a0" : (i === 0 && left <= 20 ? l.toUpperCase() : "_"); }).join(" ");
  if (el("draw-time")) el("draw-time").textContent = "Time left: " + left + " s";
  const list = el("draw-guesses");
  if (list) {
    list.innerHTML = "";
    r.guesses.slice(-3).forEach(function(g) {
      const parts = g.split("|");
      list.appendChild(mk("p", "", parts[1] + " · " + parts[0]));
    });
  }
}

function saveDrawing(canvas, word, button) {
  button.disabled = true;
  button.textContent = "Saving…";
  canvas.toBlob(async function(blob) {
    try {
      const form = new FormData();
      form.append("file", blob, "drawing.png");
      form.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
      const res = await fetch("https://api.cloudinary.com/v1_1/" + CLOUDINARY_CLOUD_NAME + "/auto/upload", { method: "POST", body: form });
      const data = await res.json();
      if (!data.secure_url) throw new Error("Upload rejected");
      const now = new Date();
      const date = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
      await addDoc(collection(db, "memories"), { url: data.secure_url, type: "image", addedBy: me(),
        date: date, occasion: "Our drawings", caption: word, isHighlight: false });
      button.textContent = "Saved to our album ❤️";
      loadMemories().catch(console.error);
    } catch (err) {
      console.error(err);
      button.disabled = false;
      button.textContent = "Could not save. Try again";
    }
  }, "image/png");
}

// Long notes are shortened, with a See more button
function shorten(text) {
  const next = text.nextElementSibling;
  if (next && next.classList.contains("see-more")) next.remove();
  text.classList.remove("short");
  if (text.textContent.length <= 160 && text.textContent.split("\n").length <= 4) return;
  text.classList.add("short");
  const more = mk("button", "see-more", "See more");
  more.type = "button";
  more.addEventListener("click", function() {
    more.textContent = text.classList.toggle("short") ? "See more" : "See less";
  });
  text.after(more);
}
new MutationObserver(function() { shorten(el("love-letter-text")); })
  .observe(el("love-letter-text"), { childList: true });
new MutationObserver(function() {
  el("notes-list").querySelectorAll(".note-card > p").forEach(shorten);
}).observe(el("notes-list"), { childList: true });
shorten(el("love-letter-text"));

// ==========================================
// HEART RACE (live) and OUR SCOREBOARD. Uses the "rooms" collection.
// ==========================================
var raceUnsub = null;
var raceTick = null;
var raceSpawn = null;
var raceRoom = null;
var raceView = "";
var raceSeen = {}; // when this phone first saw each round
const RACE_GOAL = 20;
const RACE_NAMES = { catch: "Catch the hearts", hang: "Same-word Hangman" };

function stopRaceTimers() {
  clearInterval(raceTick);
  clearInterval(raceSpawn);
  raceTick = raceSpawn = null;
}

function raceError(err) {
  console.error(err);
  el("race-body").textContent = "Could not connect. Check your internet and try again.";
}

function lobbyFields() {
  return { state: "lobby", hv: "", gv: "", hp: 0, gp: 0, hg: "", gg: "", word: "", winner: "" };
}

async function raceHome() {
  stopRoom();
  raceView = "";
  const body = el("race-body");
  body.innerHTML = "";
  body.appendChild(hangButton("Start a new race", "primary-btn", async function() {
    const code = Math.random().toString(36).slice(2, 7).toUpperCase();
    try {
      await setDoc(doc(db, "rooms", code), Object.assign({ game: "race", host: me(), guest: "", players: [me()],
        round: 0, tally: {}, createdAt: Date.now() }, lobbyFields()));
      watchRace(code);
    } catch (err) { raceError(err); }
  }));
  const input = mk("input", "draw-input");
  input.placeholder = "Race code";
  input.maxLength = 8;
  body.appendChild(input);
  body.appendChild(hangButton("Join with a code", "secondary-btn", function() {
    const code = input.value.trim().toUpperCase();
    if (code) joinRace(code).catch(raceError);
  }));
  try {
    const snap = await getDocs(query(collection(db, "rooms"), where("players", "array-contains", me())));
    let last = null;
    snap.forEach(function(d) {
      const r = d.data();
      if (r.game === "race" && (!last || r.createdAt > last.at)) last = { code: d.id, at: r.createdAt };
    });
    if (last && !raceUnsub && !el("g-race").classList.contains("hidden"))
      body.appendChild(hangButton("Back to our race " + last.code, "secondary-btn", function() { watchRace(last.code); }));
  } catch (err) { console.error(err); }
}

async function joinRace(code) {
  const ref = doc(db, "rooms", code);
  const snap = await getDoc(ref);
  const r = snap.exists() ? snap.data() : null;
  if (!r || r.game !== "race" || (r.host !== me() && r.guest && r.guest !== me())) {
    el("race-body").appendChild(mk("p", "error-text", "That race was not found or is full 😢"));
    return;
  }
  if (r.host !== me() && !r.guest) await updateDoc(ref, { guest: me(), players: [r.host, me()] });
  watchRace(code);
}

function watchRace(code) {
  stopRoom();
  raceView = "";
  raceUnsub = onSnapshot(doc(db, "rooms", code), function(snap) {
    if (!snap.exists()) return;
    raceRoom = snap.data();
    const r = raceRoom;
    // The host starts the round once both picked the same game
    if (r.state === "lobby" && r.hv && r.hv === r.gv && r.host === me()) {
      const word = DRAW_WORDS[Math.floor(Math.random() * DRAW_WORDS.length)];
      updateDoc(doc(db, "rooms", code), Object.assign(lobbyFields(), { state: "play", mode: r.hv, round: r.round + 1,
        word: word.toUpperCase() })).catch(raceError);
      return;
    }
    const view = [r.state, r.round, r.winner, !!r.guest, r.hv, r.gv].join("|");
    if (view !== raceView) { raceView = view; buildRace(code); }
    updateCars();
  }, raceError);
}

function raceProgress(isHost) {
  const r = raceRoom;
  if (r.mode === "catch") return Math.min(1, (isHost ? r.hp : r.gp) / RACE_GOAL);
  const letters = Array.from(new Set(r.word.replace(/[^A-Z]/g, "").split("")));
  const guessed = isHost ? r.hg : r.gg;
  return letters.filter(function(l) { return guessed.indexOf(l) >= 0; }).length / (letters.length || 1);
}

function updateCars() {
  const r = raceRoom;
  [true, false].forEach(function(isHost) {
    const car = el(isHost === (r.host === me()) ? "car-me" : "car-love");
    if (car) car.style.left = "calc(" + (raceProgress(isHost) * 100) + "% - " + (raceProgress(isHost) * 34) + "px)";
  });
}

// Records the winner once, even if both finish at the same moment
function endRace(code, winner) {
  const ref = doc(db, "rooms", code);
  const round = raceRoom.round;
  runTransaction(db, async function(tx) {
    const r = (await tx.get(ref)).data();
    if (r.state !== "play" || r.round !== round) return;
    const tally = Object.assign({}, r.tally);
    if (winner !== "none") {
      const key = r.mode + "_" + winner;
      tally[key] = (tally[key] || 0) + 1;
    }
    tx.update(ref, { state: "done", winner: winner, tally: tally });
  }).catch(raceError);
}

function buildRace(code) {
  stopRaceTimers();
  const r = raceRoom, ref = doc(db, "rooms", code), body = el("race-body");
  const isHost = r.host === me(), mine = isHost ? "host" : "guest";
  body.innerHTML = "";
  body.appendChild(mk("p", "status-text", "Code " + code));
  if (!r.guest) { body.appendChild(mk("p", "", "Waiting for your love to join with the code " + code + ".")); return; }

  if (r.state === "lobby") {
    const myPick = isHost ? r.hv : r.gv, theirPick = isHost ? r.gv : r.hv;
    body.appendChild(mk("p", "", "Pick a game. It starts when you both choose the same one."));
    ["catch", "hang"].forEach(function(mode) {
      body.appendChild(hangButton(RACE_NAMES[mode] + (myPick === mode ? " ✓" : ""), myPick === mode ? "primary-btn" : "secondary-btn", function() {
        const change = {};
        change[isHost ? "hv" : "gv"] = mode;
        updateDoc(ref, change).catch(raceError);
      }));
    });
    if (theirPick) body.appendChild(mk("p", "status-text", "Your love picked " + RACE_NAMES[theirPick]));
    return;
  }

  const track = mk("div", "race-track");
  [["car-me", "🚗", "You"], ["car-love", "🚙", "Love"]].forEach(function(row) {
    const lane = mk("div", "race-lane");
    lane.appendChild(mk("small", "", row[2]));
    const road = mk("div", "race-road");
    const car = mk("span", "race-car", row[1]);
    car.id = row[0];
    road.appendChild(car);
    lane.appendChild(road);
    track.appendChild(lane);
  });
  body.appendChild(track);

  if (r.state === "done") {
    body.appendChild(mk("h3", "", r.winner === "none" ? "Nobody solved it 🤝" : r.winner === mine ? "You win! 🏆" : "Your love wins! 💕"));
    if (r.mode === "hang") body.appendChild(mk("p", "", "The word was " + r.word));
    body.appendChild(hangButton("Race again", "primary-btn", function() { updateDoc(ref, lobbyFields()).catch(raceError); }));
    body.appendChild(hangButton("🏆 Our scoreboard", "secondary-btn", showBoard));
    return;
  }

  const key = code + r.round;
  if (!raceSeen[key]) raceSeen[key] = Date.now();
  const note = mk("p", "status-text", "");
  const area = mk("div", "");
  body.appendChild(note);
  body.appendChild(area);
  body.appendChild(hangButton("Cancel this race", "secondary-btn", function() { updateDoc(ref, lobbyFields()).catch(raceError); }));
  let started = false;
  function go() {
    const wait = 3 - Math.floor((Date.now() - raceSeen[key]) / 1000);
    if (wait > 0) { note.textContent = "Get ready… " + wait; return; }
    if (started) return;
    started = true;
    clearInterval(raceTick);
    note.textContent = r.mode === "catch" ? "Catch 20 hearts first!" : "Solve the word first!";
    if (r.mode === "catch") raceCatch(code, area);
    else raceHang(code, area);
  }
  raceTick = setInterval(go, 200);
  go();
}

function raceCatch(code, area) {
  const ref = doc(db, "rooms", code), isHost = raceRoom.host === me();
  let score = isHost ? raceRoom.hp : raceRoom.gp;
  area.className = "heart-box";
  raceSpawn = setInterval(function() {
    spawnHeart(area, function(points) {
      if (score >= RACE_GOAL) return;
      score = Math.min(RACE_GOAL, score + points);
      const change = {};
      change[isHost ? "hp" : "gp"] = score;
      raceRoom[isHost ? "hp" : "gp"] = score;
      updateCars();
      updateDoc(ref, change).then(function() { if (score >= RACE_GOAL) endRace(code, isHost ? "host" : "guest"); }).catch(raceError);
    });
  }, 600);
}

function raceHang(code, area) {
  const ref = doc(db, "rooms", code), isHost = raceRoom.host === me(), field = isHost ? "hg" : "gg";
  function misses(guessed) { return guessed.split("").filter(function(l) { return l && raceRoom.word.indexOf(l) < 0; }).length; }
  function draw() {
    const guessed = raceRoom[field], word = raceRoom.word, out = misses(guessed) >= 6;
    area.innerHTML = "";
    area.appendChild(mk("p", "hang-lives", "❤️".repeat(Math.max(0, 6 - misses(guessed))) + "🤍".repeat(Math.min(6, misses(guessed)))));
    const row = mk("div", "hang-word");
    word.split(" ").forEach(function(part) {
      const group = mk("span", "hang-part");
      part.split("").forEach(function(l) { group.appendChild(mk("b", "", /[A-Z]/.test(l) ? (guessed.indexOf(l) >= 0 ? l : "") : l)); });
      row.appendChild(group);
    });
    area.appendChild(row);
    if (out) { area.appendChild(mk("p", "", "Out of hearts. Waiting for your love…")); return; }
    const keys = mk("div", "hang-keys");
    "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").forEach(function(l) {
      const b = hangButton(l, "secondary-btn", function() {
        raceRoom[field] = guessed + l;
        const change = {};
        change[field] = raceRoom[field];
        draw();
        updateCars();
        updateDoc(ref, change).then(function() {
          if (raceProgress(isHost) === 1) endRace(code, isHost ? "host" : "guest");
          else if (misses(raceRoom.hg) >= 6 && misses(raceRoom.gg) >= 6) endRace(code, "none");
        }).catch(raceError);
      });
      b.disabled = guessed.indexOf(l) >= 0;
      keys.appendChild(b);
    });
    area.appendChild(keys);
  }
  draw();
}

async function showBoard() {
  stopRoom();
  showGame("g-board");
  const body = el("board-body");
  body.textContent = "Loading…";
  try {
    const snap = await getDocs(query(collection(db, "rooms"), where("players", "array-contains", me())));
    const stats = { catch: [0, 0], hang: [0, 0], lap: [0, 0] };
    snap.forEach(function(d) {
      const r = d.data();
      if (r.game !== "race" && r.game !== "lap") return;
      const mine = r.host === me() ? "host" : "guest", theirs = mine === "host" ? "guest" : "host";
      Object.keys(stats).forEach(function(mode) {
        stats[mode][0] += (r.tally || {})[mode + "_" + mine] || 0;
        stats[mode][1] += (r.tally || {})[mode + "_" + theirs] || 0;
      });
    });
    const total = [stats.catch[0] + stats.hang[0] + stats.lap[0], stats.catch[1] + stats.hang[1] + stats.lap[1]];
    body.innerHTML = "";
    body.appendChild(mk("h3", "", total[0] === total[1] ? "It’s a tie " + total[0] + " : " + total[1] + " 🤝"
      : (total[0] > total[1] ? "You lead " : "Your love leads ") + Math.max(total[0], total[1]) + " : " + Math.min(total[0], total[1])));
    const table = mk("table", "board-table");
    function row(cells, tag) {
      const tr = mk("tr");
      cells.forEach(function(text) { tr.appendChild(mk(tag || "td", "", String(text))); });
      table.appendChild(tr);
    }
    row(["Game", "W", "L", "W/L", "Win %"], "th");
    [["catch", "Hearts"], ["hang", "Hangman"], ["lap", "Racing"], ["all", "Total"]].forEach(function(g) {
      const v = g[0] === "all" ? total : stats[g[0]], w = v[0], l = v[1];
      row([g[1], w, l, l ? (w / l).toFixed(2) : (w ? w.toFixed(2) : "–"), w + l ? Math.round(w / (w + l) * 100) + "%" : "–"]);
    });
    body.appendChild(table);
    body.appendChild(mk("p", "status-text", "This is your side. Your love sees theirs."));
  } catch (err) {
    console.error(err);
    body.textContent = "Could not load the scoreboard. Check your internet.";
  }
}
el("board-btn").addEventListener("click", showBoard);

// Apply today's theme right away, and again when the date changes
showTheme("");
setInterval(function() {
  const day = new Date().toDateString();
  if (day !== shownDay) {
    shownDay = day;
    showTheme(lastCustomTitle);
  }
}, 60000);

// ==========================================
// STARTUP: LOADING SCREEN, CATCH THE HEARTS, LIGHT AND DARK
// ==========================================
function byId(id) { return document.getElementById(id); }
let loadTimers = [];
let heartTimer = null;
let heartScore = 0;
let loadState = "idle"; // idle, loading, ready, failed, waiting

function heartBest() {
  try { return Number(localStorage.getItem("heartBest")) || 0; } catch (e) { return 0; }
}

function spawnHeart(area, onCatch) {
  const gold = Math.random() < 0.12;
  const heart = document.createElement("button");
  heart.type = "button";
  heart.className = "falling-heart";
  heart.textContent = gold ? "💛" : "❤️";
  heart.setAttribute("aria-label", "Catch heart");
  heart.style.left = Math.random() * 82 + "%";
  heart.addEventListener("pointerdown", function() {
    heart.remove();
    onCatch(gold ? 2 : 1);
  });
  heart.addEventListener("animationend", function() { heart.remove(); });
  area.appendChild(heart);
}

function saveHeartBest(score, labelId) {
  if (score <= heartBest()) return;
  byId(labelId).textContent = score;
  try { localStorage.setItem("heartBest", score); } catch (e) {}
}

function startHearts() {
  if (heartTimer) return;
  heartScore = 0;
  byId("heart-score").textContent = "0";
  byId("heart-best").textContent = heartBest();
  byId("heart-game").classList.remove("hidden");
  heartTimer = setInterval(function() {
    spawnHeart(byId("heart-area"), function(points) {
      heartScore += points;
      byId("heart-score").textContent = heartScore;
      saveHeartBest(heartScore, "heart-best");
    });
  }, 650);
}

let leaveTimer = null;

// Fade the loading screen away instead of cutting it off
function fadeOutLoader() {
  if (loadState === "leaving") return;
  // Stop the timers but leave the screen as it is, so nothing jumps while it fades
  loadState = "leaving";
  loadTimers.forEach(clearTimeout);
  loadTimers = [];
  clearInterval(heartTimer);
  clearInterval(progressTimer);
  heartTimer = null;
  const loader = byId("loader");
  loader.classList.remove("hidden");
  loader.classList.add("leaving");
  revealCover(); // the book cover fades in while the loading screen fades out
  clearTimeout(leaveTimer);
  leaveTimer = setTimeout(function() {
    closeLoader();
    revealCover(); // in case the data arrived after the fade
  }, 700);
}

function closeLoader() {
  clearTimeout(leaveTimer);
  byId("loader").classList.remove("leaving");
  loadState = "idle";
  loadTimers.forEach(clearTimeout);
  loadTimers = [];
  clearInterval(heartTimer);
  clearInterval(progressTimer);
  heartTimer = null;
  byId("heart-area").innerHTML = "";
  byId("heart-game").classList.add("hidden");
  byId("loader").classList.add("hidden");
}

const MIN_LOADING = 3000; // shortest time the loading screen stays, in milliseconds
let loadStart = 0;
let loadTarget = 0;
let progressTimer = null;

function drawProgress() {
  // The bar never runs ahead of the minimum time, so it fills gradually
  const value = Math.min(loadTarget, Math.round((Date.now() - loadStart) / MIN_LOADING * 100));
  byId("load-fill").style.width = value + "%";
  byId("load-percent").textContent = value + "%";
}

function setProgress(value) {
  loadTarget = value;
  drawProgress();
}

function showLoader() {
  closeLoader();
  loadState = "loading";
  loadStart = Date.now();
  progressTimer = setInterval(drawProgress, 100);
  setProgress(10);
  byId("loader-title").textContent = "Opening our memories";
  byId("load-label").textContent = "Loading photos";
  byId("loader-progress").classList.remove("hidden");
  byId("loader-open-btn").textContent = "Open the book now";
  byId("loader-open-btn").classList.add("hidden");
  byId("loader").classList.remove("hidden");
  // The game only appears when loading is really slow
  loadTimers.push(setTimeout(function() {
    startHearts();
    byId("loader-open-btn").classList.remove("hidden");
  }, 4000));
  loadTimers.push(setTimeout(loadingFailed, 25000));
}

function finishLoading() {
  if (loadState !== "loading" && loadState !== "failed") return;
  loadState = "ready";
  loadTimers.forEach(clearTimeout);
  loadTarget = 100;
  loadTimers = [setTimeout(function() {
    drawProgress();
    byId("load-label").textContent = "Your photos are ready";
    // Never cut off a game in progress
    if (heartScore > 0 && heartTimer) byId("loader-open-btn").classList.remove("hidden");
    else fadeOutLoader();
  }, Math.max(0, MIN_LOADING - (Date.now() - loadStart)) + 300)];
}

function loadingFailed() {
  if (loadState !== "loading") return;
  loadState = "failed";
  byId("loader-title").textContent = "Your book is still closed";
  byId("load-label").textContent = "Check your internet";
  startHearts();
  byId("loader-open-btn").textContent = "Try again";
  byId("loader-open-btn").classList.remove("hidden");
}

byId("loader-open-btn").addEventListener("click", function() {
  if (loadState === "failed") location.reload();
  else fadeOutLoader();
});

byId("wait-game-btn").addEventListener("click", function() {
  closeLoader();
  loadState = "waiting";
  byId("loader-title").textContent = "Play while you wait";
  byId("loader-progress").classList.add("hidden");
  byId("loader-open-btn").textContent = "Back to login";
  byId("loader-open-btn").classList.remove("hidden");
  byId("loader").classList.remove("hidden");
  startHearts();
});

byId("show-password").addEventListener("change", function() {
  passwordInput.type = this.checked ? "text" : "password";
});

function showOnlineState() {
  byId("offline-note").classList.toggle("hidden", navigator.onLine);
}
window.addEventListener("online", showOnlineState);
window.addEventListener("offline", showOnlineState);
showOnlineState();

function setMode(mode) {
  document.documentElement.setAttribute("data-mode", mode);
  byId("mode-btn").textContent = mode === "light" ? "🌙 Dark" : "☀️ Light";
  try { localStorage.setItem("mode", mode); } catch (e) {}
}
setMode(document.documentElement.getAttribute("data-mode") || "dark");
byId("mode-btn").addEventListener("click", function() {
  setMode(document.documentElement.getAttribute("data-mode") === "light" ? "dark" : "light");
});

// Lets xmas.js show the letter saved in settings
window.omXmasLetter = function() { return christmasLetter; };

// What Love Lap Racing (lovelap.js) needs from the app
window.omRace = {
  db: db, doc: doc, setDoc: setDoc, getDoc: getDoc, updateDoc: updateDoc, onSnapshot: onSnapshot,
  getDocs: getDocs, query: query, collection: collection, where: where, me: me, deleteDoc: deleteDoc,
  photos: function() {
    return allMemories.filter(function(m) { return m.type !== "video" && m.url; }).map(function(m) { return m.url; });
  },
  spin: function() {
    document.querySelector('[data-tab="us-tab"]').click();
    spinBtn.scrollIntoView({ block: "center" });
    spinBtn.click();
  }
};
