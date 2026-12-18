const { chromium } = require('playwright'),
  assert = require('assert'),
  fs = require('fs');
const http = require('http');
const s = http.createServer((req, res) => {
  let f = '.' + new URL(req.url, 'http://localhost').pathname;
  if (f === './') f = './index.html';
  if (
    !/^\.\/(?:favicon\.ico|apple-touch-icon\.png|index\.html|service-worker\.js|manifest\.webmanifest|(?:assets|css|js|data)\/[^?]+)$/.test(
      f,
    ) ||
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
    assert(await reader.isVisible('h1'));
    const guides = reader.locator('.public-guides details');
    assert.equal(await guides.count(), 2);
    for (const guide of await guides.all()) {
      await guide.locator('summary').click();
      assert(await guide.locator('table').isVisible());
      assert(await reader.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.equal(reader.url(), home + '/');
    }
    assert(
      await reader.evaluate(() =>
        [...document.querySelectorAll('.public-guides a[href^="#"]')].every((a) =>
          document.getElementById(a.hash.slice(1)),
        ),
      ),
    );
    assert.equal(await reader.locator('link[rel=icon]').getAttribute('href'), './assets/escale-blue.png');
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
      assert.equal(await p.locator('#mini').count(), 0);
      assert(await p.isVisible('#main > #downloads:last-child'));
      await p.waitForSelector('#intro h1');
      if (process.env.SCREENSHOTS)
        await p.screenshot({ path: process.env.SCREENSHOTS + '/' + width + '.png' });
      for (const [view, selector] of [['week', '.weekly'], ['gantt', '.gantt'], ['month', '.months.single'], ['year', '.months']]) {
        await c('#planning [data-view="' + view + '"]');
        await p.waitForSelector('#planning ' + selector);
        assert.equal(await p.locator('#mini, [data-mini]').count(), 0);
      }
      await p.evaluate(() => window.scrollTo(0, 0));
    }
    await p.setViewportSize({ width: 1366, height: 840 });
    await c('#overview>details>summary');
    await p.waitForSelector('.metrics');
    await c('.size29');
    await p.waitForSelector('.wide29');
    await c('#overview>details>summary');
    await click('intelligence31');
    await p.waitForSelector('#audit33 strong');
    if (process.env.SCREENSHOTS)
      await p.screenshot({ animations: 'disabled', path: process.env.SCREENSHOTS + '/intelligence.png' });
    await p.check('#learn33');
    await p.selectOption('#rank33 [name=goal]', 'economy');
    await c('#rank33 button');
    await p.waitForSelector('#choices33 article');
    await close();
    await click('explorer32');
    await p.waitForSelector('#daily32');
    if (process.env.SCREENSHOTS)
      await p.screenshot({ animations: 'disabled', path: process.env.SCREENSHOTS + '/explorer.png' });
    await c('[data-do=zoomIn]');
    await c('[data-do=surprise]');
    await c('#wish32 button');
    await p.waitForSelector('[data-do="wish:0"]');
    await c('[data-do=pack]');
    await p.check('[data-bag33="0"]');
    await c('#pin32 summary');
    await p.fill('#marker32 [name=label]', 'Port');
    await c('#marker32 button');
    await p.waitForSelector('[data-do="showPin:0"]');
    await c('[data-do=draft32]');
    await p.waitForSelector('#item-form');
    assert(await p.inputValue('#item-form [name=destination]'));
    await close();
    await click('wallet33');
    await p.waitForSelector('#goal33');
    if (process.env.SCREENSHOTS)
      await p.screenshot({ animations: 'disabled', path: process.env.SCREENSHOTS + '/wallet.png' });
    await p.fill('#goal33 input', '500');
    await c('#goal33 button');
    await p.fill('#deposit33 [name=amount]', '125');
    await c('#deposit33 button');
    assert.equal(await p.locator('#fund33 progress').getAttribute('value'), '125');
    await p.fill('#voucher33 [name=name]', 'Test');
    await p.fill('#voucher33 [name=value]', '100');
    await c('#voucher33 button');
    await p.fill('#use33_0 [name=amount]', '25');
    await c('#use33_0 button');
    assert.equal(await p.locator('#use33_0 [name=amount]').getAttribute('max'), '75');
    await close();
    console.log('Intelligence, Explorer and Wallet OK');
    await click('assistant30');
    await p.fill('#ask30 input', '7 jours en août');
    await c('#ask30 button');
    await p.fill('#ask30 input', 'Et en septembre ?');
    await c('#ask30 button');
    assert((await p.innerText('#chat30 article:last-child')).includes('2027-09-'));
    await c('#clear30');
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
    await click('travel37');
    for(const [name,lat] of [['Nice','43'],['Paris','48']]){
      await p.fill('#stage37 [name=name]',name);
      await p.fill('#stage37 [name=lat]',lat);
      await p.fill('#stage37 [name=lon]','2');
      await c('#stage37 button');
    }
    const run37=k=>c('#trip37 [data-run36="'+k+'"]');
    await run37('down0');
    assert((await p.innerText('[data-stage="0"]')).includes('Paris'));
    await run37('page1');
    await p.fill('#note37 [name=name]','Test');
    await p.fill('#note37 [name=lat]','48');
    await p.fill('#note37 [name=lon]','2');
    await p.setInputFiles('#note37 [type=file]',file);
    await c('#note37 button');
    await p.waitForSelector('#trip37 details img');
    await run37('page3');
    await p.fill('#wallet37 [name=fee]', '2');
    await c('#wallet37 button');
    await p.fill('#bill37 [name=name]', 'Card');
    await p.fill('#bill37 [name=payer]', 'A');
    await p.selectOption('#bill37 [name=currency]', 'USD');
    await p.fill('#bill37 [name=rate]', '0.95');
    await p.fill('#bill37 [name=amount]', '123.45');
    await c('#bill37 button');
    assert((await p.innerText('#trip37')).includes('119,62'));
    await run37('page2');
    await run37('task90');
    await run37('offline');
    await p.check('#trip37 [name=doc0]');
    await run37('prepare');
    await p.waitForSelector('#trip37 [role=status]:not(:empty)');
    await close();
    await click('security38');
    await p.check('#policy38 [name=offline]');
    await c('#policy38 button');
    await c('#security38 summary');
    await p.fill('#folder38 [name=A]','test password 123');
    await p.fill('#folder38 [name=B]','test password 123');
    const [backup39]=await Promise.all([p.waitForEvent('download'),c('#folder38 button')]);
    for(const k of ['A','B']){
      await p.setInputFiles('#test38 [name='+k+']',await backup39.path());
      await p.fill('#test38 [name=key'+k+']','test password 123');
    }
    await c('#test38 button');
    await c('#merge38 button');
    await p.waitForSelector('#delta38 table');
    await c('#delta38 button');
    await p.waitForSelector('#dialog',{state:'hidden'});
    await close();
    await click('assistant30');
    await p.check('#memory39');
    await p.fill('#ask30 input','3 destinations pour 4 personnes avec 1500 €');
    await c('#ask30 button');
    await p.waitForSelector('#chat30 article:nth-of-type(2)');
    assert((await p.innerText('#chat30')).includes('4 × 3'));
    await c('#clear30');
    await p.uncheck('#memory39');
    await close();
    console.log('Route, photo, encrypted comparison, selective restore preview and AI OK');

    await p.context().setOffline(true);
    await p.setViewportSize({ width: 375, height: 812 });
    await p.reload();
    await p.waitForSelector('.month');
    await click('travel37');
    await run37('page4');
    assert(await p.isChecked('#trip37 [name=doc0]'));
    assert((await p.innerText('#trip37')).includes('Paris'));
    await close();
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
    await close();
    await p.locator('[data-text=guideSchool]').click();
    await p.locator('.public-guides a[href="#ascension"]').click();
    await p.waitForSelector('#ascension');
    assert.equal(p.url(), home + '/#ascension');
    assert.equal(await p.locator('.public-guides details[open]').count(), 2);
    for (const [action, ready] of [
      ['wallet33', '#goal33'],
      ['explorer32', '#wish32'],
      ['intelligence31', '#audit33 strong'],
    ]) {
      await click(action);
      await p.waitForSelector(ready);
      assert(
        await p.evaluate(() => {
          const d = document.querySelector('#dialog');
          return d.scrollWidth <= d.clientWidth + 1;
        }),
        action,
      );
      if (action === 'wallet33')
        assert.equal(await p.locator('#fund33 progress').getAttribute('value'), '125');
      if (action === 'explorer32') assert(await p.isChecked('[data-bag33="0"]'));
      if (action === 'intelligence31') assert(await p.isChecked('#learn33'));
      await close();
    }
    // The new panels must work on a phone after an offline reload.
    const run36 = (k) => c('[data-run36="' + k + '"]');
    const submit36 = (id) => c('#' + id + ' button[type=submit]');
    const snap36 = async (id) => {
      if (process.env.SCREENSHOTS)
        await p.screenshot({ path: process.env.SCREENSHOTS + '/' + id + '.png', animations: 'disabled' });
      assert(
        await p.evaluate(() => {
          const d = document.querySelector('#dialog');
          return d.scrollWidth <= d.clientWidth + 1;
        }),
        id,
      );
    };
    await p.keyboard.press('Control+k');
    await p.fill('[name=query36]', 'wallet');
    await p.keyboard.press('Enter');
    await p.waitForSelector('#goal33');
    await close();
    await click('space36');
    await p.check('[name=v0]');
    await p.check('[name=l0]');
    await run36('up1');
    await snap36('layout');
    await submit36('layout36');
    await p.waitForSelector('.tiles36 strong');
    await click('smart36');
    await run36('clone');
    await run36('new');
    await p.fill('#period36 [name=title]', 'Trial36');
    await submit36('period36');
    await p.waitForSelector('[data-run36^=remove]');
    await snap36('scenario');
    await run36('tab1');
    await p.selectOption('#range36 select', '36');
    await submit36('range36');
    await p.waitForSelector('#months36 article:nth-child(36)');
    await snap36('months');
    await run36('tab2');
    await run36('rule3');
    await p.fill('#ruleForm36 [name=max]', '12');
    await submit36('ruleForm36');
    await p.waitForSelector('#dialog', { state: 'hidden' });
    await click('smart36');
    await run36('tab3');
    await p.setInputFiles('#file36 input', {
      name: 'escale.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from('Titre;Début;Fin\nExemple36;2027-06-11;2027-06-12'),
    });
    await submit36('file36');
    await p.waitForSelector('#merge36');
    await snap36('import');
    await submit36('merge36');
    await p.waitForSelector('#dialog', { state: 'hidden' });
    await click('smart36');
    await run36('tab4');
    await submit36('letter36');
    await p.waitForSelector('#copy36 textarea');
    await close();
    await click('family36');
    await p.waitForSelector('#gridFamily table');
    await snap36('family');
    await run36('tab1');
    await p.fill('#profile36_0 [name=avatar]', '🌞');
    await submit36('profile36_0');
    await click('family36');
    await run36('tab2');
    await p.fill('#activity36 [name=title]', 'Sport36');
    await submit36('activity36');
    await click('family36');
    await run36('tab3');
    await p.fill('#send36 [name=pass]', 'local-test-36-xyz');
    await submit36('send36');
    await p.waitForSelector('[data-run36=download]');
    const [download36] = await Promise.all([p.waitForEvent('download'), run36('download')]);
    await p.setInputFiles('#receive36 [name=file]', await download36.path());
    await p.fill('#receive36 [name=pass]', 'local-test-36-xyz');
    await submit36('receive36');
    await p.waitForSelector('#diff36 table');
    assert(!(await p.locator('[data-run36=accept]').count()));
    await snap36('share');
    await close();
    await p.reload();
    await p.waitForSelector('.tiles36 strong');
    await click('family36');
    await p.waitForSelector('#gridFamily table');
    assert((await p.innerText('#gridFamily')).includes('Sport36'));
    await close();
    console.log('Offline widgets, scenarios, balances, imports, family and encrypted sharing OK');

    await click('family36');
    await run36('tab3');
    const secret = 'fixture 36 local transfer';
    await p.fill('#send36 [name=pass]', secret);
    await submit36('send36');
    await run36('mark');
    await click('family36');
    await run36('tab2');
    await p.fill('#activity36 [name=title]', 'Swim36');
    await submit36('activity36');
    await click('family36');
    await run36('tab3');
    await p.fill('#send36 [name=pass]', secret);
    await p.uncheck('#send36 [name=readonly]');
    await p.check('#send36 [name=delta]');
    await submit36('send36');
    await p.waitForSelector('#qr36 svg');
    const [delta] = await Promise.all([p.waitForEvent('download'), run36('download')]);
    const encrypted = fs.readFileSync(await delta.path());
    assert(!encrypted.toString().includes('Swim36'));
    const peer = await b.newPage({ locale: 'en-GB', viewport: { width: 375, height: 815 } });
    peer.setDefaultTimeout(12500);
    await peer.route('https://**/*', (r) => r.abort());
    await peer.goto(home + '/#family36=' + encrypted.toString('base64'));
    await peer.fill('#receive36 [name=pass]', secret);
    await peer.click('#receive36 button[type=submit]');
    await peer.waitForSelector('[data-run36=accept]');
    assert.equal(await peer.locator('#diff36 tbody tr').count(), 1);
    assert((await peer.innerText('#diff36')).includes('Swim36'));
    assert.equal(await peer.evaluate(() => location.hash), '');
    await peer.click('[data-run36=accept]');
    await peer.waitForSelector('#dialog', { state: 'hidden' });
    await peer.click('[data-action=family36]');
    await peer.click('[data-run36=tab3]');
    assert((await peer.textContent('#dialog details')).includes('Swim36'));
    await peer.goto(home + '/#downloads');
    await peer.reload();
    await peer.waitForFunction(() => {
      const el = document.querySelector('#downloads-title');
      return el && el.getBoundingClientRect().top < innerHeight;
    });
    assert.match(await peer.innerText('#downloads-title'), /v[0-9]+[.][0-9]+[.][0-9]+/);
    await peer.close();
    console.log('Encrypted QR delta, new browser profile and merge history OK');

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
