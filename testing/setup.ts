/** Popover API and Web Animations stubs, so the UI library's popups render in jsdom; safe to load twice. */
if (typeof HTMLElement !== 'undefined') {
    HTMLElement.prototype.showPopover ??= function (): void {}
    HTMLElement.prototype.hidePopover ??= function (): void {}
}

if (typeof Element !== 'undefined') {
    Element.prototype.getAnimations ??= (): Animation[] => []
}

if (typeof document !== 'undefined' && !document.head.querySelector('style[data-noerd-testing-popover]')) {
    const style = document.createElement('style')
    style.setAttribute('data-noerd-testing-popover', '')
    style.textContent = '[popover] { display: block !important }'
    document.head.append(style)
}

if (typeof Element !== 'undefined') {
    // The library scrolls a highlighted entry into view; jsdom has no layout to scroll.
    Element.prototype.scrollIntoView ??= function (): void {}
}
