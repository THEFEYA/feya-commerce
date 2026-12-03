// Temporary protected-preview experiment. Only an explicit fragment starts a run.
// Results stay in the tab. Display them after freezing the observation window.
if (location.hash === '#feya-lab') {
  const shifts = [];
  let lcp = null;
  const errors = [];
  let visible = document.visibilityState === 'visible';
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') visible = false;
  });
  window.addEventListener('error', event => {
    if (event.message) errors.push(event.message.includes('#418') ? 'React #418' : 'JS error');
  });
  const onLcp = new PerformanceObserver(list => {
    const entry = list.getEntries().at(-1);
    if (entry) lcp = entry;
  });
  const onShift = new PerformanceObserver(list => {
    shifts.push(...list.getEntries().filter(entry => !entry.hadRecentInput));
  });
  onLcp.observe({type:'largest-contentful-paint', buffered:true});
  onShift.observe({type:'layout-shift', buffered:true});
  function report() {
    const pending = onLcp.takeRecords().at(-1);
    if(pending) lcp = pending;
    shifts.push(...onShift.takeRecords().filter(e => !e.hadRecentInput));
    onLcp.disconnect(); onShift.disconnect();
    let start = 0, last = 0, sum = 0, cls = 0;
    for (const shift of shifts) {
      if (!sum || shift.startTime-last>=1000 || shift.startTime-start>=5000) { start=shift.startTime; sum=0; }
      sum+=shift.value; last=shift.startTime; cls=Math.max(cls,sum);
    }
    const nav = performance.getEntriesByType('navigation')[0];
    const resources = performance.getEntriesByType('resource');
    const img = lcp?.url ? resources.filter(r=>r.name===lcp.url).at(-1) : null;
    const el = lcp?.element;
    const data = {
      path:location.pathname, viewport:[innerWidth,innerHeight], visible,
      nav:nav?.type, docTransfer:nav?.transferSize, ttfb:Math.round(nav?.responseStart||0),
      lcp:lcp?Math.round(lcp.startTime):null, cls:+cls.toFixed(5),
      element:el?.tagName||null, loading:el?.getAttribute('loading'), priority:el?.getAttribute('fetchpriority'),
      imageStart:img?Math.round(img.startTime):null, imageBytes:img?.transferSize??null,
      cards:document.querySelectorAll('a[data-testid^="product-card-"]').length,
      v13:!!document.querySelector('.owner-visual-v2-root'), pdpV13:!!document.querySelector('.owner-pdp-polish-v2'),
      controls:document.querySelectorAll('.owner-mobile-pdp-info-trigger').length, errors,
    };
    const output=document.createElement('output');
    output.id='feya-lab-result';
    output.setAttribute('aria-label','Preview performance measurement');
    output.style.cssText='position:fixed;left:8px;bottom:8px;z-index:2147483647;max-width:95vw;background:#fff;color:#111;padding:6px;overflow-wrap:anywhere;font:11px/1.3 monospace';
    output.textContent=JSON.stringify(data);
    document.body.append(output);
  }
  const afterLoad=()=>setTimeout(report,3200);
  if(document.readyState==='complete') afterLoad();
  else window.addEventListener('load',afterLoad,{once:true});
}
