# أصوات من حولي · Sounds Around Me

Hearing, knowing and using the sounds of home, street and animals, for children: Arabic (spoken Syrian voice) and English. Live at
https://hamada013.github.io/non-speech-sounds-rehab/. Until 2027 the app was five separate tests and games (detection,
discrimination, long and short, identification, memory); that version is in the git history, and its saved goals and answers still count.

- **Ten stations**: hears a sound; long and short; sounds far apart; animals; home; street; close sounds; a sound in the noise; one
  after another; what do we do? Each has a few days. Order and sources (Erber, Shafiro, Liu, Krishnan, ASHA):
  `assets/intervention-goals.js`. Practice improves knowing everyday sounds, not understanding speech by itself.
- **Course**: `assets/course.js` holds the sounds and days of both languages. It is written by the workshop outside this repository
  (`previews/around-new/install.cjs`), with the pictures (`assets/img`), the voices (`assets/snd/ar`, `assets/snd/en`) and the real
  sounds (`assets/snd/env`, all equally loud).
- **Two languages**: `L(ar, en)` is used in this app's own files; `assets/lang-en.js` translates the files shared with other apps.
  Progress and plan are separate for each language.
- **A day** (`assets/app.js`): meet the sounds, then a few short games. The child answers by ear: nothing on the screen gives the
  answer away. What was missed comes back once without marks. The level sets how much; age is never used.
- **A record**: `{ s: station, d: day, g: game, t: the sound, r: answered, ok: 1 | 0 | null, n: choices }`, first answer only; `null` =
  not marked. Sessions are in `child.soundApps['auditory-rehabilitation'].sessions` (key `auditory-rehabilitation-children-v1`),
  English ones with `lang: 'en'`. Sessions with `skill` are from the old app and are read by `sessions()`.
- **Test** (therapist): one station or all of them, on purpose only. No help and no right or wrong.
- **Report**: `assets/report.js` and `assets/charts.js` draw the same graphs on the screen and in the PDF.
- **At home** (private link): no lock, test, report, plan, accounts or percentages.
- **Clinic**: app id `auditory-rehabilitation` in `assets/speech-sync.js`, the clinic board, the parents' board and the launcher.
- After any change: `npm run build` (offline list), `npm test`, and `npm run test:browser`. Pushing `main` publishes the app.
