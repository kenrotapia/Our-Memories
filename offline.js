// Closed book when offline, saved photos, and the update bar.
(function() {
  const startedOffline = { value: false };
  let shown = false, fails = 0, score = 0, hearts = null;

  const css = document.createElement("style");
  css.textContent = "#om-book{position:fixed;inset:0;z-index:500;background:linear-gradient(160deg,#fff2e6,#ffdbe2);color:#3b2a25;overflow-y:auto;text-align:center;padding:40px 18px}" +
    "#om-book button{display:block;width:100%;max-width:340px;margin:10px auto;padding:13px;border:0;border-radius:12px;background:#c1121f;color:#fff;font:600 15px inherit}" +
    "#om-hearts{position:relative;height:200px;max-width:340px;margin:10px auto;overflow:hidden;background:#ffe3ea;border-radius:14px;touch-action:none}" +
    "#om-hearts button.falling-heart{position:absolute;width:44px;margin:0;padding:0;background:none}" +
    "#om-grid{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}#om-grid img{width:46%;max-width:220px;border-radius:12px;border:4px solid #fff}" +
    "#om-bar{position:fixed;left:12px;right:12px;bottom:90px;z-index:600;padding:13px;border:0;border-radius:14px;background:#3b2a25;color:#fff;font-size:14px}";
  document.head.appendChild(css);

  function node(tag, text, id) {
    const n = document.createElement(tag);
    if (text) n.textContent = text;
    if (id) n.id = id;
    return n;
  }

  // ---------- Is there internet? (navigator.onLine alone is not reliable inside apps) ----------
  async function ping() {
    if (!navigator.onLine) return null;
    const stop = new AbortController();
    const timer = setTimeout(function() { stop.abort(); }, 7000);
    try {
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
  }

  function showBook() {
    if (shown) return;
    shown = true;
    score = 0;
    const book = node("div", "", "om-book");
    const icon = node("div", "📕");
    icon.style.fontSize = "80px";
    book.append(icon, node("h2", "Your book is closed"), node("p", "No internet right now. It opens by itself when you are back online."));
    const area = node("div", "", "om-hearts");
    const label = node("p", "Catch the hearts · Score 0");
    book.append(area, label);
    hearts = setInterval(function() {
      const h = node("button", "❤️");
      h.className = "falling-heart";
      h.style.left = Math.random() * 82 + "%";
      h.addEventListener("pointerdown", function() { h.remove(); label.textContent = "Catch the hearts · Score " + (++score); });
      h.addEventListener("animationend", function() { h.remove(); });
      area.appendChild(h);
    }, 700);
    const look = node("button", "Look at saved photos");
    const grid = node("div", "", "om-grid");
    look.addEventListener("click", async function() {
      grid.textContent = "";
      const cache = await caches.open("om-photos");
      const keys = await cache.keys();
      if (!keys.length) grid.textContent = "No saved photos yet. Open a photo while online and tap Save offline.";
      for (const key of keys.reverse()) {
        const img = node("img");
        img.alt = "Saved memory";
        img.src = URL.createObjectURL(await (await cache.match(key)).blob());
        grid.appendChild(img);
      }
    });
    book.append(look, grid);
    document.body.appendChild(book);
  }

  function openBook() {
    // If the app started without internet it has to load again
    if (startedOffline.value) location.reload();
    else closeBook();
  }

  function backOnline() {
    if (!shown) return;
    if (!score) return openBook();
    // Never cut off a game: let the player choose
    stopHearts();
    if (document.getElementById("om-open")) return;
    const b = node("button", "You are back online. Open the book", "om-open");
    b.addEventListener("click", openBook);
    document.getElementById("om-book").prepend(b);
  }

  // ---------- Updates ----------
  function versions(html) { return (html.match(/(script|style|appback|offline)\.(js|css)\?v=\d+/g) || []).sort().join(); }
  let running = null;
  function readRunning() { running = versions(document.documentElement.outerHTML); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", readRunning);
  else readRunning();
  let updating = false;

  async function offerUpdate(html) {
    if (updating || running === null || versions(html) === running) return;
    updating = true;
    const bar = node("button", "Downloading update…", "om-bar");
    document.body.appendChild(bar);
    try {
      const cache = await caches.open("om-app");
      await Promise.all(versions(html).split(",").map(function(f) { return cache.add(f); }));
      await cache.put(location.origin + location.pathname, new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } }));
    } catch (e) { bar.remove(); updating = false; return; }
    bar.textContent = "Update ready, tap to restart";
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

  if (!navigator.onLine) { startedOffline.value = true; showBook(); }
  else ping().then(function(html) {
    if (html === null) { startedOffline.value = true; showBook(); }
  });
  window.addEventListener("online", check);
  window.addEventListener("offline", showBook);
  document.addEventListener("visibilitychange", function() { if (!document.hidden) check(); });
  setInterval(function() { if (!document.hidden && (shown || Date.now() % 30000 < 8000)) check(); }, 8000);
})();
