/* Plays the whole app in a real browser in both languages: every day of the course to the end, a missed answer, the games, the
 * tests, the report with its PDF, what a family sees, and phone and tablet sizes.
 * node tests/browser.cjs [chromium|webkit] [ar|en] [part of a test name] (sounds are listed, not played: window.SOUND_TEST) */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), { playwright, serve } = require('./serve.cjs'), engine = process.argv[2] || 'chromium', only = process.argv[3], part = process.argv[4], KEY = 'auditory-rehabilitation-children-v1', shots = process.env.SHOTS;
const DRIVER = () => { window.SOUND_TEST = 1; window.PLAN_WRONG = 0; setInterval(() => { // answers like a child: right, or wrong the first time while PLAN_WRONG > 0
    const s = window.SoundApp?.state(); if (!s || !['play', 'test'].includes(s.view)) return; const right = s.right;
    if (document.querySelector('.gate,.brake')) { right?.click(); return; }
    const memo = [...document.querySelectorAll('.memo.back')], on = document.querySelector('.memo.on:not(.back)'); if (memo.length) { (on && memo.find(m => m.dataset.w === on.dataset.w) || memo[0]).click(); return; }
    if (!right) return; const all = [...document.querySelectorAll('.friends .friend,.judge button,.len')], no = all.find(b => b !== right); if (window.PLAN_WRONG > 0 && no?.onclick) { window.PLAN_WRONG--; no.click(); } else right.click(); }, 12); };
serve().then(async ({ server, port }) => {
    const browser = await playwright[engine].launch(), T = Date.now(); let bad = false;
    const run = async (lang, name, fn, size = { width: 1024, height: 768 }) => {
        if (part && !name.includes(part)) return;
        const context = await browser.newContext({ viewport: size, reducedMotion: 'reduce', acceptDownloads: true }), page = await context.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('response', r => { if (r.status() > 399) errors.push(r.status() + ' ' + r.url()); }); page.setDefaultTimeout(20000);
        await page.addInitScript(DRIVER); await page.addInitScript(([key, lang]) => { if (localStorage.ready) return; localStorage.ready = 1; localStorage.setItem('speech-entry-v1', '{"mode":"therapist"}'); localStorage.setItem('auditory-rehabilitation-therapist', 'on'); localStorage.setItem('around-lang-v1', lang); localStorage.setItem(key, JSON.stringify({ schema: 1, active: 'k1', deletedChildren: {}, children: [{ id: 'k1', name: 'تالا', created: '2026-12-01', level: 'moderate', role: 'child', soundApps: { 'auditory-rehabilitation': { sessions: [] } } }] })); }, [KEY, lang]);
        await page.goto(`http://localhost:${port}/`); await page.waitForFunction(() => window.SoundApp);
        try { await fn(page, k => page.evaluate(k => JSON.parse(localStorage.getItem(k)), k), async n => { if (!shots) return; await page.waitForFunction(() => [...document.images].every(i => i.complete)).catch(() => {}); await page.screenshot({ path: `${shots}/${lang}-${n}.png` }); }); assert.deepEqual(errors, []); console.log('ok', lang, name); } catch (error) { bad = true; console.error('FAIL', lang, name, error.message.slice(0, 700), errors.slice(0, 4)); if (shots) await page.screenshot({ path: `${shots}/fail-${lang}-${name.split(' ')[0]}.png` }); } await context.close();
    };
    const box = d => d.children[0].soundApps['auditory-rehabilitation'], ended = page => page.waitForFunction(() => SoundApp.state().view === 'end', null, { timeout: 60000 });
    for (const lang of only ? [only] : ['ar', 'en']) {
        await Promise.all([0, 1, 2].map(k => run(lang, `every day, part ${k + 1}`, async (page, read) => {
            const days = (await page.evaluate(l => COURSES[l].days.map(d => d.id), lang)).filter((_, i) => i % 3 === k), heard = new Set();
            for (const id of days) { await page.evaluate(id => { window.SOUND_LOG = []; SoundApp.run(COURSES[AppLang.lang].days.find(d => d.id === id)); }, id); await ended(page).catch(() => { throw Error('stuck in ' + id); }); (await page.evaluate(() => SOUND_LOG)).forEach(x => heard.add(x)); }
            for (const x of heard) assert.ok(fs.existsSync(path.join(__dirname, '../assets/snd', (x.startsWith('env/') ? '' : lang + '/') + x + '.m4a')), 'no recording ' + x); const own = box(await read(KEY)); assert.equal(own.sessions.length, days.length); assert.ok(own.sessions.every(s => s.done && s.records.every(r => r.ok === 1 || r.g === 'memory'))); assert.equal(own.sessions.every(s => s.lang === 'en'), lang === 'en');
            await page.click('.end [data-go=home]'); assert.equal(await page.locator('.pips .got').count(), days.length);
        })));
        await run(lang, 'a missed answer comes back', async page => {
            for (const [day, want] of [['far-1', { who: 6, judge: 6 }], ['order-1', { order: 4 }], ['length-1', { halt: 4, length: 6 }], ['act-1', { act: 6 }]]) {
                await page.evaluate(id => { PLAN_WRONG = 3; SoundApp.run(COURSES[AppLang.lang].days.find(d => d.id === id)); }, day); await ended(page); const records = await page.evaluate(() => SoundApp.state().records); for (const [g, n] of Object.entries(want)) assert.equal(records.filter(r => r.g === g).length, n, g); assert.ok(records.some(r => r.ok === 0), day); assert.ok(records.every(r => r.ok == null || (r.ok === 1) === (r.g === 'judge' ? r.r === (r.x === r.t ? 1 : 0) : r.g === 'halt' ? r.r === 'ok' : r.t === r.r)), day + ' marks');
            }
        });
        await run(lang, 'games and own pair', async (page, read, shot) => {
            await page.click('.foot [data-go=games]'); await shot('games'); for (const g of ['door', 'halt', 'who', 'judge', 'memory', 'noise', 'order', 'act']) { await page.click(`[data-game=${g}]`); await ended(page); await page.click('.end [data-go=games]'); }
            await page.click('[data-go=home]'); await page.click('.foot [data-tools]'); await shot('tools'); await page.click('#open-pair'); await page.locator('[data-pick]').nth(4).click(); await page.locator('[data-pick]').nth(9).click(); await shot('pair'); await page.click('[data-own]'); await ended(page); const own = box(await read(KEY)); assert.equal(own.sessions.length, 9); assert.ok(own.sessions.every(s => !s.done && !s.day));
        });
        await run(lang, 'tests, report and PDF', async (page, read, shot) => {
            for (const [id, n] of [['hear', 10], ['length', 10], ['farm', 10], ['noise', 9], ['order', 6], ['act', 9], ['all', 30]]) { await page.click('.foot [data-tools]'); await page.click('#open-tests'); if (id === 'hear') await shot('tests'); await page.evaluate(() => { PLAN_WRONG = 3; }); await page.click(`[data-test=${id}]`); await page.waitForFunction(() => SoundApp.state().view === 'result', null, { timeout: 60000 }); assert.equal(await page.evaluate(() => SoundApp.state().records.length), n, id); await page.waitForTimeout(200); await shot('result-' + id); await page.click('[data-go=tools]'); await page.click('#tools-home'); }
            assert.ok(box(await read(KEY)).sessions.every(s => s.mode === 'test')); assert.equal(await page.locator('.stop .star').count(), 0); await page.evaluate(() => { location.hash = 'report'; }); await page.waitForSelector('#report .graph'); await page.waitForTimeout(300);
            const [file] = await Promise.all([page.waitForEvent('download'), page.click('[data-pdf]')]); assert.match(file.suggestedFilename(), /\.pdf$/); if (shots) await file.saveAs(`${shots}/${lang}-report.pdf`);
        });
        await run(lang, 'family', async page => {
            await page.evaluate(() => { SuiteChild.family = true; document.documentElement.classList.add('suite-family'); }); await page.waitForTimeout(150);
            assert.equal(await page.locator('.foot button').count(), 3); for (const v of ['report', 'tests', 'tools']) { await page.evaluate(v => { location.hash = v; }, v); await page.waitForTimeout(60); assert.equal(await page.evaluate(() => document.body.dataset.view), 'home', v); } assert.ok(!/%|013/.test(await page.locator('#app').innerText()));
        });
        for (const [w, h] of [[360, 640], [390, 844], [820, 1180], [844, 390], [1280, 800]]) await run(lang, `fits ${w}x${h}`, async (page, read, shot) => {
            const fits = async what => { const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(over <= 1, `${what} is ${over}px too wide`); }; await fits('home'); await shot(`home-${w}`);
            await page.evaluate(() => { AudioContext.prototype.decodeAudioData = function (b, ok) { ok(this.createBuffer(1, 44100, 44100)); }; }); // Chromium here has no m4a
            for (const v of ['games', 'library', 'tools', 'tests', 'report', 'pair']) { await page.evaluate(v => { location.hash = v; }, v); await page.waitForTimeout(80); await fits(v); } await page.evaluate(() => { location.hash = 'home'; });
            for (const [g, day] of [['who', 'farm-1'], ['judge', 'far-1'], ['memory', 'farm-1'], ['door', 'hear-1'], ['halt', 'hear-1'], ['length', 'length-1'], ['noise', 'noise-1'], ['order', 'order-1'], ['act', 'act-2']]) { await page.evaluate(([g, day]) => { SOUND_TEST = 0; Sound.play = () => new Promise(r => setTimeout(r, 250)); SoundApp.run(COURSES[AppLang.lang].days.find(d => d.id === day), [g], 'practice'); }, [g, day]); await page.waitForTimeout(500); await fits(g); const low = await page.evaluate(() => document.querySelector('.work').getBoundingClientRect().bottom - innerHeight); assert.ok(low <= 2, `${g} is ${Math.round(low)}px below the screen`); await shot(`${g}-${w}`); }
        }, { width: w, height: h });
    }
    await browser.close(); server.close(); console.log(engine, Math.round((Date.now() - T) / 1000) + ' s'); process.exit(bad ? 1 : 0);
});
