// Christmas surprise: shows once, on December 25, after she is logged in.
(function() {
  const css = document.createElement("style");
  css.textContent = "#om-xmas{position:fixed;inset:0;z-index:450;display:flex;overflow:auto;padding:30px 20px;background:linear-gradient(160deg,#123524,#6e1220);color:#fff;text-align:center}" +
    "#om-xmas .box{margin:auto;max-width:360px;width:100%}#om-xmas button{font:600 16px inherit;font-family:inherit;border:0;border-radius:14px;padding:14px 22px;cursor:pointer}" +
    "#om-xmas .gift{font-size:110px;background:none;padding:0;animation:om-bob 1.4s ease-in-out infinite}" +
    "#om-xmas .letter{background:#fff9f3;color:#3b2a25;border-radius:18px;padding:22px;margin:0 0 18px;white-space:pre-line;line-height:1.6;animation:om-in .8s ease both}" +
    "#om-xmas .open{background:#ffd166;color:#3b2a25}#om-xmas i{position:fixed;left:50%;top:45%;font-style:normal;font-size:30px;pointer-events:none;animation:om-burst 1.3s ease-out forwards}" +
    "@keyframes om-bob{50%{transform:translateY(-12px) scale(1.06)}}@keyframes om-in{from{opacity:0;transform:scale(.85)}}@keyframes om-burst{to{transform:translate(var(--x),var(--y)) scale(1.6);opacity:0}}";
  document.head.appendChild(css);

  const byId = function(id) { return document.getElementById(id); };
  const key = "xmasSurprise-" + new Date().getFullYear();

  function node(tag, text, className) {
    const n = document.createElement(tag);
    n.textContent = text || "";
    if (className) n.className = className;
    return n;
  }

  function show(preview) {
    if (byId("om-xmas")) return;
    const screen = node("div");
    screen.id = "om-xmas";
    const box = node("div", "", "box");
    const gift = node("button", "🎁", "gift");
    gift.setAttribute("aria-label", "Open your gift");
    box.append(node("h2", "Merry Christmas 🎄"), gift, node("p", "Tap to open"));
    screen.appendChild(box);
    document.body.appendChild(screen);
    gift.addEventListener("click", function() {
      if (!preview) { try { localStorage.setItem(key, "1"); } catch (e) {} }
      box.textContent = "";
      const letter = node("div", window.omXmasLetter ? window.omXmasLetter() : "Merry Christmas, my love. ❤️", "letter");
      const open = node("button", "Open our book", "open");
      open.addEventListener("click", function() { screen.remove(); });
      box.append(letter, open);
      for (let i = 0; i < 24; i++) {
        const heart = node("i", i % 3 ? "❤️" : "💛");
        const angle = i / 24 * Math.PI * 2;
        heart.style.setProperty("--x", Math.cos(angle) * (110 + i % 4 * 30) + "px");
        heart.style.setProperty("--y", Math.sin(angle) * (150 + i % 4 * 40) + "px");
        heart.addEventListener("animationend", function() { heart.remove(); });
        screen.appendChild(heart);
      }
    });
  }

  function check() {
    const now = new Date();
    if (now.getMonth() !== 11 || now.getDate() !== 25) return;
    const app = byId("main-app"), loader = byId("loader"), gear = byId("admin-toggle-btn");
    // Wait until she is logged in and loading is done. The admin only previews it.
    if (!app || app.classList.contains("hidden") || (loader && !loader.classList.contains("hidden"))) return;
    if (gear && !gear.hidden) return;
    try { if (localStorage.getItem(key)) return; } catch (e) {}
    show(false);
  }
  setInterval(check, 1000);

  const close = byId("close-admin-btn");
  if (close) {
    const preview = node("button", "🎁 Preview Christmas surprise", "secondary-btn");
    preview.type = "button";
    preview.addEventListener("click", function() { show(true); });
    close.parentElement.after(preview);
  }
})();
