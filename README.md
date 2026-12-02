# Re1nL

<details name="readme-language" lang="zh-Hans">
<summary>中文</summary>

这里记录学习、项目与日常。网站使用 Hugo 和 PaperMod，提供中英文切换、标签、归档、搜索和深浅色模式。LaTeX 公式由 Hugo 内置的 KaTeX 在构建时排版，所需样式和字体随网站发布。

[中文网站](https://pitachin.github.io/Re1nL/) · [English site](https://pitachin.github.io/Re1nL/en/)

<details>
<summary>本地预览、写作与发布</summary>

## 在 Mac 上预览

Hugo 的部署版本为 `0.171.0`。首次预览时，在仓库根目录运行以下命令。

```sh
brew install hugo
git submodule update --init --recursive
hugo server -D
```

本地预览包含草稿。如果默认端口已被占用，请使用 Hugo 在终端中显示的地址。运行 `hugo build --gc --minify` 可将生产文件构建到 `public/`。[中文预览](http://localhost:1313/Re1nL/) · [英文预览](http://localhost:1313/Re1nL/en/)

## 写文章

```sh
hugo new content posts/my-first-note.md
hugo new content posts/my-first-note.en.md
```

文章放在 `content/posts/`。中文用 `my-first-note.md`，英文用 `my-first-note.en.md`。使用相同的文件名主体，Hugo 就会将两篇文章关联为译文。也可以只写其中一种语言。编辑文件顶部的标题与标签，写完后把 `draft: true` 改为 `draft: false`。

在开头写一段纯文字导语，随后另起一行写 `<!--more-->`，文章列表便会用这段导语作摘要。

### 插入公式

行内公式用 `$…$`，独立公式用单独的 `$$` 行包住。也支持 `\(…\)` 和 `\[…\]`。普通美元符号可写成 `&#36;`。

```markdown
由 $f(x)=x^2$ 得 $f'(x)=2x$。

$$
\int_0^1 x^2\,dx = \frac{1}{3}.
$$
```

示例文章演示了多行对齐公式。[中文 Markdown](content/posts/mean-value-theorem.md) · [English Markdown](content/posts/mean-value-theorem.en.md)

## 发布与配置

- 提交并推送到 `main` 后，GitHub Actions 会重新构建并发布网站。
- 在 `hugo.toml` 中修改中英文标题、简介和菜单。
- 首次发布或迁移到新仓库时，在 GitHub 仓库的 **Settings → Pages** 把 **Source** 设为 **GitHub Actions**，然后在 **Actions → Deploy blog to GitHub Pages** 运行工作流。部署会使用 Pages 传给工作流的网站地址。迁移后也请更新 `hugo.toml` 中用于本地生产构建的 `baseURL`。
- `themes/PaperMod` 通过 Git 子模块固定版本。复制仓库时可用 `git clone --recurse-submodules`。`static/katex/` 保存与 Hugo 内置版本配套的 KaTeX 0.18.4 样式、字体和许可证。

参考 [Hugo 数学渲染](https://gohugo.io/functions/transform/tomath/) 和 [Hugo 的 GitHub Pages 部署文档](https://gohugo.io/host-and-deploy/deploy-to-github-pages/)。

</details>

</details>

<details name="readme-language" lang="en" open>
<summary>English</summary>

A personal blog about learning, projects, and everyday life. The site uses Hugo and PaperMod and offers Chinese and English editions, tags, archives, search, and light and dark modes. Hugo renders LaTeX with its built-in KaTeX at build time. The stylesheet and fonts are served with the site.

[中文网站](https://pitachin.github.io/Re1nL/) · [English site](https://pitachin.github.io/Re1nL/en/)

<details>
<summary>Local preview, writing, and publishing</summary>

## Preview on a Mac

The deployment uses Hugo `0.171.0`. For the first preview, run these commands from the repository root.

```sh
brew install hugo
git submodule update --init --recursive
hugo server -D
```

The preview includes drafts. If the default port is busy, use the address Hugo prints in the terminal. Run `hugo build --gc --minify` to generate production files in `public/`. [Chinese preview](http://localhost:1313/Re1nL/) · [English preview](http://localhost:1313/Re1nL/en/)

## Write a post

```sh
hugo new content posts/my-first-note.md
hugo new content posts/my-first-note.en.md
```

Save posts in `content/posts/`. Use `my-first-note.md` for Chinese and `my-first-note.en.md` for English. Hugo links translations that share the same base filename. You can publish in just one language. Edit the title and tags at the top of the file, then set `draft: false` when the post is ready.

Put `<!--more-->` on its own line after a short plain-text introduction to use that introduction as the excerpt in post lists.

### Add equations

Use `$…$` for inline equations and delimit display equations with `$$` on their own lines. The `\(…\)` and `\[…\]` delimiters also work. Write `&#36;` for a literal dollar sign.

```markdown
If $f(x)=x^2$, then $f'(x)=2x$.

$$
\int_0^1 x^2\,dx = \frac{1}{3}.
$$
```

The sample post also shows aligned equations. [Chinese Markdown](content/posts/mean-value-theorem.md) · [English Markdown](content/posts/mean-value-theorem.en.md)

## Publishing and configuration

- Commit and push to `main` to have GitHub Actions rebuild and deploy the site.
- Edit the Chinese and English titles, descriptions, and menus in `hugo.toml`.
- On the first deployment or after moving to a new repository, set **Source** to **GitHub Actions** under **Settings → Pages**, then run **Actions → Deploy blog to GitHub Pages**. The workflow uses the site address from Pages. Update `baseURL` in `hugo.toml` for production builds on your machine after a move.
- `themes/PaperMod` is pinned as a Git submodule. Use `git clone --recurse-submodules` when cloning. `static/katex/` contains the KaTeX 0.18.4 stylesheet, fonts, and license that match the version in Hugo.

[Hugo math rendering](https://gohugo.io/functions/transform/tomath/) · [Hugo GitHub Pages deployment guide](https://gohugo.io/host-and-deploy/deploy-to-github-pages/)

</details>

</details>
