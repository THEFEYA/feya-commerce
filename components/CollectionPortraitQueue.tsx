// Only an initial touch-screen visit defers lazy images below the first row and
// invisible hover photos. The original HTML and native loading work without JS.
const bootstrap=`(() => {
  const profile = '(max-width: 600px) and (max-height: 900px) and (pointer: coarse)';
  if (!matchMedia(profile).matches || location.hash || window.scrollY ||
      performance.getEntriesByType('navigation')[0]?.type === 'back_forward') return;
  const sheet = document.createElement('style');
  sheet.media = profile;
  sheet.dataset.collectionPortraitQueue = '';
  sheet.textContent = '[data-portrait-alternate][loading="lazy"],[data-portrait-grid] a[data-testid^="product-card-"]:nth-child(n+3) img[loading="lazy"]{display:none}';
  const events = new AbortController();
  const timeout = setTimeout(release, 4000);
  function release() {
    sheet.remove();
    events.abort();
    clearTimeout(timeout);
  }
  for (const name of ['pointerdown','touchstart','focusin','scroll','wheel','keydown','hashchange','popstate','pagehide']) {
    window.addEventListener(name, release, {capture:true, passive:true, signal:events.signal});
  }
  for (const name of ['load','error']) {
    document.addEventListener(name, e => {
      if (e.target instanceof HTMLImageElement && e.target.hasAttribute('data-collection-portrait')) release();
    }, {capture:true, signal:events.signal});
  }
  if (!document.querySelector('[data-collection-portrait]')?.complete) document.head.append(sheet);
})();`;

export function CollectionPortraitQueue(){
  return <script dangerouslySetInnerHTML={{__html:bootstrap}}/>;
}
