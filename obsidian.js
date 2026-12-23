// Obsidian 自动排版、AI 润色与 URI 发送模块
(() => {
const DEFAULT_OBSIDIAN_SETTINGS = {
  vaultName: '',
  folder: 'Inbox/划词收集',
  fileNameTemplate: '网页摘录-{{date}}-{{time}}',
  tags: '网页摘录, Inbox',
  formatStyle: 'grouped', // 'grouped' | 'callout' | 'clean'
  writeMode: 'new', // 'new' | 'append'
  clearAfterSend: false
};

const DEFAULT_AI_SETTINGS = {
  provider: 'deepseek', // 'deepseek' | 'openai' | 'custom'
  baseUrl: 'https://api.deepseek.com/v1',
  apiKey: '',
  model: 'deepseek-chat',
  customPrompt: ''
};

const AI_PROVIDER_PRESETS = {
  deepseek: {
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat'
  },
  openai: {
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini'
  }
};

const MAX_URI_LENGTH = 12000;

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatDateParts(date = new Date()) {
  const yyyy = date.getFullYear();
  const mm = pad2(date.getMonth() + 1);
  const dd = pad2(date.getDate());
  const hh = pad2(date.getHours());
  const mi = pad2(date.getMinutes());
  const ss = pad2(date.getSeconds());
  return {
    date: `${yyyy}-${mm}-${dd}`,
    time: `${hh}${mi}`,
    datetime: `${yyyy}-${mm}-${dd} ${hh}:${mi}`,
    hms: `${hh}:${mi}:${ss}`
  };
}

function escapeYamlString(str) {
  return `"${String(str || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, ' ')}"`;
}

function sanitizeFileSegment(name) {
  return String(name || '')
    .replace(/[\\/:*?"<>|#^\[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
}

function sanitizeFolderPath(folder) {
  return String(folder || '')
    .split('/')
    .map((seg) => sanitizeFileSegment(seg))
    .filter(Boolean)
    .join('/');
}

function parseTags(rawTags) {
  const seen = new Set();
  return String(rawTags || '')
    .split(/[,，\s]+/)
    .map((t) => t.trim().replace(/^#+/, ''))
    .filter((t) => {
      if (!t || seen.has(t)) return false;
      seen.add(t);
      return true;
    });
}

function cleanClipText(text) {
  return String(text || '')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function toBlockquote(text) {
  return cleanClipText(text)
    .split('\n')
    .map((line) => (line.trim() ? `> ${line}` : '>'))
    .join('\n');
}

function getChronologicalItems(items) {
  return [...(items || [])].reverse();
}

function getUniqueSources(orderedItems) {
  const map = new Map();
  for (const item of orderedItems) {
    const key = item.url || item.title || '未命名来源';
    if (!map.has(key)) {
      map.set(key, {
        title: (item.title || '网页片段').trim(),
        url: item.url || ''
      });
    }
  }
  return Array.from(map.values());
}

function deriveNoteTitle(orderedItems, customTitle) {
  if (customTitle && customTitle.trim()) {
    return customTitle.trim();
  }
  const sources = getUniqueSources(orderedItems);
  if (sources.length === 1 && sources[0].title) {
    return sources[0].title;
  }
  const { date } = formatDateParts();
  return `网页摘录 ${date}`;
}

function buildFileName(orderedItems, obsidianSettings, overrideTitle) {
  const parts = formatDateParts();
  const tpl = (obsidianSettings.fileNameTemplate || DEFAULT_OBSIDIAN_SETTINGS.fileNameTemplate).trim();
  const baseTitle = sanitizeFileSegment(overrideTitle || deriveNoteTitle(orderedItems)) || `网页摘录-${parts.date}`;

  const rawName = tpl
    .replace(/\{\{date\}\}/g, parts.date)
    .replace(/\{\{time\}\}/g, parts.time)
    .replace(/\{\{title\}\}/g, baseTitle);

  return sanitizeFileSegment(rawName) || `网页摘录-${parts.date}-${parts.time}`;
}

function buildYamlFrontmatter({ title, created, tags, sources, clipCount }) {
  const lines = ['---'];
  lines.push(`title: ${escapeYamlString(title)}`);
  lines.push(`created: ${created}`);

  if (tags.length > 0) {
    lines.push('tags:');
    tags.forEach((tag) => lines.push(`  - ${tag}`));
  }

  const validUrls = sources.map((s) => s.url).filter(Boolean);
  if (validUrls.length === 1) {
    lines.push(`source: ${escapeYamlString(validUrls[0])}`);
  } else if (validUrls.length > 1) {
    lines.push('sources:');
    validUrls.forEach((url) => lines.push(`  - ${escapeYamlString(url)}`));
  }

  lines.push(`clips: ${clipCount}`);
  lines.push('---');
  return lines.join('\n');
}

function formatItemTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function mergeClipsByBreak(clips) {
  const segments = [];
  for (const clip of clips) {
    const cleaned = cleanClipText(clip.text);
    if (!cleaned) continue;

    if (segments.length === 0 || clip.breakBefore) {
      segments.push({
        text: cleaned,
        title: (clip.title || '网页片段').trim(),
        url: clip.url || ''
      });
    } else {
      const last = segments[segments.length - 1];
      const needsSpace = /[A-Za-z0-9]$/.test(last.text) && /^[A-Za-z0-9]/.test(cleaned);
      last.text += (needsSpace ? ' ' : '') + cleaned;
    }
  }
  return segments;
}

function formatClipBullet(text) {
  const cleaned = cleanClipText(text);
  if (!cleaned) return '';
  if (!cleaned.includes('\n')) {
    return `- ${cleaned}`;
  }
  const lines = cleaned.split('\n');
  return [`- ${lines[0]}`, ...lines.slice(1).map((line) => (line.trim() ? `  ${line}` : ''))].join('\n');
}

/**
 * 本地规则自动排版为 Obsidian Markdown
 */
function formatForObsidian(items, obsidianSettings, options = {}) {
  const ordered = getChronologicalItems(items);
  if (ordered.length === 0) return '';

  const cfg = { ...DEFAULT_OBSIDIAN_SETTINGS, ...(obsidianSettings || {}) };
  const style = options.style || cfg.formatStyle || 'grouped';
  const now = formatDateParts();
  const sources = getUniqueSources(ordered);
  const tags = parseTags(cfg.tags);
  const noteTitle = deriveNoteTitle(ordered, options.title);
  const isAppend = cfg.writeMode === 'append' && !options.forceFrontmatter;

  const sections = [];

  if (!isAppend) {
    sections.push(
      buildYamlFrontmatter({
        title: noteTitle,
        created: now.datetime,
        tags,
        sources,
        clipCount: ordered.length
      })
    );
    sections.push(`# ${noteTitle}`);
  } else {
    sections.push(`---`);
    sections.push(`## 摘录补充（${now.datetime}）`);
  }

  if (style === 'grouped') {
    // 按来源网页归类分组（保留首次出现顺序）
    const groups = new Map();
    for (const item of ordered) {
      const key = item.url || item.title || '未命名来源';
      if (!groups.has(key)) {
        groups.set(key, {
          title: (item.title || '网页片段').trim(),
          url: item.url || '',
          clips: []
        });
      }
      groups.get(key).clips.push(item);
    }

    const groupList = Array.from(groups.values());
    const showGroupHeading = groupList.length > 1;

    for (const group of groupList) {
      const segments = mergeClipsByBreak(group.clips);
      const bullets = segments.map((seg) => formatClipBullet(seg.text)).filter(Boolean);
      if (bullets.length === 0) continue;

      if (showGroupHeading) {
        const heading = isAppend ? `### ${group.title}` : `## ${group.title}`;
        sections.push(`${heading}\n\n${bullets.join('\n')}`);
      } else {
        sections.push(bullets.join('\n'));
      }
    }
  } else if (style === 'callout') {
    // Obsidian 原生 Callout 卡片风格（同样遵循连续拼接 / breakBefore 分段）
    const segments = mergeClipsByBreak(ordered);
    segments.forEach((seg, idx) => {
      const header = `> [!quote] ${idx + 1}. ${seg.title}`;
      const body = toBlockquote(seg.text);
      sections.push([header, body].filter(Boolean).join('\n'));
    });
  } else {
    // clean: 极简清单风格（同样遵循连续拼接 / breakBefore 分段）
    const segments = mergeClipsByBreak(ordered);
    const listLines = segments.map((seg) => formatClipBullet(seg.text)).filter(Boolean);
    sections.push(listLines.join('\n'));
  }

  return sections.join('\n\n').trim() + '\n';
}

function stripOuterMarkdownFence(text) {
  const trimmed = String(text || '').trim();
  const match = trimmed.match(/^```(?:markdown|md)?\s*\n([\s\S]*?)\n```$/i);
  return match ? match[1].trim() : trimmed;
}

function extractTitleFromMarkdown(md) {
  const text = String(md || '');
  const fmMatch = text.match(/^---\s*\n[\s\S]*?\btitle:\s*["']?([^"'\n]+)["']?/i);
  if (fmMatch && fmMatch[1].trim()) {
    return fmMatch[1].trim();
  }
  const h1Match = text.match(/^#\s+(.+)$/m);
  if (h1Match && h1Match[1].trim()) {
    return h1Match[1].trim();
  }
  return '';
}

/**
 * 调用 OpenAI 兼容接口进行 AI 智能排版
 */
async function formatWithAI(items, aiSettings, obsidianSettings) {
  const ordered = getChronologicalItems(items);
  if (ordered.length === 0) {
    throw new Error('当前没有可排版的内容');
  }

  const ai = { ...DEFAULT_AI_SETTINGS, ...(aiSettings || {}) };
  const obs = { ...DEFAULT_OBSIDIAN_SETTINGS, ...(obsidianSettings || {}) };

  if (!ai.apiKey || !ai.apiKey.trim()) {
    throw new Error('请先在设置中填写 AI API Key');
  }

  const baseUrl = (ai.baseUrl || DEFAULT_AI_SETTINGS.baseUrl).trim().replace(/\/+$/, '');
  if (!/^https:\/\/|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(baseUrl)) {
    throw new Error('API Base URL 必须以 https:// 开头（本地调试支持 http://localhost）');
  }
  const endpoint = baseUrl.endsWith('/chat/completions')
    ? baseUrl
    : `${baseUrl}/chat/completions`;
  const model = (ai.model || DEFAULT_AI_SETTINGS.model).trim();

  const now = formatDateParts();
  const tags = parseTags(obs.tags);
  const sources = getUniqueSources(ordered);

  const rawClipsText = ordered
    .map((item, idx) => {
      const sourceInfo = item.url ? `${item.title || '网页'} (${item.url})` : item.title || '网页片段';
      return `[${idx + 1}] 来源：${sourceInfo}\n内容：${cleanClipText(item.text)}`;
    })
    .join('\n\n---\n\n');

  const systemPrompt = [
    '你是一位精通 Obsidian 知识管理与 Markdown 排版的专业编辑。',
    '请将用户从网页划词收集的零散摘录整理成一篇结构清晰、美观易读的 Obsidian Markdown 笔记。',
    '要求：',
    '1. 顶部包含标准 YAML Frontmatter（含 title、created、tags、sources 字段），created 使用用户提供的当前时间，tags 保留默认标签并可补充 1-3 个精准主题标签。',
    '2. 紧接一级标题 `# 标题`，下方用 Obsidian Callout `> [!summary] 核心摘要` 提炼 2-4 句要点总结。',
    '3. 按主题或逻辑将摘录归类为多个二级标题 `##`，修复断行与错乱空格，合理使用列表、加粗关键词和引用块，忠实保留原文核心信息与数据，不凭空编造。',
    '4. 保留原始来源链接（可在文末设 `## 参考来源` 或在对应段落附带链接）。',
    '5. 直接输出最终 Markdown 文本，不要用 ```markdown 代码块包裹，也不要添加多余解释。',
    ai.customPrompt ? `\n用户额外排版要求：\n${ai.customPrompt.trim()}` : ''
  ]
    .filter(Boolean)
    .join('\n');

  const userPrompt = [
    `当前时间：${now.datetime}`,
    `默认标签：${tags.join(', ') || '网页摘录'}`,
    `来源列表：\n${sources.map((s) => `- ${s.title}: ${s.url}`).join('\n')}`,
    `\n以下是按采集顺序排列的 ${ordered.length} 条划词摘录：\n\n${rawClipsText}`
  ].join('\n');

  let response;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 60000);
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ai.apiKey.trim()}`
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      })
    });
  } catch (err) {
    if (err && err.name === 'AbortError') {
      throw new Error('AI 接口请求超时（60秒），请稍后重试');
    }
    throw new Error(`无法连接到 AI 接口（${err.message || '网络错误'}），请检查 Base URL 和网络`);
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    let detail = '';
    try {
      const errData = await response.json();
      detail = errData?.error?.message || errData?.message || '';
    } catch (_) {}
    if (response.status === 401) {
      throw new Error('API Key 无效或未授权 (401)');
    }
    if (response.status === 429) {
      throw new Error('请求过于频繁或额度不足 (429)');
    }
    throw new Error(`AI 接口返回错误 (${response.status})${detail ? `：${detail}` : ''}`);
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('AI 未返回有效内容');
  }

  const cleanedMd = stripOuterMarkdownFence(content) + '\n';
  return {
    markdown: cleanedMd,
    suggestedTitle: extractTitleFromMarkdown(cleanedMd)
  };
}

/**
 * 构建并触发 obsidian://new URI
 * 若内容过长超出安全 URI 长度，自动复制到剪贴板并创建空笔记提示粘贴
 */
async function sendToObsidian({ content, fileName, obsidianSettings }) {
  const cfg = { ...DEFAULT_OBSIDIAN_SETTINGS, ...(obsidianSettings || {}) };
  const folder = sanitizeFolderPath(cfg.folder);
  const safeName = sanitizeFileSegment(fileName) || `网页摘录-${formatDateParts().date}`;
  const fullPath = folder ? `${folder}/${safeName}` : safeName;

  const baseParams = [];
  if (cfg.vaultName && cfg.vaultName.trim()) {
    baseParams.push(`vault=${encodeURIComponent(cfg.vaultName.trim())}`);
  }
  baseParams.push(`file=${encodeURIComponent(fullPath)}`);
  if (cfg.writeMode === 'append') {
    baseParams.push('append=true');
  }

  const fullUri = `obsidian://new?${baseParams.join('&')}&content=${encodeURIComponent(content)}`;

  let usedClipboardFallback = false;
  let targetUri = fullUri;

  if (fullUri.length > MAX_URI_LENGTH) {
    usedClipboardFallback = true;
    try {
      await navigator.clipboard.writeText(content);
    } catch (_) {
      throw new Error('内容较长且写入剪贴板失败，请先点击「复制」后再手动粘贴到 Obsidian');
    }
    targetUri = `obsidian://new?${baseParams.join('&')}`;
  }

  // 通过隐藏的 <a> 标签触发系统协议，避免在浏览器留下空白标签页
  const link = document.createElement('a');
  link.href = targetUri;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();

  return {
    fullPath,
    usedClipboardFallback
  };
}

window.ObsidianBridge = {
  DEFAULT_OBSIDIAN_SETTINGS,
  DEFAULT_AI_SETTINGS,
  AI_PROVIDER_PRESETS,
  formatForObsidian,
  formatWithAI,
  buildFileName,
  sendToObsidian
};
})();
