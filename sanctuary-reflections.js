(function initSanctuaryReflections() {
const base = new URL('.', document.currentScript.src);
const reader = document.getElementById('reflection-reader');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const seenKey = 'glows-haven:moment-of-light-seen';

async function loadQuotes() {
    try {
        const response = await fetch(new URL('quotes.json', base));
        if (!response.ok) return [];
        const quotes = await response.json();
        return Array.isArray(quotes)
            ? quotes.filter(quote => quote && /^[a-z0-9-]+$/.test(quote.id) && typeof quote.text === 'string' && quote.text.trim())
            : [];
    } catch {
        return [];
    }
}

function initReader(quotes) {
    const category = document.getElementById('reflection-category');
    const text = document.getElementById('reflection-quote');
    const author = document.getElementById('reflection-author');
    const counter = document.getElementById('reflection-count');
    const status = document.getElementById('reflection-status');
    const controls = document.getElementById('reflection-controls');
    const toggle = controls.querySelector('[data-reflection-action="toggle"]');
    const findCurrent = () => quotes.findIndex(quote => '#' + quote.id === location.hash);
    let index = Math.max(0, findCurrent());
    let playing = !reducedMotion.matches;
    let timer;

    function render(announce = false) {
        const quote = quotes[index];
        category.textContent = quote.collection + ' · ' + quote.category;
        text.textContent = quote.text;
        author.textContent = quote.author ? '— ' + quote.author : '';
        author.hidden = !quote.author;
        counter.textContent = (index + 1) + ' / ' + quotes.length;
        if (announce) status.textContent = 'Quote ' + (index + 1) + ' of ' + quotes.length + '. ' + quote.text;
        history.replaceState(history.state, '', '#' + quote.id);
    }

    function schedule() {
        window.clearTimeout(timer);
        toggle.textContent = playing ? 'Pause' : 'Play';
        if (!playing || document.hidden || quotes.length < 2) return;
        const readingTime = quotes[index].text.trim().split(/\s+/).length * 550;
        timer = window.setTimeout(() => {
            index = (index + 1) % quotes.length;
            render();
            schedule();
        }, Math.max(15000, readingTime));
    }

    controls.addEventListener('click', event => {
        const action = event.target.closest('button')?.dataset.reflectionAction;
        if (!action) return;
        if (action === 'toggle') {
            playing = !playing;
        } else {
            playing = false;
            const step = action === 'previous' ? -1 : 1;
            index = (index + step + quotes.length) % quotes.length;
            render(true);
        }
        schedule();
    });
    window.addEventListener('hashchange', () => {
        const requested = findCurrent();
        if (requested === -1) return;
        index = requested;
        playing = false;
        render(true);
        schedule();
    });
    document.addEventListener('visibilitychange', schedule);
    reducedMotion.addEventListener('change', event => {
        if (event.matches) {
            playing = false;
            schedule();
        }
    });

    controls.hidden = quotes.length < 2;
    render();
    schedule();
}

function initPrompt(quotes) {
    const widget = document.createElement('aside');
    widget.className = 'reflection-widget';
    widget.setAttribute('aria-label', 'Moment of Light');
    widget.innerHTML = `
        <div id="moment-of-light-card" class="reflection-card reflection-popup" hidden>
            <div class="reflection-popup-header">
                <strong class="cinzel-header">Moment of Light</strong>
                <button type="button" class="reflection-close" aria-label="Close Moment of Light">&times;</button>
            </div>
            <blockquote></blockquote>
            <p class="reflection-popup-author" hidden></p>
            <a class="reflection-more">Read more quotes</a>
        </div>
        <button type="button" class="reflection-tab" aria-expanded="false" aria-controls="moment-of-light-card">Moment of Light</button>
    `;

    const card = widget.querySelector('.reflection-popup');
    const tab = widget.querySelector('.reflection-tab');
    const close = widget.querySelector('.reflection-close');
    const link = widget.querySelector('.reflection-more');
    const preferred = quotes.filter(quote => quote.author === 'Glow');
    const pool = preferred.length ? preferred : quotes;
    const quote = pool[Math.floor(Math.random() * pool.length)];
    card.querySelector('blockquote').textContent = quote.text;
    const author = card.querySelector('.reflection-popup-author');
    author.textContent = quote.author ? '— ' + quote.author : '';
    author.hidden = !quote.author;
    const destination = new URL('sanctuary-reflections.html', base);
    destination.hash = quote.id;
    link.href = destination.href;

    let autoCloseTimer;
    function remember() {
        try {
            sessionStorage.setItem(seenKey, '1');
        } catch {
            // The tab remains usable when browser storage is unavailable.
        }
    }

    function setOpen(open) {
        window.clearTimeout(autoCloseTimer);
        card.hidden = !open;
        tab.setAttribute('aria-expanded', String(open));
        if (open) remember();
    }

    tab.addEventListener('click', () => {
        const opening = card.hidden;
        setOpen(opening);
        if (opening) close.focus();
    });
    close.addEventListener('click', () => {
        setOpen(false);
        tab.focus();
    });
    widget.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !card.hidden) {
            setOpen(false);
            tab.focus();
        }
    });
    widget.addEventListener('pointerenter', () => window.clearTimeout(autoCloseTimer));
    widget.addEventListener('focusin', () => window.clearTimeout(autoCloseTimer));

    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = new URL('sanctuary-reflections.css', base);
    stylesheet.addEventListener('load', () => {
        document.body.append(widget);
        let seen;
        try {
            seen = sessionStorage.getItem(seenKey);
        } catch {
            return;
        }
        if (seen || reducedMotion.matches || document.querySelector('main form, .contact-form, .contact-section form') || location.pathname.endsWith('/contact.html')) return;
        window.setTimeout(() => {
            if (sessionStorageSafeSeen() || reducedMotion.matches || document.hidden || widget.matches(':hover, :focus-within')) return;
            if (document.activeElement?.closest('input, textarea, select, button, a, [contenteditable], form')) return;
            if (document.querySelector('#navPagesOverlay.is-open, dialog[open], [aria-modal="true"]:not([hidden])')) return;
            setOpen(true);
            autoCloseTimer = window.setTimeout(() => setOpen(false), 18000);
        }, 9000);
    }, { once: true });
    document.head.append(stylesheet);
}

function sessionStorageSafeSeen() {
    try {
        return sessionStorage.getItem(seenKey);
    } catch {
        return true;
    }
}

loadQuotes().then(quotes => {
    if (!quotes.length) {
        if (reader) document.getElementById('reflection-quote').textContent = 'The reflections could not load. Please refresh to try again.';
        return;
    }
    if (reader) initReader(quotes);
    else initPrompt(quotes);
});

})();
