import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore, collection, addDoc, getDocs, deleteDoc, doc, setDoc, getDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// ==========================================
// 1. YOUR CONFIG & PASSCODES (EDIT HERE)
// ==========================================
const SITE_PASSCODE = "1428";   // Secret passcode for your girlfriend
const ADMIN_PIN = "July";       // Your private Admin PIN to upload & edit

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

let allMemories = [];
let highlightMemories = [];
let currentSlideIndex = 0;
let slideInterval = null;

// ==========================================
// 2. PASSCODE LOCK SCREEN
// ==========================================
const lockScreen = document.getElementById("lock-screen");
const mainApp = document.getElementById("main-app");
const passcodeInput = document.getElementById("passcode-input");
const lockError = document.getElementById("lock-error");

document.getElementById("unlock-btn").addEventListener("click", checkPasscode);
passcodeInput.addEventListener("keypress", function(e) {
  if (e.key === "Enter") checkPasscode();
});

function checkPasscode() {
  if (passcodeInput.value.trim() === SITE_PASSCODE) {
    lockScreen.classList.add("hidden");
    mainApp.classList.remove("hidden");
    initApp();
  } else {
    lockError.textContent = "Wrong passcode! Try again ❤️";
  }
}

// ==========================================
// 3. LOAD SETTINGS & MEMORIES
// ==========================================
async function initApp() {
  await loadSiteSettings();
  await loadMemories();
  await loadSongs();
  startParticles();
}

async function loadSiteSettings() {
  try {
    const snap = await getDoc(doc(db, "settings", "main"));
    if (snap.exists()) {
      const data = snap.data();
      applyTheme(data.theme || "christmas");
      document.getElementById("site-title").textContent = data.title || "Merry Christmas, My Love";
      document.getElementById("love-letter-text").textContent = data.letter || "Every moment with you is my favorite gift. ❤️";
      document.getElementById("theme-select").value = data.theme || "christmas";
      document.getElementById("edit-title-input").value = data.title || "";
      document.getElementById("edit-letter-input").value = data.letter || "";
    } else {
      document.getElementById("love-letter-text").textContent = "Every moment with you is my favorite gift. Click ⚙️ to customize this letter!";
    }
  } catch (err) {
    console.error("Error loading settings:", err);
  }
}

function applyTheme(theme) {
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
    return new Date(a.date) - new Date(b.date);
  });

  populateOccasionFilter();
  renderAlbum("ALL");
  setupSlideshow();
  setupMemoryGame();
  renderAdminMediaList();
}

function populateOccasionFilter() {
  const filter = document.getElementById("occasion-filter");
  const occasions = [...new Set(allMemories.map(function(m) { return m.occasion; }).filter(Boolean))];
  filter.innerHTML = '<option value="ALL">All Memories (' + allMemories.length + ')</option>';
  occasions.forEach(function(occ) {
    filter.innerHTML += '<option value="' + occ + '">' + occ + '</option>';
  });
}

let currentBookPage = 1;
let isBookMode = true;
const PHOTOS_PER_PAGE = 4;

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

function triggerPageFlip(directionClass) {
  const grid = document.getElementById("album-grid");
  grid.classList.remove("page-turn-next", "page-turn-prev");
  void grid.offsetWidth; // Restart animation cleanly
  grid.classList.add(directionClass);
}

document.getElementById("prev-page-btn").addEventListener("click", function() {
  if (currentBookPage > 1) {
    currentBookPage--;
    renderAlbum(document.getElementById("occasion-filter").value);
    triggerPageFlip("page-turn-prev");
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
    renderAlbum(filterOccasion);
    triggerPageFlip("page-turn-next");
  }
});


function renderAlbum(filterOccasion) {
  const grid = document.getElementById("album-grid");
  const filtered = filterOccasion === "ALL"
    ? allMemories
    : allMemories.filter(function(m) { return m.occasion === filterOccasion; });

  if (filtered.length === 0) {
    grid.innerHTML = '<p class="empty-msg">No memories here yet. Click ⚙️ at the top right to upload your photos!</p>';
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
      ? '<video src="' + item.url + '" muted playsinline></video>'
      : '<img src="' + item.url + '" alt="Memory" loading="lazy" />';

    card.innerHTML = mediaTag +
      '<div class="memory-info">' +
        '<div class="memory-meta">' +
          '<span>📅 ' + item.date + '</span>' +
          '<span>' + (item.occasion || "") + '</span>' +
        '</div>' +
        '<p class="memory-caption">' + (item.caption || "") + '</p>' +
      '</div>';
    card.addEventListener("click", function() { openLightbox(item); });
    grid.appendChild(card);
  });
}
// ==========================================
// 4. LIGHTBOX & SLIDESHOW
// ==========================================
function openLightbox(item) {
  const lb = document.getElementById("lightbox");
  const container = document.getElementById("lightbox-media");
  container.innerHTML = item.type === "video"
    ? '<video src="' + item.url + '" controls autoplay></video>'
    : '<img src="' + item.url + '" alt="Memory" />';
  document.getElementById("lightbox-caption").textContent = item.date + " — " + (item.caption || "");
  lb.classList.remove("hidden");
}

document.getElementById("close-lightbox").addEventListener("click", function() {
  document.getElementById("lightbox").classList.add("hidden");
  document.getElementById("lightbox-media").innerHTML = "";
});

function setupSlideshow() {
  highlightMemories = allMemories.filter(function(m) { return m.isHighlight; });
  currentSlideIndex = 0;
  renderSlide();
  clearInterval(slideInterval);
  if (highlightMemories.length > 1) {
    slideInterval = setInterval(function() { changeSlide(1); }, 5000);
  }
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
    ? '<video src="' + item.url + '" controls autoplay muted></video>'
    : '<img src="' + item.url + '" alt="Highlight" />';
  cap.textContent = item.date + " • " + (item.caption || "Best Moment");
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

function setupMemoryGame() {
  const board = document.getElementById("memory-board");
  const winMsg = document.getElementById("game-win-msg");
  winMsg.classList.add("hidden");
  moves = 0;
  matchedPairs = 0;
  flippedCards = [];
  document.getElementById("move-count").textContent = "0";

  const photos = allMemories.filter(function(m) { return m.type !== "video"; });
  if (photos.length < 2) {
    board.innerHTML = '<p class="empty-msg">Upload at least 2 photos to unlock the Memory Matching Game!</p>';
    return;
  }

  const chosen = photos.slice(0, 6);
  const deck = chosen.concat(chosen).sort(function() { return Math.random() - 0.5; });

  board.innerHTML = "";
  deck.forEach(function(photo) {
    const card = document.createElement("div");
    card.className = "game-card";
    card.dataset.id = photo.id;
    card.innerHTML = '<div class="card-front">🎁</div><div class="card-back"><img src="' + photo.url + '" alt="Card" /></div>';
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
      setTimeout(function() {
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
    document.getElementById("current-song-title").textContent = "Add a song in Admin ⚙️";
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
  audioEl.play();
  playPauseBtn.textContent = "⏸️";
});

playPauseBtn.addEventListener("click", function() {
  if (!audioEl.src) return;
  if (audioEl.paused) {
    audioEl.play();
    playPauseBtn.textContent = "⏸️";
  } else {
    audioEl.pause();
    playPauseBtn.textContent = "▶️";
  }
});

// ==========================================
// 7. ADMIN PANEL & PARTICLES
// ==========================================
document.getElementById("admin-toggle-btn").addEventListener("click", function() {
  document.getElementById("pin-modal").classList.remove("hidden");
});
document.getElementById("close-pin-btn").addEventListener("click", function() {
  document.getElementById("pin-modal").classList.add("hidden");
});
document.getElementById("verify-pin-btn").addEventListener("click", function() {
  if (document.getElementById("admin-pin-input").value === ADMIN_PIN) {
    document.getElementById("pin-modal").classList.add("hidden");
    document.getElementById("admin-pin-input").value = "";
    document.getElementById("admin-panel").classList.remove("hidden");
  } else {
    document.getElementById("pin-error").textContent = "Incorrect Admin PIN.";
  }
});
document.getElementById("close-admin-btn").addEventListener("click", function() {
  document.getElementById("admin-panel").classList.add("hidden");
});

document.getElementById("save-settings-btn").addEventListener("click", async function() {
  const theme = document.getElementById("theme-select").value;
  const title = document.getElementById("edit-title-input").value.trim() || "Merry Christmas, My Love";
  const letter = document.getElementById("edit-letter-input").value.trim();

  await setDoc(doc(db, "settings", "main"), { theme: theme, title: title, letter: letter });
  applyTheme(theme);
  document.getElementById("site-title").textContent = title;
  document.getElementById("love-letter-text").textContent = letter;
  alert("Theme and Love Letter updated!");
});

document.getElementById("upload-media-btn").addEventListener("click", async function() {
  const fileInput = document.getElementById("media-file-input");
  const dateVal = document.getElementById("media-date-input").value;
  const occasion = document.getElementById("media-occasion-input").value.trim();
  const caption = document.getElementById("media-caption-input").value.trim();
  const isHighlight = document.getElementById("media-highlight-input").checked;
  const statusEl = document.getElementById("upload-status");

  const files = Array.from(fileInput.files);
  if (files.length === 0 || !dateVal) {
    statusEl.textContent = "Please select at least one photo/video and a date!";
    return;
  }

  let uploadedCount = 0;
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    statusEl.textContent = "Uploading " + (i + 1) + " of " + files.length + "... please wait ⏳";
    const isVideo = file.type.startsWith("video/");
    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

    try {
      const uploadUrl = "https://api.cloudinary.com/v1_1" + CLOUDINARY_CLOUD_NAME + "/auto/upload";
      const res = await fetch(uploadUrl, { method: "POST", body: formData });
      const data = await res.json();

      if (data.secure_url) {
        await addDoc(collection(db, "memories"), {
          url: data.secure_url,
          type: isVideo ? "video" : "image",
          date: dateVal,
          occasion: occasion || "Special Moment",
          caption: caption,
          isHighlight: isHighlight
        });
        uploadedCount++;
      }
    } catch (err) {
      console.error("Failed on file:", file.name, err);
    }
  }

  statusEl.textContent = "Done! Uploaded " + uploadedCount + " of " + files.length + " memories! ❤️";
  fileInput.value = "";
  document.getElementById("media-caption-input").value = "";
  await loadMemories();
});
document.getElementById("upload-song-btn").addEventListener("click", async function() {
  const title = document.getElementById("song-title-input").value.trim();
  const file = document.getElementById("song-file-input").files[0];
  const statusEl = document.getElementById("song-status");

  if (!title || !file) {
    statusEl.textContent = "Enter a song title and choose an audio file!";
    return;
  }

  statusEl.textContent = "Uploading song... 🎵";
  const formData = new FormData();

  formData.append("file", file);
  formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

  try {
    const uploadUrl = "https://api.cloudinary.com/v1_1/" + CLOUDINARY_CLOUD_NAME + "/video/upload";
    const res = await fetch(uploadUrl, { method: "POST", body: formData });
    const data = await res.json();

    await addDoc(collection(db, "songs"), { title: title, url: data.secure_url });
    statusEl.textContent = "Song added to playlist! 🎶";
    document.getElementById("song-title-input").value = "";
    await loadSongs();
  } catch (err) {
    statusEl.textContent = "Song upload failed.";
    console.error(err);
  }
});

function renderAdminMediaList() {
  const list = document.getElementById("admin-media-list");
  list.innerHTML = "";
  allMemories.forEach(function(item) {
    const row = document.createElement("div");
    row.className = "admin-list-item";
    row.innerHTML = "<span>" + item.date + " - " + (item.caption || item.occasion || "Memory") + "</span>";
    const delBtn = document.createElement("button");
    delBtn.className = "delete-btn";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", async function() {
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
    romantic: ["✨", "💫", "🤍"]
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
const ANNIVERSARY_DATE = "2025-12-25"; // Change to your anniversary date (YYYY-MM-DD)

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
document.querySelectorAll(".envelope-btn").forEach(function(btn) {
  btn.addEventListener("click", function() {
    const box = document.getElementById("envelope-display");
    box.textContent = btn.dataset.msg;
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

const spinBtn = document.getElementById("spin-wheel-btn");
if (spinBtn) {
  spinBtn.addEventListener("click", function() {
    const wheel = document.getElementById("date-wheel");
    const resultText = document.getElementById("wheel-result");
    const label = document.getElementById("wheel-label");

    const extraSpin = 1440 + Math.floor(Math.random() * 360);
    currentRotation += extraSpin;
    wheel.style.transform = "rotate(" + currentRotation + "deg)";
    label.style.transform = "rotate(-" + currentRotation + "deg)";
    resultText.textContent = "Spinning... 🎲";

    setTimeout(function() {
      const pick = dateIdeas[Math.floor(Math.random() * dateIdeas.length)];
      resultText.textContent = "We are doing: " + pick + "!";
    }, 3000);
  });
}
