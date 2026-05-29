// ===== Pokémon Card Generator =====
// Wires the form inputs to the live card preview, then handles PNG export.

const $ = (id) => document.getElementById(id);

// Each element type maps to a disc color and a single-letter label.
// We draw colored circles + plain letters instead of emoji so the exported
// PNG (rendered by html2canvas) matches the on-screen card on every browser.
const TYPE_META = {
  grass:     { color: "#5a9e30", letter: "G" },
  fire:      { color: "#e0501a", letter: "R" },
  water:     { color: "#3c79e6", letter: "W" },
  lightning: { color: "#e0aa00", letter: "L" },
  psychic:   { color: "#8a3fa0", letter: "P" },
  fighting:  { color: "#b5341f", letter: "F" },
  darkness:  { color: "#2c2f35", letter: "D" },
  metal:     { color: "#7a8694", letter: "M" },
  fairy:     { color: "#d56f97", letter: "Y" },
  dragon:    { color: "#9a7d1e", letter: "N" },
  colorless: { color: "#d8d8de", letter: "C" },
};

// Build one energy disc as an HTML string. The type always comes from a
// TYPE_META key (never raw user text), so inlining HTML here is safe.
function energyIcon(type) {
  const meta = TYPE_META[type];
  if (!meta) return "";
  const textClass = type === "colorless" ? " dark-text" : "";
  return `<span class="energy${textClass}" style="background:${meta.color}">${meta.letter}</span>`;
}

// Build `count` discs of a given type, clamped to a sane range.
function energyIcons(type, count) {
  const n = Math.max(0, Math.min(8, Math.floor(Number(count) || 0)));
  return energyIcon(type).repeat(n);
}

// Map each form field id -> the card element it updates (text content only).
const TEXT_BINDINGS = {
  "f-name": "c-name",
  "f-hp": "c-hp",
  "f-stage": "c-stage",
  "f-species": "c-species",
  "f-a1-name": "c-a1-name",
  "f-a1-text": "c-a1-text",
  "f-a1-dmg": "c-a1-dmg",
  "f-a2-name": "c-a2-name",
  "f-a2-text": "c-a2-text",
  "f-a2-dmg": "c-a2-dmg",
  "f-flavor": "c-flavor",
};

function syncTextBindings() {
  for (const [fieldId, cardId] of Object.entries(TEXT_BINDINGS)) {
    $(cardId).textContent = $(fieldId).value;
  }
  // Composite footer fields.
  $("c-illus").textContent = "Illus. " + $("f-illus").value;
  $("c-cardno").textContent = $("f-cardno").value;

  // Hide an attack row entirely if it has no name.
  $("c-a1").classList.toggle("hidden", !$("f-a1-name").value.trim());
  $("c-a2").classList.toggle("hidden", !$("f-a2-name").value.trim());
}

function syncType() {
  const type = $("f-type").value;
  const card = $("card");
  // Strip any existing type-* class, then apply the chosen one.
  card.className = "card type-" + type;
  $("c-type-emoji").innerHTML = energyIcon(type);
}

// Attack energy costs are discs of the card's own type.
function syncEnergy() {
  const type = $("f-type").value;
  $("c-a1-cost").innerHTML = energyIcons(type, $("f-a1-cost").value);
  $("c-a2-cost").innerHTML = energyIcons(type, $("f-a2-cost").value);
}

function syncStats() {
  const weak = $("f-weak").value;
  const resist = $("f-resist").value;
  const retreat = Number($("f-retreat").value) || 0;

  $("c-weak").innerHTML = weak ? energyIcon(weak) : '<span class="no-icon">—</span>';
  $("c-resist").innerHTML = resist ? energyIcon(resist) : '<span class="no-icon">—</span>';
  $("c-retreat").innerHTML = retreat > 0
    ? energyIcons("colorless", retreat)
    : '<span class="no-icon">—</span>';
}

function syncAll() {
  syncTextBindings();
  syncType();
  syncEnergy();
  syncStats();
}

// ----- Image upload -----
$("f-image").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = $("c-image");
    img.src = reader.result;
    img.classList.add("has-image");
  };
  reader.readAsDataURL(file);
});

// ----- Live updates on any input change -----
document.querySelectorAll(".form-panel input, .form-panel select").forEach((el) => {
  el.addEventListener("input", syncAll);
});

// ----- Download as PNG -----
$("download-btn").addEventListener("click", async () => {
  const btn = $("download-btn");
  const original = btn.textContent;
  btn.textContent = "Rendering…";
  btn.disabled = true;
  try {
    const canvas = await html2canvas($("card"), {
      backgroundColor: null,
      scale: 3, // crisp, high-resolution export
      useCORS: true,
    });
    const link = document.createElement("a");
    const safeName = ($("f-name").value || "pokemon-card").replace(/[^a-z0-9]+/gi, "-").toLowerCase();
    link.download = safeName + ".png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  } catch (err) {
    alert("Sorry, the card couldn't be rendered: " + err.message);
  } finally {
    btn.textContent = original;
    btn.disabled = false;
  }
});

// Initial render from the default values.
syncAll();
