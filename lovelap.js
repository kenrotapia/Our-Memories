// Love Lap Racing: top-down racing, offline against a ghost or online together.
(function() {
  const $ = id => document.getElementById(id);
  const make = (tag, text, cls) => { const n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; };
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  const LAPS = 3, ROAD = 75;
  const MAPS = {
    sunny: { name: "Sunny loop", grass: "#4f8a4b", road: "#55505c", kerb: "#fff", grip: 9, target: 40, pts: [[250,200],[750,180],[900,450],[650,650],[880,950],[700,1200],[280,1180],[120,800],[300,560],[110,350]] },
    snow: { name: "Christmas snow", grass: "#e8f1f7", road: "#7d8b99", kerb: "#c1121f", grip: 2.2, target: 50, pts: [[200,220],[600,150],[880,300],[720,560],[900,800],[820,1180],[500,1050],[200,1200],[120,850],[350,620],[120,420]] },
    beach: { name: "Heart island", grass: "#f1d79a", road: "#6b6672", kerb: "#ff6b86", grip: 8, target: 45, pts: [[500,420],[680,200],[900,300],[880,620],[700,880],[500,1200],[300,880],[120,620],[100,300],[320,200]] },
    night: { name: "Night city", grass: "#0f1022", road: "#2b2b45", kerb: "#43d6c6", grip: 9, target: 58, pts: [[150,150],[850,150],[880,400],[600,480],[860,700],[860,1220],[560,1230],[520,900],[150,1180],[130,600]] }
  };

  const css = make("style");
  css.textContent = "#lap{position:fixed;inset:0;z-index:400;background:#1b1218;color:#fbe9ef;overflow:auto;text-align:center}#lap.hidden{display:none}" +
    "#lap button{font-family:inherit;font-weight:700;border:0;border-radius:12px;padding:11px 14px;margin:4px;background:#3a2832;color:#fbe9ef}#lap button.on,#lap button.go{background:#ff6b86;color:#2a0f18}" +
    "#lap .page{max-width:420px;margin:auto;padding:56px 16px 30px}#lap input{padding:11px;border-radius:12px;border:1px solid #4a2f3b;background:#2a1b23;color:#fff;text-align:center;width:130px}" +
    "#lap-close{position:fixed;top:8px;left:8px;z-index:3}#lap-mute{position:fixed;top:8px;right:8px;z-index:3}#lap canvas{display:block;width:100%;height:calc(100% - 180px);touch-action:none}" +
    "#lap-stick{position:absolute;bottom:24px;left:50%;margin-left:-70px;width:140px;height:140px;border-radius:50%;background:#2a1b23;border:2px solid #4a2f3b;touch-action:none}" +
    "#lap-knob{position:absolute;left:42px;top:42px;width:56px;height:56px;border-radius:50%;background:#ff6b86}";
  document.head.appendChild(css);
  const root = make("div", "", "hidden"); root.id = "lap";
  const close = make("button", "✕ Exit"); close.id = "lap-close";
  const mute = make("button", ""); mute.id = "lap-mute";
  const screen = make("div");
  screen.style.height = "100%";
  root.append(close, mute, screen);
  document.body.appendChild(root);

  // ---------- Sound, all made in code ----------
  let ac = null, engine = null, engineGain = null, musicTimer = null, muted = store("lapMute") === "1";
  function tone(freq, secs, delay, vol, type) {
    if (!ac || muted) return;
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + (delay || 0);
    o.type = type || "triangle"; o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + secs);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + secs);
  }
  function soundOn() {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    ac.resume();
    if (engine) return;
    engine = ac.createOscillator(); engineGain = ac.createGain();
    engine.type = "sawtooth"; engineGain.gain.value = 0;
    engine.connect(engineGain); engineGain.connect(ac.destination); engine.start();
    let n = 0;
    musicTimer = setInterval(() => tone([262, 330, 392, 330, 294, 349, 440, 349][n++ % 8], 0.3, 0, 0.03, "sine"), 320);
  }
  function soundOff() { clearInterval(musicTimer); if (engine) engine.stop(); engine = null; }
  function showMute() { mute.textContent = muted ? "🔇" : "🔊"; }
  mute.onclick = () => { muted = !muted; store("lapMute", muted ? "1" : "0"); showMute(); };
  showMute();

  // ---------- Setup screen ----------
  let map = "sunny", team = false, ghostWho = "mine", game = null, unsub = null, resumeSong = false;
  function leaveRoom() { if (unsub) unsub(); unsub = null; }
  function stopGame() { if (game) cancelAnimationFrame(game.frame); game = null; if (engineGain) engineGain.gain.value = 0; }

  function menu(message) {
    stopGame(); leaveRoom();
    screen.innerHTML = "";
    const page = make("div", "", "page");
    page.append(make("h2", "Love Lap Racing 🏎️"), make("p", "Drag the joystick to steer. 3 laps. Hearts and yellow pads boost you, puddles slow you. Drive close to fill the love meter."));
    const row = (items, current, pick) => {
      const div = make("div");
      items.forEach(([id, label]) => { const b = make("button", label, id === current ? "on" : ""); b.onclick = () => { pick(id); menu(); }; div.appendChild(b); });
      page.appendChild(div);
    };
    row(Object.keys(MAPS).map(k => [k, MAPS[k].name]), map, v => map = v);
    page.appendChild(make("h3", "Offline: race a ghost"));
    row([["mine", "My best lap"], ["love", "My love’s best lap"]], ghostWho, v => ghostWho = v);
    const solo = make("button", "Start practice", "go");
    solo.onclick = () => begin(null);
    page.append(solo, make("h3", "Online: both of us"));
    row([["race", "Race each other"], ["team", "Team up"]], team ? "team" : "race", v => team = v === "team");
    const host = make("button", "Start a race", "go"); host.onclick = () => online().catch(fail);
    const input = make("input"); input.placeholder = "Code"; input.maxLength = 8;
    const join = make("button", "Join"); join.onclick = () => { if (input.value.trim()) online(input.value.trim().toUpperCase()).catch(fail); };
    page.append(host, make("div"), input, join, make("p", message || ""));
    screen.appendChild(page);
  }
  function fail(e) { console.error(e); menu("Could not connect. Check your internet."); }

  // ---------- Online room ----------
  async function online(code) {
    soundOn();
    const api = window.omRace, me = api.me();
    const hosting = !code;
    if (hosting) code = Math.random().toString(36).slice(2, 7).toUpperCase();
    const ref = api.doc(api.db, "rooms", code);
    if (hosting) await api.setDoc(ref, { game: "lap", host: me, guest: "", players: [me], map: map, team: team, raceId: 0, h: {}, g: {}, tally: {}, createdAt: Date.now() });
    else {
      const snap = await api.getDoc(ref), r = snap.exists() ? snap.data() : null;
      if (!r || r.game !== "lap" || (r.host !== me && r.guest && r.guest !== me)) return menu("That race was not found or is full.");
      if (r.host !== me && !r.guest) await api.updateDoc(ref, { guest: me, players: [r.host, me] });
    }
    let seen = null;
    unsub = api.onSnapshot(ref, snap => {
      const r = snap.data(), isHost = r.host === me;
      if (seen === null) seen = isHost ? -1 : 0;
      if (r.raceId && r.raceId !== seen) { seen = r.raceId; map = r.map; team = r.team; return begin({ ref: ref, isHost: isHost, id: r.raceId }); }
      if (game && game.net && r.raceId === game.net.id) {
        const other = isHost ? r.g : r.h;
        if (other && other.id === r.raceId) game.other = other;
        return;
      }
      screen.innerHTML = "";
      const page = make("div", "", "page");
      page.append(make("h2", "Code " + code), make("p", r.guest ? MAPS[r.map].name + (r.team ? " · team" : " · race") : "Waiting for your love to join…"));
      if (r.guest && isHost) {
        const go = make("button", "GO!", "go");
        go.onclick = () => { soundOn(); api.updateDoc(ref, { raceId: Date.now(), h: {}, g: {} }).catch(fail); };
        page.appendChild(go);
      } else if (r.guest) page.appendChild(make("p", "Your love will press GO."));
      screen.appendChild(page);
    }, fail);
  }

  // ---------- Track ----------
  function buildTrack(pts) {
    const out = [];
    pts.forEach((p1, i) => {
      const at = k => pts[(i + k + pts.length) % pts.length], p0 = at(-1), p2 = at(1), p3 = at(2);
      for (let s = 0; s < 20; s++) {
        const t = s / 20;
        out.push([0, 1].map(d => 0.5 * (2 * p1[d] + (p2[d] - p0[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t * t + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * t * t * t)));
      }
    });
    return out;
  }
  function beside(track, i, offset) {
    const a = track[i % track.length], b = track[(i + 1) % track.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return { x: a[0] - (b[1] - a[1]) / len * offset, y: a[1] + (b[0] - a[0]) / len * offset, a: Math.atan2(b[1] - a[1], b[0] - a[0]) };
  }

  function loadGhost(g) {
    if (ghostWho === "mine") { try { g.ghost = JSON.parse(store("lapGhost-" + g.map)); } catch (e) {} return; }
    const api = window.omRace;
    api.getDocs(api.query(api.collection(api.db, "rooms"), api.where("game", "==", "ghost"))).then(snap => snap.forEach(d => {
      const r = d.data();
      if (r.map === g.map && r.host !== api.me()) g.ghost = JSON.parse(r.lap);
    })).catch(console.error);
  }
  function saveGhost(g, lap) {
    let best = null;
    try { best = JSON.parse(store("lapGhost-" + g.map)); } catch (e) {}
    if (best && best.time <= lap.time) return;
    store("lapGhost-" + g.map, JSON.stringify(lap));
    const api = window.omRace;
    if (api && navigator.onLine) api.setDoc(api.doc(api.db, "rooms", "ghost-" + g.map + "-" + api.me()), { game: "ghost", host: api.me(), players: [api.me()], map: g.map, lap: JSON.stringify(lap) }).catch(console.error);
  }

  // ---------- The race ----------
  function begin(net) {
    stopGame(); soundOn();
    screen.innerHTML = "";
    const canvas = make("canvas"), stick = make("div"), knob = make("div");
    stick.id = "lap-stick"; knob.id = "lap-knob"; stick.appendChild(knob);
    screen.append(canvas, stick);
    const track = buildTrack(MAPS[map].pts), N = track.length;
    const start = beside(track, 0, net && !net.isHost ? 30 : -30);
    const g = game = { net: net, map: map, track: track, x: start.x, y: start.y, a: start.a, vx: 0, vy: 0, speed: 0, idx: 0, lap: 0, half: false,
      boost: 0, love: 0, joy: { x: 0, y: 0 }, other: null, shown: null, ghost: null, rec: [], lapStart: 0, t: -3.5, sent: 0, beep: 4, done: 0, taken: {}, last: performance.now() };
    if (!net) loadGhost(g);
    const photos = ((window.omRace && window.omRace.photos()) || []).slice().sort(() => Math.random() - 0.5).slice(0, 5);
    g.boards = photos.map((url, i) => { const img = new Image(); img.src = url.replace("/upload/", "/upload/c_fill,w_160,h_120,q_auto/"); return { img: img, at: beside(track, 15 + i * 38, i % 2 ? ROAD + 70 : -ROAD - 70) }; });
    g.hearts = [25, 70, 115, 160].map(i => beside(track, i, (i % 3 - 1) * 35));
    g.pads = [48, 138].map(i => beside(track, i, 0));
    g.puddles = [92, 180].map(i => beside(track, i, 25));
    const move = e => {
      const box = stick.getBoundingClientRect();
      let x = (e.clientX - box.left - 70) / 55, y = (e.clientY - box.top - 70) / 55;
      const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
      g.joy = { x: x, y: y }; knob.style.transform = "translate(" + x * 42 + "px," + y * 42 + "px)";
    };
    const release = () => { g.joy = { x: 0, y: 0 }; knob.style.transform = ""; };
    stick.onpointerdown = e => { soundOn(); stick.setPointerCapture(e.pointerId); move(e); };
    stick.onpointermove = e => { if (stick.hasPointerCapture(e.pointerId)) move(e); };
    stick.onpointerup = stick.onpointercancel = release;
    const loop = now => {
      if (game !== g) return;
      const dt = Math.min(0.05, (now - g.last) / 1000); g.last = now;
      update(g, dt); draw(g, canvas);
      g.frame = requestAnimationFrame(loop);
    };
    g.frame = requestAnimationFrame(loop);
  }

  function update(g, dt) {
    const m = MAPS[g.map], N = g.track.length;
    g.t += dt;
    if (g.t < 0) { const n = Math.ceil(g.t * -1); if (n < g.beep && n <= 3) { g.beep = n; tone(440, 0.2); } return; }
    if (g.beep) { g.beep = 0; tone(880, 0.5, 0, 0.25); }
    const push = g.done ? 0 : Math.min(1, Math.hypot(g.joy.x, g.joy.y));
    let near = 0, best = 1e9;
    g.track.forEach((p, i) => { const d = (p[0] - g.x) ** 2 + (p[1] - g.y) ** 2; if (d < best) { best = d; near = i; } });
    const grass = Math.sqrt(best) > ROAD, hit = (p, r) => Math.hypot(p.x - g.x, p.y - g.y) < r;
    g.hearts.forEach((h, i) => { if ((g.taken[i] || 0) < g.t && hit(h, 34)) { g.taken[i] = g.t + 8; g.boost = 1.5; tone(990, 0.15); tone(1320, 0.2, 0.08); } });
    if (g.pads.some(p => hit(p, 40))) { if (g.boost < 0.5) tone(660, 0.2, 0, 0.15, "square"); g.boost = 1; }
    const wet = g.puddles.some(p => hit(p, 40));
    g.boost = Math.max(0, g.boost - dt);
    const max = 260 * (grass || wet ? 0.45 : 1) * (g.boost ? 1.45 : 1);
    if (push > 0.1) {
      const want = Math.atan2(g.joy.y, g.joy.x), turn = Math.atan2(Math.sin(want - g.a), Math.cos(want - g.a));
      g.a += Math.max(-4.5 * dt, Math.min(4.5 * dt, turn));
    }
    g.speed += ((push > 0.1 ? max * push : 0) - g.speed) * Math.min(1, dt * 2.5);
    const grip = Math.min(1, m.grip * dt);
    g.vx += (Math.cos(g.a) * g.speed - g.vx) * grip; g.vy += (Math.sin(g.a) * g.speed - g.vy) * grip;
    g.x = Math.max(20, Math.min(980, g.x + g.vx * dt)); g.y = Math.max(20, Math.min(1380, g.y + g.vy * dt));
    if (engine) { engine.frequency.value = 55 + g.speed * 0.45 + (grass ? Math.random() * 40 : 0); engineGain.gain.value = muted || g.done ? 0 : 0.02 + g.speed / 9000; }

    // laps only count after passing the far half of the track
    if (!grass) {
      if (near > N * 0.45 && near < N * 0.65) g.half = true;
      if (g.half && near < 15) {
        g.half = false; g.lap++; tone(784, 0.2); tone(1047, 0.3, 0.12);
        if (!g.net && g.rec.length) saveGhost(g, { time: g.t - g.lapStart, p: g.rec });
        g.rec = []; g.lapStart = g.t;
        if (g.lap === LAPS && !g.done) finish(g);
      }
      g.idx = near;
    }
    const tick = Math.floor((g.t - g.lapStart) * 5);
    while (!g.net && g.rec.length <= tick) g.rec.push([Math.round(g.x), Math.round(g.y), +g.a.toFixed(2)]);

    if (g.net) {
      const o = g.other;
      if (o && o.x !== undefined) {
        g.shown = g.shown || { x: o.x, y: o.y, a: o.a };
        const k = Math.min(1, dt * 8);
        g.shown.x += (o.x - g.shown.x) * k; g.shown.y += (o.y - g.shown.y) * k; g.shown.a = o.a;
        g.love = hit(g.shown, 110) ? g.love + dt / 4 : Math.max(0, g.love - dt / 12);
        if (g.love >= 1) { g.love = 0; g.boost = 3; [523, 659, 784].forEach((f, i) => tone(f, 0.3, i * 0.1)); }
      }
      // 4 updates a second keeps Firebase's free limit safe
      if (g.t - g.sent > 0.25 && !g.final) {
        g.sent = g.t; g.final = !!g.done;
        send(g);
      }
      if (g.done && o && o.f && !g.result) result(g);
    }
  }
  function send(g) {
    const data = { id: g.net.id, x: Math.round(g.x), y: Math.round(g.y), a: +g.a.toFixed(2), f: g.done ? +g.done.toFixed(2) : 0 };
    window.omRace.updateDoc(g.net.ref, g.net.isHost ? { h: data } : { g: data }).catch(console.error);
  }

  function finish(g) {
    g.done = g.t;
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.4, i * 0.14, 0.2));
    if (g.net) send(g);
    else result(g);
  }

  function result(g) {
    const mine = g.done, theirs = g.other && g.other.f;
    g.result = true;
    const target = MAPS[g.map].target * 2;
    const won = g.net ? (team ? mine + theirs <= target : mine <= theirs) : false;
    const today = new Date(), birthday = today.getMonth() === 6 && (today.getDate() === 4 || today.getDate() === 10);
    const page = make("div", "", "page");
    page.appendChild(make("h2", !g.net ? "Finished! 🏁" : team ? (won ? "We did it together! 💞" : "So close, try again 💪") : won ? "You win! 🏆" : "Your love wins! 💕"));
    if (birthday) page.appendChild(make("h2", "🎂🏆 Birthday trophy!"));
    page.appendChild(make("p", "Your time " + mine.toFixed(1) + " s" + (theirs ? " · your love " + theirs.toFixed(1) + " s" : "") + (team && g.net ? " · team target " + target + " s" : "")));
    if (g.net && !team && g.net.isHost) {
      const key = "tally.lap_" + (won ? "host" : "guest"), api = window.omRace;
      api.getDoc(g.net.ref).then(s => { const change = {}; change[key] = (((s.data() || {}).tally || {})[key.slice(6)] || 0) + 1; return api.updateDoc(g.net.ref, change); }).catch(console.error);
    }
    if (won && !team) {
      const spin = make("button", "Spin the date wheel: your love does it!", "go");
      spin.onclick = () => { exit(); window.omRace.spin(); };
      page.appendChild(spin);
    }
    const again = make("button", g.net ? (g.net.isHost ? "Race again" : "Stay for a rematch") : "Race again");
    again.onclick = () => {
      if (!g.net) return begin(null);
      if (g.net.isHost) window.omRace.updateDoc(g.net.ref, { raceId: Date.now(), h: {}, g: {} }).catch(fail);
      else { again.textContent = "Waiting for your love…"; again.disabled = true; }
    };
    const back = make("button", "Menu"); back.onclick = () => menu();
    page.append(again, back);
    cancelAnimationFrame(g.frame);
    setTimeout(() => { if (game !== g) return; if (engineGain) engineGain.gain.value = 0; screen.innerHTML = ""; screen.appendChild(page); }, 50);
  }

  // ---------- Drawing ----------
  function draw(g, canvas) {
    const w = canvas.clientWidth, h = canvas.clientHeight, ratio = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * ratio)) { canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio); }
    const c = canvas.getContext("2d"), m = MAPS[g.map], zoom = w / 560;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.fillStyle = m.grass; c.fillRect(0, 0, w, h);
    c.save(); c.translate(w / 2, h / 2); c.scale(zoom, zoom); c.translate(-g.x, -g.y);
    const path = () => { c.beginPath(); g.track.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); };
    c.lineJoin = "round";
    path(); c.strokeStyle = m.kerb; c.lineWidth = ROAD * 2 + 14; c.stroke();
    path(); c.strokeStyle = m.road; c.lineWidth = ROAD * 2; c.stroke();
    c.setLineDash([22, 26]); path(); c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 4; c.stroke(); c.setLineDash([]);
    const emoji = (text, x, y, size) => { c.font = size + "px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, x, y); };
    const s = beside(g.track, 0, 0);
    c.save(); c.translate(s.x, s.y); c.rotate(s.a);
    for (let i = 0; i < 20; i++) { c.fillStyle = (i + (i > 9)) % 2 ? "#000" : "#fff"; c.fillRect(i > 9 ? 0 : -14, -75 + (i % 10) * 15, 14, 15); }
    c.restore();
    g.pads.forEach(p => { c.fillStyle = "#ffd166"; c.beginPath(); c.arc(p.x, p.y, 34, 0, 7); c.fill(); emoji("⚡", p.x, p.y, 36); });
    g.puddles.forEach(p => { c.fillStyle = "rgba(70,140,220,.75)"; c.beginPath(); c.ellipse(p.x, p.y, 42, 30, 0, 0, 7); c.fill(); });
    g.hearts.forEach((p, i) => { if ((g.taken[i] || 0) < g.t) emoji("💗", p.x, p.y, 38); });
    g.boards.forEach(b => {
      if (!b.img.complete || !b.img.naturalWidth) return;
      c.fillStyle = "#fff"; c.fillRect(b.at.x - 56, b.at.y - 44, 112, 88);
      c.drawImage(b.img, b.at.x - 50, b.at.y - 38, 100, 76);
    });
    const car = (x, y, a, color, alpha) => {
      c.save(); c.globalAlpha = alpha; c.translate(x, y); c.rotate(a);
      c.fillStyle = "#111"; c.fillRect(-20, -18, 12, 36); c.fillRect(9, -18, 12, 36);
      c.fillStyle = color; c.fillRect(-24, -13, 48, 26); c.fillStyle = "#fff"; c.fillRect(4, -9, 9, 18);
      c.restore();
    };
    if (g.ghost && g.t > 0) { const p = g.ghost.p[Math.floor((g.t - g.lapStart) * 5)]; if (p) car(p[0], p[1], p[2], "#43d6c6", 0.45); }
    if (g.shown) car(g.shown.x, g.shown.y, g.shown.a, "#43d6c6", 1);
    car(g.x, g.y, g.a, g.boost ? "#ffd166" : "#ff6b86", 1);
    c.restore();
    // snow on the snow map, rain on some days
    const snow = g.map === "snow", rain = !snow && new Date().getDate() % 4 === 0;
    if (snow || rain) {
      c.fillStyle = snow ? "#fff" : "rgba(160,200,255,.6)";
      for (let i = 0; i < 70; i++) c.fillRect((i * 97 + g.t * (snow ? 15 : 40)) % w, (i * 53 + g.t * (snow ? 60 : 500)) % h, snow ? 4 : 1.5, snow ? 4 : 14);
    }
    c.fillStyle = "rgba(0,0,0,.6)"; c.fillRect(8, 56, w - 16, 30);
    c.fillStyle = "#fff"; c.font = "bold 14px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
    const place = g.net && g.other && g.shown ? " · love " + Math.round(Math.hypot(g.shown.x - g.x, g.shown.y - g.y) / 10) + " m" : "";
    c.fillText("Lap " + Math.min(LAPS, g.lap + 1) + "/" + LAPS + " · " + Math.max(0, g.t).toFixed(1) + " s" + place, w / 2, 71);
    if (g.net) { c.fillStyle = "#fff"; c.fillRect(8, 90, 100, 8); c.fillStyle = "#ff6b86"; c.fillRect(8, 90, g.love * 100, 8); }
    c.save(); c.translate(w - 90, 96); c.scale(0.08, 0.08); c.fillStyle = "rgba(0,0,0,.5)"; c.fillRect(0, 0, 1000, 1400);
    path(); c.strokeStyle = "#fff"; c.lineWidth = 40; c.stroke();
    [[g.shown, "#43d6c6"], [g, "#ff6b86"]].forEach(([p, color]) => { if (p) { c.fillStyle = color; c.beginPath(); c.arc(p.x, p.y, 70, 0, 7); c.fill(); } });
    c.restore();
    if (g.t < 0.8) { c.fillStyle = "#fff"; c.strokeStyle = "#000"; c.font = "bold 72px sans-serif"; const text = g.t < 0 ? String(Math.min(3, Math.ceil(-g.t))) : "GO!"; c.lineWidth = 6; c.strokeText(text, w / 2, h / 2 - 80); c.fillText(text, w / 2, h / 2 - 80); }
    if (g.done && g.net && !g.result) { c.fillStyle = "#fff"; c.font = "bold 22px sans-serif"; c.fillText("Finished! Waiting for your love…", w / 2, h / 2); }
  }

  // ---------- Open and close ----------
  function open() {
    const song = $("bg-audio");
    resumeSong = !!song && !song.paused; if (song) song.pause();
    if (document.documentElement.getAttribute("data-theme") === "christmas" || document.body.getAttribute("data-theme") === "christmas") map = "snow";
    root.classList.remove("hidden");
    menu();
  }
  function exit() {
    stopGame(); leaveRoom(); soundOff();
    root.classList.add("hidden");
    if (resumeSong) $("bg-audio").play().catch(() => {});
  }
  close.onclick = exit;
  window.omLapGame = () => game;
  const card = $("lap-btn");
  if (card) card.onclick = open;
})();
