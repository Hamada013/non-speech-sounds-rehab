/* The child's report (therapist only): the graphs on the screen and the same graphs in the PDF, in the language of the app. */
(() => {
    'use strict';
    const L = window.L, EN = window.AppLang.lang === 'en', P = window.SoundProgress, G = window.InterventionGoals, C = window.Charts, BLUE = '#0b6fae', GREEN = '#1f7a55', INK = '#1f3f56', SOFT = '#516b7f', esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const dmy = iso => { const d = new Date(iso); return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`; }, short = iso => dmy(iso).replace(/\/\d+$/, ''), good = r => r.ok === 1, pct = list => Math.round(list.filter(good).length / list.length * 100), of = list => `${list.filter(good).length} / ${list.length}`;
    const times = n => EN ? n === 1 ? 'once' : `${n} times` : n === 1 ? 'مرة' : n === 2 ? 'مرتان' : n < 11 ? `${n} مرات` : `${n} مرة`, TITLE = L('أصوات من حولي', 'Sounds Around Me'), REPORT = L('تقرير السمع', 'Listening report');
    const chance = list => Math.round(list.reduce((sum, r) => sum + 100 / (r.n || 2), 0) / list.length); // what a guess would give
    const table = (caption, head, rows) => `<div class="sr"><table><caption>${caption}</caption><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>`, percent = v => v == null ? L('لا قياس', 'not measured') : v + '%';
    const NOW = L('الآن', 'Now'), WAS = L('قبل', 'Before'), GUESS = L('التخمين', 'By chance'), STOP = L('المحطة', 'Stop');
    let W = null, made = null; // the names of the app, and the last report
    /** Bars with a hidden table: rows of { name, value, prev, note, chance }. */
    const bars = (title, note, rows, more = {}) => ({ title, note, scene: w => C.bars(w, { rows, goal: 80, ...more }), table: table(title, [STOP, ...(more.names || [NOW, WAS]), GUESS], rows.map(r => [r.name, percent(r.value), percent(r.prev), r.chance ? r.chance + '%' : ''])) });
    const row = (name, list, prev) => ({ name, value: pct(list), prev: prev?.length >= 3 ? pct(prev) : null, note: of(list), chance: chance(list) });
    const named = list => list.filter(r => ['who', 'noise', 'judge', 'door', 'act'].includes(r.g) && r.t); // answers about one sound
    /** Which sound was taken for which: [said, answered, times], the most frequent first. */
    const mixups = list => { const m = new Map(); for (const r of list) { const o = r.g === 'judge' ? r.ok ? '' : r.x : ['who', 'noise'].includes(r.g) && !r.ok ? r.r : ''; if (o && o !== r.t) { const k = [r.t, o].sort().join('|'); m.set(k, (m.get(k) || 0) + 1); } } return [...m].map(([k, n]) => [...k.split('|'), n]).sort((a, b) => b[2] - a[2]); };
    const chips = list => `<p class="chips">${list.map(([a, b, n]) => `<span>${W.sound(a)} ${L('و', 'and ')}${W.sound(b)}${n > 1 ? ` · ${times(n)}` : ''}</span>`).join('')}</p>`;

    function build(child) {
        const sessions = G.sessions(child), out = [], every = sessions.flatMap(s => s.records.filter(r => r.ok != null).map(r => ({ ...r, date: s.date, by: s.by, mode: s.mode }))); if (!sessions.length) return { tiles: [], out, sessions };
        const dayOf = iso => new Date(iso).toDateString(), days = [...new Set(sessions.map(s => dayOf(s.date)))], goals = G.migrate(P.intervention()?.goals).goals.filter(g => g.achieved || g.rating >= G.ACHIEVED).length;
        const tiles = [[String(days.length), L('أيام التدريب', 'Days of practice')], [String(Object.keys(G.passed(sessions)).length), L('دروس نجح فيها', 'Lessons passed')], [String(goals), L('أهداف تحققت', 'Goals achieved')]];
        const mine = G.STATIONS.map(([id, name]) => ({ id, name, all: every.filter(r => r.s === id) })).filter(s => s.all.length >= 3);
        // The last ten answers of each station beside the ten before them.
        if (mine.length) out.push(bars(L('المحطات', 'The stops'), L('آخر 10 أسئلة من كل محطة، وتحتها العشرة التي قبلها. الجواب الصحيح من أول مرة.', 'The last 10 questions of each stop, and under them the 10 before. Right the first time.'), mine.map(s => row(s.name, s.all.slice(-10), s.all.slice(-20, -10)))));
        // Day by day: one small graph for each station.
        const lines = mine.map(s => { const list = days.map(d => s.all.filter(r => dayOf(r.date) === d)).filter(l => l.length >= 3).slice(-10); return { name: s.name, dates: list.map(l => l[0].date), values: list.map(pct) }; }).filter(s => s.values.length);
        const small = (w, some, height) => C.grid(w, some.map(s => ({ name: s.name, scene: q => C.lines(q, { series: [{ name: s.name, color: BLUE, values: s.values }], dates: s.dates.map(short), goal: 80, step: 40, height, keys: false }) })));
        if (lines.length) out.push({ title: L('التقدّم يوماً بيوم', 'Progress day by day'), note: L('الخط المتقطّع هو الهدف: 80%.', 'The dashed line is the goal: 80%.'), scene: w => small(w, lines, w < 640 && lines.length > 6 ? 76 : 120), parts: w => lines.length > 6 ? [small(w, lines.slice(0, 6), 120), small(w, lines.slice(6), 120)] : [small(w, lines, 120)], // six on a page of the PDF
            table: lines.map(s => table(s.name, [L('التاريخ', 'Date'), L('صحيح', 'Right')], s.dates.map((d, i) => [dmy(d), s.values[i] + '%']))).join('') });
        // Every sound the child met often enough, the hardest first.
        const met = new Map(); for (const r of named(every)) met.set(r.t, [...(met.get(r.t) || []), r]);
        const sounds = [...met].filter(([, l]) => l.length >= 3).map(([k, l]) => row(W.sound(k), l.slice(-6), l.slice(-12, -6))).sort((a, b) => a.value - b.value).slice(0, 14);
        if (sounds.length) out.push({ ...bars(L('الأصوات', 'The sounds'), L('الأصعب أولاً. آخر 6 أسئلة لكل صوت، وتحتها الستة التي قبلها.', 'The hardest first. The last 6 questions of each sound, and under them the 6 before.'), sounds) });
        const mixed = mixups(every.slice(-120)).slice(0, 8);
        if (mixed.length) { const max = Math.max(4, ...mixed.map(x => x[2])); out.push({ title: L('أي صوتين يختلطان؟', 'Which two sounds are mixed up?'), note: L('كم مرة اختار الطفل أحدهما مكان الآخر في آخر الأسئلة.', 'How often the child took one for the other in the last questions.'), scene: w => C.bars(w, { rows: mixed.map(([a, b, n]) => ({ name: `${W.sound(a)}${EN ? ' / ' : ' و'}${W.sound(b)}`, value: Math.round(n / max * 100), prev: null, note: times(n) })), color: '#7354c4', names: [L('عدد المرات', 'How often')] }), table: table(L('أي صوتين يختلطان؟', 'Which two sounds are mixed up?'), [L('الصوتان', 'Sounds'), L('المرات', 'Times')], mixed.map(([a, b, n]) => [`${W.sound(a)} ${L('و', 'and ')}${W.sound(b)}`, times(n)])) }); }
        // The newest test beside the test before it.
        const tests = sessions.filter(s => s.mode === 'test' && s.records.some(r => r.ok != null)), t = tests.at(-1), of1 = (s, id) => s.records.filter(r => r.s === id && r.ok != null);
        if (t) out.push(bars(`${L('الاختبار', 'Test')} · ${dmy(t.date)}`, L('بلا مساعدة. وتحت كل شريط نتيجة الاختبار السابق إن وُجد.', 'Without help. Under each bar, the test before it, if there was one.'), [...G.STATIONS, ['old', W.name('old')]].filter(([id]) => of1(t, id).length).map(([id, name]) => { const was = tests.slice(0, -1).filter(s => of1(s, id).length).at(-1); return row(name, of1(t, id), was && of1(was, id)); }), { color: GREEN, before: '#a9cbb9', names: [L('هذا الاختبار', 'This test'), L('الاختبار السابق', 'The test before')] }));
        const train = every.filter(r => r.mode !== 'test'), home = train.filter(r => r.by === 'parents'), here = train.filter(r => r.by !== 'parents'), visits = who => sessions.filter(s => s.mode !== 'test' && (s.by === 'parents') === who).length;
        if (home.length >= 3 && here.length >= 3) out.push(bars(L('مع المعالج ومع الأهل', 'With the therapist and with the family'), L('الجواب الصحيح من أول مرة، وعدد مرات التدريب.', 'Right the first time, and how often they practised.'), [[L('مع المعالج', 'Therapist'), here, visits(false)], [L('مع الأهل', 'Family'), home, visits(true)]].map(([name, l, n]) => ({ ...row(name, l), note: times(n) }))));
        const MODE = { road: L('الطريق', 'Road'), practice: L('لعبة', 'Game'), test: L('اختبار', 'Test'), old: L('تدريب', 'Practice') }, log = [...sessions].reverse().slice(0, 30).map(s => { const marked = s.records.filter(r => r.ok != null), where = [...new Set(s.records.map(r => r.s))]; return [dmy(s.date), MODE[s.mode] || MODE.practice, s.day ? W.day(s.day) : where.length > 2 ? L('عدة محطات', 'Several stops') : where.map(id => id === 'memory' ? L('ذاكرة السمع', 'Sound memory') : W.name(id)).join(L('، ', ', ')), marked.length ? `\u2066${of(marked)}\u2069` : '', s.by === 'parents' ? L('الأهل', 'Family') : L('المعالج', 'Therapist')]; });
        return { tiles, out, log, sessions };
    }

    const FONT = '"Baloo Bhaijaan 2"', fonts = () => Promise.all([600, 700, 800].flatMap(w => ['ا', 'a1'].map(t => document.fonts.load(`${w} 30px ${FONT}`, t)))), wide = host => Math.max(270, Math.min(host.clientWidth - 40, 960)); // the graphs measure their words, so the letters come first
    const section = (s, w) => `<section class="card"><h2>${s.title}</h2>${s.note ? `<p>${s.note}</p>` : ''}${C.svg(s.scene(w))}${s.table}</section>`;
    async function render(host, app) {
        await fonts().catch(() => {}); if (!host.isConnected) return; W = app; const child = P.active(); if (!child) { host.innerHTML = `<p class="lead">${L('افتح حساب طفل أولاً.', 'Open a child\u2019s account first.')}</p>`; return; } const R = made = { child, ...build(child) };
        host.innerHTML = `<p class="lead"><bdi>${esc(child.name)}</bdi></p>` + (R.sessions.length ? `<div class="facts">${R.tiles.map(([n, name]) => `<div><b>${n}</b><span>${name}</span></div>`).join('')}</div>` : `<section class="card"><p>${L('لا تدريب بعد. ابدأ من تدريب اليوم، ثم عد إلى هنا.', 'No practice yet. Start with today\u2019s practice, then come back.')}</p></section>`)
            + R.out.map(s => section(s, wide(host))).join('') + (R.log?.length ? `<section class="card"><h2>${L('سجل الأيام', 'Diary')}</h2><ol class="log">${R.log.map(r => `<li><time dir="ltr">${r[0]}</time>${r.slice(1).filter(Boolean).map(x => `<span>${x}</span>`).join('')}</li>`).join('')}</ol></section>` : '');
        const goals = window.InterventionPlan?.reportSection?.(); if (goals) host.append(goals); const button = document.querySelector('[data-pdf]'); if (button) button.disabled = !R.sessions.length;
    }
    /** The page after a test: this test only. */
    async function result(host, session, app) {
        await fonts().catch(() => {}); if (!host.isConnected) return; W = app; const list = session.records, rows = G.STATIONS.map(([id, name]) => [name, list.filter(r => r.s === id)]).filter(x => x[1].length).map(([name, l]) => row(name, l)), mixed = mixups(list);
        host.innerHTML = section(bars(L('النتيجة', 'Result'), L('كل سؤال مرة واحدة، بلا مساعدة.', 'Every question once, without help.'), rows, { color: GREEN }), wide(host)) + (mixed.length ? `<section class="card"><h2>${L('أخطأ بين', 'Mixed up')}</h2>${chips(mixed)}</section>` : '');
    }

    // ---- PDF: the same graphs, A4 pages ----
    let library; const load = () => library ||= new Promise((ok, no) => { if (window.jspdf) { ok(window.jspdf.jsPDF); return; } const s = document.createElement('script'); s.src = G.APP.pdfLibrary; s.onload = () => ok(window.jspdf.jsPDF); s.onerror = () => { library = null; no(Error('pdf')); }; document.head.append(s); });
    async function pages(report = made) {
        const width = 1240, height = 1754, M = 80, K = 1.75, pages = [], X = x => EN ? width - x : x, side = { left: 'right', right: 'left', center: 'center' }, WHO = L('اختصاصي الكلام واللغة أحمد\u00a0غانم', 'SLP. Ahmad Ghanem'); await fonts(); let c, y; // written for Arabic; English is the same page mirrored
        const text = (s, x, yy, size = 26, color = INK, align = 'right', weight = 700) => { s = String(s); c.font = `${weight} ${size}px ${FONT}`; c.fillStyle = color; c.textAlign = EN ? side[align] : align; c.direction = /[\u0600-\u06FF]/.test(s) ? 'rtl' : 'ltr'; c.textBaseline = 'middle'; c.fillText(s, X(x), yy); }, box = (x, yy, w, h, fill) => { c.beginPath(); c.roundRect(EN ? width - x - w : x, yy, w, h, 24); c.fillStyle = fill; c.fill(); };
        const page = () => { const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height; c = canvas.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, width, height); pages.push(canvas); box(M, 56, width - M * 2, 130, '#e9f3f9'); text(report.child.name, width - M - 30, 104, 38, INK, 'right', 800); text(`${TITLE} · ${REPORT}`, width - M - 30, 154, 23, SOFT, 'right', 600); text(dmy(new Date()), M + 30, 104, 25, SOFT, 'left', 600); text(window.SuiteChild?.clinician?.(WHO) || WHO, M + 30, 154, 22, SOFT, 'left', 600); y = 226; };
        const room = need => { if (y + need > height - 90) page(); }, title = t => { text(t, width - M, y + 14, 31, INK, 'right', 800); }; page();
        const wrap = (s, size) => { c.font = `600 ${size}px ${FONT}`; const out = []; let l = ''; for (const w of s.split(' ')) { const n = l ? `${l} ${w}` : w; if (c.measureText(n).width > width - M * 2 && l) { out.push(l); l = w; } else l = n; } return [...out, l]; };
        report.tiles.forEach(([n, name], i) => { const w = (width - M * 2 - 40) / 3, x = width - M - w - i * (w + 20); box(x, y, w, 124, '#eff6fa'); text(n, x + w / 2, y + 46, 46, BLUE, 'center', 800); text(name, x + w / 2, y + 96, 23, SOFT, 'center', 600); }); y += 164;
        for (const s of report.out) for (const [i, scene] of (s.parts || (w => [s.scene(w)]))((width - M * 2) / K).entries()) { const notes = s.note && !i ? wrap(s.note, 21) : []; room(scene.h * K + 66 + notes.length * 36); title(s.title); y += 44; for (const l of notes) { text(l, width - M, y + 8, 21, SOFT, 'right', 600); y += 34; } C.paint(c, scene, M, y + 6, K); y += scene.h * K + 44; }
        if (report.log?.length) { room(160); title(L('سجل الأيام', 'Diary')); y += 54; for (const r of report.log) { room(44); [width - M, width - M - 200, width - M - 340, width - M - 760, width - M - 930].forEach((x, i) => r[i] && text(r[i], x, y + 10, 23, i ? SOFT : INK, 'right', 600)); y += 42; } }
        pages.forEach((p, i) => { c = p.getContext('2d'); text(`${i + 1} / ${pages.length}`, width / 2, height - 46, 20, SOFT, 'center', 600); }); return pages;
    }
    async function pdf(button) {
        if (!made?.sessions.length) return; if (button) button.disabled = true;
        try { const [Doc, list] = await Promise.all([load(), pages()]), doc = new Doc({ unit: 'mm', format: 'a4', compress: true }); doc.setProperties({ title: `${TITLE} - ${made.child.name}`, creator: TITLE }); list.forEach((p, i) => { if (i) doc.addPage(); doc.addImage(p.toDataURL('image/jpeg', .93), 'JPEG', 0, 0, 210, 297); }); doc.save(`${TITLE.replaceAll(' ', '-')}-${made.child.name.replace(/[^\p{L}\p{N}_-]/gu, '_')}-${dmy(new Date()).replaceAll('/', '-')}.pdf`); }
        catch { document.getElementById('live').textContent = L('تعذّر إنشاء الملف. أعد المحاولة.', 'The file could not be made. Try again.'); } finally { if (button?.isConnected) button.disabled = false; }
    }
    window.SoundReport = { render, result, pdf, pages };
})();
