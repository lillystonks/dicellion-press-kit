/* Opens the site in the visitor's own language, as the app does, when they arrive on an English page
 * from somewhere else. Choosing a language from the menu always wins: that is a link inside the site.
 * Nothing is stored. Also closes the language menu on a click elsewhere or Escape. */
(() => {
  const folders = { fr: 'fr', de: 'de', es: 'es', it: 'it', pt: 'pt-br', nl: 'nl', ja: 'ja' };
  let inside = false;
  try { inside = new URL(document.referrer).origin === location.origin && /\/riichi\/|localhost|127\.0\.0\.1/.test(document.referrer); } catch (e) { /* came straight here */ }
  if (document.documentElement.lang === 'en-GB' && !inside) {
    for (const wanted of navigator.languages || [navigator.language || '']) {
      const code = wanted.toLowerCase().split('-')[0];
      if (code === 'en') break;
      if (!folders[code]) continue;
      const page = location.pathname.split('/').pop();
      location.replace(new URL(`${folders[code]}/${page}`, document.baseURI).href + location.search + location.hash);
      break;
    }
  }
  const close = (e) => document.querySelectorAll('.lang[open]').forEach((d) => {
    if (e.type === 'keydown' ? e.key === 'Escape' : !d.contains(e.target)) { d.open = false; if (e.type === 'keydown') d.querySelector('summary').focus(); }
  });
  document.addEventListener('click', close);
  document.addEventListener('keydown', close);
})();
