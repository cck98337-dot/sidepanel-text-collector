// 点击扩展图标时直接打开右侧原生 Side Panel
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => console.error('Failed to set panel behavior:', error));

const DEFAULT_SETTINGS = {
  autoCollect: true,
  onlyWhenOpen: true,
  includeSource: false,
  minLength: 2
};

// 向指定标签页动态注入 content.js（解决已打开页面无需刷新即可生效的问题）
async function ensureContentScriptInjected(tabId, url) {
  if (!tabId || !url) return;
  if (!/^https?:\/\//i.test(url)) return; // 跳过 chrome://、edge:// 等受限页

  try {
    await chrome.scripting.executeScript({
      target: { tabId, allFrames: true },
      files: ['content.js']
    });
  } catch (_) {
    // 某些特殊页面或无权限 frame 静默忽略
  }
}

async function injectIntoActiveTab() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (tab && tab.id && tab.url) {
      await ensureContentScriptInjected(tab.id, tab.url);
    }
  } catch (_) {}
}

// 精准检测侧边栏当前是否打开（不怕 Service Worker 休眠断连）
async function isSidePanelCurrentlyOpen() {
  if (chrome.runtime.getContexts) {
    try {
      const contexts = await chrome.runtime.getContexts({
        contextTypes: ['SIDE_PANEL']
      });
      return contexts.length > 0;
    } catch (_) {}
  }
  const res = await chrome.storage.local.get(['sidePanelOpen']);
  return !!res.sidePanelOpen;
}

// 兼容旧版浏览器的 port 连接检测 + 打开侧栏时自动注入当前标签页
let activeSidePanelPorts = new Set();

chrome.runtime.onConnect.addListener((port) => {
  if (port.name === 'sidepanel') {
    activeSidePanelPorts.add(port);
    chrome.storage.local.set({ sidePanelOpen: true });
    injectIntoActiveTab();

    port.onDisconnect.addListener(() => {
      activeSidePanelPorts.delete(port);
      if (activeSidePanelPorts.size === 0) {
        chrome.storage.local.set({ sidePanelOpen: false });
      }
    });
  }
});

// 切换标签页时，如果侧边栏开着，确保新切到的旧标签页也注入了脚本
chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  const open = await isSidePanelCurrentlyOpen();
  if (!open) return;
  try {
    const tab = await chrome.tabs.get(tabId);
    if (tab && tab.url) {
      await ensureContentScriptInjected(tabId, tab.url);
    }
  } catch (_) {}
});

// 初始化默认设置，并给所有已打开的普通网页注入 content.js
chrome.runtime.onInstalled.addListener(async () => {
  const res = await chrome.storage.local.get(['settings', 'items']);
  if (!res.settings) {
    await chrome.storage.local.set({ settings: DEFAULT_SETTINGS });
  }
  if (!res.items) {
    await chrome.storage.local.set({ items: [] });
  }

  try {
    const tabs = await chrome.tabs.query({ url: ['http://*/*', 'https://*/*'] });
    for (const tab of tabs) {
      if (tab.id && tab.url) {
        ensureContentScriptInjected(tab.id, tab.url);
      }
    }
  } catch (_) {}
});

// 接收来自 content.js 的选中文本
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'INJECT_ACTIVE_TAB') {
    injectIntoActiveTab().then(() => sendResponse({ ok: true }));
    return true;
  }

  if (message.type !== 'COLLECT_SELECTION') return;

  const text = (message.text || '').trim();
  if (!text) {
    sendResponse({ status: 'empty' });
    return;
  }

  (async () => {
    const res = await chrome.storage.local.get(['settings', 'items']);
    const settings = { ...DEFAULT_SETTINGS, ...(res.settings || {}) };

    if (!settings.autoCollect) {
      sendResponse({ status: 'paused' });
      return;
    }

    if (settings.onlyWhenOpen) {
      const open = await isSidePanelCurrentlyOpen();
      if (!open) {
        sendResponse({ status: 'panel_closed' });
        return;
      }
    }

    if (text.length < (settings.minLength || 2)) {
      sendResponse({ status: 'too_short' });
      return;
    }

    const items = Array.isArray(res.items) ? res.items : [];

    // 防止连续重复收集同一段文字
    if (items.length > 0 && items[0].text === text) {
      sendResponse({ status: 'duplicate' });
      return;
    }

    const newItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      text,
      url: message.url || sender?.tab?.url || '',
      title: message.title || sender?.tab?.title || '未命名网页',
      breakBefore: Boolean(message.breakBefore),
      createdAt: Date.now()
    };

    const updatedItems = [newItem, ...items];
    await chrome.storage.local.set({ items: updatedItems });
    sendResponse({ status: 'saved', item: newItem });
  })();

  return true; // 保持异步消息通道
});
