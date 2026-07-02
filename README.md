# FocusKeeper · 废物防沉迷

> 一个轻量的 Chrome 扩展，自动关闭包含指定关键词的标签页，帮你管住忍不住点开摸鱼网站的手。

## 功能

- **关键词拦截** — 添加你想屏蔽的网站关键词（例如 `bilibili`、`zhihu`、`douyin`），URL 匹配即自动关闭
- **全局开关** — 一键启用 / 停用扩展，不用时无需卸载
- **实时生效** — 配置变化后立即触发一轮扫描
- **定时扫描** — 每 30 秒自动检查所有打开的标签页，新开的摸鱼页也跑不掉

## 安装

1. 打开 Chrome 浏览器，进入 `chrome://extensions`
2. 开启右上角的 **开发者模式**
3. 点击 **加载已解压的扩展程序**，选择本项目所在文件夹
4. 扩展栏出现图标即安装成功

## 使用

1. 点击 Chrome 工具栏中的 FocusKeeper 图标打开弹出面板
2. 通过顶部的开关控制扩展是否启用
3. 在输入框中输入关键词（如 `weibo`），回车或点击「添加」
4. 已添加的关键词会显示在下方列表，点击 ✕ 可删除

### 说明

- 关键词是**子串匹配**，即输入 `bili` 也能匹配到 `bilibili.com`
- 内部页面（`chrome://`、`about:` 等）不会被关闭
- 扩展关闭后已添加的关键词不会丢失，下次启用时仍在

## 文件结构

```
focus-keeper/
├── manifest.json     # 扩展清单（Manifest V3）
├── background.js     # Service Worker，负责定时扫描和关闭标签页
├── popup.html        # 弹出面板的界面
├── popup.js          # 弹出面板的交互逻辑
└── README.md         # 本文件
```

## 技术栈

- Chrome Extension Manifest V3
- 权限：`tabs`（读取和关闭标签页）、`storage`（存储关键词配置）、`alarms`（定时扫描）
- 无第三方依赖，纯原生 JavaScript

## 开发

修改代码后，在 `chrome://extensions` 中找到 FocusKeeper，点击刷新按钮即可加载新版本。

后台日志可以通过 Service Worker 的「控制台」查看（在扩展卡片上点击 `service worker` 链接）。
