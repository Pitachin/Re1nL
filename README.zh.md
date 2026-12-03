[English](README.md) · **中文**

# Re1nL

这里记录学习、项目与日常。网站使用 Hugo 和 Reimu，提供中英文切换、标签、归档、搜索和深浅色模式。LaTeX 公式由 Hugo 内置的 KaTeX 在构建时排版，所需样式和字体随网站发布。

## 在 Mac 上预览

Hugo 的部署版本为 `0.171.0`。首次预览时，在仓库根目录运行以下命令。

```sh
brew install hugo dart-sass
git submodule update --init --recursive
hugo server -D
```

本地预览包含草稿。如果默认端口已被占用，请使用 Hugo 在终端中显示的地址。运行 `hugo build --gc --minify` 可将生产文件构建到 `public/`。[中文预览](http://localhost:1313/Re1nL/zh/) · [英文预览](http://localhost:1313/Re1nL/)

## 写文章

```sh
hugo new content posts/my-first-note.zh.md
hugo new content posts/my-first-note.en.md
```

文章放在 `content/posts/`。中文用 `my-first-note.zh.md`，英文用 `my-first-note.en.md`。使用相同的文件名主体，Hugo 就会将两篇文章关联为译文。也可以只写其中一种语言。编辑文件顶部的标题与标签，写完后把 `draft: true` 改为 `draft: false`。

在开头写一段纯文字导语，随后另起一行写 `<!--more-->`，文章列表便会用这段导语作摘要。

### 插入公式

行内公式用 `$…$`，独立公式用单独的 `$$` 行包住。也支持 `\(…\)` 和 `\[…\]`。普通美元符号可写成 `&#36;`。

```markdown
由 $f(x)=x^2$ 得 $f'(x)=2x$。

$$
\int_0^1 x^2\,dx = \frac{1}{3}.
$$
```

示例文章演示了多行对齐公式。[中文 Markdown](content/posts/mean-value-theorem.zh.md) · [English Markdown](content/posts/mean-value-theorem.en.md)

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

- 左下角的 APlayer 点击后播放。随站附带的本地录音为 Erik Satie《Gymnopédie No. 1》，Kevin MacLeod 演奏，音频采用 Wikimedia Commons 的 Ogg 转码版。[录音来源](https://commons.wikimedia.org/wiki/File:Gymnopedie_No._1_(ISRC_USUAN1100787).mp3) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- 桌面首页的 Live2D 按钮会在点击时加载 Reimu 自带的插件和外部模型。可在 `[params.re1nl]` 下将 `live2d` 设为 `false`。
- 独立访客与阅读数由不蒜子 API 提供。仅在生产模式下计数，浏览器保存服务返回的访客标识。把 `visitor_stats_api` 设为空字符串可关闭。[API 文档](https://github.com/soxft/busuanzi/wiki/API)

### 使用网易云音乐歌单

APlayer 通过 Meting 读取整张歌单。换歌单时，从网易云分享链接复制 `id=` 后的数字，填入 `hugo.toml` 中 `[params.player.meting.options]` 下的 `id`。曲目能否播放取决于网易云提供的网页音源。歌单 `468804076` 的可用状态记录在 `assets/data/netease/468804076.json`，播放器会标注并跳过网易云报告无法外链播放的曲目。曲目仍会保留在完整列表中，可以手动点选重试。

### 添加本地歌曲

把 `[params.player.meting]` 下的 `enable` 改为 `false` 即可切回本地播放。把音频文件放入 `static/audio/`，打开 `hugo.toml`，在 `[params.player.aplayer.options]` 下的 `audio = [ ... ]` 内加一行。每首歌填写 `name`、`artist` 和 `url`，`cover` 可以省略。保留已有条目就能组成播放列表。

```toml
  { name = '歌名', artist = '作者', url = '/Re1nL/audio/my-song.mp3', cover = '/Re1nL/images/taichi.png' },
```

## 发布与配置

- 提交并推送到 `main` 后，GitHub Actions 会重新构建并发布网站。
- 在 `hugo.toml` 中修改中英文标题、简介和菜单。
- 首次发布或迁移到新仓库时，在 GitHub 仓库的 **Settings → Pages** 把 **Source** 设为 **GitHub Actions**，然后在 **Actions → Deploy blog to GitHub Pages** 运行工作流。部署会使用 Pages 传给工作流的网站地址。迁移后也请更新 `hugo.toml` 中用于本地生产构建的 `baseURL`。
- `themes/reimu` 通过 Git 子模块固定版本。复制仓库时可用 `git clone --recurse-submodules`。`static/katex/` 保存与 Hugo 内置版本配套的 KaTeX 0.18.4 样式、字体和许可证。

参考 [Hugo 数学渲染](https://gohugo.io/functions/transform/tomath/) 和 [Hugo 的 GitHub Pages 部署文档](https://gohugo.io/host-and-deploy/deploy-to-github-pages/)。
