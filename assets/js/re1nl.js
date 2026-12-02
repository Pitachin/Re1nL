const language = document.querySelector('#re1nl-language');
const languageNav = document.querySelector('#i18n-nav');

if (language && languageNav) {
    const switcher = document.createElement('a');
    switcher.className = 're1nl-language-switch';
    switcher.href = language.dataset.url;
    switcher.lang = language.dataset.locale;
    switcher.hreflang = language.dataset.locale;
    switcher.textContent = language.dataset.label;
    languageNav.replaceChildren(switcher);
}

const search = document.querySelector('.re1nl-search');

if (search) {
    const input = search.querySelector('#searchInput');
    const results = search.querySelector('#searchResults');
    const empty = search.querySelector('#searchEmpty');
    const error = search.querySelector('#searchError');
    let index;

    input.addEventListener('input', async () => {
        const query = input.value.trim().toLowerCase();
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
            if (query !== input.value.trim().toLowerCase()) return;

            const words = query.split(/\s+/);
            const matches = articles.filter(article => {
                const content = `${article.title} ${article.text}`.toLowerCase();
                return words.every(word => content.includes(word));
            });
            const items = matches.map(article => {
                const item = document.createElement('li');
                const link = document.createElement('a');
                link.href = article.url;
                link.textContent = article.title;
                item.append(link);
                return item;
            });
            results.replaceChildren(...items);
            empty.hidden = items.length > 0;
        } catch {
            index = undefined;
            if (input.value.trim()) error.hidden = false;
        }
    });
}
