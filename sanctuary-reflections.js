(function initSanctuaryReflections() {
const base = new URL('.', document.currentScript.src);
const reader = document.getElementById('reflection-reader');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const dismissedKey = 'glows-haven:moment-of-light-dismissed';

async function loadQuotes() {
try {
const response = await fetch(new URL('quotes.json', base), { cache: 'no-cache' });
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
const quoteContent = document.getElementById('reflection-quote-content');
const findCurrent = () => quotes.findIndex(quote => '#' + quote.id === location.hash);
let index = Math.max(0, findCurrent());
let timer;
let transition;

function render(animate = false) {
const quote = quotes[index];
category.textContent = quote.category;
text.textContent = quote.text;
author.textContent = quote.author ? '— ' + quote.author : '';
author.hidden = !quote.author;
counter.textContent = (index + 1) + ' / ' + quotes.length;
history.replaceState(history.state, '', '#' + quote.id);

transition?.cancel();
if (animate && !reducedMotion.matches && typeof quoteContent.animate === 'function') {
transition = quoteContent.animate([{ opacity: 0.35 }, { opacity: 1 }], {
duration: 720,
easing: 'ease-out'
});
}

}

function schedule() {
window.clearTimeout(timer);
if (document.hidden || quotes.length < 2) return;
timer = window.setTimeout(() => {
index = (index + 1) % quotes.length;
render(true);
schedule();
}, 15000);
}

window.addEventListener('hashchange', () => {
const requested = findCurrent();
if (requested === -1) return;
index = requested;
render(true);
schedule();
});
document.addEventListener('visibilitychange', schedule);
reducedMotion.addEventListener('change', event => {
if (event.matches) transition?.cancel();
});

render();
schedule();

}

function initPrompt(quotes) {
const widget = document.createElement('aside');
widget.className = 'reflection-widget';
widget.setAttribute('aria-label', 'Moment of Light');
widget.innerHTML =
'<div id="moment-of-light-card" class="reflection-card reflection-popup" hidden>' +
'<div class="reflection-popup-header">' +
'<strong class="cinzel-header">Moment of Light</strong>' +
'<button type="button" class="reflection-close" aria-label="Close Moment of Light">×</button>' +
'</div>' +
'<blockquote></blockquote>' +
'<p class="reflection-popup-author" hidden></p>' +
'<a class="reflection-more">Read more quotes</a>' +
'</div>' +
'<button type="button" class="reflection-tab" aria-expanded="false" aria-controls="moment-of-light-card">Moment of Light</button>';

const card = widget.querySelector('.reflection-popup');
const tab = widget.querySelector('.reflection-tab');
const close = widget.querySelector('.reflection-close');
const link = widget.querySelector('.reflection-more');
const preferred = quotes.filter(quote => quote.author === 'Glow');
const pool = preferred.length ? preferred : quotes;
let index = Math.floor(Math.random() * pool.length);
const quoteText = card.querySelector('blockquote');
const author = card.querySelector('.reflection-popup-author');
const destination = new URL('sanctuary-reflections.html', base);
let openingTimer;
let rotationTimer;

function renderQuote() {
const quote = pool[index];
quoteText.textContent = quote.text;
author.textContent = quote.author ? '— ' + quote.author : '';
author.hidden = !quote.author;
destination.hash = quote.id;
link.href = destination.href;
}

function scheduleRotation() {
window.clearTimeout(rotationTimer);
if (card.hidden || document.hidden || pool.length < 2) return;
rotationTimer = window.setTimeout(() => {
index = (index + 1) % pool.length;
renderQuote();
scheduleRotation();
}, 15000);
}

function setOpen(open) {
window.clearTimeout(openingTimer);
card.hidden = !open;
tab.setAttribute('aria-expanded', String(open));
scheduleRotation();
}

renderQuote();
document.addEventListener('visibilitychange', scheduleRotation);

function dismiss() {
setOpen(false);
try {
localStorage.setItem(dismissedKey, '1');
} catch {
// The close action still works when browser storage is unavailable.
}
tab.focus();
}

tab.addEventListener('click', () => {
if (!card.hidden) {
dismiss();
return;
}
try {
localStorage.removeItem(dismissedKey);
} catch {
// The tab can still open the quote.
}
setOpen(true);
close.focus();
});
close.addEventListener('click', dismiss);
widget.addEventListener('keydown', event => {
if (event.key === 'Escape' && !card.hidden) dismiss();
});

function autoOpen() {
try {
if (localStorage.getItem(dismissedKey)) return;
} catch {
// Open the prompt even if a browser blocks storage.
}
const editing = document.activeElement?.closest('input, textarea, select, [contenteditable]');
const overlay = document.querySelector('#navPagesOverlay.is-open, dialog[open], .donate-modal.is-open');
if (document.hidden || editing || overlay) {
openingTimer = window.setTimeout(autoOpen, 1000);
return;
}
setOpen(true);
}

const stylesheet = document.createElement('link');
stylesheet.rel = 'stylesheet';
stylesheet.href = new URL('sanctuary-reflections.css?v=5', base);
stylesheet.addEventListener('load', () => {
document.body.append(widget);
openingTimer = window.setTimeout(autoOpen, 3000);
}, { once: true });
document.head.append(stylesheet);

}

loadQuotes().then(quotes => {
if (!quotes.length) {
// Keep the quote already rendered in the page if the data is unavailable.
return;
}
if (reader) initReader(quotes);
else initPrompt(quotes);
});

})();
