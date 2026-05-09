const jumpBtn        = document.getElementById("jump-btn");
const pinBtn         = document.getElementById("pin-btn");
const pinnedList     = document.getElementById("pinned-list");
const endBtn         = document.getElementById("end-btn");
const mainContent    = document.getElementById("main-content");
const confirmPanel   = document.getElementById("confirm-panel");
const confirmTabList = document.getElementById("confirm-tab-list");
const confirmCloseBtn = document.getElementById("confirm-close-btn");
const confirmSkipBtn  = document.getElementById("confirm-skip-btn");

let currentTabId = null;
let pinnedIds = [];

async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  currentTabId = tab?.id ?? null;

  const resp = await chrome.runtime.sendMessage({ action: "getPinnedIds" });
  pinnedIds = resp.ids ?? [];

  updatePinButton();
  await renderPinned();
}

function updatePinButton() {
  const isPinned = currentTabId !== null && pinnedIds.includes(currentTabId);
  pinBtn.textContent = isPinned ? "📌 Unpin This Tab" : "📌 Pin This Tab";
  pinBtn.classList.toggle("pinned", isPinned);
}

async function renderPinned() {
  pinnedList.innerHTML = "";

  if (pinnedIds.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "No pinned tabs yet.";
    pinnedList.appendChild(empty);
    return;
  }

  for (const id of pinnedIds) {
    let tab;
    try {
      tab = await chrome.tabs.get(id);
    } catch {
      // Tab was closed; skip it
      continue;
    }

    const item = document.createElement("div");
    item.className = "tab-item";
    item.title = tab.url ?? "";

    const favicon = document.createElement("img");
    favicon.className = "tab-favicon";
    favicon.src = tab.favIconUrl || "icon16.png";
    favicon.onerror = () => { favicon.src = "icon16.png"; };

    const title = document.createElement("span");
    title.className = "tab-title";
    title.textContent = tab.title || tab.url || `Tab ${id}`;

    const unpin = document.createElement("button");
    unpin.className = "tab-unpin";
    unpin.textContent = "✕";
    unpin.title = "Unpin";
    unpin.addEventListener("click", async (e) => {
      e.stopPropagation();
      await chrome.runtime.sendMessage({ action: "unpinTab", tabId: id });
      pinnedIds = pinnedIds.filter(i => i !== id);
      updatePinButton();
      await renderPinned();
    });

    item.addEventListener("click", () => {
      chrome.runtime.sendMessage({ action: "jumpToTab", tabId: id }, () => window.close());
    });

    item.append(favicon, title, unpin);
    pinnedList.appendChild(item);
  }
}

jumpBtn.addEventListener("click", () => {
  chrome.runtime.sendMessage({ action: "jumpToMeet" }, () => window.close());
});

pinBtn.addEventListener("click", async () => {
  if (!currentTabId) return;
  const isPinned = pinnedIds.includes(currentTabId);
  if (isPinned) {
    await chrome.runtime.sendMessage({ action: "unpinTab", tabId: currentTabId });
    pinnedIds = pinnedIds.filter(id => id !== currentTabId);
  } else {
    await chrome.runtime.sendMessage({ action: "pinTab", tabId: currentTabId });
    pinnedIds = [...pinnedIds, currentTabId];
  }
  updatePinButton();
  await renderPinned();
});

endBtn.addEventListener("click", async () => {
  const { tabs: meetTabs } = await chrome.runtime.sendMessage({ action: "findMeetTabs" });

  // Only offer to close meeting tabs that are NOT in the pinned list
  const tabsToClose = meetTabs.filter(t => !pinnedIds.includes(t.id));

  if (tabsToClose.length === 0) {
    // No meeting tabs to close — just clear pins and finish
    await doEndMeeting();
    return;
  }

  // Populate confirm tab list with only non-pinned meeting tabs
  confirmTabList.innerHTML = "";
  for (const t of tabsToClose) {
    const row = document.createElement("div");
    row.className = "confirm-tab-row";

    const favicon = document.createElement("img");
    favicon.src = `https://www.google.com/s2/favicons?sz=16&domain=${new URL(t.url).hostname}`;
    favicon.onerror = () => { favicon.src = "icon16.png"; };

    const label = document.createElement("span");
    label.textContent = t.title || t.url;

    row.append(favicon, label);
    confirmTabList.appendChild(row);
  }

  mainContent.style.display = "none";
  confirmPanel.style.display = "block";

  confirmCloseBtn.onclick = async () => {
    await chrome.runtime.sendMessage({ action: "closeTabs", tabIds: tabsToClose.map(t => t.id) });
    await doEndMeeting();
  };
  confirmSkipBtn.onclick = () => doEndMeeting();
});

async function doEndMeeting() {
  await chrome.runtime.sendMessage({ action: "clearPinned" });
  pinnedIds = [];
  window.close();
}

init();
