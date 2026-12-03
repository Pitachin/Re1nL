**English** · [中文](README.zh.md)

# Re1nL

A personal blog about learning, projects, and everyday life. The site uses Hugo and Reimu and offers Chinese and English editions, tags, archives, search, and light and dark modes. Hugo renders LaTeX with its built-in KaTeX at build time. The stylesheet and fonts are served with the site.

## Preview on a Mac

The deployment uses Hugo `0.171.0`. For the first preview, run these commands from the repository root.

```sh
brew install hugo dart-sass
git submodule update --init --recursive
hugo server -D
```

The preview includes drafts. If the default port is busy, use the address Hugo prints in the terminal. Run `hugo build --gc --minify` to generate production files in `public/`. [Chinese preview](http://localhost:1313/Re1nL/zh/) · [English preview](http://localhost:1313/Re1nL/)

## Write a post

```sh
hugo new content posts/my-first-note.zh.md
hugo new content posts/my-first-note.en.md
```

Save posts in `content/posts/`. Use `my-first-note.zh.md` for Chinese and `my-first-note.en.md` for English. Hugo links translations that share the same base filename. You can publish in just one language. Edit the title and tags at the top of the file, then set `draft: false` when the post is ready.

Put `<!--more-->` on its own line after a short plain-text introduction to use that introduction as the excerpt in post lists.

### Add equations

Use `$…$` for inline equations and delimit display equations with `$$` on their own lines. The `\(…\)` and `\[…\]` delimiters also work. Write `&#36;` for a literal dollar sign.

```markdown
If $f(x)=x^2$, then $f'(x)=2x$.

$$
\int_0^1 x^2\,dx = \frac{1}{3}.
$$
```

The sample post also shows aligned equations. [Chinese Markdown](content/posts/mean-value-theorem.zh.md) · [English Markdown](content/posts/mean-value-theorem.en.md)

## Blog features

The home calendar groups the current language's posts by publication date and shades each day by its total published word count. Add a Markdown file under `content/projects/` for a new project card. The card accepts `description`, `topics`, and `repository`.

### Math blocks

Use `theorem`, `definition`, `lemma`, `proof`, `exercise`, or `answer` with Markdown and the site's LaTeX delimiters. All accept optional `title` and `id` parameters. Answers are collapsed by default, and proofs accept `collapse=true`. Both can be nested inside exercises.

```markdown
{{< theorem title="Mean Value Theorem" id="mvt" >}}
There is a $c\in(a,b)$ with $f'(c)=(f(b)-f(a))/(b-a)$.
{{< /theorem >}}

{{< proof collapse=true >}}
Apply Rolle's theorem to the auxiliary function.
{{< /proof >}}
```

### Music, character, and visitor counts

- APlayer sits at the bottom left and plays on demand. The bundled local recording is an Ogg transcode of Erik Satie’s *Gymnopédie No. 1*, performed by Kevin MacLeod. [Recording](https://commons.wikimedia.org/wiki/File:Gymnopedie_No._1_(ISRC_USUAN1100787).mp3) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- The desktop homepage loads Reimu's Live2D widget and its external model on click. Set `live2d = false` under `[params.re1nl]` to turn it off.
- The Busuanzi API provides article views and site visits and visitors in production. The browser stores the visitor identifier returned by the service. Set `visitor_stats_api = ''` to turn it off. [API documentation](https://github.com/soxft/busuanzi/wiki/API)

### Use a NetEase Cloud Music playlist

APlayer loads the linked playlist through Meting. To switch playlists, find the number after `id=` in the NetEase share link and set it as `id` under `[params.player.meting.options]` in `hugo.toml`. Playback depends on which tracks NetEase makes available to the web player. For playlist `468804076`, the snapshot in `assets/data/netease/468804076.json` lets APlayer mark and skip tracks that NetEase reported as unavailable. The full playlist still loads, and you can select a marked track to retry it.

### Add a local song

Set `enable = false` under `[params.player.meting]` to switch to local songs. Place the audio file in `static/audio/`. In `hugo.toml`, append one line to the `audio = [ ... ]` list under `[params.player.aplayer.options]`. Give each track a `name`, `artist`, and `url`. The `cover` is optional. Keep the existing entries to build a playlist.

```toml
  { name = 'Song title', artist = 'Artist', url = '/Re1nL/audio/my-song.mp3', cover = '/Re1nL/images/taichi.png' },
```

## Publishing and configuration

- Commit and push to `main` to have GitHub Actions rebuild and deploy the site.
- Edit the Chinese and English titles, descriptions, and menus in `hugo.toml`.
- On the first deployment or after moving to a new repository, set **Source** to **GitHub Actions** under **Settings → Pages**, then run **Actions → Deploy blog to GitHub Pages**. The workflow uses the site address from Pages. Update `baseURL` in `hugo.toml` for production builds on your machine after a move.
- `themes/reimu` is pinned as a Git submodule. Use `git clone --recurse-submodules` when cloning. `static/katex/` contains the KaTeX 0.18.4 stylesheet, fonts, and license that match the version in Hugo.

[Hugo math rendering](https://gohugo.io/functions/transform/tomath/) · [Hugo GitHub Pages deployment guide](https://gohugo.io/host-and-deploy/deploy-to-github-pages/)
