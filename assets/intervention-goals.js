/* Goal bank for «أصوات من حولي» / Sounds Around Me, in the same shape as the other apps. The clinic boards load this file on its
 * own, so it needs no other script. Ten stations, from hearing that there is a sound to knowing what it tells us; one short-term
 * goal for each station. Arabic and English keep their own plan and progress (the English ids start with «en-»): inside the app
 * only the goals of the chosen language are in the bank, on the clinic boards both are.
 * Practice improves knowing everyday sounds; by itself it did not improve understanding speech (Shafiro and others, 2015), so it goes
 * together with speech and language work. No norms were found for young children on these sounds: 80% is the user's own criterion,
 * and the order inside each station is a clinical decision. */
((root) => {
    'use strict';
    const LANG = root.AppLang?.lang || null, both = !LANG, L = (ar, en) => LANG === 'en' ? en : ar;
    const APP = { id: 'auditory-rehabilitation', name: 'أصوات من حولي', therapistKey: 'auditory-rehabilitation-therapist', suggested: ['#f1f8fc', '#bcd8ea', '#0b6fae'], rule: 'كل أيام المحطة فوق 80%', progress: () => root.SoundProgress, font: '"Baloo Bhaijaan 2"', pdfLibrary: 'assets/vendor/jspdf.umd.min.js' };
    const SOURCES = {
        'erber-1982': { label: 'Erber, N. P. (1982). Auditory Training. Alexander Graham Bell Association.', url: 'https://www.agbell.org/', note: 'The listening steps: hear it, tell apart, know which one, understand.' },
        'shafiro-2015': { label: 'Shafiro, V., et al. (2015). Short-term environmental sound training in adults with cochlear implants. Journal of Speech, Language, and Hearing Research.', url: 'https://pubs.asha.org/doi/10.1044/2015_JSLHR-H-14-0312', note: 'Knowing everyday sounds improved with training; no clear gain on speech tests. Read as an abstract.' },
        'liu-2013': { label: 'Liu, S., et al. (2013). Environmental sounds in children with cochlear implants. PLoS ONE.', url: 'https://doi.org/10.1371/journal.pone.0066100', note: 'Children with implants scored below hearing children; sounds with a clear rhythm were easier. Read as an abstract.' },
        'krishnan': { label: 'Krishnan, S., et al. Finding environmental sounds inside busy scenes at ages 7 to 12.', url: 'https://www.win.ox.ac.uk/publications/572355', note: 'Finding a sound in noise keeps improving for years, so noise comes late and starts easy. Read as an abstract.' },
        'asha-hl': { label: 'ASHA Practice Portal: Permanent Childhood Hearing Loss', url: 'https://www.asha.org/practice-portal/clinical-topics/permanent-childhood-hearing-loss/', note: 'Auditory skill development is part of intervention for children with hearing loss.' }
    };
    // [id, Arabic name, English name, days]
    const ROWS = [['hear', 'أسمع الصوت', 'I hear it', 3], ['length', 'طويل وقصير', 'Long and short', 2], ['far', 'أصوات مختلفة', 'Different sounds', 5], ['farm', 'أصوات الحيوانات', 'Animals', 4], ['home', 'أصوات البيت', 'At home', 5], ['street', 'أصوات الشارع', 'In the street', 3], ['near', 'أصوات متشابهة', 'Close sounds', 6], ['noise', 'صوت وسط الضجة', 'A sound in the noise', 3], ['order', 'صوت بعد صوت', 'One after another', 3], ['act', 'ماذا نفعل؟', 'What do we do?', 3]];
    const STATIONS = ROWS.map(r => [r[0], L(r[1], r[2])]), daysOf = id => ROWS.find(r => r[0] === id)[3];
    const TEXT = {
        hear: ['يعرف متى يوجد صوت ومتى يوجد سكوت.', 'Knows when there is a sound and when it is quiet.'], length: ['يميّز الصوت الطويل من القصير، ويعرف متى توقّف الصوت.', 'Tells a long sound from a short one, and notices when a sound stops.'],
        far: ['يسمع صوتاً ويختار صورته من صوتين مختلفين كثيراً.', 'Hears a sound and finds its picture, from two very different sounds.'], farm: ['يعرف الحيوان من صوته.', 'Knows the animal by its sound.'], home: ['يعرف أصوات البيت والناس.', 'Knows the sounds of home and people.'], street: ['يعرف أصوات الشارع.', 'Knows the sounds of the street.'],
        near: ['يميّز صوتين متشابهين، مثل بطة ووزة.', 'Tells two close sounds apart, like a duck and a goose.'], noise: ['يعرف الصوت وحوله ضجة.', 'Knows a sound with noise around it.'], order: ['يتذكّر الأصوات التي سمعها بالترتيب.', 'Remembers the sounds they heard, in order.'], act: ['يعرف ماذا نفعل عندما نسمع الصوت.', 'Knows what we do when we hear the sound.']
    };
    const bank = lang => {
        const en = lang === 'en', pre = en ? 'en-' : '', w = (a, b) => en ? b : a, st = id => { const r = ROWS.find(x => x[0] === id); return { id: pre + id, text: TEXT[id][en ? 1 : 0], where: en ? 'Stop: ' + r[2] : 'محطة ' + r[1] }; }, out = (id, a, b) => ({ id: pre + id, text: w(a, b), where: w('خارج التطبيق · يقيّمه المعالج', 'Outside the app · the therapist rates it') }), tag = both && en ? 'English: ' : '';
        return [
            { id: pre + 'detect', title: tag + w('سماع الصوت', 'Hearing sounds'), text: w('ينتبه الطفل إلى الصوت وإلى السكوت.', 'The child notices sounds and silence.'), sources: ['erber-1982', 'asha-hl'], short: ['hear', 'length'].map(st) },
            { id: pre + 'know', title: tag + w('معرفة الأصوات', 'Knowing sounds'), text: w('يسمع الطفل الصوت ويعرف صاحبه.', 'The child hears a sound and knows what made it.'), sources: ['erber-1982', 'shafiro-2015', 'liu-2013'], short: ['far', 'farm', 'home', 'street'].map(st) },
            { id: pre + 'careful', title: tag + w('السمع الدقيق', 'Careful listening'), text: w('يعرف الطفل الصوت حتى عندما يكون السمع أصعب.', 'The child knows a sound even when listening is harder.'), sources: ['erber-1982', 'krishnan', 'liu-2013'], short: ['near', 'noise', 'order'].map(st) },
            { id: pre + 'daily', title: tag + w('الاستعمال اليومي', 'Every day'), text: w('يستعمل الطفل ما يسمعه في يومه.', 'The child uses what they hear in the day.'), sources: ['erber-1982', 'asha-hl'], short: [st('act'),
                out('daily-home', 'ينتبه لأصوات البيت ويشير إلى مصدرها (حسب الأهل).', 'Notices sounds at home and points to where they come from (reported by the family).'), out('daily-name', 'يسمّي الصوت الذي سمعه.', 'Names the sound they heard.'), out('daily-keep', 'يتذكّر المهارة بعد أسبوعين بدون تدريب.', 'Keeps the skill after two weeks without practice.')] }
        ];
    };
    const GOALS = both ? [...bank('ar'), ...bank('en')] : bank(LANG), P0 = LANG === 'en' ? 'en-' : '';
    const PLANS = [
        { id: 'P1', title: L('بداية', 'Beginning'), text: L('سماع الصوت، وطويل وقصير، وأصوات مختلفة، والحيوانات', 'Hearing sounds, long and short, different sounds, animals'), goals: ['hear', 'length', 'far', 'farm'] },
        { id: 'P2', title: L('متوسط', 'Intermediate'), text: L('أصوات البيت والشارع، والأصوات المتشابهة', 'Sounds of home and street, close sounds'), goals: ['home', 'street', 'near'] },
        { id: 'P3', title: L('متقدم', 'Advanced'), text: L('الصوت وسط الضجة، والترتيب، وماذا نفعل', 'Sounds in noise, order, what we do'), goals: ['noise', 'order', 'act'] }
    ].map(p => ({ ...p, goals: p.goals.map(id => P0 + id) }));
    const LEVELS = [20, 40, 60, 80], ACHIEVED = 80, byId = new Map(GOALS.flatMap(goal => goal.short.map(item => [item.id, { ...item, long: goal }])));

    // ---- Before 2027 the app had tests of detection, discrimination, long and short, identification and a memory game: its goals and answers live on ----
    const OLD = { 'S1.1': 'hear', 'S1.2': 'hear', 'S2.1': 'far', 'S2.2': 'near', 'S2.3': 'length', 'S3.1': 'far', 'S3.2': 'farm', 'S3.3': 'home', 'S4.1': 'order', 'S5.1': 'daily-home', 'S5.2': 'daily-keep' }, NEW = new Set(['S3.1', 'S3.2', 'S3.3', 'S4.1']); // NEW: a near goal, not the same one, so its mark starts again
    // The old sound numbers (a few sounds are left out of the new course).
    const SOUND = { 1: 'washer', 2: 'glass', 3: 'sweep', 4: 'plane', 5: 'alarm', 6: 'cry', 7: 'bird', 8: 'horn', 10: 'clock', 11: 'cow', 12: 'duck', 13: 'goose', 14: 'heli', 15: 'teeth', 16: 'laugh', 17: 'bell', 18: 'crow', 19: 'motor', 20: 'shower', 21: 'phone', 22: 'toilet', 23: 'whistle', 25: 'snore', 28: 'sheep', 30: 'train', 32: 'cat', 33: 'dog', 34: 'pigeon', 37: 'goat', 38: 'horse', 39: 'pour', 40: 'lion', 41: 'chicks', 43: 'cough', 44: 'rain', 45: 'rooster', 47: 'ambulance', 48: 'boil', 49: 'ship' };
    /** Old goal ids become the new ones. Two old goals that are one now: it is achieved only when both were. */
    function migrate(goals) {
        if (!Array.isArray(goals)) return { goals: [], changed: false }; const out = []; let changed = false;
        for (const goal of goals) {
            if (!goal?.id) { out.push(goal); continue; } if (NEW.has(goal.id)) { changed = true; if (!goals.some(g => g?.id !== goal.id && !NEW.has(g?.id) && (OLD[g?.id] || g?.id) === OLD[goal.id]) && !out.some(g => g?.id === OLD[goal.id])) out.push({ id: OLD[goal.id], rating: null, history: [], added: goal.added }); continue; } const id = OLD[goal.id] || goal.id, same = out.find(g => g?.id === id); if (id !== goal.id || same) changed = true; if (!same) { out.push(id === goal.id ? goal : { ...goal, id }); continue; }
            if (!goal.achieved || !same.achieved) delete same.achieved; else if (String(goal.achieved) > String(same.achieved)) same.achieved = goal.achieved;
            same.rating = same.rating == null || goal.rating == null ? null : Math.min(same.rating, goal.rating); same.history = [...(same.history || []), ...(goal.history || [])].sort((a, b) => String(a.date).localeCompare(String(b.date)));
        }
        return { goals: out, changed };
    }
    /** Every session of the child, oldest first, in the new shape; inside the app only those of its language.
     *  Session: { id, date, mode: road | practice | test | old, by, lang, day, done, records }.
     *  Record: { s: station, d: day, g: game, t: the sound, r: answered, ok: 1 | 0 | null, n: choices }. judge: x = what teddy said;
     *  length: k = the sound; noise: db = how much louder than the noise; order: t and r are sounds joined by «>». */
    function sessions(child) {
        const list = (child?.soundApps?.['auditory-rehabilitation']?.sessions || []).filter(s => s?.date && !s.partial && s.records?.length).map(s => {
            if (!s.skill) return s; const test = s.kind === 'assessment', st = { detection: 'hear', duration: 'length', discrimination: /2/.test(s.activity || '') ? 'near' : 'far' }[s.skill], g = { detection: 'door', duration: 'length', discrimination: 'who', identification: 'who' }[s.skill] || s.skill; // an old session
            return { id: s.id, date: s.date, mode: test ? 'test' : 'old', by: s.by, old: true, records: s.records.map(r => ({ s: st || 'old', g, t: s.skill === 'duration' ? /قصير/.test(r.label) ? 'short' : 'long' : SOUND[r.target] || '', r: s.skill === 'detection' ? r.correct === (r.present !== false) ? 1 : 0 : SOUND[r.response] || '', ok: test && s.skill !== 'memory' && r.correct != null ? r.correct ? 1 : 0 : null, n: r.choices || 2 })) };
        });
        return list.filter(s => both || (s.lang === 'en') === (LANG === 'en')).sort((a, b) => String(a.date).localeCompare(String(b.date)));
    }

    // ---- Estimates: one session gives each station it practised 0-100, or nothing with fewer than three answers ----
    const FEWEST = 3, rate = list => list.length >= FEWEST ? Math.round(list.filter(r => r.ok).length / list.length * 100) : null, marked = s => (s.records || []).filter(r => r.ok != null);
    const MEASURES = Object.fromEntries((both ? ['ar', 'en'] : [LANG]).flatMap(lang => ROWS.map(([id]) => [(lang === 'en' ? 'en-' : '') + id, s => (s.lang === 'en') === (lang === 'en') ? rate(marked(s).filter(r => r.s === id)) : null])));
    /** The days of the course the child passed: a finished day with 80% or more right the first time. day id -> date (English days: en-<id>). */
    function passed(list) { const out = {}; for (const s of list) if (s.day && s.done && s.mode !== 'test' && !s.old && rate(marked(s)) >= ACHIEVED) out[(s.lang === 'en' ? 'en-' : '') + s.day] ||= s.date; return out; }
    /** Each session moves the estimate halfway toward that session's score. A goal is achieved when every day of its station is passed. */
    function estimate(child) {
        const out = {}, list = sessions(child), days = passed(list);
        for (const session of list) for (const [id, measure] of Object.entries(MEASURES)) {
            const score = measure(session); if (score == null) continue; const goal = out[id] ||= { percent: null, sessions: 0, achieved: null, history: [] };
            goal.percent = goal.percent == null ? score : Math.round((goal.percent + score) / 2); goal.sessions++; goal.last = session.date; goal.history.push({ date: session.date, score, percent: goal.percent });
        }
        for (const id in out) { const en = id.startsWith('en-'), mine = Object.keys(days).filter(d => d.replace(/-\d+$/, '') === id); if (mine.length >= daysOf(en ? id.slice(3) : id, en ? 'en' : 'ar')) out[id].achieved = mine.map(d => days[d]).sort().at(-1); }
        return out;
    }
    /** After an achieved goal, the next one of the same long-term goal that is not in the plan yet. */
    function suggest(planIds, achievedIds, limit = 4) {
        const inPlan = new Set(planIds), done = new Set(achievedIds);
        return GOALS.flatMap(goal => { const ids = goal.short.map(item => item.id), next = ids.some(id => done.has(id)) && ids.find(id => !inPlan.has(id)); return next ? [next] : []; }).slice(0, limit);
    }
    const api = { SOUND, APP, SOURCES, STATIONS, ROWS, GOALS, PLANS, FEWEST, LEVELS, ACHIEVED, MEASURES, migrate, sessions, passed, estimate, suggest, short: id => byId.get(id) || null };
    if (typeof module !== 'undefined') module.exports = api;
    root.InterventionGoals = api;
})(globalThis);
