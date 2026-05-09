const DEFAULT_PATTERNS = [
  { raw: "meet.sangoma.com/\\d+", isRegex: true },
  { raw: "meet.google.com/[a-z]{3}-[a-z]{4}-[a-z]{3}", isRegex: true },
];

const list = document.getElementById("pattern-list");
const input = document.getElementById("new-pattern");
const addBtn = document.getElementById("add-btn");
const statusEl = document.getElementById("status");
const errorEl = document.getElementById("error");

let patterns = [];

async function load() {
  const result = await chrome.storage.sync.get("meetPatterns");
  patterns = result.meetPatterns ?? DEFAULT_PATTERNS;
  render();
}

function save() {
  chrome.storage.sync.set({ meetPatterns: patterns }, () => {
    statusEl.textContent = "Saved.";
    setTimeout(() => (statusEl.textContent = ""), 1500);
  });
}

function render() {
  list.innerHTML = "";
  patterns.forEach((p, i) => {
    const li = document.createElement("li");

    const orderDiv = document.createElement("div");
    orderDiv.className = "order";

    const up = document.createElement("button");
    up.textContent = "▲";
    up.disabled = i === 0;
    up.addEventListener("click", () => { move(i, -1); });

    const down = document.createElement("button");
    down.textContent = "▼";
    down.disabled = i === patterns.length - 1;
    down.addEventListener("click", () => { move(i, 1); });

    orderDiv.append(up, down);

    const label = document.createElement("span");
    label.textContent = p.isRegex ? `/${p.raw}/` : p.raw;

    const removeBtn = document.createElement("button");
    removeBtn.className = "remove";
    removeBtn.textContent = "✕";
    removeBtn.addEventListener("click", () => { remove(i); });

    li.append(orderDiv, label, removeBtn);
    list.appendChild(li);
  });
}

function move(i, dir) {
  const j = i + dir;
  if (j < 0 || j >= patterns.length) return;
  [patterns[i], patterns[j]] = [patterns[j], patterns[i]];
  render();
  save();
}

function remove(i) {
  patterns.splice(i, 1);
  render();
  save();
}

function parseInput(raw) {
  raw = raw.trim();
  if (!raw) return null;

  // Treat /pattern/ as a regex
  const regexMatch = raw.match(/^\/(.+)\/([gimsuy]*)$/);
  if (regexMatch) {
    try {
      new RegExp(regexMatch[1], regexMatch[2]); // validate
      return { raw: regexMatch[1], isRegex: true };
    } catch {
      return new Error("Invalid regular expression.");
    }
  }

  // Plain substring
  return { raw, isRegex: false };
}

addBtn.addEventListener("click", () => {
  errorEl.textContent = "";
  const result = parseInput(input.value);
  if (!result) return;
  if (result instanceof Error) {
    errorEl.textContent = result.message;
    return;
  }
  patterns.push(result);
  input.value = "";
  render();
  save();
});

input.addEventListener("keydown", (e) => {
  if (e.key === "Enter") addBtn.click();
});

load();
