document.body.classList.toggle(
  "dark-mode",
  localStorage.getItem("garden-guard-dark-mode") === "true",
);
