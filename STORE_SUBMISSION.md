# Chrome Web Store 上架指南与填写文案

本文档汇总了提交 **划词侧栏收集器 (Side Panel Text Collector for Obsidian)** 至 Chrome Web Store 所需的全部文案、权限说明、隐私问卷答案与操作步骤，可直接复制粘贴填写。

---

## 一、上架前准备清单（必做）

1. **注册开发者账号**：访问 [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)，支付一次性 $5 注册费并验证联系邮箱。
2. **发布隐私政策页面（必填）**：
   - 将本仓库推送到 GitHub，替换 [PRIVACY.md](PRIVACY.md) 和 [docs/privacy.html](docs/privacy.html) 中的 `YOUR_EMAIL@example.com` 为你的真实联系邮箱。
   - 在 GitHub 仓库 Settings → Pages 中开启 GitHub Pages（Source 选择 `main` 分支的 `/docs` 目录）。
   - 获得公网可访问的隐私政策链接，例如：`https://<你的用户名>.github.io/sidepanel-text-collector/privacy.html`。
3. **打包发布包**：运行 `./scripts/pack.sh`，上传生成的 `dist/sidepanel-text-collector-v1.1.0.zip`。
4. **上传商店视觉素材**：位于 `store-assets/` 目录（均已按 Chrome Web Store 规范导出为无透明通道的 24-bit RGB PNG）。

---

## 二、Store Listing（商品详情页文案）

### 分类与语言
- **Category（分类）**：`Productivity`（效率工具） / `Workflow & Planning`
- **Primary Language（主要语言）**：`Chinese (Simplified)`（简体中文），同时在下方可添加 `English` 本地化详情。

### 1. 中文商品详情（zh_CN）
- **名称**（自动读取 manifest）：`划词侧栏收集器 - 一键发送到 Obsidian`
- **简介**（自动读取 manifest，45/132 字符）：
  `在右侧固定侧边栏，浏览网页划词即自动收集，支持本地/AI 自动排版并一键发送到 Obsidian。`
- **详细描述（直接复制）**：

```text
浏览网页做调研、读文章、写资料时，频繁 Ctrl+C / Ctrl+V 来回切窗口太打断心流？

「划词侧栏收集器」利用 Chrome 原生侧边栏（Side Panel），在浏览器右侧常驻一个轻量收集箱。左侧正常浏览任意网页，鼠标选中文字松手即自动收录，整理完毕后可一键自动排版并直接写入你的 Obsidian 仓库！

✨ 核心特性
• 原生侧边栏分屏：不遮挡网页正文，跨标签页持续收集，关闭侧栏时默认自动停止采集，绝不打扰日常浏览。
• 划词即收，支持即时微调：鼠标选中松手自动收集（自动过滤输入框、防止重复收录），卡片视图支持原地点击编辑、关键词搜索与单条复制。
• 3 种本地零依赖自动排版风格：
  - 按来源分组：同一网页的多条摘录自动归类，附带时间与原文链接
  - Callout 卡片：生成 Obsidian 原生 `> [!quote]` 精美引用块
  - 极简清单：清爽无冗余，适合快速提炼要点
  自动生成标准 YAML Frontmatter（title、created、tags、sources、clips）。
• 可选 AI 智能排版（自带 API Key）：支持 DeepSeek、OpenAI 及任意 OpenAI 兼容接口，一键提炼标题、生成 `> [!summary]` 核心摘要并按主题分章节重排。
• 一键发送到 Obsidian：通过 `obsidian://new` 本地协议直达指定仓库与目录，支持自定义文件名模板（`{{date}}`、`{{time}}`、`{{title}}`）、新建/追加模式，超长内容自动启用剪贴板兜底防止截断。
• 也支持一键复制合并文本与导出标准 `.md` 文件，适配任意笔记软件。
• 自动适配浅色 / 深色模式。

🔒 隐私与安全承诺
• 纯本地存储，无后台服务器、无广告、无数据追踪。
• AI 排版为完全可选功能，API Key 仅保存在本机浏览器，仅在您点击「AI 排版」时直连您配置的接口。
```

### 2. English Store Listing（可选添加 English 本地化）
- **Name** (from `_locales/en/messages.json`): `Side Panel Text Collector for Obsidian`
- **Summary** (125/132 chars):
  `Pin a side panel to auto-collect selected text across tabs, format with local rules or AI, and send to Obsidian in one click.`
- **Detailed Description**:

```text
Stop switching tabs and spamming Ctrl+C / Ctrl+V while researching online.

Side Panel Text Collector pins a clean, native Chrome Side Panel beside your webpages. Simply highlight any text as you browse—it is captured automatically across tabs, formatted into clean Markdown with YAML frontmatter, and sent straight to your Obsidian vault in one click.

✨ Key Features
• Native Chrome Side Panel: Always visible without covering page content. Pause anytime or restrict capture to only when the panel is open.
• Instant Highlight-to-Collect: Automatically captures selected text on mouse release while ignoring editable inputs and consecutive duplicates. Edit snippets inline, search, or view merged text.
• 3 Local Auto-Formatting Styles (100% Offline):
  - Grouped by Source: Organizes snippets by webpage with timestamps and links
  - Obsidian Callout Cards: Native `> [!quote]` callout blocks
  - Clean Bullet List: Minimalist digest with inline citations
  Automatically adds standard YAML frontmatter (title, created, tags, sources, clips).
• Optional AI Formatting (BYOK): Connect your own DeepSeek, OpenAI, or any OpenAI-compatible API key to generate a summary callout, thematic headings, and polished prose.
• One-Click Send to Obsidian: Uses the local `obsidian://new` URI scheme with customizable vault, folder, filename templates (`{{date}}`, `{{time}}`, `{{title}}`), New/Append modes, and automatic clipboard fallback for long notes.
• Copy All & Export `.md` support for any Markdown workflow, plus automatic Light/Dark mode.

🔒 Privacy First
• 100% local storage by default—no developer servers, no analytics, no ads.
• Optional AI formatting sends data directly from your browser to your own configured API endpoint only when you click "AI Format".
```

---

## 三、Graphic Assets（图形素材清单）

已全部生成并校验完毕，直接上传 `store-assets/` 目录下的对应文件：

| 槽位 | 文件路径 | 尺寸 | 说明 |
| --- | --- | --- | --- |
| Store Icon | `icons/icon128.png` | 128×128 (含透明留白) | 扩展图标与商店图标 |
| Screenshot 1 | `store-assets/screenshot-1-collect-1280x800.png` | 1280×800 (RGB 无透明) | 划词自动收集主场景 |
| Screenshot 2 | `store-assets/screenshot-2-obsidian-1280x800.png` | 1280×800 (RGB 无透明) | Obsidian 本地自动排版预览 |
| Screenshot 3 | `store-assets/screenshot-3-ai-format-1280x800.png` | 1280×800 (RGB 无透明) | AI 智能排版与摘要整理 |
| Screenshot 4 | `store-assets/screenshot-4-settings-1280x800.png` | 1280×800 (RGB 无透明) | Obsidian 仓库与 BYOK AI 设置 |
| Small Promo Tile | `store-assets/promo-small-440x280.png` | 440×280 (RGB 无透明) | 商店推荐小图（强烈建议上传） |
| Marquee Promo Tile | `store-assets/promo-marquee-1400x560.png` | 1400×560 (RGB 无透明) | 商店横幅大图（可选） |

---

## 四、Privacy Practices（隐私规范表 — 审核重点！）

> **提示**：Chrome Web Store 审核员几乎只看英文说明，以下直接提供**可直接粘贴的英文专业表述**。

### 1. Single Purpose Description（单一用途说明）
```text
This extension provides a browser side panel that automatically collects user-highlighted text snippets across webpages, formats them into clean Markdown (locally or via an optional user-configured AI API), and exports or sends them to Obsidian.
```

### 2. Permission Justifications（逐项权限理由）

- **`sidePanel`**:
  ```text
  Used to render the persistent text collection inbox, live Markdown preview, and settings drawer in Chrome's native Side Panel alongside webpages.
  ```
- **`storage`**:
  ```text
  Used to persist the user's collected text snippets, formatting preferences, Obsidian vault path templates, and optional user-provided AI API settings locally in chrome.storage.local.
  ```
- **`scripting`**:
  ```text
  Used to programmatically inject content.js into already-open HTTP/HTTPS tabs when the user installs the extension or opens the side panel, so text selection capture works immediately without forcing the user to reload existing tabs.
  ```
- **Host permissions (`http://*/*`, `https://*/*`)**:
  ```text
  Required for two core reasons: (1) to capture user-highlighted text snippets and source metadata on any webpage the user chooses to research across tabs via content scripts; and (2) to allow user-initiated fetch requests from the side panel directly to a user-configured OpenAI-compatible AI API endpoint when the user optionally clicks "AI Format".
  ```
- **Are you using remote code?（是否使用远程代码）**：
  选择 **`No, I am not using Remote code`**。

### 3. Data Usage（数据使用勾选）
为了与可选 BYOK AI 排版功能保持 100% 诚实合规，避免审核被打回，建议按如下方式勾选：
- 勾选：**`Website content`**（原因：当用户主动点击可选的「AI 排版」按钮时，当前收集的网页摘录文本和来源标题/链接会从浏览器直连发送到用户自己配置的第三方 AI 接口；默认本地模式不发送任何网络请求）。
- 其余所有项（Personally identifiable information、Health、Financial、Authentication、Personal communications、Location、Web history、User activity）均**不勾选**。
- 下方三个合规认证复选框（Certify data use disclosures）：**全部勾选**。
  - *I do not sell or transfer user data to third parties, outside of the approved use cases*
  - *I do not use or transfer user data for purposes that are unrelated to my item's single purpose*
  - *I do not use or transfer user data to determine creditworthiness or for lending purposes*
- **Privacy policy URL**：填入你部署好的 `privacy.html` 公网链接。

---

## 五、常见问题排查（审核避坑）

1. **为什么移除了 `tabs` 权限？**
   原 `manifest.json` 申请了 `tabs`，会导致商店展示「读取您的浏览记录」警告并拉长审核周期。由于已配置 `http://*/*` 与 `https://*/*` 主机权限，查询和注入普通网页标签页无需 `tabs` 权限，已安全移除。
2. **审核员如何测试？**
   建议在 Dashboard 的 **Test Instructions（给审核员的备注）** 中补充一句英文说明，有助于加速过审：
   ```text
   How to test:
   1. Click the extension icon in the toolbar to open the Side Panel.
   2. Navigate to any webpage (e.g., wikipedia.org) and highlight text with your mouse. The highlighted text appears automatically in the Side Panel.
   3. Switch to the "Obsidian" tab to preview local Markdown formatting across 3 styles (Grouped / Callout / Clean).
   4. Local Copy / Export .md / Send to Obsidian (obsidian:// URI) work offline with no account or API key required. The AI formatting button is strictly optional (BYOK).
   ```
