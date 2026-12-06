let pageScope;
let live2dReady;

function initializeLanguage() {
    const language = document.querySelector('#re1nl-language');
    const languageNav = document.querySelector('#i18n-nav');

    if (language && languageNav) {
        document.documentElement.lang = language.dataset.currentLocale;
        const switcher = document.createElement('a');
        switcher.className = 're1nl-language-switch';
        switcher.href = language.dataset.url;
        switcher.lang = language.dataset.locale;
        switcher.hreflang = language.dataset.locale;
        switcher.textContent = language.dataset.label;
        languageNav.replaceChildren(switcher);
    }

    const player = document.querySelector('#re1nl-music-player');
    if (player && language) player.setAttribute('aria-label', language.dataset.playerLabel);

    window.dispatchEvent(new Event('re1nl:refresh-links'));
}

function initializeSearch() {
    const search = document.querySelector('.re1nl-search');

    if (search) {
        const input = search.querySelector('#searchInput');
        const results = search.querySelector('#searchResults');
        const empty = search.querySelector('#searchEmpty');
        const error = search.querySelector('#searchError');
        let index;
        const normalize = value => value.normalize('NFKC').trim().toLowerCase();

        input.addEventListener('input', async () => {
            const query = normalize(input.value);
            results.replaceChildren();
            empty.hidden = true;
            error.hidden = true;
            if (!query) return;

            try {
                index ??= fetch(search.dataset.index).then(response => {
                    if (!response.ok) throw new Error('Search index unavailable');
                    return response.json();
                });
                const articles = await index;
                if (query !== normalize(input.value)) return;

                const words = query.split(/\s+/);
                const matches = articles
                    .map(article => {
                        const heading = normalize([article.title, article.tags ?? []].flat().join(' '));
                        const content = normalize(`${heading} ${article.text}`);
                        const score = words.filter(word => heading.includes(word)).length;
                        return { article, score, matches: words.every(word => content.includes(word)) };
                    })
                    .filter(result => result.matches)
                    .sort((a, b) => b.score - a.score);
                const items = matches.map(({ article }) => {
                    const item = document.createElement('li');
                    const link = document.createElement('a');
                    link.href = article.url;
                    link.textContent = article.title;
                    item.append(link);
                    if (article.summary) {
                        const summary = document.createElement('p');
                        summary.textContent = article.summary;
                        item.append(summary);
                    }
                    return item;
                });
                if (!search.isConnected) return;
                results.replaceChildren(...items);
                window.dispatchEvent(new Event('re1nl:refresh-links'));
                empty.hidden = items.length > 0;
            } catch {
                index = undefined;
                if (query === normalize(input.value)) error.hidden = false;
            }
        });
    }
}

function initializeReadingProgress(signal) {
    const progress = document.querySelector('.re1nl-reading-progress');
    const articleBody = document.querySelector('[itemprop="articleBody"]');

    if (progress && articleBody) {
        let frame;
        const measure = () => {
            const { top, height } = articleBody.getBoundingClientRect();
            const readingLine = Math.min(window.innerHeight * 0.65, top + window.scrollY);
            const percent = Math.round((readingLine - top) * 100 / Math.max(height, 1));
            progress.value = Math.max(0, Math.min(100, percent));
            frame = null;
        };
        const schedule = () => { frame ??= requestAnimationFrame(measure); };
        window.addEventListener('scroll', schedule, { passive: true, signal });
        window.addEventListener('resize', schedule, { signal });
        const observer = new ResizeObserver(schedule);
        observer.observe(articleBody);
        signal.addEventListener('abort', () => {
            observer.disconnect();
            if (frame != null) cancelAnimationFrame(frame);
        }, { once: true });
        progress.hidden = false;
        measure();
    }
}

function initializeStats(signal) {
    const stats = document.querySelector('meta[name="re1nl-visitor-stats"]');
    const canonical = document.querySelector('link[rel="canonical"]');
    const fields = document.querySelectorAll('[data-stat]');
    const isPost = document.querySelector('.re1nl-reading-progress');

    if (stats && (fields.length || isPost) && canonical && new URL(canonical.href).origin === location.origin) {
        const key = 're1nl:busuanzi-identity';
        const headers = { 'X-Bsz-Referer': canonical.href };
        try {
            const identity = localStorage.getItem(key);
            if (identity) headers.Authorization = identity;
        } catch {
            // The service can still count page views when storage is unavailable.
        }
        fetch(stats.content, {
            method: 'POST',
            headers,
            credentials: 'omit',
            referrerPolicy: 'no-referrer',
            signal: AbortSignal.timeout(5000),
        }).then(async response => {
            if (!response.ok) return;
            const { success, data } = await response.json();
            if (signal.aborted || !success || !data) return;
            const identity = response.headers.get('Set-Bsz-Identity');
            if (identity) {
                try { localStorage.setItem(key, identity); } catch { /* Storage is optional. */ }
            }
            for (const field of fields) {
                const count = data[field.dataset.stat];
                if (!Number.isInteger(count) || count < 0) continue;
                field.textContent = count.toLocaleString(document.documentElement.lang || undefined);
                field.parentElement.hidden = false;
            }
        }).catch(() => {
            // Leave counters hidden if the optional service is unavailable.
        });
    }
}

function initializeCharacter() {
    const character = document.querySelector('button[data-live2d]');

    if (character && window.matchMedia('(min-width: 768px) and (prefers-reduced-motion: no-preference)').matches) {
        const status = character.parentElement.querySelector('[role="status"]');
        character.hidden = Boolean(document.querySelector('#live2d-plugin, #live2d-toggle'));
        character.addEventListener('click', async () => {
            character.disabled = true;
            status.textContent = character.dataset.loading;
            try {
                const resource = character.dataset.live2d;
                live2dReady ??= new Promise((resolve, reject) => {
                    const script = document.createElement('script');
                    script.src = resource + 'js/live2d-autoload.js';
                    script.onload = resolve;
                    script.onerror = () => { script.remove(); reject(); };
                    document.head.append(script);
                }).then(() => {
                    // The vendored Reimu plugin exposes a global lexical binding.
                    live2d.init(resource, { tools: ['quit'], live2dLocation: 'right', themeTipsPath: '' });
                }).catch(error => {
                    live2dReady = undefined;
                    throw error;
                });
                await live2dReady;
                for (let tries = 0; tries < 40; tries++) {
                    if (document.querySelector('#live2d-plugin, #live2d-toggle')) {
                        const toggle = document.querySelector('#live2d-toggle.live2d-toggle-active');
                        toggle?.click();
                        character.hidden = true;
                        status.textContent = '';
                        return;
                    }
                    await new Promise(resolve => setTimeout(resolve, 150));
                }
                throw new Error('Live2D widget did not initialize');
            } catch {
                status.textContent = character.dataset.error;
                character.disabled = false;
            }
        });
    }
}

function sampleUnitBall(dimensions, samples) {
    let hits = 0;
    for (let sample = 0; sample < samples; sample++) {
        let squaredNorm = 0;
        for (let axis = 0; axis < dimensions && squaredNorm <= 1; axis++) {
            squaredNorm += (2 * Math.random() - 1) ** 2;
        }
        if (squaredNorm <= 1) hits++;
    }
    return hits;
}

function unitBallVolume(dimensions) {
    let volume = dimensions % 2 ? 2 : 1;
    for (let dimension = 2 + (dimensions % 2); dimension <= dimensions; dimension += 2) {
        volume *= 2 * Math.PI / dimension;
    }
    return volume;
}

function initializeHomeLab(signal) {
    const lab = document.querySelector('.re1nl-home-lab');
    if (!lab) return;

    const format = new Intl.NumberFormat(document.documentElement.lang || undefined, { style: 'percent', maximumFractionDigits: 2 });
    const countFormat = new Intl.NumberFormat(document.documentElement.lang || undefined);
    const controls = lab.querySelector('[data-home-lab-controls]');
    const choices = [...lab.querySelectorAll('[data-dimensions]')];
    const rateLabel = lab.querySelector('[data-home-hit-rate]');
    const bar = lab.querySelector('[data-home-hit-bar]');
    const sampleResult = lab.querySelector('[data-home-sample-result]');
    const hitCount = lab.querySelector('[data-home-hit-count]');
    const samples = 2000;
    let dimensions = Number(choices.find(choice => choice.getAttribute('aria-pressed') === 'true').dataset.dimensions);

    function showRate() {
        const rate = unitBallVolume(dimensions) / 2 ** dimensions;
        rateLabel.textContent = format.format(rate);
        bar.style.width = `${rate * 100}%`;
        sampleResult.hidden = true;
    }

    for (const choice of choices) {
        choice.addEventListener('click', () => {
            dimensions = Number(choice.dataset.dimensions);
            for (const button of choices) button.setAttribute('aria-pressed', String(button === choice));
            showRate();
        }, { signal });
    }
    lab.querySelector('[data-home-sample]').addEventListener('click', () => {
        const hits = sampleUnitBall(dimensions, samples);
        hitCount.textContent = `${countFormat.format(hits)} / ${countFormat.format(samples)}`;
        sampleResult.hidden = false;
    }, { signal });
    showRate();
    controls.hidden = false;
}

function initializeLabs(signal) {
    for (const lab of document.querySelectorAll('.re1nl-volume-lab')) {
        const format = new Intl.NumberFormat(document.documentElement.lang || undefined, { maximumSignificantDigits: 6 });
        lab.hidden = false;
        lab.addEventListener('submit', event => {
            event.preventDefault();
            const dimensions = lab.elements.dimensions.valueAsNumber;
            const samples = Number(lab.elements.samples.value);
            const hits = sampleUnitBall(dimensions, samples);
            const cubeVolume = 2 ** dimensions;
            const p = hits / samples;
            const z = 1.96;
            const correction = z ** 2 / samples;
            const center = (p + correction / 2) / (1 + correction);
            const radius = z * Math.sqrt((p * (1 - p) + correction / 4) / samples) / (1 + correction);
            const lower = Math.max(0, center - radius) * cubeVolume;
            const upper = Math.min(1, center + radius) * cubeVolume;
            const results = {
                hits: `${format.format(hits)} / ${format.format(samples)}`,
                estimate: format.format(p * cubeVolume),
                exact: format.format(unitBallVolume(dimensions)),
                interval: `${format.format(lower)} – ${format.format(upper)}`,
            };
            for (const [name, value] of Object.entries(results)) {
                lab.querySelector(`[data-result="${name}"]`).textContent = value;
            }
            lab.querySelector('dl').hidden = false;
        }, { signal });
    }
}

function initializePage() {
    pageScope?.abort();
    pageScope = new AbortController();
    initializeLanguage();
    initializeSearch();
    initializeReadingProgress(pageScope.signal);
    initializeStats(pageScope.signal);
    initializeCharacter();
    initializeHomeLab(pageScope.signal);
    initializeLabs(pageScope.signal);
}

initializePage();
window.addEventListener('pjax:success', initializePage);
