import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore, collection, addDoc, getDocs, deleteDoc, doc, setDoc, getDoc, updateDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {
  getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut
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

let ANNIVERSARY_DATE = "2025-12-25"; // Default only; change it in the admin panel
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
onAuthStateChanged(auth, function(user) {
  if (!user || lockScreen.classList.contains("hidden")) return;
  isAdmin = user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
  document.getElementById("admin-toggle-btn").hidden = !isAdmin;
  passwordInput.value = "";
  lockScreen.classList.add("hidden");
  mainApp.classList.remove("hidden");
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
  startParticles();
  try {
    await Promise.all([loadMemories(), loadSongs()]);
    loadNotes();
  } catch (err) {
    console.error("Error loading content:", err);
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
  birthday: "Happy Birthday!", romantic: "Our Memories"
};

// Picks the theme from today's date
function autoTheme() {
  const month = new Date().getMonth() + 1;
  if (month === 7) return "mybirthday"; // July 4
  if (HER_BIRTHDAY && month === Number(HER_BIRTHDAY.split("-")[1])) return "herbirthday";
  return { 1: "newyear", 2: "valentine", 10: "halloween", 12: "christmas" }[month] || "romantic";
}

// An empty title means "use the greeting that matches the theme"
function showTheme(customTitle) {
  const theme = themeChoice === "auto" ? autoTheme() : themeChoice;
  const isGreeting = !customTitle || Object.values(GREETINGS).includes(customTitle) || customTitle === "Merry Christmas, My Love";
  applyTheme(theme);
  document.getElementById("site-title").textContent = isGreeting ? GREETINGS[theme] : customTitle;
  document.getElementById("edit-title-input").value = isGreeting ? "" : customTitle;
}

const STICKERS = {
  christmas: "🎅 🎄 🎁 ⛄ 🦌", valentine: "💘 🌹 🍫 🧸 💌", mybirthday: "🎂 💙 🎮 🎈 👑",
  herbirthday: "🎀 🩷 🎂 🌸 👸", halloween: "🎃 👻 🍬 🦇 🕸️", newyear: "🎆 🥂 🎉 🕛 ✨",
  birthday: "🎂 🎈 🎁 🎉 🥳", romantic: "🌹 💞 🧸 🌙 💌"
};

function placeStickers(theme) {
  const strip = document.getElementById("sticker-strip");
  strip.innerHTML = "";
  (STICKERS[theme] || STICKERS.romantic).split(" ").forEach(function(icon) {
    const s = document.createElement("span");
    s.textContent = icon;
    s.addEventListener("click", function() {
      s.classList.remove("pop");
      void s.offsetWidth;
      s.classList.add("pop");
    });
    strip.appendChild(s);
  });
}

function applyTheme(theme) {
  placeStickers(theme);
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
  renderAdminMediaList();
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
let PHOTOS_PER_PAGE = wideScreen.matches ? 4 : 2; // computer: 4, phone: 2
wideScreen.addEventListener("change", function() {
  PHOTOS_PER_PAGE = wideScreen.matches ? 4 : 2;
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
  if (!isBookMode || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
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
  sheet.addEventListener("animationend", function() { held.remove(); sheet.remove(); });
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
    grid.innerHTML = '<p class="empty-msg">No memories here yet.</p>';
    document.getElementById("page-indicator").textContent = "Page 0 of 0";
    return;
  }

  let itemsToShow = filtered;
  if (isBookMode) {
    const totalPages = Math.ceil(filtered.length / PHOTOS_PER_PAGE);
    if (currentBookPage > totalPages) currentBookPage = totalPages;
    const startIdx = (currentBookPage - 1) * PHOTOS_PER_PAGE;
    itemsToShow = filtered.slice(startIdx, startIdx + PHOTOS_PER_PAGE);
    document.getElementById("page-indicator").textContent = "Page " + currentBookPage + " of " + totalPages;
  }

  grid.innerHTML = "";
  itemsToShow.forEach(function(item) {
    const card = document.createElement("div");
    card.className = "memory-card";
    const mediaTag = item.type === "video"
      ? '<video src="' + esc(item.url) + '" muted playsinline></video>'
      : '<img src="' + esc(item.url) + '" alt="Memory" loading="lazy" />';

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
  const lb = document.getElementById("lightbox");
  const container = document.getElementById("lightbox-media");
  container.innerHTML = item.type === "video"
    ? '<video src="' + esc(item.url) + '" controls autoplay></video>'
    : '<img src="' + esc(item.url) + '" alt="Memory" />';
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
    : '<img src="' + esc(item.url) + '" alt="Highlight" />';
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
  if (photos.length < 2) {
    board.innerHTML = '<p class="empty-msg">Upload at least 2 photos to unlock the Memory Matching Game!</p>';
    return;
  }

  const chosen = shuffle(photos).slice(0, 6); // different photos each game
  const deck = shuffle(chosen.concat(chosen));

  board.innerHTML = "";
  deck.forEach(function(photo) {
    const card = document.createElement("div");
    card.className = "game-card";
    card.dataset.id = photo.id;
    card.innerHTML = '<div class="card-front">🎁</div><div class="card-back"><img src="' + esc(photo.url) + '" alt="Card" /></div>';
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
}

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
  if (isAdmin) document.getElementById("admin-panel").classList.remove("hidden");
});
document.getElementById("close-admin-btn").addEventListener("click", function() {
  document.getElementById("admin-panel").classList.add("hidden");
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
    formData.append("file", files[i]);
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
    newyear: ["🎆", "✨", "🎉"]
  };
  const icons = symbols[theme] || symbols.christmas;

  for (let i = 0; i < 22; i++) {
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
const slice = 360 / dateIdeas.length;

wheel.style.background = "conic-gradient(" + dateIdeas.map(function(_, i) {
  return WHEEL_COLORS[i % WHEEL_COLORS.length] + " " + i * slice + "deg " + (i + 1) * slice + "deg";
}).join(",") + ")";
dateIdeas.forEach(function(idea, i) {
  const label = document.createElement("span");
  label.textContent = idea.split(" ")[0]; // the emoji
  label.style.transform = "rotate(" + (i + 0.5) * slice + "deg) translateY(-80px)";
  wheel.appendChild(label);
});

spinBtn.addEventListener("click", function() {
  const resultText = document.getElementById("wheel-result");
  const index = Math.floor(Math.random() * dateIdeas.length);
  const target = 360 - (index + 0.5) * slice; // puts that slice under the pointer
  currentRotation += 1440 + ((target - currentRotation) % 360 + 360) % 360;
  wheel.style.transform = "rotate(" + currentRotation + "deg)";
  resultText.textContent = "Spinning... 🎲";
  spinBtn.disabled = true;
  setTimeout(function() {
    resultText.textContent = "We are doing: " + dateIdeas[index] + "!";
    spinBtn.disabled = false;
  }, 3000);
});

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
  document.getElementById("countdown-text").textContent = days === 0
    ? "🎉 Happy Anniversary, my love!"
    : "💞 " + days + (days === 1 ? " day" : " days") + " until our anniversary";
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
  if (document.getElementById("lightbox").classList.contains("hidden")) return;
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
