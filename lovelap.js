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
    "#lap-knob{position:absolute;left:42px;top:42px;width:56px;height:56px;border-radius:50%;background:#ff6b86}" +
    "#lap canvas.gcv{width:100%;height:190px;border-radius:18px;background:#241720;margin-bottom:6px}#lap canvas.gth{width:96px;height:42px;flex:none}" +
    "#lap button.gmini{display:flex;align-items:center;gap:12px;width:100%;margin:10px 0;text-align:left;background:#2a1b23;border:1px solid #4a2f3b}" +
    "#lap button.sw{width:34px;height:34px;padding:0;margin:5px;border:3px solid #1b1218;box-shadow:0 0 0 1.5px #4a2f3b}#lap button.sw.on{box-shadow:0 0 0 3px #ff6b86}" +
    "#lap .grow{display:flex;align-items:center;gap:10px;font-size:12px;margin:5px 4px;text-align:left}#lap .grow span{width:74px;color:#d8b9c4}#lap .gbar{flex:1;height:7px;border-radius:9px;background:#3a2832;overflow:hidden}#lap .gbar i{display:block;height:100%;background:#ff6b86;border-radius:9px}" +
    "#lap.man canvas{height:calc(100% - 214px)}" +
    "#lap-pad{position:absolute;left:0;right:0;bottom:0;height:214px;display:flex;justify-content:space-between;align-items:flex-end;gap:4px;box-sizing:border-box;padding:0 max(8px,env(safe-area-inset-right)) 14px max(8px,env(safe-area-inset-left));user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}" +
    "#lap-wheel{width:104px;height:104px;flex:none;touch-action:none}#lap-wheel svg{width:100%;height:100%;display:block}#lap-pad .rt{display:flex;align-items:flex-end;gap:8px}" +
    "#lap-shift{position:relative;width:54px;height:184px;border-radius:16px;background:#2a1b23;border:2px solid #4a2f3b;touch-action:none;box-sizing:border-box}#lap-shift .rail{position:absolute;left:50%;top:8%;bottom:8%;width:6px;margin-left:-3px;border-radius:4px;background:#4a2f3b}" +
    "#lap-shift .n{position:absolute;left:0;right:0;text-align:center;transform:translateY(-50%);font:700 11px Poppins,sans-serif;color:#b99aa8;pointer-events:none}#lap-shift .n.on{color:#ff6b86}" +
    "#lap-knob2{position:absolute;left:50%;width:36px;height:36px;margin-left:-18px;transform:translateY(-50%);border-radius:50%;background:#ff6b86;color:#2a0f18;font:800 16px/36px Poppins,sans-serif;text-align:center;transition:top .12s;pointer-events:none}#lap-knob2.drag{transition:none}" +
    "#lap-pad .pd{display:flex;gap:6px}#lap-pad .pd button{width:50px;height:92px;border-radius:14px;padding:0;margin:0;font-size:10px;letter-spacing:.04em;touch-action:none;user-select:none;-webkit-user-select:none}#lap-pad .pd button.down{transform:translateY(5px);filter:brightness(1.25)}" +
    "@media (orientation:landscape){#lap.race canvas,#lap.man canvas{position:absolute;left:0;top:0;width:100%;height:100%}" +
    "#lap.race #lap-stick{left:max(28px,env(safe-area-inset-left));bottom:22px;margin-left:0}" +
    "#lap.man #lap-pad{top:0;height:auto;pointer-events:none;padding-bottom:16px}#lap.man #lap-pad>*{pointer-events:auto}#lap-wheel{width:150px;height:150px}#lap-shift{width:60px;height:214px}#lap-pad .pd button{width:64px;height:124px}}";
  document.head.appendChild(css);
  const root = make("div", "", "hidden"); root.id = "lap";
  const close = make("button", "✕ Exit"); close.id = "lap-close";
  const mute = make("button", ""); mute.id = "lap-mute";
  const screen = make("div");
  screen.style.height = "100%";
  root.append(close, mute, screen);
  document.body.appendChild(root);

  // ---------- Sound, all made in code ----------
  // STAGE 1: sports-car engine. Layered saws at a six-cylinder firing rate, a growl shaper, intake roar,
  // a virtual 5-speed box (revs climb and drop at every shift), exhaust pops, turbo blow-off and tyre squeal.
  // Tuning knobs: the three "vol" numbers in engineUpdate (loudness), "* 3" in engineUpdate (pitch), 2.6 below (growl).
  let ac = null, master = null, noiseBuf = null, eng = null, engine = null, engineGain = null, musicTimer = null, cutUntil = 0, muted = store("lapMute") === "1";
  const out = () => master || ac.destination;
  function tone(freq, secs, delay, vol, type, slide) {
    if (!ac || muted) return;
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + (delay || 0);
    o.type = type || "triangle"; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.linearRampToValueAtTime(Math.max(20, freq + slide), t + secs);
    g.gain.setValueAtTime(vol || 0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + secs);
    o.connect(g); g.connect(out()); o.start(t); o.stop(t + secs);
  }
  function burst(secs, vol, freq, type, delay) {
    if (!ac || muted || !noiseBuf) return;
    const t = ac.currentTime + (delay || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = type || "lowpass"; f.frequency.value = freq || 800;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + secs);
    s.connect(f); f.connect(g); g.connect(out()); s.start(t, Math.random()); s.stop(t + secs);
  }
  const sfx = {
    clunk() { tone(85, 0.14, 0, 0.5, "sine", -45); burst(0.05, 0.25, 1500, "bandpass"); },
    pop() { burst(0.06, 0.45, 2000, "bandpass"); tone(140, 0.07, 0, 0.18, "square", -60); },
    burble() { for (let i = 0; i < 3; i++) burst(0.05, 0.3, 1700, "bandpass", i * 0.07 + Math.random() * 0.03); },
    blow() { burst(0.35, 0.18, 4200, "highpass"); },
    turbo() { tone(300, 0.45, 0, 0.07, "sawtooth", 700); burst(0.5, 0.14, 3200, "bandpass"); },
    bubble() { tone(660, 0.12, 0, 0.2, "sine"); tone(990, 0.16, 0.09, 0.2, "sine"); tone(1320, 0.2, 0.18, 0.18, "sine"); },
    shieldPop() { burst(0.08, 0.4, 3500, "highpass"); tone(1400, 0.12, 0, 0.15, "sine", -800); },
    skid() { burst(0.45, 0.3, 2400, "bandpass"); tone(400, 0.4, 0, 0.05, "sawtooth", -150); },
    bump() { tone(110, 0.16, 0, 0.5, "sine", -60); burst(0.07, 0.3, 900); },
    mud() { burst(0.3, 0.35, 500); },
    grind() { tone(140, 0.3, 0, 0.14, "sawtooth"); burst(0.3, 0.3, 2600, "bandpass"); },
    stall() { tone(170, 0.6, 0, 0.22, "sawtooth", -140); burst(0.15, 0.2, 300); },
    start() { tone(90, 0.5, 0, 0.2, "sawtooth", 120); burst(0.4, 0.15, 500); }
  };
  function soundOn() {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 6; comp.attack.value = 0.004; comp.release.value = 0.12;
      master = ac.createGain(); master.gain.value = muted ? 0 : 1; master.connect(comp); comp.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 1.5, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    ac.resume();
    if (engine) return;
    const osc = (type, gain) => { const o = ac.createOscillator(), gn = ac.createGain(); o.type = type; gn.gain.value = gain; o.connect(gn); o.start(); return { o: o, gn: gn }; };
    const v = [osc("sawtooth", 0.5), osc("sawtooth", 0.35), osc("square", 0.16), osc("sine", 0.4)], mix = ac.createGain();
    v.forEach(x => x.gn.connect(mix));
    const sh = ac.createWaveShaper(), cur = new Float32Array(512);
    for (let i = 0; i < 512; i++) cur[i] = Math.tanh((i / 256 - 1) * 2.6);
    sh.curve = cur;
    const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 800; lp.Q.value = 3;
    const pk = ac.createBiquadFilter(); pk.type = "peaking"; pk.frequency.value = 1200; pk.gain.value = 6; pk.Q.value = 1.2;
    const g = ac.createGain(); g.gain.value = 0;
    mix.connect(sh); sh.connect(lp); lp.connect(pk); pk.connect(g); g.connect(master);
    const srcs = [], loop = (freq, q) => {
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), gn = ac.createGain();
      s.buffer = noiseBuf; s.loop = true; f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q; gn.gain.value = 0;
      s.connect(f); f.connect(gn); gn.connect(master); s.start(); srcs.push(s); return { f: f, g: gn };
    };
    eng = { v: v, lp: lp, pk: pk, g: g, roar: loop(500, 0.8), rumble: loop(240, 1), squeal: loop(2100, 9), srcs: srcs };
    engine = eng; engineGain = g;
    let n = 0;
    musicTimer = setInterval(() => tone([262, 330, 392, 330, 294, 349, 440, 349][n++ % 8], 0.3, 0, 0.03, "sine"), 320);
  }
  function soundOff() {
    clearInterval(musicTimer);
    if (eng) { eng.v.forEach(x => x.o.stop()); eng.srcs.forEach(s => s.stop()); }
    eng = null; engine = null; engineGain = null;
  }
  function engineSilence() {
    if (!eng) return;
    [eng.g, eng.roar.g, eng.rumble.g, eng.squeal.g].forEach(n => n.gain.value = 0);
  }
  // virtual 5-speed gearbox: speed bands per gear (game speed units, top speed is about 380 with a boost)
  const GEAR_LO = [0, 0, 70, 130, 190, 250], GEAR_HI = [0, 70, 130, 190, 250, 340];
  function engineUpdate(g, grass, push, dt) {
    if (!eng) return;
    const t = ac.currentTime, sp = Math.abs(g.speed);
    g.gear = g.gear || 1; g.rpm = g.rpm || 900;
    const MAN = g.man;
    if (MAN) { g.rpm = MAN.rpmShow; g.gear = Math.max(1, MAN.gear); }
    if (!MAN) {
    if (g.gear < 5 && sp > GEAR_HI[g.gear]) { g.gear++; cutUntil = t + 0.09; sfx.clunk(); }
    else if (g.gear > 1 && sp < GEAR_LO[g.gear] - 12) { g.gear--; g.rpm = Math.min(7000, g.rpm + 1600); if (push < 0.2) sfx.burble(); }
    const band = Math.min(1, Math.max(0, (sp - GEAR_LO[g.gear]) / (GEAR_HI[g.gear] - GEAR_LO[g.gear])));
    const launch = sp < 60 ? 900 + push * 4200 * (1 - sp / 60) : 0;
    g.rpm += (Math.max(1100 + band * 5400, launch, 900) - g.rpm) * Math.min(1, dt * 9);
    }
    if (g.pushPrev > 0.8 && push < 0.4 && sp > 120) sfx.blow();
    g.pushPrev = push;
    if (push < 0.1 && g.rpm > 3500 && sp > 100 && Math.random() < dt * 5) { if (Math.random() < 0.5) sfx.pop(); else sfx.burble(); }
    const rpm = g.rpm, f = rpm / 60 * 3, quiet = muted || g.done || (MAN && MAN.stalled);
    [f, f * 1.012, f * 2, f * 0.5].forEach((x, i) => eng.v[i].o.frequency.setTargetAtTime(x, t, 0.025));
    eng.lp.frequency.setTargetAtTime(500 + rpm * 0.55 * (0.35 + push * 0.65) + push * 900, t, 0.04);
    eng.pk.frequency.setTargetAtTime(700 + rpm * 0.25, t, 0.05);
    let vol = quiet ? 0 : 0.10 + push * 0.10 + rpm / 8000 * 0.06;
    if (MAN && MAN.lim) vol *= Math.sin(t * 150) > 0 ? 1 : 0.3;
    if (t < cutUntil) vol = 0;
    eng.g.gain.setTargetAtTime(vol, t, t < cutUntil ? 0.004 : 0.05);
    eng.roar.f.frequency.setTargetAtTime(400 + rpm * 0.35, t, 0.06);
    eng.roar.g.gain.setTargetAtTime(quiet ? 0 : push * 0.09 * (rpm / 8000 + 0.3), t, 0.06);
    eng.rumble.g.gain.setTargetAtTime(grass && !quiet ? Math.min(1, sp / 300) * 0.12 : 0, t, 0.08);
    const lat = Math.abs(-g.vx * Math.sin(g.a) + g.vy * Math.cos(g.a));
    eng.squeal.g.gain.setTargetAtTime(quiet ? 0 : Math.min(1, Math.max(0, (lat - 40) / 90)) * 0.09, t, 0.05);
  }
  function showMute() { mute.textContent = muted ? "🔇" : "🔊"; }
  mute.onclick = () => { muted = !muted; store("lapMute", muted ? "1" : "0"); if (master) master.gain.value = muted ? 0 : 1; showMute(); };
  showMute();

  // ---------- Setup screen ----------
  let map = "sunny", team = false, ghostWho = "mine", game = null, unsub = null, resumeSong = false;
  let manual = store("lapManual") === "1", assist = store("lapAssist") === "1", land = store("lapLand") !== "0";
  function leaveRoom() { if (unsub) unsub(); unsub = null; }
  function stopGame() { if (game) cancelAnimationFrame(game.frame); game = null; engineSilence(); }
  // STAGE 5: sideways screen while racing. In the app this uses Capacitor's screen-orientation plugin; in a browser it tries the web lock.
  let orient = null;
  function lockLand(on) {
    try {
      const C = window.Capacitor;
      if (C && C.isNativePlatform && C.isNativePlatform() && C.registerPlugin) {
        orient = orient || C.registerPlugin("ScreenOrientation");
        const r = on ? orient.lock({ orientation: "landscape" }) : orient.unlock();
        if (r && r.catch) r.catch(() => {});
      } else if (screen.orientation) {
        const r = on ? screen.orientation.lock("landscape") : (screen.orientation.unlock(), null);
        if (r && r.catch) r.catch(() => {});
      }
    } catch (e) {}
  }
  const keyFlag = (e, v) => {
    const g = game; if (!g || !g.man || root.classList.contains("hidden")) return false;
    const M = g.man, c = e.code; let used = true;
    if (c === "KeyW" || c === "ArrowUp") M.gas = v;
    else if (c === "KeyS" || c === "ArrowDown") M.brake = v;
    else if (c === "ShiftLeft" || c === "ShiftRight" || c === "Space" || c === "ControlLeft") M.clutchIn = v;
    else if (c === "KeyA" || c === "ArrowLeft") M.kl = v;
    else if (c === "KeyD" || c === "ArrowRight") M.kr = v;
    else if (v && !e.repeat && /^Digit[1-5]$/.test(c)) shiftTo(g, +c.slice(5));
    else if (v && !e.repeat && c === "KeyN") shiftTo(g, 0);
    else if (v && !e.repeat && c === "KeyR") shiftTo(g, -1);
    else used = false;
    return used;
  };
  addEventListener("keydown", e => { if (keyFlag(e, true)) { soundOn(); e.preventDefault(); } });
  addEventListener("keyup", e => { if (keyFlag(e, false)) e.preventDefault(); });

  function menu(message) {
    stopGame(); leaveRoom(); lockLand(false); root.classList.remove("race", "man");
    screen.innerHTML = "";
    const page = make("div", "", "page");
    const lk = getLook(), gcard = make("button", "", "gmini"), thumb = make("canvas", "", "gth");
    thumb.width = 192; thumb.height = 84; drawCar(thumb.getContext("2d"), 96, 42, -0.3, lk, 1, { scale: 1.6 });
    gcard.append(thumb, make("span", "Your car: " + TYPES[lk.t].name + ", " + COLORS[lk.c][0] + ". Tap to change it.")); gcard.onclick = garage;
    page.append(make("h2", "Love Lap Racing 🏎️"), make("p", "Drag the joystick to steer. 3 laps. Hearts and yellow pads boost you, puddles slow you. Drive close to fill the love meter."), gcard);
    const row = (items, current, pick) => {
      const div = make("div");
      items.forEach(([id, label]) => { const b = make("button", label, id === current ? "on" : ""); b.onclick = () => { pick(id); menu(); }; div.appendChild(b); });
      page.appendChild(div);
    };
    row(Object.keys(MAPS).map(k => [k, MAPS[k].name]), map, v => map = v);
    page.appendChild(make("h3", "Controls"));
    row([["stick", "Stick (easy)"], ["manual", "Manual gearbox"]], manual ? "manual" : "stick", v => { manual = v === "manual"; store("lapManual", manual ? "1" : "0"); });
    if (manual) {
      const ab = make("button", "Beginner assist: " + (assist ? "on" : "off"), assist ? "on" : "");
      ab.onclick = () => { assist = !assist; store("lapAssist", assist ? "1" : "0"); menu(); };
      page.append(ab, make("p", "Hold CLUTCH, slide the lever to 1, then ease off the clutch as you press GAS. Assist works the clutch for you and never stalls."));
    }
    row([["land", "Sideways screen"], ["port", "Upright screen"]], land ? "land" : "port", v => { land = v === "land"; store("lapLand", land ? "1" : "0"); });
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
    root.classList.add("race"); root.classList.toggle("man", manual); lockLand(land);
    screen.append(canvas); if (!manual) screen.append(stick);
    const track = buildTrack(MAPS[map].pts), N = track.length;
    const start = beside(track, 0, net && !net.isHost ? 30 : -30);
    const g = game = { net: net, map: map, track: track, x: start.x, y: start.y, a: start.a, vx: 0, vy: 0, speed: 0, idx: 0, lap: 0, half: false,
      boost: 0, love: 0, joy: { x: 0, y: 0 }, other: null, shown: null, ghost: null, rec: [], lapStart: 0, t: -3.5, sent: 0, beep: 4, done: 0, taken: {}, last: performance.now() };
    g.scene = buildScene(map);
    g.look = getLook(); g.st = CAR_STATS_ON ? TYPES[g.look.t] : { top: 1, acc: 1, grip: 1, off: 0.75 };
    if (!net) loadGhost(g);
    const photos = ((window.omRace && window.omRace.photos()) || []).slice().sort(() => Math.random() - 0.5).slice(0, 5);
    g.boards = photos.map((url, i) => { const img = new Image(); img.src = url.replace("/upload/", "/upload/c_fill,w_160,h_120,q_auto/"); return { img: img, at: beside(track, 15 + i * 38, i % 2 ? ROAD + 70 : -ROAD - 70) }; });
    g.hearts = [25, 70, 115, 160].map(i => beside(track, i, (i % 3 - 1) * 35));
    g.pads = [48, 138].map(i => beside(track, i, 0));
    g.puddles = [92, 180].map(i => beside(track, i, 25));
    // STAGE 4: a power-up (rose bubble) and three traps (oil, mud, cones). Same spots on both phones.
    g.bubbles = [12, 102].map((i, k) => beside(track, i, k ? -25 : 25));
    g.oils = [36, 126].map((i, k) => beside(track, i, k ? 28 : -28));
    g.muds = [60, 170].map((i, k) => beside(track, i, k ? -30 : 30));
    g.cones = []; [80, 148].forEach(i => [-42, 0, 42].forEach(o => g.cones.push(beside(track, i + (o === 0 ? 1 : 0), o))));
    g.takenB = {}; g.coneT = {}; g.shield = 0; g.slick = 0; g.immune = 0; g.wasMud = false; g.msg = null;
    if (manual) { g.man = newMan(); g.man.assist = assist; buildPad(g); }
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
      if (g.pad) g.pad(dt);
      update(g, dt); draw(g, canvas);
      g.frame = requestAnimationFrame(loop);
    };
    g.frame = requestAnimationFrame(loop);
  }

  // ---------- STAGE 5: manual gearbox ----------
  // Pedals, a steering wheel and a lever (R N 1-5). Hold CLUTCH to change gear, ease it up as you press GAS.
  // Tuning knobs: RATIO (gear ratios), RED (rev limit), 40 (engine power), 0.04 (drag), 3.4 (steering speed), 480 and 0.25 (stalling).
  const RATIO = { "-1": -3.2, 0: 0, 1: 3.4, 2: 2.3, 3: 1.7, 4: 1.3, 5: 1.0 }, IDLE = 900, RED = 7000, GEARS = [1, 2, 3, 4, 5, 0, -1];
  const gname = n => n === -1 ? "R" : n === 0 ? "N" : String(n);
  const sstep = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  function newMan() {
    return { gear: 0, c: 0, rpm: IDLE, free: IDLE, rpmShow: IDLE, thr: 0, brk: 0, steer: 0, wheel: 0, wheelHeld: false, key: 0, stalled: false, stallT: 0, restartT: 0, dip: 0,
      gas: false, brake: false, clutchIn: false, kl: false, kr: false, assist: false, lim: false, coach: "", coachAl: false, coachUntil: 0 };
  }
  function shiftTo(g, gn) {
    const M = g.man; if (!M || g.done || gn === M.gear) return !!M;
    const clutchIn = M.c > 0.7;
    if (!clutchIn && !M.assist) { sfx.grind(); say(g, "Hold the CLUTCH to change gear"); return false; }
    if (gn === -1 && g.speed > 25) { say(g, "Stop before reverse"); return false; }
    if (gn > 0 && g.speed < -25) { say(g, "Stop before driving forward"); return false; }
    if (!clutchIn) M.dip = 0.3;
    const old = M.gear; M.gear = gn;
    sfx.clunk(); if (ac) cutUntil = ac.currentTime + 0.09;
    if (gn > 0 && old > gn && M.rpm > 4500 && !M.stalled) sfx.pop();
    return true;
  }
  function manualStep(g, dt, max, racing) {
    const M = g.man, st = g.st, ratio = RATIO[M.gear] || 0, done = !!g.done;
    M.key = (M.kr ? 1 : 0) - (M.kl ? 1 : 0);
    const wheelOn = Math.abs(M.wheel) > 0.02, tgt = wheelOn ? M.wheel : M.key;
    M.steer += (tgt - M.steer) * Math.min(1, dt * (wheelOn ? 30 : 8));
    M.thr += ((M.gas && !done ? 1 : 0) - M.thr) * Math.min(1, dt * 9);
    M.brk += ((M.brake ? 1 : done ? 0.35 : 0) - M.brk) * Math.min(1, dt * 9);
    if (M.clutchIn || M.dip > 0) M.c += (1 - M.c) * Math.min(1, dt * 14); else M.c = Math.max(0, M.c - dt * (M.assist ? 3.4 : 1.7));
    if (M.dip > 0) M.dip -= dt;
    const ke = sstep(0.2, 0.8, 1 - M.c), top = 260 * st.top * (1 + 0.45 * Math.min(1, g.boost * 2));
    const wheelRpm = Math.abs(g.speed) / top * Math.abs(ratio) * 6600;
    if (M.stalled) {
      M.rpm += (0 - M.rpm) * Math.min(1, dt * 6); M.free = M.rpm;
      if (M.assist) M.stalled = false;
      else if (M.c > 0.75) { M.restartT += dt; if (M.restartT > 0.4) { M.stalled = false; M.free = M.rpm = IDLE; M.restartT = 0; sfx.start(); say(g, "Engine running"); } }
      else M.restartT = 0;
    } else {
      M.free += ((IDLE + M.thr * (RED + 200 - IDLE)) - M.free) * Math.min(1, dt * (M.thr > 0.05 ? 7 : 4));
      if (ratio) { M.free += (wheelRpm - M.free) * ke * Math.min(1, dt * 10); M.rpm = M.free * (1 - ke) + wheelRpm * ke; } else M.rpm = M.free;
      if (!M.assist && ratio && ke > 0.85 && wheelRpm < 480 && racing) {
        if (M.thr < 0.25) M.stallT += dt; else M.stallT = Math.max(0, M.stallT - dt * 2);
        if (M.stallT > 0.25) { M.stalled = true; M.stallT = 0; sfx.stall(); say(g, "Engine stalled. Hold CLUTCH to restart."); }
      } else M.stallT = Math.max(0, M.stallT - dt * 3);
    }
    M.lim = !M.stalled && M.thr > 0.5 && M.rpm > RED - 150;
    M.rpmShow += ((M.stalled ? 0 : Math.max(M.rpm, 650)) - M.rpmShow) * Math.min(1, dt * 14);
    if (racing) {
      let a = 0;
      if (!M.stalled && ratio && ke > 0) {
        const tqr = Math.max(M.rpm, M.free * 0.75), tq = Math.max(0.45, Math.min(1, 1 - 0.5 * ((tqr - 4800) / 3200) ** 2));
        if (!(wheelRpm > RED || M.rpm > RED + 100)) a += Math.sign(ratio) * M.thr * tq * ke * Math.abs(ratio) * 40 * st.top * st.acc * (g.boost > 0 ? 1.5 : 1);
      }
      a -= g.speed * 0.04;
      if (ratio && !M.stalled && M.thr < 0.08 && Math.abs(g.speed) > 2) a -= Math.sign(g.speed) * ke * Math.abs(ratio) * 6 * Math.min(1, M.rpm / 3000);
      if (M.stalled && ratio && Math.abs(g.speed) > 2) a -= Math.sign(g.speed) * ke * Math.abs(ratio) * 20;
      if (wheelRpm > RED + 700 && ke > 0.3 && !M.stalled) a -= Math.sign(g.speed) * (wheelRpm - RED - 700) * 0.04 * ke;
      g.speed += a * dt;
      if (M.brk > 0.02) { const d = M.brk * 150 * dt; g.speed = Math.abs(g.speed) <= d ? 0 : g.speed - Math.sign(g.speed) * d; }
      g.speed -= Math.sign(g.speed) * Math.min(Math.abs(g.speed), 2.5 * dt);
      if (Math.abs(g.speed) > max) g.speed += (Math.sign(g.speed) * max - g.speed) * Math.min(1, dt * 3);
      const sp = Math.abs(g.speed), rate = 3.4 * Math.min(1, sp / 55) * (1 - 0.4 * Math.min(1, sp / 320));
      g.a += M.steer * rate * (g.speed < 0 ? -1 : 1) * dt;
    }
    // coach line
    let m = "", al = false;
    if (M.stalled) { m = "Stalled! Hold CLUTCH to restart."; al = true; }
    else if (M.gear === 0 && Math.abs(g.speed) < 10) m = M.assist ? "Slide the lever up to 1, then GAS." : M.c > 0.7 ? "Now slide the lever up to 1." : "Hold CLUTCH and pick gear 1.";
    else if (M.gear === 1 && Math.abs(g.speed) < 8 && M.thr < 0.2 && !M.assist && M.c < 0.5) m = "Press GAS as the clutch rises.";
    else if (M.rpm > 6300 && M.gear > 0 && M.gear < 5 && M.thr > 0.3) { m = M.assist ? "Revs high. Shift up." : "Revs high. Clutch in, shift up."; al = true; }
    else if (M.rpm < 1500 && g.speed > 40 && M.gear > 1) { m = "Revs low. Shift down."; al = true; }
    if (done) m = "";
    if (m !== M.coach && (g.t > M.coachUntil || al || !m)) { M.coach = m; M.coachAl = al; M.coachUntil = g.t + 1; }
  }
  function buildPad(g) {
    const M = g.man, pad = make("div"); pad.id = "lap-pad";
    const wheel = make("div"); wheel.id = "lap-wheel";
    wheel.innerHTML = '<svg viewBox="-60 -60 120 120"><g id="lap-wsvg"><circle r="50" fill="#2a1b23" fill-opacity=".55"/><circle r="50" fill="none" stroke="#ff8fb0" stroke-width="9"/><path d="M-50 0H-12M50 0H12M0 12V50" stroke="#ff8fb0" stroke-width="8" stroke-linecap="round"/><circle r="13" fill="#ff6b86"/><path d="M0-50v12" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g></svg>';
    const wsvg = wheel.querySelector("#lap-wsvg"), MAXA = 1.75;
    let held = null, ang0 = 0, w0 = 0, wa = 0;
    const angOf = e => { const r = wheel.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)); };
    wheel.onpointerdown = e => { soundOn(); held = e.pointerId; try { wheel.setPointerCapture(e.pointerId); } catch (_) {} ang0 = angOf(e); w0 = wa; M.wheelHeld = true; };
    wheel.onpointermove = e => { if (e.pointerId !== held) return; let d = angOf(e) - ang0; d = Math.atan2(Math.sin(d), Math.cos(d)); wa = Math.max(-MAXA, Math.min(MAXA, w0 + d)); M.wheel = wa / MAXA; };
    wheel.onpointerup = wheel.onpointercancel = e => { if (e.pointerId === held) { held = null; M.wheelHeld = false; } };
    const rt = make("div", "", "rt"), sh = make("div"); sh.id = "lap-shift"; sh.appendChild(make("div", "", "rail"));
    const notes = GEARS.map((n, i) => { const d = make("div", gname(n), "n"); d.style.top = (8 + i * 14) + "%"; sh.appendChild(d); return d; });
    const knob2 = make("div", "N"); knob2.id = "lap-knob2"; sh.appendChild(knob2);
    let sid = null;
    const pct = e => { const r = sh.getBoundingClientRect(); return Math.max(8, Math.min(92, (e.clientY - r.top) / r.height * 100)); };
    sh.onpointerdown = e => { soundOn(); sid = e.pointerId; try { sh.setPointerCapture(e.pointerId); } catch (_) {} knob2.classList.add("drag"); knob2.style.top = pct(e) + "%"; };
    sh.onpointermove = e => { if (e.pointerId === sid) knob2.style.top = pct(e) + "%"; };
    sh.onpointerup = e => { if (e.pointerId !== sid) return; sid = null; knob2.classList.remove("drag"); shiftTo(g, GEARS[Math.round((pct(e) - 8) / 14)]); };
    sh.onpointercancel = e => { if (e.pointerId === sid) { sid = null; knob2.classList.remove("drag"); } };
    const pd = make("div", "", "pd");
    [["clutch", "CLUTCH", "#a99bf0"], ["brake", "BRAKE", "#f0667c"], ["gas", "GAS", "#ff6b86"]].forEach(([k, label, col]) => {
      const b = make("button", label); b.style.background = col; b.style.color = "#1b1218";
      const on = v => { if (k === "clutch") M.clutchIn = v; else if (k === "brake") M.brake = v; else M.gas = v; b.classList.toggle("down", v); };
      b.onpointerdown = e => { soundOn(); try { b.setPointerCapture(e.pointerId); } catch (_) {} on(true); };
      b.onpointerup = b.onpointercancel = () => on(false);
      b.oncontextmenu = e => e.preventDefault();
      pd.appendChild(b);
    });
    rt.append(sh, pd); pad.append(wheel, rt); pad.oncontextmenu = e => e.preventDefault(); screen.appendChild(pad);
    g.pad = dt => {
      if (!M.wheelHeld) { wa *= Math.max(0, 1 - dt * 9); if (Math.abs(wa) < 0.004) wa = 0; M.wheel = wa / MAXA; }
      wsvg.setAttribute("transform", "rotate(" + (wa * 57.3).toFixed(1) + ")");
      if (sid === null) knob2.style.top = (8 + GEARS.indexOf(M.gear) * 14) + "%";
      knob2.textContent = gname(M.gear); notes.forEach((d, i) => d.classList.toggle("on", GEARS[i] === M.gear));
    };
  }

  function say(g, text) { g.msg = { text: text, until: g.t + 1.8 }; }
  function popShield(g, secs) { g.shield = 0; g.immune = g.t + (secs || 1.5); say(g, "Bubble popped. Trap blocked!"); sfx.shieldPop(); }

  function update(g, dt) {
    const m = MAPS[g.map], N = g.track.length;
    g.t += dt;
    if (g.t < 0) { const n = Math.ceil(g.t * -1); if (n < g.beep && n <= 3) { g.beep = n; tone(440, 0.2); } if (g.man) manualStep(g, dt, 0, false); engineUpdate(g, false, g.man ? g.man.thr : Math.min(1, Math.hypot(g.joy.x, g.joy.y)), dt); return; }
    if (g.beep) { g.beep = 0; tone(880, 0.5, 0, 0.25); }
    const push = g.done ? 0 : Math.min(1, Math.hypot(g.joy.x, g.joy.y));
    let near = 0, best = 1e9;
    g.track.forEach((p, i) => { const d = (p[0] - g.x) ** 2 + (p[1] - g.y) ** 2; if (d < best) { best = d; near = i; } });
    const grass = Math.sqrt(best) > ROAD, hit = (p, r) => Math.hypot(p.x - g.x, p.y - g.y) < r;
    g.hearts.forEach((h, i) => { if ((g.taken[i] || 0) < g.t && hit(h, 34)) { g.taken[i] = g.t + 8; g.boost = 1.5; tone(990, 0.15); tone(1320, 0.2, 0.08); sfx.turbo(); } });
    if (g.pads.some(p => hit(p, 40))) { if (g.boost < 0.5) { tone(660, 0.2, 0, 0.15, "square"); sfx.turbo(); } g.boost = 1; }
    const wet = g.puddles.some(p => hit(p, 40));
    // STAGE 4 items
    g.slick = Math.max(0, g.slick - dt);
    g.bubbles.forEach((b, i) => { if (!g.shield && (g.takenB[i] || 0) < g.t && hit(b, 32)) { g.takenB[i] = g.t + 10; g.shield = 1; say(g, "Rose bubble on. It blocks one trap."); sfx.bubble(); } });
    const safe = g.t < g.immune;
    g.oils.forEach(o => { if (!safe && g.slick < 0.3 && hit(o, 40)) { if (g.shield) popShield(g); else { g.slick = 1.4; g.speed *= 0.85; say(g, "Slippery! Ease off the stick."); sfx.skid(); } } });
    const inMud = g.muds.some(p => hit(p, 44));
    if (inMud && !g.wasMud && !safe) { if (g.shield) popShield(g, 2.5); else { say(g, "Mud! You slow down."); sfx.mud(); } }
    g.wasMud = inMud;
    const mud = inMud && g.t >= g.immune;
    g.cones.forEach((p, i) => { if ((g.coneT[i] || 0) < g.t && hit(p, 22)) { g.coneT[i] = g.t + 6; if (safe) sfx.bump(); else if (g.shield) popShield(g); else { g.speed *= 0.55; g.vx *= 0.6; g.vy *= 0.6; say(g, "Bump!"); sfx.bump(); } } });
    g.boost = Math.max(0, g.boost - dt);
    const st = g.st, max = 260 * st.top * (grass ? Math.min(0.6, 0.45 * st.off / 0.75) : wet ? 0.45 : mud ? 0.35 : 1) * (g.boost ? 1.45 : 1);
    if (g.man) manualStep(g, dt, max, true);
    else {
      if (push > 0.1) {
        const want = Math.atan2(g.joy.y, g.joy.x), turn = Math.atan2(Math.sin(want - g.a), Math.cos(want - g.a));
        g.a += Math.max(-4.5 * dt, Math.min(4.5 * dt, turn));
      }
      g.speed += ((push > 0.1 ? max * push : 0) - g.speed) * Math.min(1, dt * 2.5 * st.acc);
    }
    const grip = Math.min(1, m.grip * st.grip * (g.slick > 0 ? 0.12 : 1) * dt);
    g.vx += (Math.cos(g.a) * g.speed - g.vx) * grip; g.vy += (Math.sin(g.a) * g.speed - g.vy) * grip;
    g.x = Math.max(20, Math.min(980, g.x + g.vx * dt)); g.y = Math.max(20, Math.min(1380, g.y + g.vy * dt));
    engineUpdate(g, grass, g.man ? g.man.thr : push, dt);

    // laps only count after passing the far half of the track
    if (!grass) {
      if (near > N * 0.45 && near < N * 0.65) g.half = true;
      if (g.half && near < 15) {
        g.half = false; g.lap++; tone(784, 0.2); tone(1047, 0.3, 0.12);
        if (!g.net && g.rec.length) saveGhost(g, { time: g.t - g.lapStart, p: g.rec, k: carCode(g.look) });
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
        g.shown.x += (o.x - g.shown.x) * k; g.shown.y += (o.y - g.shown.y) * k; g.shown.a = o.a; g.shown.k = o.k;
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
    const data = { id: g.net.id, x: Math.round(g.x), y: Math.round(g.y), a: +g.a.toFixed(2), f: g.done ? +g.done.toFixed(2) : 0, k: carCode(g.look) };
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
    setTimeout(() => { if (game !== g) return; engineSilence(); screen.innerHTML = ""; screen.appendChild(page); }, 50);
  }

  // ---------- Drawing ----------
  // ---------- STAGE 2: graphics ----------
  // Each map is painted once into a big picture (grass, trees, road, kerbs, decor) and then only cropped every frame.
  // Live extras: smooth camera, soft shadows, a nicer car, skid marks, smoke, dust, boost flames, sparkles, night lights.
  const WS = 1.25, MS = 0.8, BX = -330, BY = -330, BW = 1660, BH = 2060;
  const sceneCache = { key: null, val: null };
  const mixc = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return "rgb(" + x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(",") + ")"; };
  const rrect = (c, x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const heartAt = (c, x, y, s) => { c.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40 * 6.2832, px = 16 * Math.pow(Math.sin(t), 3), py = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)); i ? c.lineTo(x + px * s, y + py * s) : c.moveTo(x + px * s, y + py * s); } c.closePath(); };
  const seeded = key => { let s = 7; for (let i = 0; i < key.length; i++) s = (s * 31 + key.charCodeAt(i)) | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

  function buildScene(key) {
    if (sceneCache.key === key && sceneCache.val) return sceneCache.val;
    sceneCache.key = null; sceneCache.val = null;
    const m = MAPS[key], track = buildTrack(m.pts), N = track.length, R = seeded(key);
    const cv = make("canvas"); cv.width = Math.ceil(BW * WS); cv.height = Math.ceil(BH * WS);
    const c = cv.getContext("2d"); c.scale(WS, WS); c.translate(-BX, -BY);
    const P = track.map((p, i) => { const a = track[(i + N - 1) % N], b = track[(i + 1) % N], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return { x: p[0], y: p[1], nx: -dy / l, ny: dx / l, tx: dx / l, ty: dy / l }; });
    P.forEach((p, i) => { const a = P[(i + N - 3) % N], b = P[(i + 3) % N]; p.k = Math.abs(Math.atan2(a.tx * b.ty - a.ty * b.tx, a.tx * b.tx + a.ty * b.ty)); });
    const dT = (x, y) => { let d = 1e9; for (let i = 0; i < N; i++) { const q = P[i], e = (x - q.x) * (x - q.x) + (y - q.y) * (y - q.y); if (e < d) d = e; } return Math.sqrt(d); };
    const T = {
      sunny: { base: "#79c873", lt: "#bdf0ae", dk: "#3f9160", sp: ["#6fbf68", "#8fd88a", "#62b35f", "#a4e29a"], run: "#ecdcb4", k1: "#e8314e", k2: "#ffffff" },
      snow: { base: "#eef5fb", lt: "#ffffff", dk: "#bcd2e6", sp: ["#ffffff", "#dbe9f5", "#f4f9fd", "#cfe1ef"], run: "#dfeaf3", k1: "#c1121f", k2: "#ffffff" },
      beach: { base: "#f1d79a", lt: "#fbeac0", dk: "#dcbf7c", sp: ["#e9cd8b", "#f7e2ad", "#dcc07f", "#fff0c8"], run: "#f8e7b8", k1: "#ff6b86", k2: "#ffffff" },
      night: { base: "#0f1022", lt: "#1d2046", dk: "#06071a", sp: ["#191b3a", "#22264d", "#12132c", "#2a2f5c"], run: "#161631", k1: "#43d6c6", k2: "#101028" }
    }[key];
    // ground
    c.fillStyle = T.base; c.fillRect(BX, BY, BW, BH);
    if (key === "beach") {
      c.fillStyle = "#5fb7e6"; c.fillRect(BX, BY, BW, BH);
      for (let i = 0; i < 160; i++) { c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 2; c.beginPath(); c.arc(BX + R() * BW, BY + R() * BH, 14 + R() * 24, 3.6, 5.8); c.stroke(); }
      c.lineJoin = "round"; c.lineCap = "round";
      const line = w => { c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath(); c.lineWidth = w; c.stroke(); };
      c.strokeStyle = "#a8e2f7"; line(2 * (ROAD + 205)); c.strokeStyle = "rgba(255,255,255,.95)"; line(2 * (ROAD + 188)); c.strokeStyle = T.base; line(2 * (ROAD + 176));
    }
    for (let i = 0; i < 110; i++) {
      const x = BX + R() * BW, y = BY + R() * BH, r = 60 + R() * 140, g = c.createRadialGradient(x, y, 0, x, y, r), light = R() > .5;
      if (key === "beach" && dT(x, y) > ROAD + 150) continue;
      g.addColorStop(0, light ? T.lt + "66" : T.dk + "44"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    for (let i = 0; i < 14000; i++) {
      const x = BX + R() * BW, y = BY + R() * BH; if (key === "beach" && dT(x, y) > ROAD + 165) continue;
      c.fillStyle = T.sp[i & 3]; c.globalAlpha = .55; const s = 1 + R() * 2.6; c.fillRect(x, y, s, s * 1.6);
    }
    c.globalAlpha = 1;
    // a free spot inside the loop for a feature
    let spot = null, best = 0;
    for (let x = 60; x < 950; x += 30) for (let y = 60; y < 1340; y += 30) { const d = dT(x, y); if (d > best) { best = d; spot = { x: x, y: y, d: d }; } }
    const feats = [];
    if (spot && spot.d > ROAD + 70) {
      const r = Math.min(110, spot.d - ROAD - 20); feats.push({ x: spot.x, y: spot.y, r: r + 10 });
      if (key === "sunny") {
        const s = r / 34; c.save(); c.translate(5, 6); heartAt(c, spot.x, spot.y + 2, s); c.fillStyle = "rgba(40,90,50,.35)"; c.fill(); c.restore();
        heartAt(c, spot.x, spot.y, s); c.fillStyle = "#ff8fb0"; c.fill(); c.lineWidth = 5; c.strokeStyle = "#ffd1df"; c.stroke();
        for (let i = 0; i < 140; i++) { const a = R() * 6.28, rr2 = Math.sqrt(R()) * r * .8, px = spot.x + Math.cos(a) * rr2 * 1.15, py = spot.y - 3 + Math.sin(a) * rr2 * .9; if (!c.isPointInPath(px, py)) continue; c.fillStyle = ["#fff", "#ff5c8a", "#ffe08a", "#ffc2d4"][i & 3]; c.beginPath(); c.arc(px, py, 1.8 + R() * 1.6, 0, 7); c.fill(); }
      } else if (key === "snow") {
        c.fillStyle = "rgba(120,160,200,.35)"; c.beginPath(); c.ellipse(spot.x + 3, spot.y + 4, r, r * .62, .2, 0, 7); c.fill();
        const g = c.createLinearGradient(spot.x - r, spot.y - r, spot.x + r, spot.y + r); g.addColorStop(0, "#e6f6ff"); g.addColorStop(1, "#a9d6f0"); c.fillStyle = g; c.beginPath(); c.ellipse(spot.x, spot.y, r, r * .62, .2, 0, 7); c.fill();
        c.strokeStyle = "rgba(255,255,255,.8)"; c.lineWidth = 2; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(spot.x - r * .5 + i * 14, spot.y - 10 + i * 4); c.lineTo(spot.x - r * .2 + i * 16, spot.y + 12 - i * 3); c.stroke(); }
      } else if (key === "beach") {
        c.fillStyle = "#a8e2f7"; c.beginPath(); c.ellipse(spot.x, spot.y, r, r * .68, -.3, 0, 7); c.fill(); c.fillStyle = "#5fb7e6"; c.beginPath(); c.ellipse(spot.x, spot.y, r - 8, r * .68 - 8, -.3, 0, 7); c.fill();
        c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(spot.x - 20 + i * 14, spot.y - 6 + i * 5, 16, 3.6, 5.8); c.stroke(); }
      } else {
        c.fillStyle = "#14153a"; c.beginPath(); c.arc(spot.x, spot.y, r, 0, 7); c.fill(); c.lineWidth = 4; c.strokeStyle = "#ff6b86"; c.shadowColor = "#ff6b86"; c.shadowBlur = 16; heartAt(c, spot.x, spot.y, r / 30); c.stroke(); c.shadowBlur = 0;
      }
    }
    // road
    c.lineJoin = "round"; c.lineCap = "round";
    const path = off => { c.beginPath(); P.forEach((p, i) => { const x = p.x + p.nx * off, y = p.y + p.ny * off; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); };
    path(0); c.strokeStyle = "rgba(20,20,40,.22)"; c.lineWidth = 2 * ROAD + 46; c.stroke();
    path(0); c.strokeStyle = T.run; c.lineWidth = 2 * ROAD + 32; c.stroke();
    path(0); c.strokeStyle = m.road; c.lineWidth = 2 * ROAD; c.stroke();
    for (let i = 0; i < N; i++) { const p = P[i]; for (let j = 0; j < 22; j++) { const o = (R() - .5) * 2 * ROAD * .96; c.fillStyle = R() > .5 ? "rgba(255,255,255,.10)" : "rgba(0,0,0,.14)"; const s = 1 + R() * 1.8; c.fillRect(p.x + p.nx * o, p.y + p.ny * o, s, s); } }
    path(-20); c.strokeStyle = "rgba(10,10,25,.12)"; c.lineWidth = 30; c.stroke();
    if (key === "night") c.shadowColor = "#43d6c6", c.shadowBlur = 10;
    [-1, 1].forEach(s => { path(s * (ROAD - 8)); c.strokeStyle = key === "night" ? "#43d6c6" : "rgba(255,255,255,.92)"; c.lineWidth = 3; c.stroke(); });
    c.shadowBlur = 0;
    [-1, 1].forEach(side => { for (let i = 0; i < N; i++) { const a = P[i], b = P[(i + 1) % N]; if (a.k < .16) continue; const o = side * (ROAD + 3); c.strokeStyle = (Math.floor(i / 2) % 2) ? T.k1 : T.k2; c.lineWidth = 8; c.beginPath(); c.moveTo(a.x + a.nx * o, a.y + a.ny * o); c.lineTo(b.x + b.nx * o, b.y + b.ny * o); c.stroke(); } });
    c.setLineDash([22, 26]); path(0); c.strokeStyle = "rgba(255,255,255,.45)"; c.lineWidth = 3.5; c.stroke(); c.setLineDash([]);
    // start line + painted banner
    const s0 = beside(track, 0, 0);
    c.save(); c.translate(s0.x, s0.y); c.rotate(s0.a);
    c.fillStyle = "rgba(255,92,138,.5)"; c.fillRect(-50, -ROAD, 34, 2 * ROAD);
    c.fillStyle = "#fff"; for (let i = 0; i < 3; i++) { heartAt(c, -33, -ROAD + 38 + i * 37, .5); c.fill(); }
    for (let i = 0; i < 20; i++) { c.fillStyle = (i + (i > 9)) % 2 ? "#111" : "#fff"; c.fillRect(i > 9 ? 0 : -14, -ROAD + (i % 10) * 15, 14, 15); }
    c.restore();
    // decor
    const lamps = [], spots = feats.slice();
    for (let i = 0; i < 5; i++) { const b = beside(track, (15 + i * 38) % N, i % 2 ? ROAD + 70 : -ROAD - 70); spots.push({ x: b.x, y: b.y, r: 75 }); }
    for (let i = 6; i < N; i += 16) { const p = P[i], s = (i / 16 | 0) % 2 ? 1 : -1, o = s * (ROAD + 40); lamps.push({ x: p.x + p.nx * o, y: p.y + p.ny * o }); spots.push({ x: p.x + p.nx * o, y: p.y + p.ny * o, r: 26 }); }
    const scatter = (n, rmin, rmax, clear, gap) => {
      const out = [];
      for (let t = 0; t < n * 40 && out.length < n; t++) {
        const x = BX + 30 + R() * (BW - 60), y = BY + 30 + R() * (BH - 60), r = rmin + R() * (rmax - rmin);
        if (dT(x, y) < ROAD + clear + r) continue;
        if (key === "beach" && dT(x, y) > ROAD + 160 - r) continue;
        if (spots.some(f => Math.hypot(x - f.x, y - f.y) < f.r + r) || out.some(o => Math.hypot(x - o.x, y - o.y) < o.r + r + gap)) continue;
        out.push({ x: x, y: y, r: r, k: R() });
      }
      return out;
    };
    const shadow = (o, k) => { c.fillStyle = "rgba(20,40,60," + (k || .26) + ")"; c.beginPath(); c.ellipse(o.x + o.r * .35, o.y + o.r * .45, o.r * 1.05, o.r * .9, 0, 0, 7); c.fill(); };
    const ball = (o, c1, c2) => { const g = c.createRadialGradient(o.x - o.r * .3, o.y - o.r * .3, o.r * .1, o.x, o.y, o.r); g.addColorStop(0, c1); g.addColorStop(1, c2); c.fillStyle = g; c.beginPath(); c.arc(o.x, o.y, o.r, 0, 7); c.fill(); };
    if (key === "sunny") {
      const trees = scatter(170, 13, 27, 50, 6);
      trees.forEach(o => shadow(o));
      trees.forEach(o => { if (o.k < .2) ball(o, "#ffc2d4", "#ff8fb0"); else ball(o, o.k < .55 ? "#62bf5e" : "#3f9a55", o.k < .55 ? "#3f9a55" : "#2b7a42"); for (let i = 0; i < 5; i++) { c.fillStyle = o.k < .2 ? "rgba(255,255,255,.55)" : "rgba(255,255,255,.14)"; c.beginPath(); c.arc(o.x + (R() - .6) * o.r * .8, o.y + (R() - .6) * o.r * .8, o.r * .16, 0, 7); c.fill(); } });
      scatter(260, 1.6, 2, 34, 12).forEach((o, i) => { c.fillStyle = ["#fff", "#ffd95a", "#ff8fb0", "#c7a8ff"][i & 3]; c.beginPath(); c.arc(o.x, o.y, o.r, 0, 7); c.fill(); });
    } else if (key === "snow") {
      scatter(26, 22, 50, 40, 10).forEach(o => { c.fillStyle = "rgba(120,160,200,.3)"; c.beginPath(); c.ellipse(o.x + 5, o.y + 7, o.r, o.r * .55, 0, 0, 7); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.ellipse(o.x, o.y, o.r, o.r * .55, 0, 0, 7); c.fill(); });
      const pines = scatter(95, 15, 26, 50, 4);
      pines.forEach(o => shadow(o, .2));
      pines.forEach(o => { ball(o, "#3f8f66", "#1f5a44"); ball({ x: o.x, y: o.y, r: o.r * .72 }, "#4ea578", "#2b7458"); ball({ x: o.x - 1, y: o.y - 1, r: o.r * .42 }, "#ffffff", "#dbe9f5"); for (let i = 0; i < 5; i++) { const a = R() * 6.28; c.fillStyle = "rgba(255,255,255,.8)"; c.beginPath(); c.arc(o.x + Math.cos(a) * o.r * .62, o.y + Math.sin(a) * o.r * .62, o.r * .16, 0, 7); c.fill(); } });
      scatter(12, 12, 14, 34, 24).forEach((o, i) => { c.save(); c.translate(o.x, o.y); c.rotate(o.k * 2); c.fillStyle = "rgba(20,40,80,.25)"; c.fillRect(-11, -9, 26, 26); c.fillStyle = ["#e63946", "#2a9d8f", "#ffd166", "#8a5cff"][i & 3]; c.fillRect(-13, -13, 26, 26); c.fillStyle = "#fff"; c.fillRect(-2.5, -13, 5, 26); c.fillRect(-13, -2.5, 26, 5); c.restore(); });
    } else if (key === "beach") {
      const palms = scatter(55, 16, 24, 48, 10);
      palms.forEach(o => { c.fillStyle = "rgba(90,70,30,.22)"; c.beginPath(); c.ellipse(o.x + 16, o.y + 20, o.r * 1.1, o.r * .6, .7, 0, 7); c.fill(); });
      palms.forEach(o => { for (let i = 0; i < 8; i++) { c.save(); c.translate(o.x, o.y); c.rotate(i * .785 + o.k); const g = c.createLinearGradient(0, 0, o.r * 1.5, 0); g.addColorStop(0, "#2f8a3c"); g.addColorStop(1, "#7fd071"); c.fillStyle = g; c.beginPath(); c.ellipse(o.r * .75, 0, o.r * .8, o.r * .2, 0, 0, 7); c.fill(); c.restore(); } c.fillStyle = "#7b4b24"; c.beginPath(); c.arc(o.x, o.y, 4, 0, 7); c.fill(); });
      scatter(14, 20, 24, 44, 24).forEach((o, i) => { c.fillStyle = "rgba(90,70,30,.2)"; c.beginPath(); c.arc(o.x + 6, o.y + 8, o.r, 0, 7); c.fill(); for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? "#fff" : ["#ff6b86", "#ffd166", "#4fd6a1", "#5aa8ff"][i & 3]; c.beginPath(); c.moveTo(o.x, o.y); c.arc(o.x, o.y, o.r, k * .785, (k + 1) * .785); c.closePath(); c.fill(); } });
      scatter(30, 6, 7, 40, 14).forEach(o => { c.fillStyle = "#ffb3c7"; c.beginPath(); c.arc(o.x, o.y, o.r, 0, 7); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(o.x - 1, o.y - 1, o.r * .4, 0, 7); c.fill(); });
    } else {
      scatter(60, 34, 62, 52, 14).forEach(o => {
        const w = o.r * 1.6, h = o.r * 1.3; c.fillStyle = "rgba(0,0,10,.5)"; c.fillRect(o.x - w / 2 + 7, o.y - h / 2 + 9, w, h);
        const g = c.createLinearGradient(o.x - w / 2, o.y - h / 2, o.x + w / 2, o.y + h / 2); g.addColorStop(0, "#23264f"); g.addColorStop(1, "#141633"); c.fillStyle = g; c.fillRect(o.x - w / 2, o.y - h / 2, w, h);
        c.strokeStyle = o.k > .5 ? "#ff6b86" : "#43d6c6"; c.lineWidth = 2; c.shadowColor = c.strokeStyle; c.shadowBlur = 8; c.strokeRect(o.x - w / 2, o.y - h / 2, w, h); c.shadowBlur = 0;
        for (let yy = o.y - h / 2 + 8; yy < o.y + h / 2 - 6; yy += 11) for (let xx = o.x - w / 2 + 8; xx < o.x + w / 2 - 6; xx += 11) if (R() > .45) { c.fillStyle = ["#ffd166", "#43d6c6", "#ff6b86"][(R() * 3) | 0]; c.globalAlpha = .75; c.fillRect(xx, yy, 5, 5); }
        c.globalAlpha = 1;
      });
    }
    lamps.forEach(l => { c.fillStyle = "rgba(20,20,40,.3)"; c.beginPath(); c.arc(l.x + 2, l.y + 3, 5, 0, 7); c.fill(); c.fillStyle = "#8d8797"; c.beginPath(); c.arc(l.x, l.y, 4.5, 0, 7); c.fill(); c.fillStyle = "#ffe9a8"; c.beginPath(); c.arc(l.x, l.y, 2.5, 0, 7); c.fill(); });
    sceneCache.key = key; sceneCache.val = { st: cv, lamps: lamps };
    return sceneCache.val;
  }

  // ---------- STAGE 3: garage ----------
  // Your car (type, color, stripe) is saved on this phone, sent with every position update so your love sees it, and saved with your ghost lap.
  const CAR_STATS_ON = true;   // set to false and every car drives the same (looks only)
  const TYPES = [
    { id: "bubble", name: "Bubble", tag: "Pocket hatch, easy to handle", top: 0.92, acc: 1.05, grip: 1.12, off: 0.7, len: 44, wid: 24 },
    { id: "bolt", name: "Bolt", tag: "Sprint coupe, fast but twitchy", top: 1.08, acc: 1, grip: 0.95, off: 0.6, len: 51, wid: 24 },
    { id: "trekker", name: "Trekker", tag: "Little jeep, loves the grass", top: 0.94, acc: 0.92, grip: 0.9, off: 1, len: 49, wid: 28 },
    { id: "petal", name: "Petal", tag: "Retro roadster, open top", top: 1, acc: 1.1, grip: 1, off: 0.75, len: 51, wid: 24 }];
  const COLORS = [["Rose", "#ff6b86"], ["Blush", "#ffb3c7"], ["Cherry", "#d7263d"], ["Sunset", "#ff8a3d"], ["Butter", "#ffd95a"], ["Mint", "#4fd6a1"], ["Teal", "#2bb5b0"], ["Sky", "#5aa8ff"], ["Grape", "#8a5cff"], ["Pearl", "#f2eef4"]];
  const STRIPES = ["None", "Center", "Twin"];
  const DEFAULT_LOOK = { t: 0, c: 0, s: 0 }, LOVE_LOOK = { t: 0, c: 6, s: 0 };
  const okLook = l => l && l.t >= 0 && l.t < TYPES.length && l.c >= 0 && l.c < COLORS.length && l.s >= 0 && l.s < 3 ? { t: l.t | 0, c: l.c | 0, s: l.s | 0 } : null;
  function getLook() { try { return okLook(JSON.parse(store("lapCar"))) || DEFAULT_LOOK; } catch (e) { return DEFAULT_LOOK; } }
  const carCode = l => l.t * 100 + l.c * 10 + l.s;
  const lookOf = k => (typeof k === "number" && okLook({ t: Math.floor(k / 100) % 10, c: Math.floor(k / 10) % 10, s: k % 10 })) || LOVE_LOOK;
  const spriteCache = {};
  function carSprite(look) {
    const key = look.t + "-" + look.c + "-" + look.s; if (spriteCache[key]) return spriteCache[key];
    const t = TYPES[look.t], hex = COLORS[look.c][1], S = 4, L = t.len, W = t.wid, pad = 9, h = W / 2;
    const cv = make("canvas"); cv.width = Math.ceil((L + pad * 2) * S); cv.height = Math.ceil((W + pad * 2) * S);
    const c = cv.getContext("2d"); c.scale(S, S); c.translate(cv.width / S / 2, cv.height / S / 2);
    const nose = t.id === "trekker" ? .92 : .8, tail = t.id === "bolt" ? .92 : .95;
    const hl = mixc(hex, "#ffffff", .38), dk = mixc(hex, "#000000", .34);
    const body = () => { const up = [[-L / 2 + 3, -h * tail], [-L * .275, -h], [L * .2, -h], [L / 2 - 8, -h * nose], [L / 2, -h * nose * .5]]; c.beginPath(); up.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); for (let i = up.length - 1; i >= 0; i--) c.lineTo(up[i][0], -up[i][1]); c.closePath(); };
    const g = c.createLinearGradient(0, -h, 0, h); g.addColorStop(0, hl); g.addColorStop(.45, hex); g.addColorStop(1, dk);
    c.lineJoin = "round"; c.lineWidth = 3.2; c.fillStyle = g; c.strokeStyle = g; body(); c.fill(); c.stroke();
    if (look.s > 0) {
      const p = hex.slice(1).match(/../g).map(v => parseInt(v, 16)), light = (.299 * p[0] + .587 * p[1] + .114 * p[2]) / 255 > .66;
      c.save(); body(); c.clip(); c.fillStyle = light ? "#3a2330" : "#ffffff"; c.globalAlpha = .92;
      if (look.s === 1) c.fillRect(-L / 2, -W * .09, L, W * .18); else { c.fillRect(-L / 2, -W * .23, L, W * .07); c.fillRect(-L / 2, W * .16, L, W * .07); }
      c.restore();
    }
    const glass = () => { const gg = c.createLinearGradient(0, -h, 0, h); gg.addColorStop(0, "#5d6f96"); gg.addColorStop(1, "#26304d"); return gg; };
    if (t.id === "bubble") {
      rrect(c, -L * .21, -W * .38, L * .42, W * .76, 5); c.fillStyle = glass(); c.fill();
      rrect(c, -L * .15, -W * .31, L * .28, W * .62, 4); c.fillStyle = hl; c.fill();
    } else if (t.id === "bolt") {
      rrect(c, -L * .17, -W * .33, L * .36, W * .66, 6); c.fillStyle = glass(); c.fill();
      rrect(c, -L * .1, -W * .27, L * .18, W * .54, 4); c.fillStyle = dk; c.fill();
      c.fillStyle = "#2a1f27"; rrect(c, L * .27, -W * .22, L * .13, W * .1, 2); c.fill(); rrect(c, L * .27, W * .12, L * .13, W * .1, 2); c.fill();
      rrect(c, -L / 2 - 1.5, -W * .58, 5.5, W * 1.16, 2); c.fillStyle = "#2a1f27"; c.fill(); rrect(c, -L / 2 - 1, -W * .58, 1.6, W * 1.16, 1); c.fillStyle = hex; c.fill();
    } else if (t.id === "trekker") {
      rrect(c, -L * .24, -W * .4, L * .46, W * .8, 3); c.fillStyle = glass(); c.fill();
      rrect(c, -L * .18, -W * .34, L * .34, W * .68, 3); c.fillStyle = hl; c.fill();
      c.strokeStyle = "#3a3340"; c.lineWidth = .9; c.beginPath(); for (let i = -2; i <= 2; i++) { c.moveTo(i * L * .06, -W * .3); c.lineTo(i * L * .06, W * .3); }
      c.moveTo(-L * .15, -W * .2); c.lineTo(L * .13, -W * .2); c.moveTo(-L * .15, W * .2); c.lineTo(L * .13, W * .2); c.stroke();
      c.beginPath(); c.arc(-L / 2 - 1.2, 0, W * .2, 0, 7); c.fillStyle = "#262230"; c.fill(); c.beginPath(); c.arc(-L / 2 - 1.2, 0, W * .09, 0, 7); c.fillStyle = hex; c.fill();
      rrect(c, L / 2 - 1, -W * .3, 3.6, W * .6, 1.5); c.fillStyle = "#2a2530"; c.fill();
    } else {
      rrect(c, -L * .2, -W * .37, L * .36, W * .74, 5); c.fillStyle = "#4a3742"; c.fill();
      c.fillStyle = "#f6e6cf"; [-1, 1].forEach(s => { rrect(c, -L * .15, s * W * .18 - W * .13, L * .12, W * .26, 3); c.fill(); });
      [-1, 1].forEach(s => { c.beginPath(); c.arc(-L * .05, s * W * .18, W * .075, 0, 7); c.fillStyle = s < 0 ? "#f2c6a0" : "#7a4f3a"; c.fill(); });
      rrect(c, L * .15, -W * .4, L * .05, W * .8, 2); c.fillStyle = "rgba(190,220,255,.7)"; c.fill();
      heartAt(c, L * .33, 0, .13); c.fillStyle = "rgba(255,255,255,.9)"; c.fill();
    }
    c.fillStyle = "#fff4b8"; [-1, 1].forEach(s => { c.beginPath(); c.ellipse(L / 2 - 2.4, s * h * nose * .55, 2.5, 2.1, 0, 0, 7); c.fill(); });
    c.fillStyle = "#d4203a"; [-1, 1].forEach(s => { rrect(c, -L / 2 - .2, s * h * tail * .62 - 1.5, 2.2, 3, 1); c.fill(); });
    c.strokeStyle = "rgba(255,255,255,.28)"; c.lineWidth = .8; c.beginPath(); c.moveTo(-L * .3, -h * .8); c.lineTo(L * .3, -h * .8); c.stroke();
    return spriteCache[key] = { cv: cv, S: S };
  }
  function drawCar(c, x, y, a, look, alpha, o) {
    o = o || {};
    const t = TYPES[look.t], sp = carSprite(look), k = o.scale || 1;
    if (o.glow) { const gl = c.createRadialGradient(x, y, 4, x, y, 60 * k); gl.addColorStop(0, "rgba(255,209,102,.55)"); gl.addColorStop(1, "rgba(255,209,102,0)"); c.fillStyle = gl; c.beginPath(); c.arc(x, y, 60 * k, 0, 7); c.fill(); }
    c.save(); c.globalAlpha = alpha * .1; c.translate(x + 3 * k, y + 4 * k); c.rotate(a); c.fillStyle = "#1a0a20";
    for (let i = 3; i >= 0; i--) { rrect(c, (-t.len / 2 - i * .8) * k, (-t.wid / 2 - i * .8) * k, (t.len + i * 1.6) * k, (t.wid + i * 1.6) * k, 8 * k); c.fill(); }
    c.restore();
    c.save(); c.globalAlpha = alpha; c.translate(x, y); c.rotate(a); c.scale(k, k);
    const wheel = (wx, wy, ang) => { c.save(); c.translate(wx, wy); c.rotate(ang); c.fillStyle = "#1d1a22"; rrect(c, -4.8, -2.6, 9.6, 5.2, 1.7); c.fill(); c.fillStyle = "#8d8797"; c.fillRect(-1.3, -2.6, 2.6, .9); c.restore(); };
    const wx = t.len * .3, wy = t.wid / 2 - .6, st = (o.steer || 0) * .5;
    wheel(-wx, -wy, 0); wheel(-wx, wy, 0); wheel(wx, -wy, st); wheel(wx, wy, st);
    c.drawImage(sp.cv, -sp.cv.width / sp.S / 2, -sp.cv.height / sp.S / 2, sp.cv.width / sp.S, sp.cv.height / sp.S);
    if (o.brake) { c.fillStyle = "rgba(255,40,60,.95)"; [-1, 1].forEach(s => { rrect(c, -t.len / 2 - .4, s * t.wid * .3 - 2, 3, 4, 1.2); c.fill(); }); c.fillStyle = "rgba(255,60,80,.3)"; c.fillRect(-t.len / 2 - 6, -t.wid * .4, 6, t.wid * .8); }
    c.restore();
  }
  function garage() {
    screen.innerHTML = "";
    const look = Object.assign({}, getLook()), page = make("div", "", "page"), cv = make("canvas", "", "gcv");
    const save = () => store("lapCar", JSON.stringify(look));
    const name = make("h3"), tag = make("p"), types = make("div"), stats = make("div", "", "gstats"), sw = make("div"), stripes = make("div");
    const done = make("button", "Done", "go"); done.onclick = () => { save(); menu(); };
    page.append(make("h2", "Garage"), cv, name, tag, types, stats, make("h3", "Paint"), sw, make("h3", "Stripe"), stripes, done);
    screen.appendChild(page);
    const refresh = () => {
      const ty = TYPES[look.t]; name.textContent = ty.name + " · " + COLORS[look.c][0]; tag.textContent = ty.tag;
      types.innerHTML = ""; TYPES.forEach((tt, i) => { const b = make("button", tt.name, i === look.t ? "on" : ""); b.onclick = () => { look.t = i; save(); refresh(); }; types.appendChild(b); });
      stats.innerHTML = ""; [["Top speed", (ty.top - .75) / .4], ["Pickup", (ty.acc - .8) / .4], ["Grip", (ty.grip - .8) / .4], ["Off-road", (ty.off - .5) / .55]].forEach(([n, v]) => {
        const row = make("div", "", "grow"), bar = make("div", "", "gbar"), fill = make("i"); fill.style.width = Math.round(Math.min(1, Math.max(.08, v)) * 100) + "%"; bar.appendChild(fill); row.append(make("span", n), bar); stats.appendChild(row);
      });
      sw.innerHTML = ""; COLORS.forEach((cc, i) => { const b = make("button", "", "sw" + (i === look.c ? " on" : "")); b.style.background = cc[1]; b.setAttribute("aria-label", cc[0]); b.onclick = () => { look.c = i; save(); refresh(); }; sw.appendChild(b); });
      stripes.innerHTML = ""; STRIPES.forEach((n, i) => { const b = make("button", n, i === look.s ? "on" : ""); b.onclick = () => { look.s = i; save(); refresh(); }; stripes.appendChild(b); });
    };
    refresh();
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const loop = now => {
      if (!cv.isConnected) return;
      const w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== Math.round(w * ratio)) { cv.width = Math.round(w * ratio); cv.height = Math.round(h * ratio); }
      const c = cv.getContext("2d"); c.setTransform(ratio, 0, 0, ratio, 0, 0); c.clearRect(0, 0, w, h);
      const gl = c.createRadialGradient(w / 2, h / 2 + 24, 6, w / 2, h / 2 + 24, w * .42); gl.addColorStop(0, "rgba(255,107,134,.28)"); gl.addColorStop(1, "rgba(255,107,134,0)"); c.fillStyle = gl; c.fillRect(0, 0, w, h);
      c.fillStyle = "rgba(255,107,134,.14)"; c.beginPath(); c.ellipse(w / 2, h / 2 + 26, w * .3, 24, 0, 0, 7); c.fill();
      drawCar(c, w / 2, h / 2 - 4, -.5 + Math.sin(now / 1400) * .25, look, 1, { scale: Math.min(3.2, w / 150), steer: Math.sin(now / 700) * .3 });
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  function draw(g, canvas) {
    const w = canvas.clientWidth, h = canvas.clientHeight, ratio = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * ratio)) { canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio); }
    const c = canvas.getContext("2d"), m = MAPS[g.map], sc = buildScene(g.map);
    const now = performance.now(), fdt = Math.min(0.05, (now - (g.fxLast || now)) / 1000); g.fxLast = now;
    const fx = g.fx = g.fx || { parts: [], seen: {}, seenC: {}, ps: 0, pb: 0, mk: null, px: {} };
    if (!fx.mk) { fx.mk = make("canvas"); fx.mk.width = Math.ceil(BW * MS); fx.mk.height = Math.ceil(BH * MS); }
    const sp = Math.hypot(g.vx, g.vy), lat = Math.abs(-g.vx * Math.sin(g.a) + g.vy * Math.cos(g.a));
    const push = g.done ? 0 : g.man ? g.man.thr : Math.min(1, Math.hypot(g.joy.x, g.joy.y));
    let dmin = 1e9; for (let i = 0; i < g.track.length; i++) { const p = g.track[i], e = (p[0] - g.x) * (p[0] - g.x) + (p[1] - g.y) * (p[1] - g.y); if (e < dmin) dmin = e; }
    const grass = Math.sqrt(dmin) > ROAD;
    // camera
    const base = Math.max(Math.min(w, h * 0.9) / 560, w > h * 1.2 ? w / 1100 : 0), cam = g.cam = g.cam || { x: g.x, y: g.y, z: base };
    cam.z += (base * (1.06 - Math.min(sp, 380) / 1100) - cam.z) * Math.min(1, fdt * 3);
    cam.x += (g.x + g.vx * 0.28 - cam.x) * Math.min(1, fdt * 6); cam.y += (g.y + g.vy * 0.28 - cam.y) * Math.min(1, fdt * 6);
    const z = cam.z, ca = Math.cos(g.a), sa = Math.sin(g.a), tx = g.x - ca * 25, ty = g.y - sa * 25;
    // effects: spawn
    const spawn = (kind, x, y, vx, vy, life, size, grow, col, al) => { if (fx.parts.length < 260) fx.parts.push({ x: x, y: y, vx: vx, vy: vy, life: life, max: life, s: size, grow: grow, col: col, a: al, add: kind === "add" }); };
    if (g.t > 0 && !g.done) {
      if (grass && sp > 40 && Math.random() < fdt * 30) spawn("n", tx, ty, (Math.random() - .5) * 40, (Math.random() - .5) * 40, .7, 4 + Math.random() * 3, 16, "190,160,110", .5);
      if (lat > 50 && sp > 80) {
        const mk = fx.mk.getContext("2d"); mk.save(); mk.scale(MS, MS); mk.translate(-BX, -BY); mk.strokeStyle = "rgba(25,20,30,.22)"; mk.lineWidth = 3; mk.lineCap = "round";
        [-1, 1].forEach(s => { const wx = g.x - ca * 15 - sa * 11 * s, wy = g.y - sa * 15 + ca * 11 * s, q = fx.px[s]; if (q && Math.hypot(wx - q[0], wy - q[1]) < 30) { mk.beginPath(); mk.moveTo(q[0], q[1]); mk.lineTo(wx, wy); mk.stroke(); } fx.px[s] = [wx, wy]; });
        mk.restore(); if (Math.random() < fdt * 22) spawn("n", tx, ty, (Math.random() - .5) * 30, (Math.random() - .5) * 30, .8, 5 + Math.random() * 4, 18, "235,235,240", .5);
      } else fx.px = {};
      if (g.boost > 0 && Math.random() < fdt * 70) spawn("add", tx, ty, -ca * 90 + (Math.random() - .5) * 40, -sa * 90 + (Math.random() - .5) * 40, .22, 3 + Math.random() * 2.5, -8, "255," + (150 + Math.random() * 80 | 0) + ",60", .95);
      if (sp > 30 && push > .5 && Math.random() < fdt * 9) spawn("n", tx, ty, -ca * 14, -sa * 14, .9, 4 + Math.random() * 3, 14, "130,130,145", .3);
    }
    if (g.boost > fx.pb + .4) for (let i = 0; i < 14; i++) spawn("add", g.x, g.y, (Math.random() - .5) * 220, (Math.random() - .5) * 220, .35, 3, -5, "255,220,110", .95);
    fx.pb = g.boost;
    g.hearts.forEach((p, i) => { const taken = (g.taken[i] || 0) > g.t; if (taken && !fx.seen[i]) { fx.seen[i] = 1; for (let k = 0; k < 16; k++) spawn("add", p.x, p.y, (Math.random() - .5) * 240, (Math.random() - .5) * 240, .5, 3, -4, "255,140,180", .95); } if (!taken) fx.seen[i] = 0; });
    g.cones.forEach((p, i) => { const kn = (g.coneT[i] || 0) > g.t; if (kn && !fx.seenC[i]) { fx.seenC[i] = 1; for (let k = 0; k < 10; k++) spawn("n", p.x, p.y, (Math.random() - .5) * 170, (Math.random() - .5) * 170, .5, 3, -2, "255,138,61", .9); } if (!kn) fx.seenC[i] = 0; });
    if (g.shield !== fx.ps) { for (let k = 0; k < 14; k++) spawn("add", g.x, g.y, (Math.random() - .5) * 220, (Math.random() - .5) * 220, .4, 3, -4, "255,170,205", .95); fx.ps = g.shield; }
    fx.parts.forEach(p => { p.life -= fdt; p.x += p.vx * fdt; p.y += p.vy * fdt; p.s = Math.max(.5, p.s + p.grow * fdt); });
    fx.parts = fx.parts.filter(p => p.life > 0);
    // world
    c.setTransform(ratio, 0, 0, ratio, 0, 0); c.fillStyle = m.grass; c.fillRect(0, 0, w, h);
    c.save(); c.translate(w / 2, h / 2); c.scale(z, z); c.translate(-cam.x, -cam.y);
    const vx0 = cam.x - w / 2 / z, vy0 = cam.y - h / 2 / z, vw = w / z, vh = h / z;
    const blit = (img, k) => {
      const sx = Math.max(0, (vx0 - BX) * k), sy = Math.max(0, (vy0 - BY) * k), sw = Math.min(vw * k + 2, img.width - sx), sh = Math.min(vh * k + 2, img.height - sy);
      if (sw > 0 && sh > 0) c.drawImage(img, sx, sy, sw, sh, BX + sx / k, BY + sy / k, sw / k, sh / k);
    };
    blit(sc.st, WS); blit(fx.mk, MS);
    const tm = now / 1000;
    g.pads.forEach(p => {
      c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.fillStyle = "rgba(255,209,102,.3)"; rrect(c, -44, -44, 88, 88, 14); c.fill(); c.strokeStyle = "#ffd166"; c.lineWidth = 6; c.lineCap = "round"; c.lineJoin = "round";
      for (let i = -1; i <= 1; i++) { c.globalAlpha = .55 + .45 * Math.sin(tm * 8 - i * 1.4); c.beginPath(); c.moveTo(i * 24 - 8, -24); c.lineTo(i * 24 + 10, 0); c.lineTo(i * 24 - 8, 24); c.stroke(); }
      c.restore();
    });
    g.puddles.forEach((p, i) => {
      const gr = c.createRadialGradient(p.x - 10, p.y - 8, 4, p.x, p.y, 46); gr.addColorStop(0, "rgba(190,225,255,.9)"); gr.addColorStop(1, "rgba(60,130,215,.82)");
      c.fillStyle = gr; c.beginPath(); c.ellipse(p.x, p.y, 42, 30, 0, 0, 7); c.fill();
      c.strokeStyle = "rgba(255,255,255," + (.55 - .4 * ((tm + i) % 1.6) / 1.6) + ")"; c.lineWidth = 2; c.beginPath(); c.ellipse(p.x, p.y, 8 + ((tm + i) % 1.6) * 20, 5 + ((tm + i) % 1.6) * 13, 0, 0, 7); c.stroke();
    });
    g.oils.forEach((p, i) => {
      c.save(); c.translate(p.x, p.y); c.rotate(p.a + i); c.fillStyle = "#14131f"; c.beginPath(); c.moveTo(-44, 0); c.bezierCurveTo(-42, -30, -6, -34, 18, -24); c.bezierCurveTo(48, -18, 50, 14, 26, 24); c.bezierCurveTo(4, 34, -40, 30, -44, 0); c.fill();
      c.fillStyle = "rgba(120,180,255," + (.4 + .15 * Math.sin(tm * 3 + i)) + ")"; c.beginPath(); c.ellipse(-10, -8, 16, 6, -.4, 0, 7); c.fill(); c.fillStyle = "rgba(255,130,200," + (.32 + .12 * Math.sin(tm * 2.4)) + ")"; c.beginPath(); c.ellipse(12, 8, 12, 4, -.3, 0, 7); c.fill(); c.restore();
    });
    g.muds.forEach((p, i) => {
      c.save(); c.translate(p.x, p.y); c.rotate(p.a + i * 1.3); c.fillStyle = "#6b4a30"; c.beginPath(); c.moveTo(-48, 2); c.bezierCurveTo(-44, -30, -4, -32, 22, -24); c.bezierCurveTo(50, -14, 48, 18, 24, 26); c.bezierCurveTo(0, 34, -44, 32, -48, 2); c.fill();
      c.fillStyle = "#86603f"; for (let k = 0; k < 7; k++) { c.beginPath(); c.arc(-30 + k * 9, -8 + ((k * 7) % 16), 3 + (k % 3) + Math.sin(tm * 3 + k) * .8, 0, 7); c.fill(); }
      c.strokeStyle = "#4d3522"; c.lineWidth = 2; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(-18 + k * 18, 6, 5, 0, 7); c.stroke(); } c.restore();
    });
    g.cones.forEach((p, i) => {
      if ((g.coneT[i] || 0) >= g.t) return;
      c.fillStyle = "rgba(0,0,0,.28)"; c.beginPath(); c.ellipse(p.x + 3, p.y + 4, 13, 11, 0, 0, 7); c.fill(); c.fillStyle = "#ff8a3d"; c.beginPath(); c.arc(p.x, p.y, 12, 0, 7); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(p.x, p.y, 8, 0, 7); c.fill(); c.fillStyle = "#ff8a3d"; c.beginPath(); c.arc(p.x, p.y, 4.5, 0, 7); c.fill();
    });
    g.bubbles.forEach((p, i) => {
      if ((g.takenB[i] || 0) >= g.t) return;
      const bob = Math.sin(tm * 2.6 + i * 2) * 3, gl = c.createRadialGradient(p.x, p.y + bob, 4, p.x, p.y + bob, 44); gl.addColorStop(0, "rgba(255,150,190,.55)"); gl.addColorStop(1, "rgba(255,150,190,0)"); c.fillStyle = gl; c.beginPath(); c.arc(p.x, p.y + bob, 44, 0, 7); c.fill();
      const sp2 = c.createRadialGradient(p.x - 7, p.y + bob - 8, 3, p.x, p.y + bob, 22); sp2.addColorStop(0, "rgba(255,255,255,.85)"); sp2.addColorStop(.6, "rgba(255,200,220,.35)"); sp2.addColorStop(1, "rgba(255,107,134,.6)"); c.fillStyle = sp2; c.beginPath(); c.arc(p.x, p.y + bob, 22, 0, 7); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 2; c.stroke();
      heartAt(c, p.x, p.y + bob, .55); c.fillStyle = "#ff6b86"; c.fill();
    });
    g.hearts.forEach((p, i) => {
      if ((g.taken[i] || 0) >= g.t) return;
      const bob = Math.sin(tm * 3 + i) * 3, gl = c.createRadialGradient(p.x, p.y + bob, 2, p.x, p.y + bob, 38); gl.addColorStop(0, "rgba(255,120,160,.6)"); gl.addColorStop(1, "rgba(255,120,160,0)");
      c.fillStyle = gl; c.beginPath(); c.arc(p.x, p.y + bob, 38, 0, 7); c.fill();
      c.fillStyle = "rgba(0,0,0,.2)"; c.beginPath(); c.ellipse(p.x + 2, p.y + 19, 12, 4, 0, 0, 7); c.fill();
      heartAt(c, p.x, p.y + bob - 2, 1.05); c.fillStyle = "#ff5c8a"; c.fill(); c.lineWidth = 2.2; c.strokeStyle = "#fff"; c.stroke();
      heartAt(c, p.x - 5, p.y + bob - 9, .35); c.fillStyle = "rgba(255,255,255,.7)"; c.fill();
    });
    g.boards.forEach(b => {
      if (!b.img.complete || !b.img.naturalWidth) return;
      c.fillStyle = "rgba(20,10,30,.28)"; rrect(c, b.at.x - 52, b.at.y - 38, 120, 96, 6); c.fill();
      c.fillStyle = "#7a6470"; c.fillRect(b.at.x - 30, b.at.y + 40, 6, 14); c.fillRect(b.at.x + 24, b.at.y + 40, 6, 14);
      c.fillStyle = "#fff"; rrect(c, b.at.x - 58, b.at.y - 46, 116, 92, 6); c.fill();
      c.save(); rrect(c, b.at.x - 52, b.at.y - 40, 104, 80, 3); c.clip(); c.drawImage(b.img, b.at.x - 52, b.at.y - 40, 104, 80); c.restore();
      c.strokeStyle = "#ff8fb0"; c.lineWidth = 2; rrect(c, b.at.x - 52, b.at.y - 40, 104, 80, 3); c.stroke();
    });
    let steer = g.man ? g.man.steer * .6 : 0; if (!g.man && push > .1) { const d = Math.atan2(g.joy.y, g.joy.x) - g.a; steer = Math.max(-.6, Math.min(.6, Math.atan2(Math.sin(d), Math.cos(d)) * 1.5)); }
    const brake = g.man ? g.man.brk > .3 : !g.done && push < .1 && sp > 80;
    if (g.ghost && g.t > 0) { const p = g.ghost.p[Math.floor((g.t - g.lapStart) * 5)]; if (p) drawCar(c, p[0], p[1], p[2], lookOf(g.ghost.k), 0.45); }
    if (g.shown) drawCar(c, g.shown.x, g.shown.y, g.shown.a, lookOf(g.shown.k), 1);
    drawCar(c, g.x, g.y, g.a, g.look, 1, { steer: steer, brake: brake, glow: g.boost > 0 });
    if (g.shield) { const pu = 1 + Math.sin(tm * 5) * .04, sg = c.createRadialGradient(g.x - 10, g.y - 12, 6, g.x, g.y, 38 * pu); sg.addColorStop(0, "rgba(255,255,255,.28)"); sg.addColorStop(.7, "rgba(255,190,215,.22)"); sg.addColorStop(1, "rgba(255,107,134,.5)"); c.fillStyle = sg; c.beginPath(); c.arc(g.x, g.y, 38 * pu, 0, 7); c.fill(); c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = 2; c.stroke(); c.fillStyle = "rgba(255,255,255,.8)"; c.beginPath(); c.ellipse(g.x - 16, g.y - 22, 9, 4, -.6, 0, 7); c.fill(); }
    if (g.shown) [[g.shown, "Love"], [g, "You"]].forEach(([p, n]) => { c.font = "600 11px Poppins, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; const tw = c.measureText(n).width + 12; c.fillStyle = "rgba(255,255,255,.85)"; rrect(c, p.x - tw / 2, p.y - 42, tw, 16, 8); c.fill(); c.fillStyle = "#3a2330"; c.fillText(n, p.x, p.y - 34); });
    fx.parts.forEach(p => { const al = p.a * (p.life / p.max); c.globalCompositeOperation = p.add ? "lighter" : "source-over"; c.fillStyle = "rgba(" + p.col + "," + al + ")"; c.beginPath(); c.arc(p.x, p.y, p.s, 0, 7); c.fill(); });
    c.globalCompositeOperation = "source-over";
    if (g.map === "night") {
      c.globalCompositeOperation = "lighter";
      sc.lamps.forEach(l => { if (Math.abs(l.x - cam.x) > vw && Math.abs(l.y - cam.y) > vh) return; const gl = c.createRadialGradient(l.x, l.y, 0, l.x, l.y, 120); gl.addColorStop(0, "rgba(255,214,140,.38)"); gl.addColorStop(1, "rgba(255,214,140,0)"); c.fillStyle = gl; c.beginPath(); c.arc(l.x, l.y, 120, 0, 7); c.fill(); });
      [[g.x, g.y, g.a], g.shown ? [g.shown.x, g.shown.y, g.shown.a] : null].forEach(q => { if (!q) return; const fx2 = q[0] + Math.cos(q[2]) * 120, fy2 = q[1] + Math.sin(q[2]) * 120, gl = c.createRadialGradient(fx2, fy2, 0, fx2, fy2, 170); gl.addColorStop(0, "rgba(255,245,200,.42)"); gl.addColorStop(1, "rgba(255,245,200,0)"); c.fillStyle = gl; c.beginPath(); c.arc(fx2, fy2, 170, 0, 7); c.fill(); });
      c.globalCompositeOperation = "source-over";
    }
    c.restore();
    // weather, speed lines, vignette
    const snow = g.map === "snow", rain = !snow && g.map !== "night" && new Date().getDate() % 4 === 0;
    if (snow || rain) {
      c.fillStyle = snow ? "rgba(255,255,255,.9)" : "rgba(160,200,255,.6)";
      for (let i = 0; i < 80; i++) { const fx1 = (i * 97 + g.t * (snow ? 15 : 40) + (snow ? Math.sin(g.t + i) * 12 : 0)) % w, fy1 = (i * 53 + g.t * (snow ? 60 : 500)) % h; if (snow) { c.beginPath(); c.arc(fx1, fy1, 1.6 + (i % 3), 0, 7); c.fill(); } else c.fillRect(fx1, fy1, 1.5, 14); }
    }
    if (sp > 200) { c.strokeStyle = "rgba(255,255,255," + Math.min(.3, (sp - 200) / 500) + ")"; c.lineWidth = 1.5; for (let i = 0; i < 14; i++) { const an = i / 14 * 6.2832 + now / 900, r1 = Math.min(w, h) * .34 + ((now / 3 + i * 53) % 60); c.beginPath(); c.moveTo(w / 2 + Math.cos(an) * r1, h / 2 + Math.sin(an) * r1); c.lineTo(w / 2 + Math.cos(an) * (r1 + 28), h / 2 + Math.sin(an) * (r1 + 28)); c.stroke(); } }
    const vg = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .4, w / 2, h / 2, Math.max(w, h) * .75); vg.addColorStop(0, "rgba(40,8,30,0)"); vg.addColorStop(1, "rgba(40,8,30,.3)"); c.fillStyle = vg; c.fillRect(0, 0, w, h);
    // HUD
    const place = g.net && g.other && g.shown ? " · love " + Math.round(Math.hypot(g.shown.x - g.x, g.shown.y - g.y) / 10) + " m" : "";
    const label = "Lap " + Math.min(LAPS, g.lap + 1) + "/" + LAPS + " · " + Math.max(0, g.t).toFixed(1) + " s" + place;
    c.font = "600 14px Poppins, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
    const lw = c.measureText(label).width + 28; c.fillStyle = "rgba(27,18,24,.62)"; rrect(c, w / 2 - lw / 2, 56, lw, 30, 15); c.fill(); c.fillStyle = "#fff"; c.fillText(label, w / 2, 71);
    if (g.shield) { c.fillStyle = "rgba(255,107,134,.9)"; rrect(c, w / 2 - 62, 92, 124, 22, 11); c.fill(); c.fillStyle = "#fff"; c.font = "600 12px Poppins, sans-serif"; c.fillText("Rose bubble ready", w / 2, 103); }
    if (g.msg && g.t < g.msg.until) { c.font = "600 13px Poppins, sans-serif"; const mw = c.measureText(g.msg.text).width + 26; c.fillStyle = "rgba(27,18,24,.72)"; const my = g.man ? h - 128 : h - 60; rrect(c, w / 2 - mw / 2, my, mw, 30, 15); c.fill(); c.fillStyle = "#fff"; c.fillText(g.msg.text, w / 2, my + 15); }
    if (g.man) {
      const M = g.man, gx = w / 2, gy = h - 54, R = 30, a0 = Math.PI * 0.75, a1 = Math.PI * 2.25, fr = Math.min(1, M.rpmShow / 7500);
      c.fillStyle = "rgba(27,18,24,.62)"; c.beginPath(); c.arc(gx, gy, R + 10, 0, 7); c.fill();
      c.lineCap = "round"; c.lineWidth = 6;
      c.strokeStyle = "rgba(255,255,255,.2)"; c.beginPath(); c.arc(gx, gy, R, a0, a1); c.stroke();
      c.strokeStyle = "rgba(255,80,90,.7)"; c.beginPath(); c.arc(gx, gy, R, a0 + (a1 - a0) * 6500 / 7500, a1); c.stroke();
      if (fr > .01) { c.strokeStyle = M.rpmShow > 6500 ? "#ff5a64" : "#ff9db4"; c.beginPath(); c.arc(gx, gy, R, a0, a0 + (a1 - a0) * fr); c.stroke(); }
      c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = M.stalled ? "#ff8aa1" : "#fff"; c.font = "800 26px Poppins, sans-serif"; c.fillText(gname(M.gear), gx, gy - 4);
      c.font = "600 9px Poppins, sans-serif"; c.fillStyle = "rgba(255,255,255,.8)"; c.fillText(Math.round(Math.abs(g.speed) * 0.6) + " km/h", gx, gy + 14);
      if (M.coach) { c.font = "600 12px Poppins, sans-serif"; const cw = Math.min(w - 20, c.measureText(M.coach).width + 26); c.fillStyle = M.coachAl ? "rgba(255,138,61,.94)" : "rgba(27,18,24,.74)"; rrect(c, w / 2 - cw / 2, 122, cw, 28, 14); c.fill(); c.fillStyle = M.coachAl ? "#2a1408" : "#fff"; c.fillText(M.coach, w / 2, 136); }
    }
    if (g.net) { c.fillStyle = "rgba(27,18,24,.55)"; rrect(c, 8, 92, 116, 14, 7); c.fill(); c.fillStyle = "#ff6b86"; rrect(c, 10, 94, Math.max(10, 112 * g.love), 10, 5); c.fill(); heartAt(c, 20, 100, .42); c.fillStyle = "#fff"; c.fill(); }
    const path = () => { c.beginPath(); g.track.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); };
    c.save(); c.translate(w - 90, 96); c.scale(0.08, 0.08); c.fillStyle = "rgba(27,18,24,.62)"; rrect(c, -40, -40, 1080, 1480, 120); c.fill();
    c.lineJoin = "round"; path(); c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 44; c.stroke();
    [[g.shown, COLORS[lookOf(g.shown && g.shown.k).c][1]], [g, COLORS[g.look.c][1]]].forEach(([p, color]) => { if (p) { c.fillStyle = color; c.beginPath(); c.arc(p.x, p.y, 78, 0, 7); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 22; c.stroke(); } });
    c.restore();
    if (g.t < 0.8) { c.fillStyle = "#fff"; c.strokeStyle = "rgba(58,35,48,.7)"; c.font = "700 72px Poppins, sans-serif"; const text = g.t < 0 ? String(Math.min(3, Math.ceil(-g.t))) : "GO!"; c.lineWidth = 8; c.lineJoin = "round"; c.strokeText(text, w / 2, h / 2 - 80); c.fillText(text, w / 2, h / 2 - 80); }
    if (g.done && g.net && !g.result) { c.fillStyle = "#fff"; c.font = "700 22px Poppins, sans-serif"; c.fillText("Finished! Waiting for your love…", w / 2, h / 2); }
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
    stopGame(); leaveRoom(); soundOff(); lockLand(false); root.classList.remove("race", "man");
    root.classList.add("hidden");
    if (resumeSong) $("bg-audio").play().catch(() => {});
  }
  close.onclick = exit;
  window.omLapGame = () => game;
  const card = $("lap-btn");
  if (card) card.onclick = open;
})();
