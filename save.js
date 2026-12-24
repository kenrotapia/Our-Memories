// Inside the app, Download saves to the phone instead of opening Chrome.
(function() {
  const button = document.getElementById("download-btn");
  if (!button) return;
  button.addEventListener("click", function(e) {
    if (!window.OmSave) return; // normal browser: keep the usual download
    e.preventDefault();
    const started = window.OmSave.save(button.href);
    const label = button.textContent;
    button.textContent = started ? "Saving to your gallery ✓" : "Could not save";
    setTimeout(function() { button.textContent = label; }, 2500);
  });
})();
