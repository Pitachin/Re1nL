**English** · [中文](README.zh.md)

# Re1nL

[Visit the Re1nL blog](https://re1nl.com/) · [MAT344 notes](https://re1nl.com/posts/applied-combinatorics/)

A personal blog about learning, projects, and everyday life. The site uses Hugo and Reimu and offers Chinese and English editions, tags, archives, search, and light and dark modes. Hugo renders LaTeX with its built-in KaTeX at build time. The stylesheet and fonts are served with the site.

## Article copyright

© Re1nL. All rights reserved for the original writing in `content/posts/`. You may share links to the published articles. Reproducing, republishing, translating, adapting, or using the original writing commercially requires prior written permission, except as permitted by law. Third-party material is subject to its respective rights and terms. [Request permission](mailto:jackson.lin@mail.utoronto.ca).

## Preview on a Mac

The site builds locally with Hugo and Dart Sass. For the first preview, run these commands from the repository root.

```sh
brew install hugo dart-sass
git submodule update --init --recursive
hugo server -D
```

The preview includes drafts. If the default port is busy, use the address Hugo prints in the terminal. Run `hugo build --gc --minify` to generate production files in `public/`. [Chinese preview](http://localhost:1313/zh/) · [English preview](http://localhost:1313/)

## Write a post

```sh
hugo new content posts/my-first-note.zh.md
hugo new content posts/my-first-note.en.md
```

Save posts in `content/posts/`. Use `my-first-note.zh.md` for Chinese and `my-first-note.en.md` for English. Hugo links translations that share the same base filename. You can publish in just one language. Edit the title and tags at the top of the file, then set `draft: false` when the post is ready.

Put `<!--more-->` on its own line after a short plain-text introduction to use that introduction as the excerpt in post lists.

Set `cover` in the post's front matter to use the same image on the article card and at the top of the article. Set `banner` when the article needs a different header image.

### Add equations

Use `$…$` for inline equations and delimit display equations with `$$` on their own lines. The `\(…\)` and `\[…\]` delimiters also work. Write `&#36;` for a literal dollar sign.

```markdown
If $f(x)=x^2$, then $f'(x)=2x$.

$$
\int_0^1 x^2\,dx = \frac{1}{3}.
$$
```

The sample post also shows aligned equations. [Chinese article](https://re1nl.com/zh/posts/mean-value-theorem/) · [English article](https://re1nl.com/posts/mean-value-theorem/)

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

- The APlayer above the sidebar profile opens the playlist below the controls. On narrow pages without a visible sidebar it sits at the bottom of the screen. It reads `static/music/playlist.json`. Cloudflare Workers serves the approved tracks from the private R2 bucket `re1nl-music`. Audio loads on play, and track, position, volume and repeat mode are restored in the same browser. The player starts in playlist order and keeps playing as you navigate within the same tab. Set `first_track` under `[params.re1nl.music]` to a track ID from the playlist to put it first.
- The desktop homepage loads Reimu's Live2D widget and its external model on click. Set `live2d = false` under `[params.re1nl]` to turn it off.
- Waline supplies article view counts. The Busuanzi API supplies site visits and visitors in production. The browser stores the visitor identifier returned by Busuanzi. Set `visitor_stats_api = ''` to turn off Busuanzi. [API documentation](https://github.com/soxft/busuanzi/wiki/API)

### Article comments

Waline keeps the original D1 threads. Anyone can read. Posting or replying requires GitHub or a verified email code. Ordinary comments appear immediately. Insults, three or more links, and linked promotions go to moderation. Flagged edits must be resubmitted for review. Set `comments: false` to disable discussion. [Waline dashboard](https://re1nl-comments.r2-music.workers.dev/ui/)

For isolated testing, use Node 22 and run `npm ci && npm test && npm run preview` in `comments-worker/`. Run `hugo server --port 1317 --baseURL http://127.0.0.1:1317/` from the project root. GitHub and mail delivery are simulated locally. D1 resets on restart.

Before release, set Worker secrets `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `COMMENT_MAIL_KEY` (Resend) and `COMMENT_FROM` (verified sender). Register the GitHub OAuth callback at `https://re1nl-comments.r2-music.workers.dev/auth/github/callback`. Keep the existing JWT secret stable. Deploy the Worker and its additive auth tables before publishing the site.

To update the Worker, run `npm ci` and `npm run deploy` in `comments-worker/` with an account that can manage the Worker and database. Keep the `JWT_TOKEN` signing key in Worker Secrets. [Waline Workers deployment guide](https://waline.js.org/en/guide/deploy/worker.html)

### Update the music playlist

1. Keep the numeric position in each filename in the form `001 - Artist - Title.mp3`. Upload tracks to `r2:re1nl-music/touhou`. APlayer keeps the numbered order, and the generator prefers embedded ID3 titles and artists.
2. Save a current R2 inventory with `rclone lsjson r2:re1nl-music/touhou --recursive --files-only --hash --hash-type MD5`. Keep a private JSON object that maps each approved relative filename to its SHA-256. The generator's optional `--audit` CSV lists the local SHA-256 for each file.
3. Run `scripts/generate-music-playlist.py` with the local directory, the inventory file, `--approvals` pointing to that private JSON, and `--public-base` set to the deployed Worker origin. The script uses `mutagen==1.47.0` and verifies each file against its R2 copy before writing the playlist and the Worker allowlist.
4. Deploy the updated Worker from `music-worker/` with `wrangler deploy`. Verify the change at the Worker URL, then commit the two generated JSON files and run `./scripts/publish-site` from the repository root. Keep audio files, approval documents, and credentials outside the repository.

Album artwork is maintained separately from the audio. Once approved covers have been uploaded and their checksums verified, run `scripts/apply-album-art.py` with the existing playlist, matched album metadata, and a fresh cover inventory. Deploy the updated Worker cover allowlist and commit the updated playlist. If a cover is unavailable, APlayer uses the site artwork.

## Publishing and configuration

Keep the Markdown and post attachments in the local `content/` folder. On a fresh checkout, restore that folder from your own backup. Preview drafts with `hugo server -D` and set `draft: false` on the articles you want to publish.

From the repository root, publish with this command.

```sh
./scripts/publish-site
```

The script builds Hugo locally and sends the generated files to the `published` branch. GitHub Actions deploys the generated site from the existing Pages environment.
- Edit the Chinese and English titles, descriptions, and menus in `hugo.toml`.
- To set up a new repository, choose **GitHub Actions** as the source under **Settings → Pages**. Use `baseURL` in `hugo.toml` for the address of the production site.
- `themes/reimu` is pinned as a Git submodule. Use `git clone --recurse-submodules` when cloning. `static/katex/` contains the KaTeX 0.18.4 stylesheet, fonts, and license that match the version in Hugo.

[Hugo math rendering](https://gohugo.io/functions/transform/tomath/) · [Hugo GitHub Pages deployment guide](https://gohugo.io/host-and-deploy/deploy-to-github-pages/)
