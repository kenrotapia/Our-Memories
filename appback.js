// Back button inside the Android app.
// 1) closes whatever is open (photo, menu, game, tree...), 2) goes back to Our Album, 3) press twice to exit.
(function () {
  var isApp = /; wv\)/.test(navigator.userAgent) || !!window.Capacitor ||
    (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches);
  if (!isApp) return;

  var layers = [
    ["lap", "lap-close"],
    ["sv", "sv-close"],
    ["lightbox", "close-lightbox"],
    ["edit-modal", "close-edit-btn"],
    ["upload-modal", "close-upload-btn"],
    ["admin-panel", "close-admin-btn"],
    ["partner-panel", "close-partner-btn"],
    ["tree-screen", "close-tree"],
    ["recap", "recap-close"],
    ["corner-sheet", "corner-close"]
  ];

  function isOpen(id) {
    var e = document.getElementById(id);
    return !!e && !e.classList.contains("hidden");
  }

  function closeOne() {
    for (var i = 0; i < layers.length; i++) {
      if (isOpen(layers[i][0])) {
        var b = document.getElementById(layers[i][1]);
        if (b) { b.click(); return true; }
      }
    }
    var backs = document.querySelectorAll("#games-tab [data-back]");
    for (var j = 0; j < backs.length; j++) {
      if (backs[j].offsetParent !== null) { backs[j].click(); return true; }
    }
    var active = document.querySelector(".tab-content.active");
    if (active && active.id !== "gallery-tab") {
      var home = document.querySelector('.tab-btn[data-tab="gallery-tab"]');
      if (home) { home.click(); return true; }
    }
    return false;
  }

  function toast(text) {
    var t = document.getElementById("back-toast");
    if (!t) {
      t = document.createElement("div");
      t.id = "back-toast";
      t.style.cssText = "position:fixed;left:50%;bottom:120px;transform:translateX(-50%);background:rgba(0,0,0,.85);color:#fff;padding:10px 16px;border-radius:20px;font-size:14px;z-index:9999;pointer-events:none";
      document.body.appendChild(t);
    }
    t.textContent = text;
    t.style.display = "block";
    clearTimeout(t._h);
    t._h = setTimeout(function () { t.style.display = "none"; }, 2000);
  }

  var armed = false;
  function onBack() {
    if (closeOne()) return;
    if (!armed) {
      armed = true;
      toast("Press back again to exit");
      setTimeout(function () { armed = false; }, 2000);
      return true;
    }
    return "exit";
  }

  var cap = window.Capacitor;
  var appPlugin = cap && cap.Plugins && cap.Plugins.App;
  var native = appPlugin && typeof appPlugin.addListener === "function" &&
    (!cap.isPluginAvailable || cap.isPluginAvailable("App"));

  if (native) {
    // Reliable way: the app plugin tells us every time Back is pressed.
    appPlugin.addListener("backButton", function () {
      var r = onBack();
      if (r === "exit") appPlugin.exitApp();
    });
  } else {
    // Fallback (browser-like): history trick.
    function pushGuard() { history.pushState({ om: 1 }, ""); }
    if (!(history.state && history.state.om)) pushGuard();
    window.addEventListener("popstate", function () {
      var r = onBack();
      if (r === "exit") return;
      pushGuard();
    });
  }
})();
