/* «أصوات من حولي» / Sounds Around Me: the child learns to hear, know and use the sounds of home, street and animals.
 * Ten stations; a day is two or three sounds and a few short games. The child always answers by ear: nothing on the screen gives
 * the answer away, and all sounds are equally loud. What was missed comes back once at the end of the same game, without a mark.
 * Course: course.js. Children, plan and road: store.js, intervention-goals.js, road.js. Report: report.js. */
(() => {
    'use strict';
    const L = window.L, EN = window.AppLang.lang === 'en', C = window.COURSES[window.AppLang.lang], A = C.sounds, ACT = C.act, P = window.SoundProgress, G = window.InterventionGoals, Road = window.SoundRoad, S = window.Sound, I = window.ICON, STAR = window.STAR;
    const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], app = $('#app'), tools = $('#tools'), ask = $('#ask'), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const family = () => !!window.SuiteChild?.family, therapist = () => !family() && !!window.InterventionPlan?.isActive(), gender = () => window.SuiteChild?.active?.()?.gender || '', girl = () => gender() === 'female', WELL = () => L(girl() ? 'أحسنتِ!' : 'أحسنت!', 'Well done!');
    const NAME = Object.fromEntries(C.stations.map(s => [s[0], s[1]])), img = p => `assets/img/${p}.webp`, face = (p, c = '') => `<span class="face ${c}"><img src="${img(p)}" alt=""></span>`, dayOf = id => Road.day(id), nameOf = k => A[k]?.[0] || k;
    const title = d => d.s.map(nameOf).join(L('، ', ', ')), facesOf = d => d.s.map(k => A[k][1]), faces = d => d.s.map((k, i) => face(A[k][1], 'ABC'[i])).join('');

    // ---- The real sounds: Web Audio, so a sound can be long, short, or inside a noise. The first tap opens it (iPhone) ----
    const E = (() => {
        let x = null, bed = null; const B = {}, live = new Set(), ctx = () => x ||= new (window.AudioContext || window.webkitAudioContext)(), wake = () => { if (!window.SOUND_TEST && ctx().state !== 'running') ctx().resume().catch(() => {}); };
        try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older iPhones: the silent switch also silences these sounds */ }
        document.addEventListener('click', wake, true); document.addEventListener('visibilitychange', () => document.hidden ? stop() : x && wake());
        const load = id => window.SOUND_TEST ? Promise.resolve() : B[id] ||= fetch(`assets/snd/env/${id}.m4a`).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(b => new Promise((ok, no) => ctx().decodeAudioData(b, ok, no)?.catch?.(() => {}))).catch(e => { delete B[id]; throw e; });
        function stop() { [...live].forEach(h => h.stop()); bed = null; }
        async function play(id, { ms = 3400, gain = 1, loop = false, hold = false } = {}) {
            if (window.SOUND_TEST) { (window.SOUND_LOG ||= []).push('env/' + id); if (hold) return; return new Promise(ok => { const h = { stop() { if (live.delete(h)) { clearTimeout(h.t); ok(); } } }; live.add(h); h.t = setTimeout(h.stop, ms / quick()); }); }
            const b = await load(id), s = ctx().createBufferSource(), g = ctx().createGain(), len = loop ? ms : Math.min(ms, b.duration * 1000), now = ctx().currentTime; s.buffer = b; s.loop = loop; g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(gain, now + .015);
            if (!hold) { g.gain.setValueAtTime(gain, now + Math.max(.02, len / 1000 - .08)); g.gain.linearRampToValueAtTime(0, now + len / 1000); } s.connect(g).connect(ctx().destination); s.start();
            return new Promise(ok => { const h = { stop() { if (!live.delete(h)) return; clearTimeout(h.t); g.gain.cancelScheduledValues(ctx().currentTime); g.gain.setTargetAtTime(0, ctx().currentTime, .02); try { s.stop(ctx().currentTime + .12); } catch { /* ended */ } ok(); } }; live.add(h); if (hold) bed = { h, g, v: gain }; else h.t = setTimeout(h.stop, len); });
        }
        /** The noise behind the sounds: it goes on until stop(), and goes down while the voice speaks. */
        const duck = on => bed && live.has(bed.h) && bed.g.gain.setTargetAtTime(on ? bed.v * .22 : bed.v, ctx().currentTime, .08);
        return { load, play, stop, duck, hold: (id, gain) => { play(id, { gain, loop: true, hold: true }); } };
    })();

    // ---- Flow: a new screen or a new tap stops what was playing (every step checks that it is still its turn) ----
    let turn = 0; const STOP = Symbol('stop'), quick = () => window.SOUND_TEST ? 40 : 1, src = id => 'assets/snd/' + (EN ? 'en/' : 'ar/') + id + '.m4a', live = r => { if (r !== turn) throw STOP; };
    const wait = (r, ms) => new Promise((ok, no) => setTimeout(() => r === turn ? ok() : no(STOP), ms / quick())), say = async (r, ...list) => { if (window.SOUND_TEST) (window.SOUND_LOG ||= []).push(...list); else await S.play(...list.filter(Boolean).map(src)); live(r); };
    const spoken = async (r, el, id) => { el?.classList.add('on'); E.duck(true); try { await say(r, id); if (window.SOUND_TEST) await wait(r, 600); } finally { el?.classList.remove('on'); E.duck(false); } }, line = (r, id) => spoken(r, null, 'line-' + id), name = (r, k, el) => spoken(r, el, 'name-' + k), quiet = p => p.catch(e => { if (e !== STOP) throw e; });
    const hear = async (r, el, id, o) => { el?.classList.add('on'); try { await E.play(id, o); live(r); } finally { el?.classList.remove('on'); } }, hush = () => { S.hush(); E.stop(); };
    const tapOf = (r, map) => new Promise(ok => { for (const [el, v] of map) el.onclick = () => { if (r !== turn) return; for (const [e] of map) e.onclick = null; ok(v); }; });
    const rnd = n => Math.floor(Math.random() * n), shuffle = a => { a = [...a]; for (let i = a.length; i-- > 1;) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }, pick = a => a[rnd(a.length)];
    let last = ''; const praise = () => { const list = (EN ? [1, 2, 3, 4, 5, 6, 7].map(i => 'praise-' + i) : ['praise-1', 'praise-4', 'praise-5', 'praise-7', 'praise-8', ...(gender() ? ['praise-2', 'praise-6', 'praise-10'].map(x => `${x}-${girl() ? 'girl' : 'boy'}`) : [])]).filter(x => x !== last); return last = pick(list); };

    // ---- Pages ----
    let view = 'home', R = null;
    const bar = (t, back = 'home', end = '') => `<header class="bar"><button class="round" data-go="${back}" aria-label="${back === 'home' ? L('الرئيسية', 'Home') : L('رجوع', 'Back')}">${I(back === 'home' ? 'home' : 'next')}</button><h1>${t}</h1>${end || '<span class="gap"></span>'}</header>`;
    function go(next, more) {
        if (['tools', 'report', 'tests', 'test', 'result', 'pair'].includes(next) && !therapist()) next = 'home';
        turn++; hush(); if (ask.open) ask.close(); view = next; document.body.dataset.view = next; if (location.hash.slice(1) !== next) history.replaceState(null, '', '#' + next);
        tools.hidden = next !== 'tools'; app.hidden = next === 'tools'; if (next === 'tools') { app.replaceChildren(); paintTools(); } else (PAGES[next] || PAGES.home)(more); scrollTo(0, 0);
    }
    const PAGES = {
        home() {
            const list = Road.stations(), now = list.find(s => s.now), d = dayOf(now.next), on = therapist(), kin = family(), kid = P.active(); R = null;
            const tab = (attr, icon, name, more = '') => `<button ${attr} ${more}>${I(icon)}<span>${name}</span></button>`;
            app.innerHTML = `<div class="page home"><header class="bar"><div class="brand"><img src="assets/icons/logo.webp" alt="" width="48" height="48">${L('أصوات من حولي', 'Sounds Around Me')}</div><p class="contact"><span>${L('اختصاصي الكلام واللغة أحمد\u00a0غانم', 'SLP. Ahmad Ghanem')}</span><a href="https://wa.me/963988451245" target="_blank" rel="noopener" aria-label="WhatsApp +963 988 451 245">${I('chat')}</a><a href="https://ahmadghanem-slp.pages.dev" target="_blank" rel="noopener" aria-label="ahmadghanem-slp.pages.dev">${I('globe')}</a></p>${window.AppLang.offered ? '<span id="lang"></span>' : ''}${kin ? '' : `<button class="round" data-family-hide data-lock aria-pressed="${on}" aria-label="${L('المعالج', 'Therapist')}">${I(on ? 'open' : 'lock')}</button>`}</header>
                <main><button class="today" data-today><span class="two">${faces(d)}</span><span class="txt">${kid ? `<small><bdi>${esc(kid.name)}</bdi></small>` : ''}<strong>${now.today ? L('تدرّبنا اليوم', 'Done for today') : L('تدريب اليوم', 'Today')}</strong><span>${title(d)}</span></span><span class="start">${I('play')}</span></button><div id="note-home"></div>
                <div class="road ten"><svg aria-hidden="true"></svg>${list.map((s, i) => `<button class="stop${s.star ? ' done' : s.now ? ' now' : ''}${s.open || on || !kid ? '' : ' later'}" data-station="${s.id}" ${kin && !s.open ? 'disabled' : ''} aria-label="${i + 1}: ${s.name}${s.star ? L(' · نجمة', ' · star') : s.now ? L(' · تدريب اليوم', ' · today') : ''}"><span class="face"><img src="${img(C.stations[i][3])}" alt=""><span class="num">${i + 1}</span>${s.star ? `<span class="star">${STAR}</span>` : ''}</span><b>${s.name}</b><span class="pips" aria-hidden="true">${s.days.map(x => `<i class="${x.passed ? 'got' : ''}"></i>`).join('')}</span></button>`).join('')}</div></main>
                <nav class="foot" aria-label="${L('أقسام التطبيق', 'Parts of the app')}">${tab('aria-current="page"', 'home', L('الرئيسية', 'Home'))}${tab('data-today', 'today', L('تدريب اليوم', 'Today'), now.today ? 'class="ok"' : '')}${tab('data-go="games"', 'games', L('ألعاب', 'Games'))}${on ? tab('data-family-hide data-accounts', 'child', L('الطفل', 'Child')) : ''}${kin ? '' : tab('data-family-hide data-tools', on ? 'open' : 'lock', L('المعالج', 'Therapist'), `aria-pressed="${on}"`)}</nav></div>`;
            $('#lang')?.replaceWith(window.AppLang.button()); lay(); window.HomeMessage?.mount($('#note-home'));
        },
        games() {
            const tile = (g, name, ...pics) => `<button class="tile" data-game="${g}"><span class="art">${pics.map(p => `<img src="${img(p)}" alt="">`).join('')}${g === 'memory' ? I('sound') : ''}</span><b>${name}</b></button>`, two = facesOf(near('who')).slice(0, 2);
            app.innerHTML = `<div class="page">${bar(L('ألعاب', 'Games'))}<main class="wide"><div class="tiles">${tile('door', TITLE.door, C.pics.door)}${tile('halt', TITLE.halt, C.pics.train)}${tile('who', TITLE.who, ...two)}${tile('judge', L('الدبدوب يحزر', 'Teddy is guessing'), C.pics.teddy)}${tile('memory', L('ذاكرة السمع', 'Sound memory'), C.pics.memory)}${tile('noise', TITLE.noise, C.pics.street)}${tile('order', TITLE.order, A.rooster[1], A.horn[1])}${tile('act', TITLE.act, ACT.rain[1])}<button class="tile" data-go="library"><span class="art">${I('sound')}</span><b>${L('كل الأصوات', 'All the sounds')}</b></button></div></main></div>`;
        },
        library() {
            const part = (place, name) => `<section class="card"><h2>${name}</h2><div class="letters lib">${Object.keys(A).filter(k => A[k][2] === place).map(k => `<button data-hear="${k}"><img src="${img(A[k][1])}" alt=""><small>${nameOf(k)}</small></button>`).join('')}</div></section>`;
            app.innerHTML = `<div class="page">${bar(L('كل الأصوات', 'All the sounds'), 'games')}<main class="wide">${part('farm', L('الحيوانات', 'Animals'))}${part('home', L('البيت', 'Home'))}${part('people', L('الناس', 'People'))}${part('street', L('الشارع', 'Street'))}</main></div>`;
        },
        pair() { // the therapist chooses any two or three sounds
            let got = []; app.innerHTML = `<div class="page">${bar(L('أختار الأصوات', 'Choose the sounds'), 'tools')}<main class="wide"><p class="lead">${L('اختر صوتين أو ثلاثة ثم ابدأ', 'Pick two or three sounds, then start')}</p><div class="letters lib">${Object.keys(A).map(k => `<button data-pick="${k}" aria-pressed="false"><img src="${img(A[k][1])}" alt=""><small>${nameOf(k)}</small></button>`).join('')}</div></main><div class="dock"><button class="main" data-own disabled>${L('ابدأ', 'Start')}</button></div></div>`;
            $$('[data-pick]').forEach(b => { b.onclick = () => { const k = b.dataset.pick; got = got.includes(k) ? got.filter(x => x !== k) : [...got, k].slice(-3); $$('[data-pick]').forEach(q => { const i = got.indexOf(q.dataset.pick); q.setAttribute('aria-pressed', i >= 0); q.className = 'ABC'[i] || ''; }); E.stop(); E.play(k).catch(() => {}); $('[data-own]').disabled = got.length < 2; }; });
            $('[data-own]').onclick = () => run({ id: '', station: 'own', s: got }, null, 'practice');
        },
        play() { go('home'); },
        tests() { app.innerHTML = `<div class="page">${bar(L('اختبار', 'Test'), 'tools')}<main class="wide"><p class="lead">${L('أي محطة نختبر؟ لا مساعدة ولا تصحيح أثناء الاختبار.', 'Which stop do we test? No help and no correction during the test.')}</p><div class="cats">${C.stations.map(([id, name, , p], i) => `<button class="cat" data-test="${id}">${face(p)}<b>${i + 1}. ${name}</b></button>`).join('')}</div></main><div class="dock"><button class="quiet" data-test="all">${L('كل المحطات', 'All the stops')}</button></div></div>`; },
        test() { go('tests'); },
        result() { if (!R?.test || !R.session.records.length) { go('tests'); return; } S.win(); app.innerHTML = `<div class="page">${bar(L('نتيجة الاختبار', 'Test result'), 'tools')}<main class="wide" id="result"></main><div class="dock"><button class="quiet" data-go="report">${L('التقرير', 'Report')}</button></div></div>`; window.SoundReport.result($('#result'), R.session, info); },
        report() { app.innerHTML = `<div class="page">${bar(L('تقرير الطفل', 'Child report'), 'tools', `<button class="round" data-pdf aria-label="${L('تنزيل التقرير PDF', 'Download the report as PDF')}">${I('pdf')}</button>`)}<main class="wide" id="report"></main></div>`; window.SoundReport.render($('#report'), info); }
    };
    const info = { sound: nameOf, girl, name: id => NAME[id] || (id === 'own' ? L('أصوات من اختيار المعالج', 'Chosen sounds') : L('ألعاب قديمة', 'Earlier games')), day: id => dayOf(id) ? title(dayOf(id)) : '' };
    function lay() { // the road: rows of 4 (tablet) or 2 (phone), turning at the ends, starting where the reading starts
        const box = $('.road'); if (!box) return; const w = box.clientWidth, h = box.clientHeight, per = w > 640 ? 4 : 2, rows = Math.ceil(C.stations.length / per), stops = $$('.stop', box), X = x => EN ? w - x : x;
        const p = stops.map((_, i) => { const row = Math.floor(i / per), k = i % per, c = row % 2 ? per - 1 - k : k; return [X(w * (1 - (c + .5) / per)), h * (row + .46) / rows - 6 + (k % 2 ? 14 : -8)]; }); stops.forEach((b, i) => { b.style.left = p[i][0] + 'px'; b.style.top = p[i][1] + 'px'; });
        let d = `M${p[0]}`; for (let i = 1; i < p.length; i++) { const [x, y] = p[i], [a, b] = p[i - 1]; if (Math.floor(i / per) === Math.floor((i - 1) / per)) d += `C${(a + x) / 2} ${b} ${(a + x) / 2} ${y} ${x} ${y}`; else { const q = (x < w / 2 ? -1 : 1) * Math.min(130, w * .24); d += `C${x + q} ${b} ${x + q} ${y} ${x} ${y}`; } }
        const sv = $('svg', box); sv.setAttribute('viewBox', `0 0 ${w} ${h}`); sv.innerHTML = `<path d="${d}" fill="none" stroke="#dbe8f1" stroke-width="26" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="2 18" stroke-linecap="round"/>`;
    }

    const N = () => P.plan().items, GAMES_OF = Object.fromEntries(C.stations.map(s => [s[0], s[4]])), gamesOf = d => GAMES_OF[d.station] || ['meet', 'who', 'judge'];
    /** The day of the road, or the nearest one that has this game. */
    function near(game) { const now = dayOf(Road.now().next), i = C.days.indexOf(now), ok = d => gamesOf(d).includes(game); return ok(now) ? now : [...C.days].sort((a, b) => Math.abs(C.days.indexOf(a) - i) - Math.abs(C.days.indexOf(b) - i)).find(ok); }

    // ---- A round of games, one after the other. Every first answer is saved at once ----
    const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, keep = () => { if (R?.session.records.length && P.active()) P.saveSession(R.session); };
    const session = (mode, d) => ({ id: uid(), date: new Date().toISOString(), mode, level: P.level(), by: family() ? 'parents' : 'therapist', ...(EN ? { lang: 'en' } : {}), ...(d?.id ? { day: d.id } : {}), records: [] });
    const note = (d, g, t, r, ok, n = 2, more) => { R.session.records.push({ s: d.station, ...(d.id ? { d: d.id } : {}), g, t, r, ok: ok ? 1 : 0, n, ...more }); keep(); };
    const play = (n, inner, t = '') => { app.innerHTML = `<div class="page play"><header class="bar"><button class="round" data-go="home" aria-label="${L('الرئيسية', 'Home')}">${I('home')}</button><div class="dots" role="img" aria-label="${n} ${L('أسئلة', 'questions')}">${'<i></i>'.repeat(n)}</div>${R?.test ? '<span class="gap"></span>' : `<button class="round" data-skip aria-label="${L('اللعبة التالية', 'Next game')}">${I('skip')}</button>`}</header><h1 class="sr">${t}</h1><main><div class="work">${inner}</div></main></div>`; };
    const dot = (i, ok) => { const d = $$('.dots i'); d.forEach((x, k) => x.classList.toggle('on', k === i)); if (ok && d[i]) { d[i].className = 'got'; d[i].innerHTML = STAR; } };
    const AB = i => 'ABC'[i] || 'A', box = (k, p, t, i, more = '') => `<button class="friend ${AB(i)} ${more}" data-k="${k}" aria-label="${t}"><span class="waves"></span><img src="${img(p)}" alt="" draggable="false"></button>`, card = (k, i, more) => box(k, A[k][1], nameOf(k), i, more), EAR = () => `<button class="ear" aria-label="${L('اسمع مرة ثانية', 'Listen again')}"><span class="waves"></span>${I('sound')}</button>`, row = (list, draw = card) => `<div class="friends ${list.length > 2 ? 'three' : ''}">${list.map((k, i) => draw(k, i)).join('')}</div>`, actCard = (k, i) => box(k, ACT[k][1], ACT[k][0], i);
    const needs = list => [...new Set(list.flatMap(d => [...d.s, ...(d.bed ? ['bed_' + d.bed] : []), ...(gamesOf(d).includes('halt') ? ['train'] : [])]))];
    /** All sounds of the round are fetched before it starts. Without internet on the first visit: a clear message, and try again. */
    async function ready(days, retry) { const mine = R; try { await Promise.all(needs(days).map(E.load)); return R === mine; } catch { if (R !== mine) return false; app.innerHTML = `<div class="page">${bar('')}<main class="end"><div class="sorry"><h1>${L('لم تصل الأصوات', 'The sounds did not load')}</h1><p>${L('تحقق من الإنترنت ثم أعد المحاولة.', 'Check the internet and try again.')}</p><button class="main" id="retry">${L('إعادة المحاولة', 'Try again')}</button></div></main></div>`; $('#retry').onclick = retry; return false; } }
    async function run(d, only, mode = 'road') {
        if (!d) return; const list = only || gamesOf(d), before = Road.stations().find(s => s.id === d.station)?.star; R = { d, only, mode, session: session(mode, only ? null : d), stars: 0, before };
        turn++; hush(); view = 'play'; document.body.dataset.view = 'play'; tools.hidden = true; app.hidden = false; if (ask.open) ask.close(); history.replaceState(null, '', '#play'); const mine = R; let whole = true; play(0, ''); if (!await ready([d], () => run(d, only, mode)) || view !== 'play') return;
        for (let i = 0; i < list.length; i++) {
            const r = ++turn; let skipped = false, how; R.game = list[i]; R.skip = () => { skipped = true; whole = false; turn++; hush(); };
            const game = (async () => { if (!i && !only) { play(0, `<div class="two big">${faces(d)}</div>`); await line(r, 'hello'); } await GAMES[list[i]](d, r); })().then(() => 'done', e => { if (e !== STOP) throw e; return 'stop'; });
            do how = await Promise.race([game, new Promise(ok => setTimeout(ok, window.SOUND_TEST ? 10 : 80, ''))]); while (!how && !skipped && r === turn);
            if (R !== mine || view !== 'play' || !skipped && how !== 'done') return; E.stop(); if (!skipped) R.stars++;
        }
        if (whole && !only && d.id) { R.session.done = true; keep(); window.PlanAuto?.run(); } end(d);
    }
    async function round(r, trials, one) { // one(trial, i, again): true when right the first time
        const missed = []; for (let i = 0; i < trials.length; i++) { dot(i); const ok = await one(trials[i], i, false); live(r); if (ok) dot(i, 1); else missed.push(trials[i]); await wait(r, 420); }
        if (!missed.length) return; await line(r, 'repeat'); $('.dots').innerHTML = missed.map(() => '<i></i>').join(''); for (let i = 0; i < missed.length; i++) { dot(i); await one(missed[i], i, true); live(r); dot(i, 1); await wait(r, 340); }
    }
    /** One sound, two or three pictures. A miss: the picked one plays its own sound, then the question again; a second miss shows the answer. Gives back the first answer. */
    async function choose(r, cards, keys, right, ask, tell, own = (c, k) => hear(r, c, k, { ms: 2200 })) {
        const ear = $('.ear'), i = keys.indexOf(right); let first = null; R.right = cards[i]; await ask();
        for (let k = 0; ; k++) {
            const got = await tapOf(r, [...cards.map((c, j) => [c, j]), [ear, 'ear']]); live(r); if (got === 'ear') { k--; await ask(); continue; } first ??= got; const c = cards[got];
            if (got === i) { c.classList.add('yes'); S.good(); await wait(r, 260); await tell(right, c); if (first === i) await say(r, praise()); await wait(r, 200); c.classList.remove('yes'); return keys[first]; }
            c.classList.add('no'); S.soft(); await own(c, keys[got]); c.classList.remove('no'); await wait(r, 250);
            if (k) { c.classList.add('off'); cards[i].classList.add('yes'); await ask(); await tell(right, cards[i]); await wait(r, 400); c.classList.remove('off'); cards[i].classList.remove('yes'); return keys[first]; } await ask();
        }
    }
    const spread = (n, k) => { const l = shuffle(Array.from({ length: n }, (_, i) => i % k)); for (let i = 2; i < n; i++) if (l[i] === l[i - 1] && l[i] === l[i - 2]) return spread(n, k); return l; };
    const TITLE = { meet: L('نتعرّف على الأصوات', 'Meet the sounds'), door: L('من وراء الباب؟', 'Who is behind the door?'), halt: L('أوقفوا القطار', 'Stop the train'), length: L('طويل أم قصير؟', 'Long or short?'), who: L('ما هذا الصوت؟', 'What is that sound?'), judge: L('هل الدبدوب على حق؟', 'Is teddy right?'), memory: L('أين صورة الصوت؟', 'Which picture goes with the sound?'), noise: L('وسط الضجة', 'In the noise'), order: L('صوت بعد صوت', 'One after another'), act: L('ماذا نفعل؟', 'What do we do?') };
    const GATE = () => `<button class="gate" aria-label="${L('الباب', 'The door')}"><span class="leaf"><img src="${img(C.pics.door)}" alt="" draggable="false"></span><span class="in"><img alt="" draggable="false"></span></button>`, LENS = () => `<div class="lens"><button class="len L" aria-label="${L('طويل', 'Long')}"><span><i></i></span></button><button class="len" aria-label="${L('قصير', 'Short')}"><span><i></i></span></button></div>${EAR()}`, LONG = [3800, 700], BED = () => 10 ** (-P.plan().snr / 20) * .8, orderLen = () => P.level() === 'advanced' ? 3 : 2, slotsOf = n => `<div class="slots">${'<i></i>'.repeat(n)}</div>`;
    const showSeq = async (r, seq, slots, ear) => { for (const [i, k] of seq.entries()) { slots[i].className = 'on'; await hear(r, ear, k, { ms: 1900 }); slots[i].className = ''; await wait(r, 420); } }, clear = slots => slots.forEach(s => { s.className = ''; s.innerHTML = ''; }), fill = (slot, k) => { slot.className = 'got'; slot.innerHTML = `<img src="${img(A[k][1])}" alt="">`; };
    const GAMES = {
        async door(d, r) { // something is behind the door: knock at the sound, wait in the quiet
            const n = N(), silent = new Set(shuffle([...Array(n).keys()].slice(1)).slice(0, Math.floor(n / 3))), trials = Array.from({ length: n }, (_, i) => silent.has(i) ? '' : d.s[i % d.s.length]); play(n, GATE(), TITLE.door); const gate = $('.gate');
            const show = async k => { $('.in img', gate).src = img(A[k][1]); gate.classList.add('open'); S.good(); await wait(r, 450); await name(r, k); await wait(r, 500); gate.classList.remove('open'); await wait(r, 450); }, tapped = async ms => { let hit = false; gate.onclick = () => { hit = true; }; for (let q = 0; q < ms && !hit; q += 100) await wait(r, 100); gate.onclick = null; return hit; };
            await line(r, 'door'); await round(r, trials, async (k, i, again) => {
                R.right = null; if (await tapped(900 + Math.random() * 1500)) { S.soft(); await line(r, 'quiet'); await tapped(600); } // tapped before anything was heard: not an answer
                if (!k) { const hit = await tapped(3200); if (!again) note(d, 'door', '', hit ? 1 : 0, !hit); if (hit) { S.soft(); await line(r, 'quiet'); } return !hit; }
                R.right = gate; E.play(k, { ms: 3600 }); let hit = await tapped(4200); E.stop(); if (!again) note(d, 'door', k, hit ? 1 : 0, hit); if (hit) { await show(k); return true; }
                gate.classList.add('call'); E.play(k, { ms: 3600 }); await tapped(4200); E.stop(); gate.classList.remove('call'); await show(k); return false;
            }); await say(r, praise());
        },
        async halt(d, r) { // the train keeps rolling on the screen; only the sound tells when to stop
            const n = Math.max(3, N() - 2), trials = shuffle([1900, 3200, 4700, 2600, 3900, 5300]).slice(0, n); play(n, `<div class="rail go"><img src="${img(C.pics.train)}" alt=""><i></i></div><button class="brake" aria-label="${L('قف', 'Stop')}">${I('stop')}</button>`, TITLE.halt); const rail = $('.rail'), b = $('.brake'); await line(r, 'halt');
            await round(r, trials, async (ms, i, again) => {
                let sounding = true, hit = ''; rail.classList.add('go'); R.right = null; b.onclick = () => { hit ||= sounding ? 'early' : 'ok'; }; E.play('train', { ms, loop: true }).then(() => { sounding = false; R.right = b; }); while (sounding && !hit) await wait(r, 60);
                if (hit !== 'early') for (let q = 0; q < 3200 && !hit; q += 80) await wait(r, 80); b.onclick = null; R.right = null; if (!again) note(d, 'halt', 'train', hit || 'late', hit === 'ok');
                if (hit === 'early') { E.stop(); S.soft(); await line(r, 'still'); return false; } rail.classList.remove('go'); if (hit) { S.good(); await say(r, praise()); await wait(r, 400); return true; } b.classList.add('call'); await wait(r, 1200); b.classList.remove('call'); return false;
            });
        },
        async length(d, r) {
            const n = N(); play(n, LENS(), TITLE.length); const cards = $$('.len'), ear = $('.ear'), sample = async (i, k) => { const c = cards[i]; c.classList.add('fill'); await hear(r, c, k, { ms: LONG[i], loop: true }); await wait(r, 200); c.classList.remove('fill'); };
            await line(r, 'long'); await sample(0, d.s[0]); await wait(r, 400); await line(r, 'short'); await sample(1, d.s[0]); await wait(r, 300); await line(r, 'length');
            await round(r, spread(n, 2).map((x, i) => [x, d.s[i % d.s.length]]), async ([x, k], i, again) => {
                const ask = () => hear(r, ear, k, { ms: LONG[x], loop: true }); let first = null; R.right = cards[x]; await ask();
                for (let q = 0; ; q++) {
                    const got = await tapOf(r, [[cards[0], 0], [cards[1], 1], [ear, 'ear']]); live(r); if (got === 'ear') { q--; await ask(); continue; } if (first == null) { first = got; if (!again) note(d, 'length', x ? 'short' : 'long', got ? 'short' : 'long', got === x, 2, { k }); }
                    if (got !== x) { cards[got].classList.add('no'); S.soft(); await wait(r, 450); cards[got].classList.remove('no'); await sample(x, k); if (!q) { await ask(); continue; } } else S.good();
                    cards[x].classList.add('yes'); await wait(r, 250); await line(r, x ? 'short' : 'long'); if (first === x) await say(r, praise()); cards[x].classList.remove('yes'); return first === x;
                }
            });
        },
        async meet(d, r) { // first the sound, then its picture, then its name
            for (let i = 0; i < d.s.length; i++) { const k = d.s[i]; play(0, card(k, i, 'solo hide'), TITLE.meet); if (!i) await line(r, 'meet'); const c = $('.friend'); await hear(r, c, k, { ms: 3600 }); await wait(r, 300); c.classList.remove('hide'); await wait(r, 350); await name(r, k, c); await hear(r, c, k, { ms: 2600 }); await wait(r, 450); }
            play(0, row(d.s), TITLE.meet); await line(r, 'all'); const c = $$('.friend'); for (let i = 0; i < d.s.length; i++) { await hear(r, c[i], d.s[i], { ms: 2200 }); await wait(r, 350); } await wait(r, 400);
        },
        async who(d, r) { const ks = d.s; play(N(), row(ks) + EAR(), TITLE.who); const cards = $$('.friend'), ear = $('.ear'); await line(r, 'who'); await round(r, spread(N(), ks.length), async (t, i, again) => { const k = ks[t], got = await choose(r, cards, ks, k, () => hear(r, ear, k, { ms: 3000 }), (k, c) => name(r, k, c)); if (!again) note(d, 'who', k, got, got === k, ks.length); return got === k; }); },
        async judge(d, r) { // teddy hears the sound and says what it was, right or wrong
            const ks = d.s, n = N(), trials = spread(n, 2).map((ok, i) => { const k = ks[i % ks.length]; return [k, ok ? k : pick(ks.filter(x => x !== k))]; }); play(n, `<div class="talk"><div class="parrot"><img src="${img(C.pics.teddy)}" alt="${L('الدبدوب', 'Teddy')}"></div><button class="bubble ears" aria-label="${L('اسمع مرة ثانية', 'Listen again')}"><img alt=""></button></div><div class="judge"><button aria-label="${L('معه حق', 'He is right')}">${I('up')}</button><button aria-label="${L('ليس هذا الصوت', 'Not that sound')}">${I('again')}</button></div>`, TITLE.judge);
            const teddy = $('.parrot'), bubble = $('.bubble'), [yes, no] = $$('.judge button'); await line(r, 'judge');
            await round(r, trials, async ([k, said], i, again) => {
                const good = k === said, right = good ? yes : no, ask = async () => { bubble.classList.add('ears'); await hear(r, null, k, { ms: 2800 }); $('img', bubble).src = img(A[said][1]); bubble.classList.remove('ears'); await name(r, said, teddy); }; let clean; R.right = right; await ask();
                for (;;) { const got = await tapOf(r, [[yes, true], [no, false], [bubble, 'ear']]); live(r); if (got === 'ear') { await ask(); continue; } clean = got === good; if (!again) note(d, 'judge', k, got ? 1 : 0, clean, 2, { x: said }); break; }
                if (clean) { S.good(); await wait(r, 200); } else { S.soft(); await line(r, 'no'); right.classList.add('call'); await ask(); right.classList.remove('call'); }
                bubble.classList.add('yes'); $('img', bubble).src = img(A[k][1]); if (good) await line(r, 'yes'); else { await hear(r, null, k, { ms: 1800 }); await name(r, k, teddy); } if (clean) await say(r, praise()); bubble.classList.remove('yes'); return clean;
            });
        },
        async noise(d, r) { // each sound alone first, then inside the noise; the level sets how loud the noise is
            const ks = d.s; play(N(), row(ks) + EAR(), TITLE.noise); const cards = $$('.friend'), ear = $('.ear'); for (let i = 0; i < ks.length; i++) { await hear(r, cards[i], ks[i], { ms: 1900 }); await wait(r, 250); } E.hold('bed_' + (d.bed || 'people'), BED()); await wait(r, 900); await line(r, 'noise');
            await round(r, spread(N(), ks.length), async (t, i, again) => { const k = ks[t], got = await choose(r, cards, ks, k, () => hear(r, ear, k, { ms: 3000, gain: .8 }), (k, c) => name(r, k, c)); if (!again) note(d, 'noise', k, got, got === k, ks.length, { db: P.plan().snr }); return got === k; }); E.stop();
        },
        async order(d, r) {
            const ks = d.s, len = orderLen(), n = Math.max(4, N() - 2); play(n, slotsOf(len) + row(ks) + EAR(), TITLE.order); const cards = $$('.friend'), ear = $('.ear'), slots = $$('.slots i'); await line(r, 'order');
            await round(r, Array.from({ length: n }, () => shuffle(ks).slice(0, len)), async (seq, x, again) => {
                const ask = () => showSeq(r, seq, slots, ear); let miss = 0; clear(slots); R.right = null; await ask(); await line(r, 'turn');
                for (let i = 0; i < len;) {
                    R.right = cards[ks.indexOf(seq[i])]; slots[i].classList.add('on'); const got = await tapOf(r, [...cards.map((c, j) => [c, ks[j]]), [ear, 'ear']]); live(r); if (got === 'ear') { clear(slots); i = 0; await ask(); continue; }
                    if (got === seq[i]) { fill(slots[i], got); S.step(i); await hear(r, cards[ks.indexOf(got)], got, { ms: 900 }); i++; continue; }
                    if (!miss++ && !again) note(d, 'order', seq.join('>'), [...seq.slice(0, i), got].join('>'), false, 6); const c = cards[ks.indexOf(got)]; c.classList.add('no'); S.soft(); await wait(r, 450); c.classList.remove('no'); clear(slots); i = 0; if (miss < 2) { await ask(); continue; }
                    for (const [j, k] of seq.entries()) { const q = cards[ks.indexOf(k)]; fill(slots[j], k); q.classList.add('yes'); await hear(r, q, k, { ms: 1900 }); q.classList.remove('yes'); await wait(r, 300); } await wait(r, 500); return false;
                }
                if (!miss && !again) note(d, 'order', seq.join('>'), seq.join('>'), true, 6); S.good(); if (!miss) await say(r, praise()); await wait(r, 500); return !miss;
            });
        },
        async act(d, r) { const ks = d.s; play(N(), row(ks, actCard) + EAR(), TITLE.act); const cards = $$('.friend'), ear = $('.ear'); await line(r, 'act'); await round(r, spread(N(), ks.length), async (t, i, again) => { const k = ks[t], got = await choose(r, cards, ks, k, () => hear(r, ear, k, { ms: 2800 }), (k, c) => spoken(r, c, 'act-' + k), () => wait(r, 500)); if (!again) note(d, 'act', k, got, got === k, ks.length); return got === k; }); },
        async memory(d, r) { // a sound and its picture; every pair is shown first, then the cards turn
            const at = C.days.indexOf(d), more = shuffle([...new Set(C.days.slice(0, Math.max(at, 0)).flatMap(x => x.s))].filter(k => !d.s.includes(k))), set = [...d.s, ...more].slice(0, P.plan().pairs), cards = shuffle(set.flatMap(w => [[w, 0], [w, 1]])), n = cards.length > 6 ? 4 : cards.length > 4 ? 3 : 2; await Promise.all(set.map(E.load)); live(r);
            play(set.length, `<div class="cards" style="--n:${n}">${cards.map(([w, s]) => `<button class="memo" data-w="${w}" data-s="${s}" aria-label="${s ? L('صوت', 'sound') : nameOf(w)}">${s ? I('sound') : `<img src="${img(A[w][1])}" alt="" draggable="false">`}</button>`).join('')}</div>`, TITLE.memory); const all = $$('.memo');
            await line(r, 'memory'); for (const w of set) { const p = all.filter(c => c.dataset.w === w); p.forEach(c => c.classList.add('on')); await hear(r, null, w, { ms: 1900 }); await wait(r, 400); p.forEach(c => c.classList.remove('on')); } all.forEach(c => c.classList.add('back')); await line(r, 'turned'); let found = 0, open = [];
            while (found < set.length) {
                const c = await tapOf(r, all.filter(x => x.matches('.back')).map(x => [x, x])); live(r); c.classList.remove('back'); c.classList.add('on'); open.push(c); await (c.dataset.s === '1' ? hear(r, null, c.dataset.w, { ms: 1700 }) : wait(r, 350)); if (open.length < 2) continue;
                const [a, b] = open; open = []; a.classList.remove('on'); b.classList.remove('on'); if (a.dataset.w === b.dataset.w) { a.classList.add('yes'); b.classList.add('yes'); S.good(); dot(found, 1); found++; R.session.records.push({ s: 'memory', g: 'memory', t: a.dataset.w, ok: null }); keep(); await say(r, praise()); } else { S.soft(); await wait(r, 800); a.classList.add('back'); b.classList.add('back'); }
            }
        }
    };
    /** What the family can do without the app. */
    const HOME = d => { const l = d.s.map(nameOf), list = l.slice(0, -1).join(L('، ', ', ')) + L(' أو ', ' or ') + l.at(-1); return d.station === 'act' ? L(`عندما تسمعون: ${list}، اسألوا «شو مْنعمل؟» ثم افعلوه معاً.`, `When you hear: ${list}, ask "What do we do?" and then do it together.`) : L(`عندما تسمعون: ${list}، توقفوا واسألوا «شو هالصوت؟» قبل النظر إليه. ثم اذهبوا إليه معاً وسمّوه.`, `When you hear: ${list}, stop and ask "What is that sound?" before you look. Then go and find it together and name it.`); };
    window.SoundHome = HOME;
    function end(d) {
        const r = ++turn, s = Road.stations().find(x => x.id === d.station), star = !R.only && s?.star && !R.before; view = 'end'; document.body.dataset.view = 'end'; S.win();
        app.innerHTML = `<div class="page"><header class="bar"><button class="round" data-go="home" aria-label="${L('الرئيسية', 'Home')}">${I('home')}</button></header><main class="end">${star ? `<span class="new-star" aria-hidden="true">${STAR}</span>` : ''}<h1>${star ? L('نجمة جديدة!', 'A new star!') : WELL()}</h1><div class="stars" aria-hidden="true">${Array.from({ length: Math.max(1, R.stars) }, (_, i) => `<i style="animation-delay:${.3 + i * .15}s">${STAR}</i>`).join('')}</div>${R.only || d.station === 'own' ? '' : `<section class="home-tip"><h2>${L('صيد الأصوات في البيت', 'Sound hunt at home')}</h2><p>${HOME(d)}</p></section>`}<div class="keys"><button class="round" data-again aria-label="${L('مرة أخرى', 'Again')}">${I('again')}</button><button class="main" data-go="${R.only ? 'games' : 'home'}">${R.only ? L('إلى الألعاب', 'Back to games') : L('إلى الطريق', 'Back to the road')}</button></div></main></div>`;
        quiet((async () => { await wait(r, 900); await say(r, star ? 'station' : R.only ? praise() : 'line-end'); })());
    }

    // ---- Test (therapist): one answer to each question, no help, no right or wrong ----
    function questions(id, n) {
        const days = C.days.filter(d => d.station === id), all = shuffle(days.flatMap(d => d.s.map(t => ({ d, t }))));
        if (id === 'hear') { const k = n < 6 ? 2 : 6, seen = new Set(), some = all.filter(q => !seen.has(q.t) && seen.add(q.t)).slice(0, k); return shuffle([...some, ...Array.from({ length: n < 6 ? 1 : 4 }, () => ({ d: days[0], t: '' }))]).map(q => ({ ...q, g: 'door' })); }
        if (id === 'length') return spread(n, 2).map((x, i) => ({ d: days[i % days.length], g: 'length', x, t: pick(days[i % days.length].s) }));
        if (id === 'order') return Array.from({ length: Math.min(n, 6) }, (_, i) => ({ d: days[i % days.length], g: 'order', seq: shuffle(days[i % days.length].s).slice(0, orderLen()) }));
        return all.slice(0, n).map(q => ({ ...q, g: id === 'noise' || id === 'act' ? id : 'who' }));
    }
    async function test(id) {
        const all = id === 'all' ? C.stations.flatMap(s => questions(s[0], 3)) : questions(id, 10); R = { test: true, session: { ...session('test'), station: id }, all }; const mine = R, r = ++turn; hush(); view = 'test'; document.body.dataset.view = 'test'; history.replaceState(null, '', '#test'); let kind = '', bed = '';
        play(0, `<div class="ear big">${I('sound')}</div>`); if (!await ready(all.map(q => q.d), () => test(id)) || r !== turn) return;
        await quiet((async () => {
            await say(r, 'test');
            for (let i = 0; i < all.length; i++) {
                const q = all[i], d = q.d, ks = d.s, fresh = q.g !== kind; kind = q.g; const paint = inner => { play(all.length, inner, TITLE[q.g]); $('.dots').classList.toggle('long', all.length > 9); $$('.dots i').forEach((x, k) => { x.className = k < i ? 'past' : k === i ? 'on' : ''; }); };
                const one = async (cards, ask) => { const ear = $('.ear'); await wait(r, 250); await ask(ear); for (;;) { const got = await tapOf(r, [...cards.map((c, k) => [c, k]), [ear, 'ear']]); live(r); if (got === 'ear') { await ask(ear); continue; } cards[got].classList.add('picked'); S.tap(); await wait(r, 380); return got; } };
                if ((q.g === 'noise' ? d.bed : '') !== bed) { E.stop(); bed = q.g === 'noise' ? d.bed : ''; if (bed) { E.hold('bed_' + bed, BED()); await wait(r, 700); } }
                if (q.g === 'door') {
                    paint(GATE()); if (fresh) { await line(r, 'door'); await wait(r, 400); } const gate = $('.gate'); let hit = false; await wait(r, 900 + Math.random() * 1800); gate.onclick = () => { hit = true; gate.classList.add('picked'); S.tap(); }; R.right = q.t ? gate : null; if (q.t) E.play(q.t, { ms: 3200 });
                    for (let t = 0; t < 3600 && !hit; t += 100) await wait(r, 100); E.stop(); gate.onclick = null; R.right = null; note(d, 'door', q.t, hit ? 1 : 0, hit === !!q.t); await wait(r, 380);
                } else if (q.g === 'length') { paint(LENS()); const cards = $$('.len'); R.right = cards[q.x]; if (fresh) { for (const x of [0, 1]) { await line(r, x ? 'short' : 'long'); await hear(r, cards[x], q.t, { ms: LONG[x], loop: true }); } await line(r, 'length'); } const got = await one(cards, ear => hear(r, ear, q.t, { ms: LONG[q.x], loop: true })); note(d, 'length', q.x ? 'short' : 'long', got ? 'short' : 'long', got === q.x, 2, { k: q.t }); }
                else if (q.g === 'order') {
                    paint(slotsOf(q.seq.length) + row(ks) + EAR()); const cards = $$('.friend'), slots = $$('.slots i'), ear = $('.ear'); if (fresh) await line(r, 'order'); await wait(r, 250); await showSeq(r, q.seq, slots, ear); await line(r, 'turn'); let out = [];
                    while (out.length < q.seq.length) { R.right = cards[ks.indexOf(q.seq[out.length])]; const got = await tapOf(r, [...cards.map((c, j) => [c, ks[j]]), [ear, 'ear']]); live(r); if (got === 'ear') { out = []; clear(slots); await showSeq(r, q.seq, slots, ear); continue; } fill(slots[out.length], got); out.push(got); S.tap(); await wait(r, 250); } note(d, 'order', q.seq.join('>'), out.join('>'), out.join() === q.seq.join(), 6); await wait(r, 380);
                } else { paint(row(ks, q.g === 'act' ? actCard : card) + EAR()); const cards = $$('.friend'); R.right = cards[ks.indexOf(q.t)]; if (fresh) await line(r, q.g); const got = ks[await one(cards, ear => hear(r, ear, q.t, { ms: 3000, gain: bed ? .8 : 1 }))]; note(d, q.g, q.t, got, got === q.t, ks.length, bed ? { db: P.plan().snr } : undefined); }
            }
            E.stop(); R.session.done = true; keep(); window.PlanAuto?.run(); if (R === mine) go('result');
        })());
    }

    // ---- The therapist's tools, the children, the days of a station ----
    function paintTools() { const kid = P.active(); $('#current').innerHTML = kid ? `${L('الحساب المفتوح', 'Open account')}: <bdi>${esc(kid.name)}</bdi>` : L('لا يوجد حساب مفتوح. افتح حساب طفل ليُحفظ تقدّمه.', 'No account is open. Open a child\u2019s account to keep the progress.'); $('#open-report').disabled = !kid; }
    async function accounts() {
        if (family()) return; if (!therapist() && P.children().length && !await window.ChildAccountGate.request()) return; const box = $('#accounts');
        const row = kid => { const open = document.createElement('button'); open.type = 'button'; open.onclick = () => { P.select(kid.id); box.close(); changed(); }; return window.SuiteAccounts.row(kid, open, [window.ChildLevel.menu(kid.level, level => { P.setLevel(kid.id, level); if (view === 'home') PAGES.home(); }, `مستوى ${kid.name}`)]); };
        window.SuiteAccounts.render($('#account-list'), P.children(), row); const empty = $('#account-list .suite-account-empty'); if (empty) empty.textContent = L('لا يوجد أطفال بعد. أضف الطفل من لوحة العيادة (+).', 'No children yet. Add the child on the clinic board (+).'); if (!box.open) box.showModal();
    }
    function changed() { window.PlanAuto?.run(); R = null; go(view === 'tools' ? 'tools' : 'home'); } // everything on the screen belongs to the child who is open now
    const switchLock = () => $('[data-therapist]').click();
    function station(id) { // the therapist chooses the day; a child starts where the road is
        const s = Road.stations().find(x => x.id === id); if (!therapist()) { run(dayOf(s.next)); return; } const [, name, goal, p] = C.stations.find(x => x[0] === id);
        ask.className = 'parts'; ask.innerHTML = `<header>${face(p)}<div><h2 id="ask-title">${name}</h2><p>${goal}</p></div><button class="round" data-closeask aria-label="${L('إغلاق', 'Close')}">${I('close')}</button></header><div class="rows">${s.days.map(x => { const d = dayOf(x.id); return `<button class="day${x.id === s.next ? ' next' : ''}" data-day="${x.id}">${faces(d)}<span class="txt"><b>${title(d)}</b></span>${x.passed ? `<i class="star">${STAR}</i>` : ''}</button>`; }).join('')}</div>`; ask.showModal();
    }

    // ---- Taps ----
    document.addEventListener('click', event => {
        if (event.target === ask) { ask.close(); return; } const el = event.target.closest('#app button,#ask button,#tools button,#accounts [data-close]'); if (!el || el.disabled) return; const d = el.dataset;
        if (d.go) go(d.go); else if ('lock' in d) switchLock(); else if ('tools' in d) { therapist() ? go('tools') : switchLock(); } else if ('accounts' in d) accounts(); else if (el.id === 'open-report') go('report'); else if (el.id === 'open-tests') go('tests'); else if (el.id === 'open-pair') go('pair');
        else if ('close' in d) $('#accounts').close(); else if ('closeask' in d) ask.close(); else if ('pdf' in d) window.SoundReport.pdf(el); else if ('today' in d) run(dayOf(Road.now().next)); else if (d.station) station(d.station); else if (d.day) run(dayOf(d.day)); else if (d.test) test(d.test);
        else if (d.hear) { E.stop(); $$('[data-hear]').forEach(x => x.classList.remove('A')); el.classList.add('A'); E.play(d.hear, { ms: 6000 }).catch(() => {}).then(() => el.classList.remove('A')); } else if (d.game) run(near(d.game), [d.game], 'practice'); else if ('again' in d) run(R.d, R.only, R.mode); else if ('skip' in d) R?.skip?.();
    });

    // ---- Start ----
    for (const [id, icon, name] of [['#open-accounts', 'child', L('حسابات الأطفال', 'Children\u2019s accounts')], ['#open-report', 'chart', L('تقرير الطفل', 'Child report')], ['#open-tests', 'test', L('اختبار', 'Test')], ['#open-pair', 'pair', L('أختار الأصوات', 'Choose the sounds')], ['#tools [data-open-plan]', 'plan', L('خطة التدخل', 'Intervention plan')], ['#tools-lock', 'open', L('قفل وضع المعالج', 'Lock the therapist mode')], ['#tools-home', 'home', '']]) $(id).innerHTML = I(icon) + (name && `<span>${name}</span>`); $('#accounts [data-close]').innerHTML = I('close'); $('#tools h1').textContent = L('أدوات المعالج', 'Therapist tools');
    window.addEventListener('voc-therapist-change', event => { if (event.detail.active && view === 'home') PAGES.home(); else if (!event.detail.active && ['tools', 'report', 'home', 'result', 'tests', 'test', 'pair'].includes(view)) go('home'); });
    window.addEventListener('suite-child', () => view === 'home' && PAGES.home());
    let was = family(), kid = P.active()?.id; new MutationObserver(() => { if (family() === was) return; was = family(); changed(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] }); // a family signed in
    setInterval(() => { const id = P.active()?.id; if (id === kid) return; kid = id; if (['home', 'tools'].includes(view)) changed(); }, 2000); // an account opened by «عيادتي»
    let resized = 0; addEventListener('resize', () => { lay(); clearTimeout(resized); resized = setTimeout(() => view === 'report' && PAGES.report(), 300); }); document.fonts?.ready.then(lay);
    window.PlanAuto?.run(); const first = location.hash.slice(1); go(['games', 'library', 'tests', 'tools', 'report'].includes(first) ? first : 'home');
    addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h !== view && ['home', 'games', 'library', 'tests', 'tools', 'report', ''].includes(h)) go(h || 'home'); });
    window.SoundApp = { run, test, state: () => ({ view, game: R?.game, right: R?.right, records: R?.session.records, session: R?.session }), gamesOf };
})();
