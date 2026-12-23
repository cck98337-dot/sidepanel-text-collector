# 隐私政策 / Privacy Policy

**最后更新日期 / Last Updated:** 2026-12-23  
**适用产品 / Extension:** 划词侧栏收集器 - 一键发送到 Obsidian (Side Panel Text Collector for Obsidian)

---

## 中文版

### 1. 概述
「划词侧栏收集器」尊重并保护您的隐私。本扩展为纯本地运行的浏览器效率工具，**开发者不运营任何后台服务器，不收集、不存储、不出售、也不向任何第三方共享您的个人数据或浏览历史**。

### 2. 数据收集与本地存储
仅当您开启「自动收集」且在网页中主动选中文本时，扩展会在您的浏览器本地（`chrome.storage.local`）临时保存以下内容：
- 您手动划选的文本片段；
- 该片段对应的网页标题、URL 及收集时间戳（用于来源归档与 Obsidian 排版）；
- 您的偏好设置（如 Obsidian 仓库名、保存目录、模板及可选的 AI API 配置）。

您可以随时在侧边栏中单条删除或一键清空所有数据，也可以通过卸载扩展彻底移除本地存储的全部数据。

### 3. 可选的 AI 智能排版功能（自带 API Key）
本扩展默认使用**完全离线的本地规则**进行 Markdown 排版，无需任何网络连接。

仅当您在设置中主动填写自己的第三方 AI 服务商 API Key（如 DeepSeek、OpenAI 或自定义 OpenAI 兼容接口）并手动点击 **「✨ AI 排版」** 按钮时：
- 扩展会从您的浏览器直接向您指定的 API 地址发送当前收集箱中的文本摘录与来源标题/链接，用于生成排版后的 Markdown；
- 您的 API Key 仅保存在您的本机浏览器中，不会上传至开发者或除您指定接口以外的任何服务器；
- 相关请求的隐私处理遵循您所选 AI 服务商的隐私政策。

### 4. 发送到 Obsidian
当您点击 **「发送到 Obsidian」** 时，扩展仅通过本地系统协议（`obsidian://new`）将数据传递给您本机安装的 Obsidian 桌面应用，全程不经过外部网络。

### 5. 第三方追踪与广告
本扩展不包含任何广告、用户行为埋点、统计分析 SDK 或远程加载的可执行代码。

### 6. 联系我们
如果您对本隐私政策有任何疑问，请通过以下方式联系开发者：
- 邮箱：`YOUR_EMAIL@example.com`（上架前请替换为您的真实联系邮箱）
- 支持主页：`https://github.com/YOUR_USERNAME/sidepanel-text-collector`（上架前请替换为您的支持页面或仓库链接）

---

## English Version

### 1. Overview
**Side Panel Text Collector for Obsidian** respects your privacy. The extension is a local-first browser productivity tool. **The developer does not operate any backend server and does not collect, store, sell, or share your personal data or browsing history.**

### 2. Data Handling & Local Storage
Only when auto-collection is enabled and you actively highlight text on a webpage, the extension saves the following information **locally in your browser (`chrome.storage.local`)**:
- The text snippets you explicitly select;
- The page title, URL, and timestamp of each selected snippet (used for source attribution and Markdown formatting);
- Your extension preferences (Obsidian vault/folder templates and optional AI API configuration).

You can edit, delete individual items, or clear all collected data at any time inside the side panel. Uninstalling the extension removes all locally stored data.

### 3. Optional AI Formatting (Bring Your Own API Key)
By default, all Markdown formatting runs **100% locally** using built-in rules with zero network requests.

Only if you voluntarily enter your own third-party API Key (e.g., DeepSeek, OpenAI, or a custom OpenAI-compatible endpoint) in Settings and explicitly click **"AI 排版" (AI Format)**:
- Your browser sends the currently collected snippets directly to the API endpoint you configured solely to return formatted Markdown;
- Your API Key is stored locally in your browser and is never transmitted to the developer or any server other than the endpoint you configured;
- Data sent to your chosen AI provider is governed by that provider's privacy policy.

### 4. Sending to Obsidian
Clicking **"Send to Obsidian"** uses the local `obsidian://new` URI scheme to pass formatted Markdown directly to the Obsidian desktop app on your own device without transmitting data over the internet.

### 5. No Tracking, Ads, or Remote Code
This extension contains no advertisements, no analytics/telemetry trackers, and no remotely hosted executable code.

### 6. Contact
If you have any questions about this Privacy Policy, please contact the developer at:
- Email: `YOUR_EMAIL@example.com` (replace before publishing)
- Support URL: `https://github.com/YOUR_USERNAME/sidepanel-text-collector` (replace before publishing)
