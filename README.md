# Re1nL's Blog

一个用 Hugo 和 PaperMod 搭建的数学博客。文章、标签、归档、搜索和深浅色切换都由 Hugo 与主题提供。LaTeX 公式由 Hugo 内置的 KaTeX 在构建时排版，网站本身提供所需的样式与字体。

## 在 Mac 上预览

Hugo 的部署版本为 `0.171.0`。首次安装与初始化主题时，从本目录运行：

```sh
brew install hugo
git submodule update --init --recursive
hugo server -D
```

打开 [本地预览](http://localhost:1313/re1nl-math-blog/) 查看包括草稿在内的文章。若默认端口已被占用，请打开 Hugo 在终端中显示的地址。要构建生产文件，可运行 `hugo build --gc --minify`，输出目录是 `public/`。

## 写数学笔记

```sh
hugo new content posts/my-first-note.md
```

编辑 `content/posts/my-first-note.md`，设置标题和标签。行内公式用 `$…$`，独立公式用单独的 `$$` 行包住。也支持 `\(…\)` 和 `\[…\]`。普通美元符号可写成 `&#36;`。

在开头写一段纯文字导语，随后另起一行写 `<!--more-->`，文章列表便会用这段导语作摘要。

```markdown
由 $f(x)=x^2$ 得 $f'(x)=2x$。

$$
\int_0^1 x^2\,dx = \frac{1}{3}.
$$
```

[示例文章](content/posts/mean-value-theorem.md)中还有多行对齐公式。写完后把文章顶部的 `draft: true` 改成 `draft: false`，提交并推送到 `main`，GitHub Actions 会重新构建并发布博客。

## 发布与配置

- 网站地址为 [pitachin.github.io/re1nl-math-blog](https://pitachin.github.io/re1nl-math-blog/)。
- 在 `hugo.toml` 中修改博客标题、简介和菜单。
- 首次发布或迁移到新仓库时，在 GitHub 仓库的 **Settings → Pages** 把 **Source** 设为 **GitHub Actions**，然后在 **Actions → Deploy blog to GitHub Pages** 运行工作流。部署会使用 Pages 传给工作流的网站地址。迁移后也请更新 `hugo.toml` 中用于本地生产构建的 `baseURL`。
- `themes/PaperMod` 通过 Git 子模块固定版本。复制仓库时可用 `git clone --recurse-submodules`。`static/katex/` 保存与 Hugo 内置版本配套的 KaTeX 0.18.4 样式、字体和许可证。

参考 [Hugo 数学渲染](https://gohugo.io/functions/transform/tomath/) 和 [Hugo 的 GitHub Pages 部署文档](https://gohugo.io/host-and-deploy/deploy-to-github-pages/)。
