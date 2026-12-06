// welcome.js — two-step intro popup. Opens on load; the header's About button reopens it.
// Kept separate from main.js so it works while the map data is still loading.

const welcome = document.querySelector("#welcome");
const steps = welcome.querySelectorAll(".intro_card");

function showStep(n) {
    steps.forEach(card => { card.hidden = card.dataset.step !== String(n); });
}

function openWelcome() {
    showStep(1);
    welcome.hidden = false;
    welcome.querySelector("[data-step='1'] .btn-primary").focus();
}

function closeWelcome() {
    welcome.hidden = true;
    document.querySelector("#about").focus();
}

welcome.querySelectorAll("[data-go]").forEach(btn =>
    btn.addEventListener("click", () => showStep(btn.dataset.go)));
document.querySelector("#explore").addEventListener("click", closeWelcome);
document.querySelector("#about").addEventListener("click", openWelcome);

// click on the faded backdrop or Esc closes it
welcome.addEventListener("click", event => { if (event.target === welcome) closeWelcome(); });
document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !welcome.hidden) closeWelcome();
});

openWelcome();
