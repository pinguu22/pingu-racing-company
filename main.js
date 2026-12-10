'use strict';

(() => {
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!motionPreference.matches && 'IntersectionObserver' in window) {
    const sectionObserver = new IntersectionObserver((entries, observer) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('revealed');
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.08 });
    document.querySelectorAll('[data-reveal]').forEach(section => sectionObserver.observe(section));
  }

  const pageDirectory = location.pathname.slice(0, location.pathname.lastIndexOf('/') + 1);
  let transitionTimer;

  function clearTransition() {
    window.clearTimeout(transitionTimer);
    document.body.classList.remove('is-leaving');
  }

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey || !(event.target instanceof Element)) return;

    const link = event.target.closest('a[href]');
    if (!link || link.hasAttribute('target') || link.hasAttribute('download')) return;
    clearTransition();
    if (motionPreference.matches || link.protocol !== location.protocol || link.host !== location.host ||
        link.pathname === location.pathname || !link.pathname.startsWith(pageDirectory)) return;

    const siblingPage = link.pathname.slice(pageDirectory.length);
    if (!/^[a-z-]+\.html$/.test(siblingPage)) return;

    event.preventDefault();
    document.body.classList.add('is-leaving');
    const destination = link.href;
    transitionTimer = window.setTimeout(() => location.assign(destination), 145);
  });

  window.addEventListener('pageshow', clearTransition);
})();
