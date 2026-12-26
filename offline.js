// Closed book when offline, saved photos, and the update bar.
(function() {
  const startedOffline = { value: false };
  // Inside the app the files are stored on the phone (https://localhost), so "online" must be checked against the real website
  const LIVE_SITE = "https://kenrotapia.github.io/Our-Memories/";
  const bundled = location.hostname === "localhost" && !!window.Capacitor;
  let shown = false, opening = false, fails = 0, score = 0, hearts = null;

  const css = document.createElement("style");
  css.textContent = `
#om-book{position:fixed;inset:0;z-index:500;overflow-y:auto;text-align:center;padding:16px 18px 44px;color:#3b2a25;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:radial-gradient(circle at 18% 8%,#fff 0,rgba(255,255,255,0) 38%),linear-gradient(160deg,#fff2e6,#ffdbe2);animation:om-in .5s ease both}
#om-book *{box-sizing:border-box}
#om-book>*{position:relative;z-index:1}
#om-book>.om-bg{position:fixed;inset:0;z-index:0;pointer-events:none;overflow:hidden}
.om-bg span{position:absolute;bottom:-30px;opacity:0;animation:om-float 9s ease-in infinite}
.om-top{display:flex;justify-content:space-between;align-items:center;max-width:380px;margin:0 auto}
.om-brand{font:400 30px "Great Vibes","Dancing Script",cursive;color:#8f1d24}
.om-chip{background:#fff;color:#8f1d24;border:1px solid #f0d5c4;border-radius:20px;padding:6px 13px;font-size:12px;font-weight:700}
.om-chip.on{background:#ffe08a;color:#5c3b00;border-color:#f3c64d}
.om-art{margin:22px auto 4px;width:170px;height:190px;animation:om-bob 3.2s ease-in-out infinite}
.om-art svg{width:100%;height:100%;overflow:visible}
.om-z{animation:om-z 2.6s ease-in-out infinite;opacity:0}
.om-z.z2{animation-delay:.9s}
#om-title{margin:6px 0 4px;font:400 38px/1.1 "Great Vibes","Dancing Script",cursive;color:#8f1d24}
#om-sub{margin:0 auto;max-width:280px;font-size:14px;line-height:1.55;color:#6b544c}
.om-pulse{display:inline-flex;align-items:center;gap:8px;margin-top:12px;font-size:12px;font-weight:700;color:#8a6a62}
.om-pulse i{width:9px;height:9px;border-radius:50%;background:#e63946;animation:om-pulse 1.4s ease-in-out infinite}
.om-prog{width:210px;height:10px;border-radius:6px;background:#f6d3c4;margin:14px auto 0;overflow:hidden;display:none}
.om-prog i{display:block;height:100%;width:0;border-radius:6px;background:linear-gradient(90deg,#ffb3c1,#e63946)}
#om-book.opening .om-prog{display:block}
#om-book.opening .om-prog i{animation:om-fill 1.4s ease-out forwards}
#om-book.opening .om-pulse{display:none}
.om-card{max-width:380px;margin:20px auto 0;background:#fff9f3;border:1px solid #f0d5c4;border-radius:26px;padding:14px;box-shadow:0 12px 30px rgba(143,29,36,.13)}
.om-row{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:13px;margin:2px 2px 10px}
.om-row b{color:#8f1d24;font-size:14px}
.om-badge{background:#ffe9ef;color:#8f1d24;border-radius:14px;padding:4px 10px;font-weight:700}
#om-hearts{position:relative;height:190px;overflow:hidden;background:linear-gradient(#ffeef2,#ffd3de);border-radius:20px;touch-action:none;margin:0 0 10px}
.om-hint{position:absolute;inset:0;display:grid;place-items:center;font-size:13px;font-weight:700;color:#c0627a;pointer-events:none}
.om-heart{position:absolute;top:-44px;width:44px;height:44px;padding:0;border:0;background:none;font-size:28px;cursor:pointer;animation:om-fall 3s linear forwards}
.om-btn{display:block;width:100%;max-width:380px;margin:14px auto 0;padding:14px;border:0;border-radius:18px;background:#c1121f;color:#fff;font:700 15px system-ui,sans-serif;box-shadow:0 5px 0 #8f1d24;transition:transform .15s}
.om-btn:active{transform:translateY(3px);box-shadow:0 2px 0 #8f1d24}
.om-btn.soft{background:#fff;color:#8f1d24;border:2px solid #f0b8c0;box-shadow:0 4px 0 #f0d5c4}
.om-btn.gold{background:#ffe08a;color:#5c3b00;box-shadow:0 5px 0 #d8a928;margin:0 auto 14px}
#om-grid{display:flex;flex-wrap:wrap;gap:14px 10px;justify-content:center;max-width:380px;margin:16px auto 0;font-size:13px;color:#6b544c}
#om-grid img{width:44%;border-radius:4px;border:6px solid #fff;box-shadow:0 6px 14px rgba(0,0,0,.18);transform:rotate(-2deg)}
#om-grid img:nth-child(even){transform:rotate(2.2deg)}
.om-foot{margin:18px auto 0;font-size:12px;color:#8a6a62}
#om-bar{position:fixed;left:12px;right:12px;bottom:90px;z-index:600;padding:14px;border:0;border-radius:20px;background:#8f1d24;color:#fff;font:700 14px system-ui,sans-serif;box-shadow:0 10px 24px rgba(0,0,0,.3)}
@keyframes om-in{from{opacity:0}}
@keyframes om-bob{50%{transform:translateY(-9px) rotate(-1.5deg)}}
@keyframes om-z{0%{opacity:0;transform:translate(0,6px) scale(.8)}40%{opacity:1}100%{opacity:0;transform:translate(8px,-18px) scale(1.15)}}
@keyframes om-pulse{50%{transform:scale(1.5);opacity:.45}}
@keyframes om-fill{to{width:100%}}
@keyframes om-fall{to{top:100%}}
@keyframes om-float{0%{opacity:0;transform:translateY(0) scale(.8)}15%{opacity:.7}100%{opacity:0;transform:translateY(-105vh) scale(1.2)}}
@media (prefers-reduced-motion:reduce){.om-art,.om-z,.om-bg span,.om-pulse i{animation:none!important}.om-bg{display:none}}
`;
  document.head.appendChild(css);

  function node(tag, text, id) {
    const n = document.createElement(tag);
    if (text) n.textContent = text;
    if (id) n.id = id;
    return n;
  }

  // ---------- Is there internet? (navigator.onLine alone is not reliable inside apps) ----------
  async function ping() {
    if (!bundled && !navigator.onLine) return null;
    const stop = new AbortController();
    const timer = setTimeout(function() { stop.abort(); }, 12000);
    try {
      if (bundled) {
        // An answer from any one of these means there is internet
        await Promise.any([LIVE_SITE + "manifest.webmanifest", "https://www.gstatic.com/generate_204", "https://res.cloudinary.com/"]
          .map(function(u) { return fetch(u + "?ping=" + Date.now(), { cache: "no-store", mode: "no-cors", signal: stop.signal }); }));
        return "";
      }
      const res = await fetch("index.html?ping=" + Date.now(), { cache: "no-store", signal: stop.signal });
      return res.ok ? await res.text() : null;
    } catch (e) { return null; }
    finally { clearTimeout(timer); }
  }

  // ---------- The closed book ----------
  function stopHearts() { clearInterval(hearts); hearts = null; }

  function closeBook() {
    stopHearts();
    const book = document.getElementById("om-book");
    if (book) book.remove();
    shown = false;
    opening = false;
  }

  function bestScore() {
    try { return Number(localStorage.getItem("heartBest")) || 0; } catch (e) { return 0; }
  }

  // Cute sleepy book with a gold heart, rosy cheeks and a ribbon
  const BOOK_ART = '<svg viewBox="0 0 170 190" role="img" aria-label="A sleepy closed red book with a gold heart">' +
    '<ellipse cx="86" cy="180" rx="54" ry="7" fill="rgba(143,29,36,.16)"/>' +
    '<rect x="26" y="16" width="124" height="152" rx="14" fill="#8f1d24"/>' +
    '<rect x="33" y="22" width="117" height="146" rx="12" fill="#fff6e3"/>' +
    '<rect x="18" y="8" width="124" height="154" rx="14" fill="#e63946"/>' +
    '<rect x="18" y="8" width="17" height="154" rx="10" fill="#c1121f"/>' +
    '<rect x="46" y="22" width="84" height="126" rx="12" fill="none" stroke="#ffe08a" stroke-width="2.5" stroke-dasharray="1 6" stroke-linecap="round"/>' +
    '<path d="M104 160 L104 186 L114 178 L124 186 L124 160Z" fill="#ff8fa3"/>' +
    '<g transform="translate(70,32) scale(1.5)"><path d="M12 21C5 15 1 11 1 6.5C1 3 3.5 1 6.5 1C9 1 11 2.5 12 4.5C13 2.5 15 1 17.5 1C20.5 1 23 3 23 6.5C23 11 19 15 12 21Z" fill="#ffd166"/></g>' +
    '<path d="M62 100q7 7 14 0" fill="none" stroke="#fff6e3" stroke-width="3.5" stroke-linecap="round"/>' +
    '<path d="M94 100q7 7 14 0" fill="none" stroke="#fff6e3" stroke-width="3.5" stroke-linecap="round"/>' +
    '<ellipse cx="58" cy="114" rx="7" ry="5" fill="#ff9aa8" opacity=".85"/>' +
    '<ellipse cx="112" cy="114" rx="7" ry="5" fill="#ff9aa8" opacity=".85"/>' +
    '<path d="M80 112q5 6 10 0" fill="none" stroke="#fff6e3" stroke-width="3" stroke-linecap="round"/>' +
    '<text class="om-z" x="150" y="32" font-size="20" font-weight="800" fill="#c0627a">z</text>' +
    '<text class="om-z z2" x="160" y="14" font-size="15" font-weight="800" fill="#c0627a">z</text>' +
    '</svg>';

  function skipped() { try { return sessionStorage.getItem("omSkip") === "1"; } catch (e) { return false; } }

  // So nobody is ever stuck behind the closed book
  function addEscape() {
    const book = document.getElementById("om-book");
    if (!book || document.getElementById("om-skip")) return;
    const b = node("button", "Open the book anyway", "om-skip");
    b.className = "om-btn";
    b.addEventListener("click", function() {
      try { sessionStorage.setItem("omSkip", "1"); } catch (e) {}
      openBook();
    });
    book.insertBefore(b, book.querySelector(".om-art"));
  }

  function showBook() {
    if (skipped()) return;
    setTimeout(addEscape, 0);
    if (shown) return;
    shown = true;
    opening = false;
    score = 0;
    const book = node("div", "", "om-book");

    // floating hearts in the background
    const bg = node("div"); bg.className = "om-bg";
    ["🤍", "💗", "✨", "💞", "🤍", "💗", "✨"].forEach(function(ch, i) {
      const sp = node("span", ch);
      sp.style.left = (6 + i * 14) + "%";
      sp.style.fontSize = (16 + (i % 3) * 6) + "px";
      sp.style.animationDelay = (i * 1.3) + "s";
      sp.style.animationDuration = (8 + (i % 3) * 2) + "s";
      bg.appendChild(sp);
    });

    const top = node("div"); top.className = "om-top";
    const brand = node("span", "Our Memories"); brand.className = "om-brand";
    const chip = node("span", "Offline", "om-chip"); chip.className = "om-chip";
    top.append(brand, chip);

    const art = node("div"); art.className = "om-art"; art.innerHTML = BOOK_ART;
    const title = node("h2", "Your book is closed", "om-title");
    const sub = node("p", "No signal right now. It opens by itself when you are back online.", "om-sub");
    const pulse = node("div", "", "om-pulse"); pulse.className = "om-pulse";
    pulse.innerHTML = "<i></i>Looking for signal…";
    const prog = node("div"); prog.className = "om-prog"; prog.innerHTML = "<i></i>";

    // game card
    const card = node("div"); card.className = "om-card";
    const row = node("div"); row.className = "om-row";
    const best = node("span", "Best: " + bestScore()); best.className = "om-badge";
    row.append(node("b", "Play while you wait"), best);
    const area = node("div", "", "om-hearts");
    const hint = node("div", "Tap the hearts 💗"); hint.className = "om-hint"; area.appendChild(hint);
    const label = node("div", "Score 0"); label.className = "om-row"; label.style.justifyContent = "center"; label.style.margin = "0";
    card.append(row, area, label);

    hearts = setInterval(function() {
      hint.remove();
      const gold = Math.random() < 0.12;
      const h = node("button", gold ? "💛" : "❤️");
      h.className = "om-heart";
      h.setAttribute("aria-label", "Catch heart");
      h.style.left = Math.random() * 82 + "%";
      h.addEventListener("pointerdown", function() {
        h.remove();
        score += gold ? 2 : 1;
        label.textContent = "Score " + score;
        if (score > bestScore()) {
          best.textContent = "Best: " + score;
          try { localStorage.setItem("heartBest", score); } catch (e) {}
        }
      });
      h.addEventListener("animationend", function() { h.remove(); });
      area.appendChild(h);
    }, 650);

    const look = node("button", "📷 Look at saved photos");
    look.className = "om-btn soft";
    const grid = node("div", "", "om-grid");
    look.addEventListener("click", async function() {
      grid.textContent = "";
      const cache = await caches.open("om-photos");
      const keys = await cache.keys();
      if (!keys.length) grid.textContent = "No saved photos yet. Open the app online for a minute and your newest photos save here by themselves.";
      for (const key of keys.reverse()) {
        const img = node("img");
        img.alt = "Saved memory";
        img.src = URL.createObjectURL(await (await cache.match(key)).blob());
        grid.appendChild(img);
      }
    });
    const foot = node("p", "Games stay available offline 💞"); foot.className = "om-foot";

    book.append(bg, top, art, title, sub, pulse, prog, card, look, grid, foot);
    document.body.appendChild(book);
  }

  // "Connected" moment, then the book opens by itself
  function showOpening() {
    opening = true;
    stopHearts();
    const book = document.getElementById("om-book");
    if (!book) return;
    book.classList.add("opening");
    const chip = document.getElementById("om-chip");
    if (chip) { chip.textContent = "Connected"; chip.classList.add("on"); }
    document.getElementById("om-title").textContent = "Connected!";
    document.getElementById("om-sub").textContent = "Opening your book. Fetching new photos and notes…";
    setTimeout(openBook, 1500);
  }

  function openBook() {
    // If the app started without internet it has to load again
    if (startedOffline.value) location.reload();
    else closeBook();
  }

  function backOnline() {
    if (!shown || opening) return;
    if (!score) return showOpening();
    // Never cut off a game: let the player choose
    stopHearts();
    if (document.getElementById("om-open")) return;
    const b = node("button", "💞 You are back online. Open the book", "om-open");
    b.className = "om-btn gold";
    b.addEventListener("click", openBook);
    const book = document.getElementById("om-book");
    book.insertBefore(b, book.querySelector(".om-art"));
    const chip = document.getElementById("om-chip");
    if (chip) { chip.textContent = "Connected"; chip.classList.add("on"); }
  }

  // ---------- Updates ----------
  function versions(html) { return (html.match(/(script|style|appback|offline)\.(js|css)\?v=\d+/g) || []).sort().join(); }
  let running = null;
  function readRunning() { running = versions(document.documentElement.outerHTML); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", readRunning);
  else readRunning();
  let updating = false;

  async function offerUpdate(html) {
    if (bundled || updating || running === null || versions(html) === running) return;
    updating = true;
    const bar = node("button", "💞 Downloading update…", "om-bar");
    document.body.appendChild(bar);
    try {
      const cache = await caches.open("om-app");
      await Promise.all(versions(html).split(",").map(function(f) { return cache.add(f); }));
      await cache.put(location.origin + location.pathname, new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } }));
    } catch (e) { bar.remove(); updating = false; return; }
    bar.textContent = "💞 Update ready, tap to restart";
    bar.addEventListener("click", function() { location.reload(); });
  }

  async function check() {
    const html = await ping();
    if (html === null) {
      if (++fails >= 2) showBook();
      else setTimeout(check, 1500);
      return;
    }
    fails = 0;
    backOnline();
    offerUpdate(html);
  }

  // ---------- Save offline (photos only, newest 100) ----------
  function addSaveButton() {
    const download = document.getElementById("download-btn");
    const media = document.getElementById("lightbox-media");
    if (!download || !media || !window.caches) return;
    const save = node("button", "💾 Save offline");
    save.className = "secondary-btn";
    download.after(save);
    new MutationObserver(function() {
      save.textContent = "💾 Save offline";
      save.disabled = false;
      save.hidden = !media.querySelector("img");
    }).observe(media, { childList: true });
    save.addEventListener("click", async function() {
      const img = media.querySelector("img");
      if (!img) return;
      save.disabled = true;
      save.textContent = "Saving…";
      try {
        const url = img.src.replace(/\/upload\/(?:[a-z]_[^/]+\/)*/, "/upload/c_limit,w_1600,q_auto/");
        const res = await fetch(url, { mode: "cors" });
        if (!res.ok) throw new Error("photo " + res.status);
        const cache = await caches.open("om-photos");
        await cache.put(url, res);
        const keys = await cache.keys();
        await Promise.all(keys.slice(0, Math.max(0, keys.length - 100)).map(function(k) { return cache.delete(k); }));
        save.textContent = "Saved ✓";
      } catch (e) {
        console.error(e);
        save.textContent = "Could not save. Try again";
        save.disabled = false;
      }
    });
  }

  // ---------- Keep the newest photos on the phone by themselves ----------
  const AUTO_COUNT = 24;
  let autoStarted = false;
  async function autoSave() {
    if (autoStarted || !window.caches || !navigator.onLine) return;
    const conn = navigator.connection;
    if (conn && conn.saveData) return;
    const urls = (window.omPhotoUrls || []).filter(function(u) { return u.indexOf("/upload/") > -1; }).slice(0, AUTO_COUNT);
    if (!urls.length) return;
    autoStarted = true;
    try {
      const cache = await caches.open("om-photos");
      for (const original of urls) {
        if (!navigator.onLine) break;
        const url = original.replace(/\/upload\/(?:[a-z]_[^/]+\/)*/, "/upload/c_limit,w_900,q_auto/");
        if (await cache.match(url)) continue;
        try {
          const res = await fetch(url, { mode: "cors" });
          if (res.ok) await cache.put(url, res);
        } catch (e) { /* skip this photo, try the next one */ }
        await new Promise(function(r) { setTimeout(r, 250); });
      }
      const keys = await cache.keys();
      await Promise.all(keys.slice(0, Math.max(0, keys.length - 100)).map(function(k) { return cache.delete(k); }));
    } catch (e) { console.error(e); }
  }
  window.addEventListener("om-photos-ready", function() { setTimeout(autoSave, 4000); });

  // ---------- Start ----------
  addSaveButton();
  const logout = document.getElementById("logout-btn");
  if (logout) logout.addEventListener("click", function() { if (window.caches) caches.delete("om-photos"); });

  const inApp = !!window.Capacitor || /; wv\)/.test(navigator.userAgent);
  if (inApp && "serviceWorker" in navigator) {
    navigator.serviceWorker.getRegistrations().then(function(list) { list.forEach(function(r) { r.unregister(); }); });
    if (window.caches) caches.delete("om-app");
  } else if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(console.error);
    // Keep a copy of everything this page needed, so the first offline start works
    window.addEventListener("load", function() {
      setTimeout(async function() {
        if (!navigator.onLine) return;
        const cache = await caches.open("om-app");
        const files = [location.origin + location.pathname];
        document.querySelectorAll("script[src], link[rel=stylesheet]").forEach(function(n) { files.push(n.src || n.href); });
        performance.getEntriesByType("resource").forEach(function(r) {
          if (/gstatic\.com\/(firebasejs|s\/)/.test(r.name)) files.push(r.name);
        });
        files.forEach(function(f) { cache.add(f).catch(function() {}); });
      }, 3000);
    });
  }

  // One slow answer is not enough to close the book
  ping().then(function(first) {
    if (first !== null) return;
    setTimeout(function() {
      ping().then(function(second) {
        if (second === null) { startedOffline.value = true; showBook(); }
      });
    }, 1500);
  });
  window.addEventListener("online", check);
  window.addEventListener("offline", check);
  document.addEventListener("visibilitychange", function() { if (!document.hidden) check(); });
  setInterval(function() { if (!document.hidden && (shown || Date.now() % 30000 < 8000)) check(); }, 8000);
})();
