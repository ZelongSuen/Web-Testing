# Web Testing（图片排版视觉原型）

## 你要做什么

- 把图片放到项目根目录的 `Picture example/`
- 运行脚本生成 `site/data/slides.json`
- 启动本地静态服务器打开 `site/index.html`

## 1) 生成图片清单

在 `Web Testing` 目录（项目根目录）运行：

```bash
node .\site\scripts\generate-slides.mjs
```

会自动扫描 `Picture example/` 里的一层图片文件（不递归子目录），并生成：

- `site/data/slides.json`

你可以手动编辑 `site/data/slides.json` 来替换每张图的：

- `time`（活动时间）
- `title`（标题）
- `desc`（活动说明文字）

## 2) 启动网站

任选一种方式：

### 方式 A（推荐）：Python

```bash
python -m http.server 5173
```

然后打开：

- `http://localhost:5173/site/`

#### 手机访问（同一 Wi‑Fi）

手机不能打开通常是因为你在手机上访问了 `localhost`（那是手机自己的本机，不是电脑）。

按下面做：

1) 用这个方式启动（允许局域网设备访问）：

```bash
python -m http.server 5173 --bind 0.0.0.0
```

2) 查出电脑的局域网 IP（PowerShell）：

```powershell
ipconfig
```

找到类似 `IPv4 Address . . . : 192.168.x.x`

3) 手机上打开：

- `http://<你的电脑IPv4>:5173/site/`

如果仍打不开，通常是 Windows 防火墙拦截了 Python/端口 5173，需要允许该端口或允许 `python.exe` 通过专用网络。

### 方式 B：Node（如你装了 npx）

```bash
npx serve .
```

然后打开输出里的 `site/` 路径。

## 3) 使用说明

- 顶部可切换「模板 1 / 模板 2」
- 每 3 秒自动切换到下一张（可暂停）
- 键盘：`←/→` 切换，空格暂停，`1/2` 切模板
- 手机端支持左右滑动切换

## 设计目标（对应你的需求）

- 横竖照片：统一用封面式裁切 + Ken Burns 轻微移动/放大展示细节
- 手机端/网页端：响应式卡片布局，保持毛玻璃、圆角与按钮彩色质感
