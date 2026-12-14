[English](README.md) · **中文**

# Re1nL

[访问 Re1nL 博客](https://re1nl.com/) · [MAT344 组合数学笔记](https://re1nl.com/posts/applied-combinatorics/)

这里记录学习、项目与日常。网站使用 Hugo 和 Reimu，提供中英文切换、标签、归档、搜索和深浅色模式。LaTeX 公式由 Hugo 内置的 KaTeX 在构建时排版，所需样式和字体随网站发布。

## 文章版权

© Re1nL。`content/posts/` 中的原创文章保留所有权利。欢迎分享原文链接。除法律允许的情形外，复制、转载、翻译、改编或商用原创文章须事先取得书面许可。第三方素材适用各自的权利和使用条款。[联系作者申请授权](mailto:jackson.lin@mail.utoronto.ca)。

## 在 Mac 上预览

网站使用本机的 Hugo 和 Dart Sass 构建。首次预览时，在仓库根目录运行以下命令。

```sh
brew install hugo dart-sass
git submodule update --init --recursive
hugo server -D
```

本地预览包含草稿。如果默认端口已被占用，请使用 Hugo 在终端中显示的地址。运行 `hugo build --gc --minify` 可将生产文件构建到 `public/`。[中文预览](http://localhost:1313/zh/) · [英文预览](http://localhost:1313/)

## 写文章

```sh
hugo new content posts/my-first-note.zh.md
hugo new content posts/my-first-note.en.md
```

文章放在 `content/posts/`。中文用 `my-first-note.zh.md`，英文用 `my-first-note.en.md`。使用相同的文件名主体，Hugo 就会将两篇文章关联为译文。也可以只写其中一种语言。编辑文件顶部的标题与标签，写完后把 `draft: true` 改为 `draft: false`。

在开头写一段纯文字导语，随后另起一行写 `<!--more-->`，文章列表便会用这段导语作摘要。

在文章顶部设定 `cover`，文章卡片和正文顶部就会使用同一张图。需要给正文用另一张图时，可以另外设置 `banner`。

### 插入公式

行内公式用 `$…$`，独立公式用单独的 `$$` 行包住。也支持 `\(…\)` 和 `\[…\]`。普通美元符号可写成 `&#36;`。

```markdown
由 $f(x)=x^2$ 得 $f'(x)=2x$。

$$
\int_0^1 x^2\,dx = \frac{1}{3}.
$$
```

示例文章演示了多行对齐公式。[中文文章](https://re1nl.com/zh/posts/mean-value-theorem/) · [English article](https://re1nl.com/posts/mean-value-theorem/)

## 博客功能

首页的写作日历按当前语言的文章发布日期统计，色深按当天发布的文章总字数分级。新增项目可在 `content/projects/` 添加 Markdown，支持 `description`、`topics` 和 `repository`。

### 数学写作组件

可用的块为 `theorem`、`definition`、`lemma`、`proof`、`exercise`、`answer`。支持 Markdown 和现有 LaTeX 语法，可选 `title` 和 `id`。答案默认折叠，证明可设 `collapse=true`，两者都可以写在习题块内。

```markdown
{{< theorem title="拉格朗日中值定理" id="mvt" >}}
存在 $c\in(a,b)$ 使 $f'(c)=(f(b)-f(a))/(b-a)$。
{{< /theorem >}}

{{< proof collapse=true >}}
对辅助函数应用罗尔定理。
{{< /proof >}}
```

### 音乐、角色与访问统计

- APlayer 位于侧栏资料卡上方，歌单从播放条下方展开。在侧栏隐藏的窄屏页面上，播放器移至屏幕底部。它读取 `static/music/playlist.json`。Cloudflare Worker 从私有 R2 Bucket `re1nl-music` 提供清单内已授权的曲目。点击后才加载音频，同一浏览器会记住曲目、进度、音量和循环模式。默认按歌单顺序播放，同一标签页内切换站内页面时继续播放。将 `[params.re1nl.music]` 下的 `first_track` 设为歌单中的曲目 ID，就能把那首歌放到第一位。
- 桌面首页的 Live2D 按钮会在点击时加载 Reimu 自带的插件和外部模型。可在 `[params.re1nl]` 下将 `live2d` 设为 `false`。
- 文章阅读数由 Waline 提供。不蒜子 API 在生产环境统计全站访问与独立访客，浏览器保存服务返回的访客标识。把 `visitor_stats_api` 设为空字符串可关闭不蒜子。[API 文档](https://github.com/soxft/busuanzi/wiki/API)

### 文章留言

Waline 将留言保存在原来的 Cloudflare D1 数据库。游客可阅读，发表评论和回复须通过 GitHub 或邮箱验证码登录。普通留言直接公开。中英文人身攻击和辱骂、三个及以上链接、推广词加链接仍送审。触发过滤的编辑须作为新留言提交审核。`comments: false` 可关闭该页留言。[Waline 后台](https://re1nl-comments.r2-music.workers.dev/ui/)

本地用 Node 22 在 `comments-worker/` 运行 `npm ci && npm run preview`，在根目录另开终端运行 `hugo server --port 1317 --baseURL http://127.0.0.1:1317/`。模拟 GitHub 和邮件投递仅在本地生效，重启清空临时数据。上线前在 Worker 配置 GitHub OAuth 和 Resend，详见英文版。

更新 Worker 时，用有 Worker 和数据库管理权限的账号在 `comments-worker/` 运行 `npm ci` 与 `npm run deploy`。签名密钥 `JWT_TOKEN` 存放在 Worker Secrets 中。[Waline Workers 部署文档](https://waline.js.org/zh-CN/guide/deploy/worker.html)

### 更新音乐歌单

1. 文件名保持 `001 - 艺术家 - 歌名.mp3` 的格式，再上传到 `r2:re1nl-music/touhou`。播放器按序号排列，歌名和艺术家优先读取 ID3 标签。
2. 用 `rclone lsjson r2:re1nl-music/touhou --recursive --files-only --hash --hash-type MD5` 保存最新的 R2 清单。另存一份私有 JSON，把每个已获公开播放授权的相对文件名对应到该文件的 SHA-256。生成器的 `--audit` 参数可以导出本地校验值。
3. 运行 `scripts/generate-music-playlist.py`，传入本地目录和 R2 清单，使用 `--approvals` 指定私有授权清单，并用 `--public-base` 指定已部署的 Worker 地址。生成器依赖 `mutagen==1.47.0`，会先校验本地文件与 R2 对象，再写出播放器清单和 Worker 的授权对象表。
4. 在 `music-worker/` 运行 `wrangler deploy` 更新 Worker。确认新链接可播后，提交两个生成的 JSON，再从仓库根目录运行 `./scripts/publish-site`。音频、授权文件和凭证均保留在仓库外。

专辑封面与音频分开维护。已获授权的封面上传并核验校验和后，用现有播放清单、匹配后的专辑元数据和最新封面清单运行 `scripts/apply-album-art.py`，再部署新的 Worker 封面授权表并提交播放清单。缺少封面时，APlayer 继续使用站点默认图片。

## 发布与配置

Markdown 和文章配图保存在本机的 `content/`。在另一台电脑上重新克隆仓库时，从自己的备份恢复这个文件夹。用 `hugo server -D` 预览草稿，准备发布的文章设为 `draft: false`。

从仓库根目录运行下面的命令发布。

```sh
./scripts/publish-site
```

脚本在本机构建 Hugo，把生成的文件推到 `published` 分支。GitHub Actions 通过现有 Pages 环境部署网站。
- 在 `hugo.toml` 中修改中英文标题、简介和菜单。
- 配置新仓库时，在 **Settings → Pages** 中把 **Source** 设为 **GitHub Actions**。生产网站地址由 `hugo.toml` 中的 `baseURL` 指定。
- `themes/reimu` 通过 Git 子模块固定版本。复制仓库时可用 `git clone --recurse-submodules`。`static/katex/` 保存与 Hugo 内置版本配套的 KaTeX 0.18.4 样式、字体和许可证。

参考 [Hugo 数学渲染](https://gohugo.io/functions/transform/tomath/) 和 [Hugo 的 GitHub Pages 部署文档](https://gohugo.io/host-and-deploy/deploy-to-github-pages/)。
