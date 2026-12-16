const { chromium } = require('playwright'),
  assert = require('assert'),
  fs = require('fs');
const http = require('http');
const s = http.createServer((req, res) => {
  let f = '.' + new URL(req.url, 'http://localhost').pathname;
  if (f === './') f = './index.html';
  if (
    !/^\.\/(?:index\.html|service-worker\.js|manifest\.webmanifest|(?:assets|css|js|data|guides)\/[^?]+)$/.test(f) ||
    !fs.existsSync(f) ||
    !fs.statSync(f).isFile()
  )
    return res.writeHead(404).end();
  res.writeHead(200, {
    'Content-Type':
      {
        svg: 'image/svg+xml',
        js: 'application/javascript',
        html: 'text/html',
        css: 'text/css',
        json: 'application/json',
      }[f.split('.').pop()] || 'application/octet-stream',
  });
  res.end(fs.readFileSync(f));
});
s.listen(0, '127.0.0.1', async () => {
  let b, p;
  try {
    b = await chromium.launch({ channel: 'chrome' });
    const home = 'http://127.0.0.1:' + s.address().port;
    const reader = await b.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 720 } });
    await reader.goto(home);
    assert(await reader.isVisible('.public-guides a'));
    assert(await reader.isVisible('h1'));
    assert(await reader.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const guides = await reader.locator('.public-guides a').evaluateAll(nodes => nodes.map(a => a.href));
    assert.equal(guides.length, 2);
    for (const url of guides) {
      assert.equal((await reader.goto(url)).status(), 200);
      assert(await reader.isVisible('h1'));
      const canonical = 'https://escale.alaeddinenajjar.com' + new URL(url).pathname;
      assert.equal(await reader.locator('link[rel=canonical]').getAttribute('href'), canonical);
      const crumbs = JSON.parse(await reader.locator('script[type="application/ld+json"]').textContent());
      assert.equal(crumbs.itemListElement.at(-1).item, canonical);
      assert(await reader.evaluate(() => [...document.querySelectorAll('a[href^="#"]')].every(a => document.getElementById(a.hash.slice(1)))));
      assert(await reader.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    await reader.close();
    p = await b.newPage({ locale: 'fr-FR', viewport: { width: 1366, height: 844 } });
    p.setDefaultTimeout(9000);
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('dialog', (d) => d.accept());
    await p.route('https://**/*', (r) => r.abort());
    await p.clock.setFixedTime(new Date('2026-12-16T12:00:00Z'));
    await p.goto('http://127.0.0.1:' + s.address().port);
    const click = (a) => p.click('[data-action="' + a + '"]');
    await p.waitForSelector('.month');
    const close = () => p.keyboard.press('Escape');
    const c = (sel) => p.click(sel);
    await p.waitForFunction(() => navigator.serviceWorker.controller);
    console.log('started', await p.innerText('.brand'));
    for (const width of [1440, 375]) {
      await p.setViewportSize({ width, height: 845 });
      assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
      assert.equal(await p.locator('.month').count(), 12);
      await p.waitForSelector('#intro h1');
      if (process.env.SCREENSHOTS)
        await p.screenshot({ path: process.env.SCREENSHOTS + '/' + width + '.png' });
    }
    await p.setViewportSize({ width: 1366, height: 840 });
    await c('#overview>details>summary');
    await p.waitForSelector('.metrics');
    await c('.size29');
    await p.waitForSelector('.wide29');
    await c('#overview>details>summary');
    await click('assistant30');
    await c('[data-ask="0"]');
    await p.waitForSelector('#chat30 article:nth-of-type(2)');
    await c('[data-ask="6"]');
    await c('#chat30 article:last-child button');
    assert.equal(await p.inputValue('#item-form [name=title]'), 'Djerba');
    assert.equal(await p.inputValue('#item-form [name=start]'), '2027-07-10');
    await close();
    await click('wrapped30');
    for (let i = 0; i < 5; i++) await c('#next30');
    assert.equal(await p.innerText('#steps30'), '6 / 6');
    const [card] = await Promise.all([p.waitForEvent('download'), c('#card30')]);
    assert.equal(card.suggestedFilename(), 'Escale-Wrapped-2027.png');
    assert.equal(fs.readFileSync(await card.path()).readUInt32BE(16), 1080);
    await close();
    await click('lab');
    await p.fill('[name=horizon]', '2');
    await c('#whatIf button');
    await p.waitForSelector('[data-pick]');
    assert.equal(await p.locator('#projections article').count(), 8);
    console.log('lab', (await p.innerText('#projections')).slice(0, 200));
    await c('[data-pick="2027-0"]');
    await click('periodTool');
    await c('#allPeriods');
    await c('#batch [value=year]');
    await p.waitForSelector('#copyPreview p');
    console.log('copy ok');
    await close();
    assert.equal(await p.locator('#intro .effects29').count(), 1);
    await click('design');
    assert(await p.isChecked('[name=motion]'));
    await p.uncheck('[name=motion]');
    await p.selectOption('[name=skin]', 'sunset');
    await c('#design29 button.primary');
    assert.equal(await p.locator('#intro .effects29').count(), 0);
    await click('design');
    assert(!(await p.isChecked('[name=motion]')));
    await close();
    await click('kit29');
    await p.waitForSelector('#map29 svg');
    await c('#kit29 summary');
    await p.fill('#place [name=destination]', 'Nice');
    await p.fill('#place [name=transport]', '344');
    await c('#place .primary');
    await c('[data-kit=visited]');
    await p.waitForSelector('[data-kit=use]');
    console.log('map', await p.innerText('#map29 p'));
    await c('[data-index=journal]');
    await p.fill('#cost29 [name=name]', 'pasta');
    await p.fill('#cost29 [name=amount29]', '32');
    await c('#cost29 button');
    await p.waitForSelector('[data-kit=ledger]');
    await p.evaluate(() => (document.querySelector('#csv29').parentElement.open = true));
    const rows = Array.from({ length: 85 }, (_, i) => 'A;Ticket ' + i + ';3.50').join('\n');
    await p.setInputFiles('#csv29 input', {
      name: 'data.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(rows),
    });
    await c('#csv29 button');
    await p.waitForSelector('.scroll29');
    await p.evaluate(() => (document.querySelector('.scroll29').scrollTop = 99999));
    await p.waitForSelector('[data-kit=ledger][data-index="85"]');
    assert((await p.locator('.expense29').count()) <= 20);

    await p.evaluate(() => (document.querySelector('#ocr').parentElement.open = true));
    const img = await p.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 700;
      canvas.height = 160;
      const g = canvas.getContext('2d');
      g.fillStyle = 'white';
      g.fillRect(0, 0, 700, 160);
      g.fillStyle = 'black';
      g.font = '50px Arial';
      g.fillText('TOTAL 43.21', 35, 95);
      return canvas.toDataURL().split(',')[1];
    });
    const file = { name: 'test.png', mimeType: 'image/png', buffer: Buffer.from(img, 'base64') };
    await p.setInputFiles('#ocr input', file);
    await c('#ocr button');
    await p.waitForFunction(() => document.querySelector('#text29').textContent.length > 0, null, {
      timeout: 20000,
    });
    assert.equal(await p.inputValue('#cost29 [name=amount29]'), '43.21');
    await p.setInputFiles('#addPhoto input', file);
    await c('#addPhoto button');
    await p.waitForSelector('.gallery29 img');
    await c('[data-index=docs]');
    await p.setInputFiles('#paper input[type=file]', file);
    await p.fill('#paper [name=name]', 'Passport');
    await p.fill('#paper [type=date]', '2027-01-05');
    await p.fill('#paper [type=password]', 'password 12345');
    await c('#paper button');
    await p.waitForSelector('#unlockDoc0');
    await p.fill('#unlockDoc0 [type=password]', 'password 12345');
    const [dl] = await Promise.all([p.waitForEvent('download'), c('#unlockDoc0 .primary')]);
    assert(file.buffer.equals(fs.readFileSync(await dl.path())));
    console.log('encrypted document OK');
    await close();
    await p.context().setOffline(true);
    await p.setViewportSize({ width: 375, height: 812 });
    await p.reload();
    await p.waitForSelector('.month');
    await click('kit29');
    await p.waitForSelector('#map29 svg');
    console.log(
      'offline',
      await p.evaluate(() => [
        innerWidth,
        document.body.scrollWidth,
        document.querySelector('#dialog').scrollWidth,
        document.querySelector('#dialog').clientWidth,
      ]),
    );
    assert((await p.innerText('#map29 p')).includes('France'));
    for (const url of guides) {
      assert.equal((await p.goto(url)).status(), 200);
      assert(await p.isVisible('table'));
    }
    assert.deepEqual(errors, []);
  } catch (e) {
    console.error(e);
    if (p) console.log(await p.evaluate(() => document.body.innerText.slice(-450)));
    process.exitCode = 1;
  } finally {
    await b?.close();
    s.close();
  }
});
