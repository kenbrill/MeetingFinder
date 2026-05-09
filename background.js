const DEFAULT_PATTERNS = [
  { raw: "meet.sangoma.com/\\d+", isRegex: true },
  { raw: "meet.google.com/[a-z]{3}-[a-z]{4}-[a-z]{3}", isRegex: true },
];

function matches(url, pattern) {
  if (pattern.isRegex) {
    return new RegExp(pattern.raw).test(url);
  }
  return url.includes(pattern.raw);
}

async function jumpToMeetTab() {
  const result = await chrome.storage.sync.get("meetPatterns");
  const patterns = result.meetPatterns ?? DEFAULT_PATTERNS;

  const tabs = await chrome.tabs.query({});

  let meetTab = null;
  for (const pattern of patterns) {
    meetTab = tabs.find(tab => tab.url && matches(tab.url, pattern));
    if (meetTab) break;
  }

  if (!meetTab) {
    await chrome.action.setBadgeText({ text: "?" });
    await chrome.action.setBadgeBackgroundColor({ color: "#cc0000" });
    setTimeout(() => chrome.action.setBadgeText({ text: "" }), 2000);
    return;
  }

  await chrome.windows.update(meetTab.windowId, { focused: true });
  await chrome.tabs.update(meetTab.id, { active: true });

  await chrome.action.setBadgeText({ text: "✓" });
  await chrome.action.setBadgeBackgroundColor({ color: "#007700" });
  setTimeout(() => chrome.action.setBadgeText({ text: "" }), 1500);
}

// --- Pinned tabs (session storage — cleared on browser restart) ---

async function getPinnedIds() {
  const result = await chrome.storage.session.get("pinnedTabIds");
  return result.pinnedTabIds ?? [];
}

async function setPinnedIds(ids) {
  await chrome.storage.session.set({ pinnedTabIds: ids });
  updatePinnedBadge(ids.length);
}

async function pinTab(tabId) {
  const ids = await getPinnedIds();
  if (!ids.includes(tabId)) {
    await setPinnedIds([...ids, tabId]);
  }
}

async function unpinTab(tabId) {
  const ids = await getPinnedIds();
  await setPinnedIds(ids.filter(id => id !== tabId));
}

async function updatePinnedBadge(count) {
  if (count > 0) {
    await chrome.action.setBadgeText({ text: String(count) });
    await chrome.action.setBadgeBackgroundColor({ color: "#1a73e8" });
  } else {
    await chrome.action.setBadgeText({ text: "" });
  }
}

// Restore badge after service worker restart
getPinnedIds().then(ids => updatePinnedBadge(ids.length));

// --- Context menu ---

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: "togglePin",
      title: "📌 Toggle Meeting Pin",
      contexts: ["page"],
    });
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== "togglePin" || !tab?.id) return;
  const ids = await getPinnedIds();
  if (ids.includes(tab.id)) {
    await unpinTab(tab.id);
  } else {
    await pinTab(tab.id);
  }
});

// --- Messages from popup ---

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.action === "jumpToMeet") {
    jumpToMeetTab().then(() => sendResponse({ ok: true }));
    return true;
  }
  if (msg.action === "pinTab") {
    pinTab(msg.tabId).then(() => sendResponse({ ok: true }));
    return true;
  }
  if (msg.action === "unpinTab") {
    unpinTab(msg.tabId).then(() => sendResponse({ ok: true }));
    return true;
  }
  if (msg.action === "getPinnedIds") {
    getPinnedIds().then(ids => sendResponse({ ids }));
    return true;
  }
  if (msg.action === "clearPinned") {
    setPinnedIds([]).then(() => sendResponse({ ok: true }));
    return true;
  }
  if (msg.action === "findMeetTabs") {
    chrome.storage.sync.get("meetPatterns").then(result => {
      const patterns = result.meetPatterns ?? DEFAULT_PATTERNS;
      chrome.tabs.query({}).then(tabs => {
        const found = tabs
          .filter(t => t.url && patterns.some(p => matches(t.url, p)))
          .map(t => ({ id: t.id, title: t.title, url: t.url }));
        sendResponse({ tabs: found });
      });
    });
    return true;
  }
  if (msg.action === "closeTabs") {
    chrome.tabs.remove(msg.tabIds)
      .then(() => sendResponse({ ok: true }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }
  if (msg.action === "jumpToTab") {
    chrome.tabs.get(msg.tabId)
      .then(tab => Promise.all([
        chrome.windows.update(tab.windowId, { focused: true }),
        chrome.tabs.update(msg.tabId, { active: true }),
      ]))
      .then(() => sendResponse({ ok: true }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }
});

// --- Keyboard shortcut (bypasses popup, jumps directly) ---

chrome.commands.onCommand.addListener((command) => {
  if (command === "jump-to-meet") jumpToMeetTab();
});

// --- Clean up pinned list when a tab is closed ---

chrome.tabs.onRemoved.addListener(async (tabId) => {
  const ids = await getPinnedIds();
  if (ids.includes(tabId)) {
    await setPinnedIds(ids.filter(id => id !== tabId));
  }
});
