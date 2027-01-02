// Our Savings Challenge: save the date in pesos (Jan 3 = ₱3). Each month starts again.
(function() {
  const $ = id => document.getElementById(id);
  const make = (tag, text, cls) => { const n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; };
  const pad = n => String(n).padStart(2, "0");
  const monthKey = d => d.getFullYear() + "-" + pad(d.getMonth() + 1);
  const daysIn = d => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const total = n => n * (n + 1) / 2;

  const css = make("style");
  css.textContent = "#sv{--sv-bg:linear-gradient(160deg,#fff2e6,#ffdbe2);--sv-card:#fff9f3;--sv-tx:#3b2a25;--sv-bd:#f0d5c4;--sv-ac:#c1121f}" +
    "html:not([data-mode=light]) #sv{--sv-bg:linear-gradient(160deg,#1b1218,#3a1426);--sv-card:#2a1b23;--sv-tx:#fbe9ef;--sv-bd:#4a2f3b;--sv-ac:#ff6b86}" +
    "#sv{position:fixed;inset:0;z-index:390;overflow:auto;background:var(--sv-bg);color:var(--sv-tx);text-align:center;padding:calc(14px + env(safe-area-inset-top,0px)) 14px 30px}#sv.hidden{display:none}" +
    "#sv .page{max-width:420px;margin:auto}#sv button{font-family:inherit;font-weight:700;cursor:pointer;color:var(--sv-tx);background:var(--sv-card);border:1px solid var(--sv-bd);border-radius:12px}" +
    "#sv-close{float:right;padding:8px 12px}#sv .box{clear:both;background:var(--sv-card);border:1px solid var(--sv-bd);border-radius:18px;padding:14px;margin:10px 0}" +
    "#sv .bar{height:9px;border-radius:9px;background:var(--sv-bd);margin:3px 0 10px;overflow:hidden}#sv .bar i{display:block;height:100%;background:var(--sv-ac)}" +
    "#sv .grid{display:grid;grid-template-columns:repeat(7,1fr);gap:5px}#sv .grid button{padding:5px 0;font-size:.7rem}#sv .grid b{display:block;font-size:.9rem}" +
    "#sv .grid button.ok{background:#ffd6de;color:#7a1232}#sv .grid button.now{border:2px solid var(--sv-ac);box-shadow:0 0 8px var(--sv-ac)}#sv .grid button:disabled{opacity:.4}" +
    "#sv input{width:100%;padding:10px;border-radius:10px;border:1px solid var(--sv-bd);background:transparent;color:inherit;text-align:center;font-family:inherit}" +
    "#sv-home{text-align:center;flex-direction:column;align-items:stretch;gap:6px;margin-bottom:12px}";
  document.head.appendChild(css);

  const screen = make("div", "", "hidden"); screen.id = "sv";
  const page = make("div", "", "page");
  screen.appendChild(page);
  document.body.appendChild(screen);
  const home = make("div", "", "glass-card countdown-card hidden"); home.id = "sv-home";
  const anchor = $("bday-card");
  anchor.parentElement.insertBefore(home, anchor);

  let api = null, ticks = [], month = "", unsub = null, title = "", note = "";
  const me = () => api.me();
  const mine = day => ticks.some(t => t.author === me() && t.day === day);
  const sum = isMine => ticks.filter(t => (t.author === me()) === isMine).reduce((a, t) => a + t.day, 0);

  function tick(day, on) {
    const ref = api.doc(api.db, "challenge", me() + "_" + month.replace("-", "") + pad(day));
    const job = on ? api.setDoc(ref, { author: me(), month: month, day: day, at: Date.now() }) : api.deleteDoc(ref);
    job.then(() => { note = ""; }).catch(err => {
      console.error(err);
      note = "Could not save. Check your internet and the Firebase rules.";
      render();
    });
  }

  function render() {
    if (!api) return;
    const now = new Date(), today = now.getDate(), days = daysIn(now);
    const monthName = now.toLocaleDateString("en-US", { month: "long" });
    const done = mine(today), loveDone = ticks.some(t => t.author !== me() && t.day === today);

    // Reminder card on the home screen
    home.innerHTML = "";
    home.classList.remove("hidden");
    home.append(make("small", "🔔 " + monthName.toUpperCase() + " " + today + " · SAVINGS CHALLENGE"),
      make("h3", done ? "Done for today 💗 ₱" + today : "You need ₱" + today + " today"));
    if (!done) {
      const drop = make("button", "I dropped ₱" + today + " 💗", "primary-btn");
      drop.onclick = () => tick(today, true);
      home.appendChild(drop);
    }
    home.appendChild(make("small", loveDone ? "Your love dropped theirs today ✓" : "Your love hasn’t dropped theirs yet"));
    const view = make("button", "See our progress", "secondary-btn");
    view.onclick = () => { screen.classList.remove("hidden"); render(); };
    home.appendChild(view);
    if (note) home.appendChild(make("small", note));

    if (screen.classList.contains("hidden") || document.activeElement === $("sv-title")) return;
    page.innerHTML = "";
    const close = make("button", "✕ Close"); close.id = "sv-close";
    close.onclick = () => screen.classList.add("hidden");
    const box = make("div", "", "box");
    box.append(make("small", "TOGETHER"), make("h2", "₱" + (sum(true) + sum(false)) + " of ₱" + total(days) * 2));
    [["Me", sum(true)], ["My love", sum(false)]].forEach(row => {
      const bar = make("div", "", "bar"), fill = make("i");
      fill.style.width = row[1] / total(days) * 100 + "%";
      bar.appendChild(fill);
      box.append(make("div", row[0] + ": ₱" + row[1] + " of ₱" + total(days)), bar);
    });
    let streak = 0;
    for (let d = done ? today : today - 1; d > 0 && mine(d); d--) streak++;
    const cheer = mine(days) && sum(true) === total(days) ? " 🎉 Month complete!" : streak >= 21 ? " 🌟" : streak >= 14 ? " ✨" : streak >= 7 ? " 🔥" : "";
    box.appendChild(make("div", "Streak: " + streak + (streak === 1 ? " day" : " days") + cheer));

    const saving = make("div", "", "box");
    const gear = $("admin-toggle-btn");
    if (gear && !gear.hidden) {
      const input = make("input"); input.id = "sv-title"; input.maxLength = 60; input.value = title; input.placeholder = "What are we saving for?";
      input.onchange = () => { title = input.value.trim(); api.setDoc(api.doc(api.db, "settings", "challenge"), { title: title }).catch(console.error); input.blur(); };
      saving.appendChild(input);
    } else saving.textContent = title ? "Saving for: " + title : "Saving for something special 💕";

    const grid = make("div", "", "grid");
    for (let d = 1; d <= days; d++) {
      const cell = make("button", "₱" + d, mine(d) ? "ok" : d === today ? "now" : "");
      cell.prepend(make("b", mine(d) ? "💗" : String(d)));
      cell.disabled = d > today;
      cell.onclick = () => {
        if (!mine(d)) return tick(d, true);
        if (cell.dataset.sure) return tick(d, false);
        cell.dataset.sure = "1"; cell.textContent = "Undo?";
      };
      grid.appendChild(cell);
    }
    page.append(close, make("h2", monthName + " " + now.getFullYear()), box, saving, grid, make("p", "Tap a day to tick it. Missed days can be added late."));
    if (note) page.appendChild(make("p", note));
    remind();
  }

  // ---------- 8 PM phone notification (Android app only) ----------
  let planned = "";
  async function remind() {
    const plugin = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications;
    if (!plugin || !api) return;
    const key = monthKey(new Date()) + new Date().getDate() + mine(new Date().getDate());
    if (planned === key) return;
    planned = key;
    try {
      let allowed = await plugin.checkPermissions();
      if (allowed.display !== "granted") allowed = await plugin.requestPermissions();
      if (allowed.display !== "granted") return;
      const old = await plugin.getPending();
      if (old.notifications.length) await plugin.cancel({ notifications: old.notifications.map(n => ({ id: n.id })) });
      // The next 60 days, so reminders continue even if the app stays closed
      const list = [], now = new Date();
      for (let i = 0; i < 60; i++) {
        const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, 20, 0, 0);
        if (at <= now || (i === 0 && mine(now.getDate()))) continue;
        list.push({ id: Number(monthKey(at).replace("-", "") + pad(at.getDate())), title: "Savings challenge 💗",
          body: at.toLocaleDateString("en-US", { month: "long", day: "numeric" }) + ": save ₱" + at.getDate() + " today",
          schedule: { at: at, allowWhileIdle: true } });
      }
      await plugin.schedule({ notifications: list });
    } catch (err) { planned = ""; console.error(err); }
  }

  // ---------- Start after login, and follow the calendar ----------
  function connect() {
    const app = $("main-app");
    if (!window.omRace || !app || app.classList.contains("hidden")) return;
    const key = monthKey(new Date());
    api = window.omRace;
    if (key === month) return;
    month = key; ticks = [];
    if (unsub) unsub();
    unsub = api.onSnapshot(api.query(api.collection(api.db, "challenge"), api.where("month", "==", key)), snap => {
      ticks = [];
      snap.forEach(d => ticks.push(d.data()));
      render(); remind();
    }, err => {
      console.error(err);
      month = "";
      note = "The challenge can’t load yet. Publish the new Firebase rule.";
      render();
    });
    api.getDoc(api.doc(api.db, "settings", "challenge")).then(s => { title = (s.exists() && s.data().title) || ""; render(); }).catch(console.error);
  }
  setInterval(connect, 3000);
  let day = new Date().getDate();
  setInterval(() => { if (new Date().getDate() !== day) { day = new Date().getDate(); connect(); render(); } }, 60000);
})();
