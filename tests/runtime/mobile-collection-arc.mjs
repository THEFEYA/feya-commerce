import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';

// Chromium creates an implicit capture on the touched link. Mouse drags and
// dispatching synthetic PointerEvents cannot exercise that capture transfer.
export async function verifyMobileCollectionArc(browser, homeUrl) {
  const context = await browser.newContext({
    viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: 2,
  });
  try {
    const page = await context.newPage();
    await page.goto(homeUrl, {waitUntil: 'domcontentloaded'});
    const arc = page.locator('[data-testid="home-collection-arc"][data-ready="true"]');
    await arc.waitFor();
    const consent = page.getByRole('button', {name: 'Decline', exact: true});
    if (await consent.isVisible()) await consent.click();
    const pause = arc.getByRole('button', {name: 'Pause collection rotation'});
    if (await pause.isVisible()) await pause.click();
    await arc.evaluate(el => el.scrollIntoView({block: 'center', behavior: 'instant'}));
    const front = arc.locator('[data-front="true"]');
    const start = await front.getAttribute('data-collection');
    const next = await arc.locator('[data-offset="1"]').getAttribute('data-collection');
    const box = await front.boundingBox();
    assert.ok(box);
    const x = Math.round(box.x + box.width / 2);
    const y = Math.round(box.y + box.height / 2);
    const input = await context.newCDPSession(page);
    const send = (type, px=x, py=y) => input.send('Input.dispatchTouchEvent', {
      type, touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{x:px,y:py}],
    });
    const settled = arc.locator('[data-front="true"]');
    const waitForRest = () => page.locator('[data-testid="home-collection-arc"][data-moving="false"][data-dragging="false"]').waitFor();
    const times = [];
    for (const [direction, expected] of [[-1,next],[1,start]]) {
      await send('touchStart');
      for (const distance of [12,35,65,90]) await send('touchMove', x + direction * distance);
      assert.equal(await arc.getAttribute('data-dragging'), 'true', 'Touch originating on a product link must still be dragging');
      assert.equal(new URL(page.url()).pathname, new URL(homeUrl).pathname);
      const released = performance.now();
      await send('touchEnd');
      await waitForRest();
      times.push(Math.round(performance.now()-released));
      assert.equal(await settled.getAttribute('data-collection'), expected, 'Swipe selects the adjacent collection');
    }

    await send('touchStart');
    await send('touchMove', x-26, y);
    await send('touchCancel');
    await waitForRest();
    assert.equal(await front.getAttribute('data-collection'), start);
    const top = await page.evaluate(() => window.scrollY);
    await send('touchStart');
    for (const offset of [16,45,85,118]) await send('touchMove',x+2,y-offset);
    await send('touchEnd');
    await page.waitForFunction(before => window.scrollY > before+20, top);
    assert.equal(await front.getAttribute('data-collection'), start, 'Vertical scroll keeps the collection selected');

    const href = await front.getAttribute('href');
    assert.ok(href);
    await front.tap();
    await page.waitForURL(new URL(href,homeUrl).href);
    return {start,next,settleMs:times};
  } finally {
    await context.close();
  }
}
