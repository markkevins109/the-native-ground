import malayalam from './malayalam.js';

const storageKey = 'nativeground_language';
const languageOptions = { en: 'English', ml: 'മലയാളം' };
const untranslated = 'script, style, [translate="no"]';
const localizedAttributes = ['alt', 'aria-label', 'placeholder', 'title'];
const localizedMeta = [
    'meta[name="title"]', 'meta[name="description"]', 'meta[name="keywords"]', 'meta[name="author"]',
    'meta[property="og:title"]', 'meta[property="og:description"]',
    'meta[property="twitter:title"]', 'meta[property="twitter:description"]'
].join(', ');

function savedLanguage(fallback = 'en') {
    try {
        return localStorage.getItem(storageKey) === 'ml' ? 'ml' : 'en';
    } catch {
        return fallback;
    }
}

let language = savedLanguage();

function malayalamText(source) {
    const key = source.trim().replace(/\s+/g, ' ');
    return Object.hasOwn(malayalam, key) ? malayalam[key] : source;
}

export function translate(source) {
    return language === 'ml' ? malayalamText(source) : source;
}

// Keep the original text nodes so switching languages preserves links, emphasis, and form state.
const translations = [];

function addTranslation(original, write) {
    const translated = malayalamText(original);
    if (translated === original) return;
    const leadingSpace = original.match(/^\s*/)[0];
    const trailingSpace = original.match(/\s*$/)[0];
    translations.push(() => write(language === 'ml' ? leadingSpace + translated + trailingSpace : original));
}

const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
while (walker.nextNode()) {
    const node = walker.currentNode;
    if (node.parentElement.closest(untranslated)) continue;
    addTranslation(node.data, value => { node.data = value; });
}

for (const attribute of localizedAttributes) {
    document.querySelectorAll(`[${attribute}]`).forEach(element => {
        if (element.closest(untranslated)) return;
        addTranslation(element.getAttribute(attribute), value => element.setAttribute(attribute, value));
    });
}

document.querySelectorAll(localizedMeta).forEach(element => {
    addTranslation(element.content, value => { element.content = value; });
});

const navbar = document.querySelector('nav');
const switcher = document.createElement('div');
switcher.className = 'language-switcher';
switcher.setAttribute('role', 'group');

for (const [code, label] of Object.entries(languageOptions)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.lang = code;
    button.textContent = label;
    button.addEventListener('click', () => {
        try {
            localStorage.setItem(storageKey, code);
        } catch {
            // The current page can still switch when browser storage is unavailable.
        }
        setLanguage(code);
    });
    switcher.append(button);
}

navbar.insertBefore(switcher, navbar.querySelector('.menu-toggle'));

function setLanguage(nextLanguage) {
    language = nextLanguage;
    document.documentElement.lang = language;
    translations.forEach(update => update());
    switcher.setAttribute('aria-label', translate('Language'));
    for (const button of switcher.children) {
        button.setAttribute('aria-pressed', String(button.lang === language));
    }
    document.dispatchEvent(new Event('nativeground:languagechange'));
}

setLanguage(language);

window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) setLanguage(savedLanguage(language));
});
window.addEventListener('pageshow', event => {
    if (event.persisted) setLanguage(savedLanguage(language));
});
