// 与 background 建立长连接，用于感知侧边栏是否处于打开状态
const port = chrome.runtime.connect({ name: 'sidepanel' });

// 打开侧栏时立即请求向当前活跃标签页注入脚本（无需刷新旧网页）
chrome.runtime.sendMessage({ type: 'INJECT_ACTIVE_TAB' }, () => {
  void chrome.runtime.lastError;
});

const {
  DEFAULT_OBSIDIAN_SETTINGS,
  DEFAULT_AI_SETTINGS,
  AI_PROVIDER_PRESETS,
  formatForObsidian,
  formatWithAI,
  buildFileName,
  sendToObsidian
} = window.ObsidianBridge;

const statusDot = document.getElementById('statusDot');
const countBadge = document.getElementById('countBadge');
const autoStatusText = document.getElementById('autoStatusText');
const autoCollectToggle = document.getElementById('autoCollectToggle');
const onlyWhenOpenToggle = document.getElementById('onlyWhenOpenToggle');
const includeSourceToggle = document.getElementById('includeSourceToggle');

const tabCards = document.getElementById('tabCards');
const tabMerged = document.getElementById('tabMerged');
const tabObsidian = document.getElementById('tabObsidian');
const searchWrap = document.getElementById('searchWrap');
const searchInput = document.getElementById('searchInput');

const cardsView = document.getElementById('cardsView');
const mergedView = document.getElementById('mergedView');
const obsidianView = document.getElementById('obsidianView');
const emptyState = document.getElementById('emptyState');
const itemsList = document.getElementById('itemsList');
const mergedTextarea = document.getElementById('mergedTextarea');

// Obsidian 视图元素
const obsidianFolderBadge = document.getElementById('obsidianFolderBadge');
const obsidianFileNameInput = document.getElementById('obsidianFileNameInput');
const formatStyleSelect = document.getElementById('formatStyleSelect');
const aiFormatBtn = document.getElementById('aiFormatBtn');
const resetLocalFormatBtn = document.getElementById('resetLocalFormatBtn');
const obsidianStatusHint = document.getElementById('obsidianStatusHint');
const obsidianTextarea = document.getElementById('obsidianTextarea');

// 底部按钮
const sendObsidianBtn = document.getElementById('sendObsidianBtn');
const copyAllBtn = document.getElementById('copyAllBtn');
const exportMdBtn = document.getElementById('exportMdBtn');
const clearAllBtn = document.getElementById('clearAllBtn');
const toastEl = document.getElementById('toast');

// 设置抽屉元素
const openSettingsBtn = document.getElementById('openSettingsBtn');
const settingsModal = document.getElementById('settingsModal');
const closeSettingsBtn = document.getElementById('closeSettingsBtn');
const cancelSettingsBtn = document.getElementById('cancelSettingsBtn');
const saveSettingsBtn = document.getElementById('saveSettingsBtn');

const vaultNameInput = document.getElementById('vaultNameInput');
const folderInput = document.getElementById('folderInput');
const fileNameTemplateInput = document.getElementById('fileNameTemplateInput');
const tagsInput = document.getElementById('tagsInput');
const defaultStyleSelect = document.getElementById('defaultStyleSelect');
const writeModeSelect = document.getElementById('writeModeSelect');
const clearAfterSendToggle = document.getElementById('clearAfterSendToggle');

const aiProviderSelect = document.getElementById('aiProviderSelect');
const aiBaseUrlInput = document.getElementById('aiBaseUrlInput');
const aiApiKeyInput = document.getElementById('aiApiKeyInput');
const aiModelInput = document.getElementById('aiModelInput');
const aiCustomPromptInput = document.getElementById('aiCustomPromptInput');

let items = [];
let settings = {
  autoCollect: true,
  onlyWhenOpen: true,
  includeSource: false,
  minLength: 2
};
let obsidianSettings = { ...DEFAULT_OBSIDIAN_SETTINGS };
let aiSettings = { ...DEFAULT_AI_SETTINGS };

let currentView = 'cards';
let searchQuery = '';
let lastNewestId = null;
let toastTimer = null;

// Obsidian 预览草稿状态：'local' | 'ai' | 'manual'
let obsidianDraftSource = 'local';
let fileNameManuallyEdited = false;
let isAiFormatting = false;

function showToast(msg, duration = 2000) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.add('hidden');
  }, duration);
}

function formatTime(ts) {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function buildMergedText(list, includeSource) {
  // 按采集时间正序拼接（先选的在前面，更符合阅读摘录顺序）
  // 默认不换行连续拼接；仅当该条带有 breakBefore 标记（按住 Option/Alt 划词或手动切换）时换行
  const ordered = [...list].reverse();
  let result = '';

  ordered.forEach((item, idx) => {
    const piece =
      includeSource && item.url
        ? `${item.text}\n> 来源：[${item.title || item.url}](${item.url})`
        : item.text;

    if (idx === 0) {
      result = piece;
      return;
    }

    const prevItem = ordered[idx - 1];
    const prevHadSourceBlock = Boolean(includeSource && prevItem.url);

    if (item.breakBefore || prevHadSourceBlock) {
      result += `\n${piece}`;
    } else {
      const needsSpace = /[A-Za-z0-9]$/.test(result) && /^[A-Za-z0-9]/.test(piece);
      result += (needsSpace ? ' ' : '') + piece;
    }
  });

  return result;
}

function updateSettingsUI() {
  autoCollectToggle.checked = !!settings.autoCollect;
  onlyWhenOpenToggle.checked = !!settings.onlyWhenOpen;
  includeSourceToggle.checked = !!settings.includeSource;

  if (settings.autoCollect) {
    statusDot.classList.remove('paused');
    autoStatusText.textContent = '自动收集';
  } else {
    statusDot.classList.add('paused');
    autoStatusText.textContent = '已暂停';
  }
}

function updateObsidianMetaUI() {
  const folder = (obsidianSettings.folder || '').trim().replace(/^\/+|\/+$/g, '');
  if (folder) {
    obsidianFolderBadge.textContent = `${folder}/`;
    obsidianFolderBadge.classList.remove('hidden');
  } else {
    obsidianFolderBadge.textContent = '';
    obsidianFolderBadge.classList.add('hidden');
  }

  formatStyleSelect.value = obsidianSettings.formatStyle || 'grouped';

  if (obsidianDraftSource === 'ai') {
    obsidianStatusHint.textContent = '✨ 已由 AI 智能润色排版，可直接微调后发送到 Obsidian';
    obsidianStatusHint.classList.add('is-ai');
    resetLocalFormatBtn.classList.remove('hidden');
  } else if (obsidianDraftSource === 'manual') {
    obsidianStatusHint.textContent = '已手动修改排版内容（点击「恢复本地」可重新按规则生成）';
    obsidianStatusHint.classList.remove('is-ai');
    resetLocalFormatBtn.classList.remove('hidden');
  } else {
    const modeLabel = obsidianSettings.writeMode === 'append' ? '追加模式' : '新建笔记';
    obsidianStatusHint.textContent = `本地规则自动排版（${modeLabel} · 含 YAML 属性），可直接编辑或点击 AI 排版`;
    obsidianStatusHint.classList.remove('is-ai');
    resetLocalFormatBtn.classList.add('hidden');
  }
}

function refreshObsidianPreview(forceLocal = false) {
  if (items.length === 0) {
    obsidianDraftSource = 'local';
    fileNameManuallyEdited = false;
    obsidianTextarea.value = '';
    obsidianFileNameInput.value = '';
    updateObsidianMetaUI();
    return;
  }

  if (forceLocal || obsidianDraftSource === 'local') {
    obsidianDraftSource = 'local';
    obsidianTextarea.value = formatForObsidian(items, obsidianSettings, {
      style: formatStyleSelect.value || obsidianSettings.formatStyle
    });
    if (!fileNameManuallyEdited || forceLocal) {
      fileNameManuallyEdited = false;
      obsidianFileNameInput.value = buildFileName([...items].reverse(), obsidianSettings);
    }
  }

  updateObsidianMetaUI();
}

function saveSettings() {
  chrome.storage.local.set({ settings });
}

function render() {
  countBadge.textContent = String(items.length);

  // 渲染合并视图
  mergedTextarea.value = buildMergedText(items, settings.includeSource);

  // 渲染 Obsidian 排版预览（若用户未手动/AI 锁定草稿，则自动同步）
  refreshObsidianPreview(false);

  // 渲染卡片视图
  const filtered = searchQuery
    ? items.filter(
        (it) =>
          it.text.toLowerCase().includes(searchQuery) ||
          (it.title || '').toLowerCase().includes(searchQuery)
      )
    : items;

  if (filtered.length === 0) {
    emptyState.classList.remove('hidden');
    itemsList.innerHTML = '';
    return;
  }

  emptyState.classList.add('hidden');
  itemsList.innerHTML = '';

  filtered.forEach((item, index) => {
    const card = document.createElement('div');
    card.className = 'item-card';
    if (index === 0 && item.id !== lastNewestId && !searchQuery) {
      card.classList.add('highlight-new');
    }

    const textEl = document.createElement('div');
    textEl.className = 'item-text';
    textEl.contentEditable = 'true';
    textEl.spellcheck = false;
    textEl.textContent = item.text;
    textEl.title = '点击可直接编辑这段文字';

    // 编辑失焦后自动保存修改
    textEl.addEventListener('blur', () => {
      const updatedText = textEl.textContent.trim();
      if (updatedText !== item.text) {
        item.text = updatedText;
        chrome.storage.local.set({ items });
        mergedTextarea.value = buildMergedText(items, settings.includeSource);
        refreshObsidianPreview(false);
      }
    });

    const meta = document.createElement('div');
    meta.className = 'item-meta';

    const sourceLink = document.createElement('a');
    sourceLink.className = 'item-source';
    const hasSafeUrl = typeof item.url === 'string' && /^https?:\/\//i.test(item.url);
    sourceLink.href = hasSafeUrl ? item.url : '#';
    if (hasSafeUrl) {
      sourceLink.target = '_blank';
      sourceLink.rel = 'noopener noreferrer';
    } else {
      sourceLink.addEventListener('click', (e) => e.preventDefault());
    }
    sourceLink.textContent = `${formatTime(item.createdAt)} · ${item.title || '网页片段'}`;
    sourceLink.title = hasSafeUrl ? item.url : '';

    const actions = document.createElement('div');
    actions.className = 'item-actions';

    const breakBtn = document.createElement('button');
    breakBtn.className = `icon-btn${item.breakBefore ? ' active-break' : ''}`;
    breakBtn.textContent = item.breakBefore ? '↵ 已换行' : '↵ 换行';
    breakBtn.title = '切换在「合并」与「Obsidian」视图中是否从这条开始换行';
    breakBtn.addEventListener('click', () => {
      item.breakBefore = !item.breakBefore;
      chrome.storage.local.set({ items });
      showToast(item.breakBefore ? '已设为在此条前换行' : '已设为连续拼接');
    });

    const copyBtn = document.createElement('button');
    copyBtn.className = 'icon-btn';
    copyBtn.textContent = '复制';
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(item.text);
        showToast('已复制该条内容');
      } catch (_) {
        showToast('复制失败，请手动选中复制');
      }
    });

    const delBtn = document.createElement('button');
    delBtn.className = 'icon-btn delete';
    delBtn.textContent = '删除';
    delBtn.addEventListener('click', () => {
      items = items.filter((it) => it.id !== item.id);
      chrome.storage.local.set({ items });
      showToast('已删除');
    });

    actions.appendChild(breakBtn);
    actions.appendChild(copyBtn);
    actions.appendChild(delBtn);

    meta.appendChild(sourceLink);
    meta.appendChild(actions);

    card.appendChild(textEl);
    card.appendChild(meta);
    itemsList.appendChild(card);
  });

  if (items.length > 0) {
    lastNewestId = items[0].id;
  }
}

// 切换视图
function switchView(view) {
  currentView = view;

  tabCards.classList.toggle('active', view === 'cards');
  tabMerged.classList.toggle('active', view === 'merged');
  tabObsidian.classList.toggle('active', view === 'obsidian');

  cardsView.classList.toggle('hidden', view !== 'cards');
  mergedView.classList.toggle('hidden', view !== 'merged');
  obsidianView.classList.toggle('hidden', view !== 'obsidian');
  searchWrap.classList.toggle('hidden', view !== 'cards');

  if (view === 'obsidian') {
    refreshObsidianPreview(false);
  }
}

tabCards.addEventListener('click', () => switchView('cards'));
tabMerged.addEventListener('click', () => switchView('merged'));
tabObsidian.addEventListener('click', () => switchView('obsidian'));

searchInput.addEventListener('input', (e) => {
  searchQuery = e.target.value.trim().toLowerCase();
  render();
});

// 开关监听
autoCollectToggle.addEventListener('change', () => {
  settings.autoCollect = autoCollectToggle.checked;
  updateSettingsUI();
  saveSettings();
  showToast(settings.autoCollect ? '已开启自动收集' : '已暂停自动收集');
});

onlyWhenOpenToggle.addEventListener('change', () => {
  settings.onlyWhenOpen = onlyWhenOpenToggle.checked;
  saveSettings();
});

includeSourceToggle.addEventListener('change', () => {
  settings.includeSource = includeSourceToggle.checked;
  saveSettings();
  mergedTextarea.value = buildMergedText(items, settings.includeSource);
});

// Obsidian 视图交互
formatStyleSelect.addEventListener('change', () => {
  obsidianSettings.formatStyle = formatStyleSelect.value;
  chrome.storage.local.set({ obsidianSettings });
  refreshObsidianPreview(true);
});

obsidianFileNameInput.addEventListener('input', () => {
  fileNameManuallyEdited = obsidianFileNameInput.value.trim().length > 0;
});

obsidianTextarea.addEventListener('input', () => {
  if (obsidianDraftSource === 'local') {
    obsidianDraftSource = 'manual';
    updateObsidianMetaUI();
  }
});

resetLocalFormatBtn.addEventListener('click', () => {
  refreshObsidianPreview(true);
  showToast('已恢复为本地规则自动排版');
});

// AI 智能排版
aiFormatBtn.addEventListener('click', async () => {
  if (isAiFormatting) return;

  if (items.length === 0) {
    showToast('当前没有可排版的内容');
    return;
  }

  if (!aiSettings.apiKey || !aiSettings.apiKey.trim()) {
    openSettingsDrawer(true);
    showToast('请先填写 AI API Key 后再使用 AI 排版', 2600);
    return;
  }

  isAiFormatting = true;
  aiFormatBtn.disabled = true;
  aiFormatBtn.textContent = 'AI 排版中...';
  obsidianStatusHint.textContent = '正在调用 AI 提炼摘要、分章节并排版，请稍候...';

  try {
    const result = await formatWithAI(items, aiSettings, obsidianSettings);
    obsidianTextarea.value = result.markdown;
    obsidianDraftSource = 'ai';
    if (!fileNameManuallyEdited && result.suggestedTitle) {
      obsidianFileNameInput.value = buildFileName(
        [...items].reverse(),
        obsidianSettings,
        result.suggestedTitle
      );
    }
    updateObsidianMetaUI();
    showToast('✨ AI 排版完成，点击下方按钮即可发送到 Obsidian', 2600);
  } catch (err) {
    updateObsidianMetaUI();
    showToast(err.message || 'AI 排版失败', 3200);
  } finally {
    isAiFormatting = false;
    aiFormatBtn.disabled = false;
    aiFormatBtn.textContent = '✨ AI 排版';
  }
});

// 一键发送到 Obsidian
sendObsidianBtn.addEventListener('click', async () => {
  const hasDraft = obsidianTextarea.value.trim().length > 0;
  if (items.length === 0 && !hasDraft) {
    showToast('当前没有可发送的内容');
    return;
  }

  let content = '';
  if (currentView === 'obsidian' || obsidianDraftSource !== 'local') {
    content = obsidianTextarea.value.trim();
  }
  if (!content) {
    content = formatForObsidian(items, obsidianSettings, {
      style: formatStyleSelect.value || obsidianSettings.formatStyle
    });
  }

  const fileName =
    obsidianFileNameInput.value.trim() ||
    buildFileName([...items].reverse(), obsidianSettings);

  try {
    const { fullPath, usedClipboardFallback } = await sendToObsidian({
      content,
      fileName,
      obsidianSettings
    });

    if (usedClipboardFallback) {
      showToast(
        `内容较长，已自动复制到剪贴板并在 Obsidian 创建「${fullPath}」，直接粘贴即可`,
        3800
      );
    } else {
      showToast(`已发送到 Obsidian：${fullPath}`, 2600);
    }

    if (obsidianSettings.clearAfterSend) {
      items = [];
      lastNewestId = null;
      obsidianDraftSource = 'local';
      fileNameManuallyEdited = false;
      chrome.storage.local.set({ items: [] });
    }
  } catch (err) {
    showToast(`发送失败：${err.message || '请检查 Obsidian 是否已安装'}`, 3000);
  }
});

function getActiveExportContent() {
  if (currentView === 'obsidian') {
    return obsidianTextarea.value.trim();
  }
  if (currentView === 'merged') {
    return mergedTextarea.value.trim();
  }
  return buildMergedText(items, settings.includeSource);
}

// 一键复制
copyAllBtn.addEventListener('click', async () => {
  const content = getActiveExportContent();
  if (!content) {
    showToast('当前没有可复制的内容');
    return;
  }

  try {
    await navigator.clipboard.writeText(content);
    showToast(
      currentView === 'obsidian'
        ? '已复制 Obsidian 排版内容'
        : `已复制全部 ${items.length} 条内容`
    );
  } catch (_) {
    showToast('复制失败，请手动选中复制');
  }
});

// 导出 Markdown
exportMdBtn.addEventListener('click', () => {
  const content = getActiveExportContent();
  if (!content) {
    showToast('当前没有可导出的内容');
    return;
  }

  const now = new Date();
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
  const defaultName =
    currentView === 'obsidian' && obsidianFileNameInput.value.trim()
      ? obsidianFileNameInput.value.trim()
      : `网页收集-${stamp}`;

  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = defaultName.endsWith('.md') ? defaultName : `${defaultName}.md`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('已导出 Markdown 文件');
});

// 清空全部
clearAllBtn.addEventListener('click', () => {
  if (items.length === 0) return;
  if (confirm(`确定要清空全部 ${items.length} 条已收集内容吗？`)) {
    items = [];
    lastNewestId = null;
    obsidianDraftSource = 'local';
    fileNameManuallyEdited = false;
    chrome.storage.local.set({ items: [] });
    showToast('已清空');
  }
});

// 设置抽屉逻辑
function openSettingsDrawer(focusApiKey = false) {
  vaultNameInput.value = obsidianSettings.vaultName || '';
  folderInput.value = obsidianSettings.folder || '';
  fileNameTemplateInput.value = obsidianSettings.fileNameTemplate || DEFAULT_OBSIDIAN_SETTINGS.fileNameTemplate;
  tagsInput.value = obsidianSettings.tags || '';
  defaultStyleSelect.value = obsidianSettings.formatStyle || 'grouped';
  writeModeSelect.value = obsidianSettings.writeMode || 'new';
  clearAfterSendToggle.checked = !!obsidianSettings.clearAfterSend;

  aiProviderSelect.value = aiSettings.provider || 'deepseek';
  aiBaseUrlInput.value = aiSettings.baseUrl || DEFAULT_AI_SETTINGS.baseUrl;
  aiApiKeyInput.value = aiSettings.apiKey || '';
  aiModelInput.value = aiSettings.model || DEFAULT_AI_SETTINGS.model;
  aiCustomPromptInput.value = aiSettings.customPrompt || '';

  settingsModal.classList.remove('hidden');
  if (focusApiKey) {
    setTimeout(() => aiApiKeyInput.focus(), 50);
  }
}

function closeSettingsDrawer() {
  settingsModal.classList.add('hidden');
}

openSettingsBtn.addEventListener('click', () => openSettingsDrawer(false));
closeSettingsBtn.addEventListener('click', closeSettingsDrawer);
cancelSettingsBtn.addEventListener('click', closeSettingsDrawer);

aiProviderSelect.addEventListener('change', () => {
  const preset = AI_PROVIDER_PRESETS[aiProviderSelect.value];
  if (preset) {
    aiBaseUrlInput.value = preset.baseUrl;
    aiModelInput.value = preset.model;
  }
});

saveSettingsBtn.addEventListener('click', () => {
  obsidianSettings = {
    vaultName: vaultNameInput.value.trim(),
    folder: folderInput.value.trim(),
    fileNameTemplate: fileNameTemplateInput.value.trim() || DEFAULT_OBSIDIAN_SETTINGS.fileNameTemplate,
    tags: tagsInput.value.trim(),
    formatStyle: defaultStyleSelect.value || 'grouped',
    writeMode: writeModeSelect.value || 'new',
    clearAfterSend: clearAfterSendToggle.checked
  };

  aiSettings = {
    provider: aiProviderSelect.value || 'custom',
    baseUrl: aiBaseUrlInput.value.trim() || DEFAULT_AI_SETTINGS.baseUrl,
    apiKey: aiApiKeyInput.value.trim(),
    model: aiModelInput.value.trim() || DEFAULT_AI_SETTINGS.model,
    customPrompt: aiCustomPromptInput.value.trim()
  };

  chrome.storage.local.set({ obsidianSettings, aiSettings }, () => {
    refreshObsidianPreview(obsidianDraftSource === 'local');
    closeSettingsDrawer();
    showToast('设置已保存');
  });
});

// 初始加载数据
chrome.storage.local.get(['items', 'settings', 'obsidianSettings', 'aiSettings'], (res) => {
  if (Array.isArray(res.items)) {
    items = res.items;
    if (items.length > 0) lastNewestId = items[0].id;
  }
  if (res.settings) {
    settings = { ...settings, ...res.settings };
  }
  if (res.obsidianSettings) {
    obsidianSettings = { ...DEFAULT_OBSIDIAN_SETTINGS, ...res.obsidianSettings };
  }
  if (res.aiSettings) {
    aiSettings = { ...DEFAULT_AI_SETTINGS, ...res.aiSettings };
  }
  updateSettingsUI();
  updateObsidianMetaUI();
  render();
});

// 监听 storage 实时变化（左侧一划词，右侧瞬间刷新）
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local') return;
  if (changes.items) {
    items = Array.isArray(changes.items.newValue) ? changes.items.newValue : [];
    render();
  }
  if (changes.settings && changes.settings.newValue) {
    settings = { ...settings, ...changes.settings.newValue };
    updateSettingsUI();
  }
  if (changes.obsidianSettings && changes.obsidianSettings.newValue) {
    obsidianSettings = { ...DEFAULT_OBSIDIAN_SETTINGS, ...changes.obsidianSettings.newValue };
    updateObsidianMetaUI();
  }
  if (changes.aiSettings && changes.aiSettings.newValue) {
    aiSettings = { ...DEFAULT_AI_SETTINGS, ...changes.aiSettings.newValue };
  }
});
