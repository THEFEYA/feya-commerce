import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';

// Use trusted touch events and the native compositor. A mouse drag cannot check
// touch hit testing above the image frame or the velocity of an actual fling.
export async function verifyMobileCollectionArc(browser, homeUrl) {
  const context = await browser.newContext({
    viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: 2,
  });
  try {
    const page = await context.newPage();
    await page.goto(homeUrl, {waitUntil: 'domcontentloaded'});
    const arc = page.getByTestId('home-collection-arc');
    const port = arc.locator('[data-collection-scrollport]');
    await port.waitFor();
    await arc.evaluate(el => el.scrollIntoView({block: 'center', behavior: 'instant'}));
    const front = arc.locator('[data-front="true"]');
    assert.equal(await arc.getByRole('button', {name: /collection rotation/i}).count(), 0);
    const first = await front.getAttribute('data-collection');
    await page.waitForFunction(old => document.querySelector('[data-front="true"][data-collection]')?.getAttribute('data-collection') !== old, first, {timeout: 5500});
    // Keep timed advances out of the finger-travel measurements below.
    await page.emulateMedia({reducedMotion: 'reduce'});
    const railX = () => port.evaluate(el => el.scrollLeft);
    async function atRest() {
      let last = await railX();
      let still = 0;
      for (let i = 0; i < 80; i++) {
        await delay(165);
        const current = await railX();
        still = Math.abs(current - last) < 1 ? still + 1 : 0;
        if (still >= 2) return current;
        last = current;
      }
      throw new Error('Mobile rail did not come to rest');
    }

    const input = await context.newCDPSession(page);
    const send = (type, x, y, timestamp) => input.send('Input.dispatchTouchEvent', {
      type, timestamp, touchPoints: type === 'touchEnd' ? [] : [{x: Math.round(x), y: Math.round(y)}],
    });
    async function swipe(x, y, dx, dy, slow = false) {
      // Input timestamps define the finger's speed independently of CI's
      // variable renderer and CDP round-trip times.
      const interval = slow ? .065 : .007;
      const start = Date.now() / 1000 - (slow ? 0 : .055);
      await send('touchStart', x, y, start);
      for (let part = 1; part <= 6; part++) {
        if (slow) await delay(65);
        await send('touchMove', x + dx * part / 6, y + dy * part / 6, start + interval * part);
      }
      if (slow) await delay(140);
      await send('touchEnd', 0, 0, start + interval * 6 + (slow ? .14 : .005));
    }
    const box = await front.boundingBox();
    const viewport = await port.boundingBox();
    assert.ok(box && viewport);
    const head = {x: box.x + box.width / 2, y: box.y - box.height * .09};
    const edge = {x: viewport.x + viewport.width - 22, y: box.y + box.height * .78};
    for (const point of [head, edge]) {
      assert.ok(await page.evaluate(({x,y}) =>
        Boolean(document.elementFromPoint(x,y)?.closest('a[data-collection]')), point), 'Head and edge are part of a collection link');
    }

    const start = await atRest();
    await swipe(head.x, head.y, -120, 0, true);
    const slowEnd = await atRest();
    const slowTravel = slowEnd - start;
    assert.ok(slowTravel > 60 && slowTravel < 190, 'Slow movement follows the finger without returning');
    await swipe(edge.x, edge.y, -120, 0);
    const fastEnd = await atRest();
    const fastTravel = fastEnd - slowEnd;
    const step = await port.evaluate(el => parseFloat(el.style.getPropertyValue('--slot-step')));
    assert.ok(fastTravel > Math.max(slowTravel * 1.5, step * 1.5), 'A fast flick crosses multiple collections: ' + fastTravel);

    // Keep spinning and then catch the moving rail with a stationary finger.
    await swipe(head.x, head.y, -145, 0);
    await delay(65);
    const afterFirst = await railX();
    await swipe(edge.x, edge.y, -145, 0);
    await delay(65);
    assert.ok(await railX() > afterFirst + 60);
    await send('touchStart', head.x, head.y);
    await delay(80);
    const stopped = await railX();
    await delay(200);
    assert.ok(Math.abs((await railX()) - stopped) < 3, 'Touch holds the rail still');
    await send('touchEnd');
    assert.equal(new URL(page.url()).pathname, new URL(homeUrl).pathname);

    const previous = await atRest();
    await swipe(head.x, head.y, 120, 0, true);
    assert.ok(await atRest() < previous - 60, 'Reverse swipe moves immediately');
    const arrowStart = await front.getAttribute('data-collection');
    await arc.getByRole('button',{name:'Next collection'}).click();
    await atRest();
    assert.notEqual(await front.getAttribute('data-collection'), arrowStart);
    await arc.getByRole('button',{name:'Previous collection'}).click();
    await atRest();
    assert.equal(await front.getAttribute('data-collection'), arrowStart);

    const top = await page.evaluate(() => window.scrollY);
    const xBeforeVertical = await railX();
    await swipe(head.x, box.y + box.height / 2, 1, -115, true);
    await page.waitForFunction(before => window.scrollY > before + 25, top);
    assert.ok(Math.abs(await railX() - xBeforeVertical) < 3);
    await arc.evaluate(el => el.scrollIntoView({block:'center',behavior:'instant'}));
    // A lap by keyboard also verifies focus navigation and immediate steps
    // under reduced motion, including the wrap in both directions.
    await page.emulateMedia({reducedMotion:'reduce'});
    await arc.getByRole('button',{name:'Next collection'}).focus();
    const beforeLap = await front.getAttribute('data-collection');
    const count = await arc.locator('a[data-collection]').count();
    for (let i=0; i<count; i++) {
      const current = await front.getAttribute('data-collection');
      await page.keyboard.press('ArrowRight');
      await page.waitForFunction(old => document.querySelector('[data-front="true"][data-collection]')?.getAttribute('data-collection') !== old, current);
    }
    assert.equal(await front.getAttribute('data-collection'), beforeLap);
    await atRest();
    const href = await front.getAttribute('href');
    await front.tap();
    await page.waitForURL(new URL(href,homeUrl).href);
    return {slowTravelPx: Math.round(slowTravel), fastTravelPx: Math.round(fastTravel), cardSpacingPx: step};
  } finally {
    await context.close();
  }
}
