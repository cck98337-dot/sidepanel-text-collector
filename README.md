# 划词侧栏收集器 (Side Panel Collector)

一个极简的 Chrome / Edge 浏览器扩展：开启后在浏览器右侧固定一个原生分屏窗口，左侧浏览任意网页时，**鼠标选中文字松手即自动收集到右侧窗口**，支持 **本地规则 / AI 智能自动排版**，并**一键发送到 Obsidian 仓库**。

## 安装 / 更新步骤（Chrome / Edge 通用）

1. 在浏览器地址栏输入 `chrome://extensions/`（Edge 输入 `edge://extensions/`）并回车。
2. 打开右上角的 **开发者模式**。
3. 首次安装点击 **加载已解压的扩展程序**，选择当前文件夹；若已安装，点击该扩展卡片上的 **刷新图标** 即可生效。
4. 建议点击浏览器右上角的拼图图标，将本插件 **固定（Pin）** 到工具栏。
5. 点击插件图标，即可在右侧打开固定收集窗口；在左侧任意网页选中文字就会自动收集到右侧。

## Obsidian 一键发送与自动排版

1. 点击侧边栏右上角的 **`⚙` 设置按钮**：
   - **仓库名称（Vault Name）**：填写你的 Obsidian 仓库名；**留空则默认发送到当前打开的 Obsidian 仓库**。
   - **保存目录**：如 `Inbox/划词收集`（留空保存到仓库根目录）。
   - **文件名模板**：默认 `网页摘录-{{date}}-{{time}}`，支持 `{{date}}`、`{{time}}`、`{{title}}` 变量。
   - **默认标签 & 写入模式**：支持自动生成 YAML Frontmatter 标签，支持「新建笔记」或「追加到同名笔记」。
2. **本地自动排版（零依赖、秒出）**：
   - 切换到 **`Obsidian`** 标签页可实时预览排版结果，支持切换 **按来源分组**、**Callout 卡片**、**极简清单** 三种风格。
   - 也可直接在任意标签页点击底部紫色 **`发送到 Obsidian`** 按钮，一键排版并拉起 Obsidian 创建笔记。
   - 若内容很长超出 URI 长度限制，插件会自动将完整内容复制到剪贴板并在 Obsidian 建好笔记，直接粘贴即可。
3. **AI 智能排版（可选）**：
   - 在设置中填入 DeepSeek / OpenAI 或任意 OpenAI 兼容接口的 **API Key**（仅保存在本机浏览器）。
   - 在 **`Obsidian`** 标签页点击 **`✨ AI 排版`**，自动提炼标题、生成 `> [!summary]` 核心摘要并按主题分章节整理，满意后点击 **`发送到 Obsidian`**。

## Chrome Web Store 上架打包

- 运行 `./scripts/pack.sh` 生成纯净发布包 `dist/sidepanel-text-collector-v<version>.zip`。
- 上架所需商品文案、权限理由与隐私问卷填写指引见 [STORE_SUBMISSION.md](STORE_SUBMISSION.md)。
- 隐私政策见 [PRIVACY.md](PRIVACY.md)（GitHub Pages 静态页位于 [docs/privacy.html](docs/privacy.html)）。
