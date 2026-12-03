const config = document.querySelector('meta[name="re1nl-netease-playback"]');
const meting = document.querySelector('meting-js[server="netease"][type="playlist"]');

function useAvailability(player, snapshot) {
    const { list, audio } = player;
    const unavailable = new Set(snapshot.unavailable);
    const failed = new Set();
    const ids = list.audios.map(track => new URL(track.url, location.href).searchParams.get('id'));
    const rows = meting.querySelectorAll('.aplayer-list li');
    const regularOrder = ids.map((_, index) => index);

    const isAvailable = index => !unavailable.has(ids[index]) && !failed.has(index);
    const nextAvailable = (index, wrap = false) => {
        const order = player.options.order === 'random' ? player.randomOrder : regularOrder;
        const start = order.indexOf(index) + 1;
        return order.slice(start).find(isAvailable)
            ?? (wrap ? order.slice(0, start).find(isAvailable) : undefined);
    };

    const mark = (index, unavailable) => {
        const author = rows[index]?.querySelector('.aplayer-list-author');
        if (!author) return;
        let status = author.querySelector('.re1nl-track-status');
        if (unavailable && !status) {
            status = document.createElement('span');
            status.className = 're1nl-track-status';
            status.textContent = ' · ' + config.dataset.unavailable;
            author.append(status);
        } else if (!unavailable) {
            status?.remove();
        }
    };

    const select = (index, resume) => {
        player.pause();
        if (index === undefined) return;
        list.switch(index);
        if (resume) player.play();
    };

    ids.forEach((_, index) => mark(index, !isAvailable(index)));
    if (player.paused && !isAvailable(list.index)) select(nextAvailable(list.index, true), false);

    // APlayer listens on the detached audio element. Handle these two events
    // before its ordinary sequential playback and delayed error retry.
    audio.addEventListener('error', event => {
        event.stopImmediatePropagation();
        const index = list.index;
        const resume = !player.paused;
        failed.add(index);
        mark(index, true);
        const next = nextAvailable(index, true);
        select(next, resume);
        player.notice(next === undefined ? config.dataset.noPlayback : config.dataset.skipped);
    }, { capture: true });

    audio.addEventListener('ended', event => {
        if (player.options.loop === 'one') return;
        event.stopImmediatePropagation();
        const next = nextAvailable(list.index, player.options.loop === 'all');
        select(next ?? nextAvailable(-1), next !== undefined);
    }, { capture: true });

    audio.addEventListener('playing', () => {
        const index = list.index;
        unavailable.delete(ids[index]);
        failed.delete(index);
        mark(index, false);
    });
}

if (config && meting) {
    fetch(config.content).then(response => {
        if (!response.ok) throw new Error('Playlist availability unavailable');
        return response.json();
    }).then(snapshot => {
        if (!Array.isArray(snapshot.unavailable)) return;
        const observer = new MutationObserver(initialize);
        function initialize() {
            if (!meting.aplayer) return;
            observer.disconnect();
            useAvailability(meting.aplayer, snapshot);
        }
        observer.observe(meting, { childList: true });
        initialize();
    }).catch(() => {
        // With no availability data, Meting and APlayer handle playback normally.
    });
}
