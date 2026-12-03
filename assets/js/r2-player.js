const config = document.querySelector('meta[name="re1nl-r2-playlist"]');
const stateKey = 're1nl-r2-player';
const storageName = 're1nl-r2-aplayer';

function readState(key) {
    try {
        return JSON.parse(localStorage.getItem(key)) || {};
    } catch {
        return {};
    }
}

function mediaURL(value, base) {
    const url = new URL(value, base);
    if (url.protocol !== 'https:' && !(location.protocol === 'http:' && url.protocol === 'http:')) {
        throw new Error('Invalid media URL');
    }
    return url.href.replaceAll("'", '%27');
}

function escapeText(value) {
    const element = document.createElement('span');
    element.textContent = value;
    return element.innerHTML;
}

function configurePlaylistToggle(container, player) {
    const toggle = container.querySelector('.aplayer-icon-menu');
    const list = container.querySelector('.aplayer-list');
    list.id = 're1nl-music-playlist';
    list.querySelector('ol').tabIndex = 0;
    toggle.setAttribute('aria-controls', list.id);

    const updateLabel = () => {
        const language = document.querySelector('#re1nl-language');
        const label = language?.dataset.playerPlaylist || 'Playlist';
        toggle.setAttribute('aria-label', label);
        toggle.title = label;
    };
    const updateExpanded = expanded => {
        toggle.setAttribute('aria-expanded', String(expanded));
        list.inert = !expanded;
    };
    updateLabel();
    updateExpanded(false);
    window.addEventListener('pjax:success', updateLabel);
    player.on('listshow', () => updateExpanded(true));
    player.on('listhide', () => updateExpanded(false));
    container.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || list.inert) return;
        event.preventDefault();
        player.list.hide();
        toggle.focus();
    });
}

function attachPlayer(container, tracks) {
    const state = readState(stateKey);
    const oldVolume = readState('metingjs').volume;
    const player = new window.APlayer({
        container,
        fixed: false,
        autoplay: false,
        preload: 'none',
        listFolded: true,
        listMaxHeight: 'min(45vh, 250px)',
        order: 'list',
        loop: ['all', 'one', 'none'].includes(state.loop) ? state.loop : 'none',
        volume: Number.isFinite(oldVolume) ? oldVolume : 0.35,
        mutex: true,
        theme: 'var(--color-link)',
        storageName,
        audio: tracks.map(track => ({ ...track, name: escapeText(track.name), artist: escapeText(track.artist) })),
    });

    configurePlaylistToggle(container, player);

    // APlayer's playlist template escapes text. Its now-playing labels use innerHTML.
    container.querySelectorAll('.aplayer-list li').forEach((row, index) => {
        row.querySelector('.aplayer-list-title').textContent = tracks[index].name;
        row.querySelector('.aplayer-list-author').textContent = tracks[index].artist;
    });

    const savedIndex = tracks.findIndex(track => track.id === state.track);
    if (savedIndex >= 0) player.list.switch(savedIndex);
    if (Number.isFinite(state.volume)) player.volume(state.volume, true);
    let pendingPosition = savedIndex >= 0 && Number.isFinite(state.position) && state.position > 0
        ? state.position : 0;

    player.audio.addEventListener('loadedmetadata', () => {
        if (pendingPosition && player.list.index === savedIndex && Number.isFinite(player.audio.duration)) {
            player.seek(Math.min(pendingPosition, Math.max(0, player.audio.duration - 0.25)));
        }
        pendingPosition = 0;
    }, { once: true });

    let lastSave = 0;
    function save() {
        const selected = player.list.index;
        try {
            localStorage.setItem(stateKey, JSON.stringify({
                track: tracks[selected].id,
                position: pendingPosition || player.audio.currentTime,
                loop: player.options.loop,
                volume: player.audio.volume,
            }));
            lastSave = performance.now();
        } catch {
            // Playback works when browser storage is unavailable.
        }
    }

    player.on('listswitch', ({ index }) => {
        if (index !== savedIndex) pendingPosition = 0;
        queueMicrotask(save);
    });
    for (const event of ['seeked', 'pause', 'volumechange']) player.on(event, save);
    player.on('timeupdate', () => {
        if (performance.now() - lastSave >= 5000) save();
    });
    container.addEventListener('click', event => {
        if (event.target.closest('.aplayer-icon-loop')) save();
    });
    window.addEventListener('pagehide', save);
}

function placePlayer(container) {
    // Match Reimu's before_sidebar placement with the same player across page changes.
    const sidebar = document.querySelector('#content > #sidebar');
    const slot = sidebar?.querySelector('.sidebar-wrapper-container');
    const inline = Boolean(slot && getComputedStyle(sidebar).display !== 'none');
    const parent = inline ? slot : document.body;
    if (container.parentElement !== parent) {
        if (inline) parent.prepend(container);
        else parent.append(container);
    }
    container.classList.toggle('re1nl-player-inline', inline);
}

async function loadPlayer() {
    const container = document.createElement('div');
    container.id = 're1nl-music-player';
    container.setAttribute('role', 'region');
    container.setAttribute('aria-label', config.dataset.label);
    const place = () => placePlayer(container);
    place();
    window.matchMedia('(min-width: 960px)').addEventListener('change', place);
    window.addEventListener('pjax:success', place);

    const showStatus = message => {
        const status = document.createElement('p');
        status.className = 're1nl-player-status';
        status.setAttribute('role', 'status');
        status.textContent = message;
        container.replaceChildren(status);
    };

    try {
        const response = await fetch(config.content);
        if (!response.ok) throw new Error('Playlist unavailable');
        const data = await response.json();
        if (!data.length) {
            showStatus(config.dataset.empty);
            return;
        }
        const tracks = data.map(track => ({
            ...track,
            url: mediaURL(track.url, response.url),
            cover: mediaURL(track.cover, response.url),
        }));
        const firstTrack = tracks.findIndex(track => track.id === config.dataset.firstTrack);
        if (firstTrack > 0) tracks.unshift(...tracks.splice(firstTrack, 1));
        await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = config.dataset.aplayer;
            script.onload = resolve;
            script.onerror = reject;
            document.head.append(script);
        });
        attachPlayer(container, tracks);
    } catch {
        showStatus(config.dataset.error);
    }
}

if (config) loadPlayer();
