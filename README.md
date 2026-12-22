# Learning Playground

Open `index.html` in a browser. No installation, build, account, API key, or development server is required. Publish the entire folder to GitHub Pages, retaining the relative paths and filename capitalization.

## Optional cloud sync

See [Firebase setup and recovery](docs/FIREBASE.md) for a separate family project. One parent account connects one learner across devices. Without configuration, the app works locally. Sound and voice preferences remain on each device.

## iPad Home Screen

Publish the entire folder to an HTTPS website such as GitHub Pages. On the iPad, open that published URL in Safari, tap Share, and choose Add to Home Screen; if offered, leave Open as Web App enabled. Open the new icon once while connected and allow the page to finish loading. After the offline cache has installed, the app shell and activities can work without a connection; external reference links still need internet. Browser storage or cached files can be cleared or evicted by the device, so offline availability and saved progress are not guaranteed indefinitely. Test installation and offline use on the actual iPad and iPadOS version.

Opening the local file directly still works, but does not enable service-worker caching or a reliably installable home-screen app. A deployed site has separate progress from a local file; Safari and a home-screen web app may also have separate storage. Sync requires the optional cloud setup. Deleting a home-screen app also erases its saved progress, so use **Save progress to a file** under **Settings (gear) > Save or restore progress** before reinstalling, then **Restore progress from a file** afterward. When a new version is released, a banner appears at the top of the app with an **Update now** button; if no banner appears, fully close the app and reopen it. When releasing changed files, increment `CACHE_NAME` in `service-worker.js` so an installed app can update its offline shell; an old version can remain active until its open tabs are closed.

## Maintenance

Paths below are relative to the publishing root. Keep the manifest and worker beside index.html. Shared logic lives in js/core, games in js/games and learning tools in js/features. The unused original math and coding scripts are preserved in js/legacy. Artwork lives in assets/images. Regenerate the install icons from assets/icons/app.png and change their URLs in the HTML, manifest and worker together.

- `index.html`: shared page structure, references, and ordered classic-script links.
- `css/styles.css`: shared visual styling and responsive layouts.
- `js/app.js`: subject availability, routing, shared controls, accessibility helpers, and the preserved future-subject experiences.
- `js/subjects/math.js`: Math levels, generators, games, tables, trophies, and fraction tasks.
- `js/subjects/puzzles.js`: Number Jig (`#math/jig`), a separate puzzle engine that generates original grids, checks entries, and keeps its own progress.
- `js/subjects/english.js`: English levels, original content, untimed rounds, progress, and trophies. It receives shared helpers through `EnglishSubject.init()`.
- `js/subjects/science.js`: Science content, levels, rounds, progress, and trophies. It receives shared helpers through `ScienceSubject.init()` after the app has initialized.
- `js/subjects/coding.js`: Computer Science activities, robot tracing, levels, rounds, and progress. It receives shared helpers through `CodingSubject.init()`.
- `assets/images/activities/activity-adventure.svg`: original decorative illustration shown on the activity menus and cached for offline use.

Math and Computer Science are available. English, Science, and Social Studies are in Coming Soon: a compact list of names (no cards), and their direct routes redirect to the picker. This is a hard lock for now; it may be revisited later. Re-enable a subject by adding its ID to `AVAILABLE_SUBJECTS` in `js/app.js`. Their code, saved progress, stars, and pet balance are kept. The landing greeting shows your chosen pet's name (for example "Hi! I'm Biscuit. What's your name?"), or "Ollie the Owl" when no pet exists yet. Every other owl mascot follows the same rule: the Math hub and Math trophies show your selected pet, and fall back to the 🦉 owl when no pet exists.

Keep Math, English, Science, Computer Science, Puzzles, and then the shared app in the existing script order. Classic scripts deliberately support opening the local HTML file without module or JSON-fetch restrictions. Use relative asset paths, not paths starting with `/`, for GitHub project sites.

## Smart Stars (v45)

The coach keeps the last ten first attempts per skill and level. At least five attempts and 90% independent success establish permanent mastery. Existing qualifying evidence counts toward placement without retroactive level bonuses. Practice suggestions can step down for extra help. The star recommendation stays one level above the highest demonstrated mastery, up to Level 4.

Ten correct answers earn 2 stars two or more levels below the star recommendation, 5 one below, 10 at it, or 15 above it. A challenge answer with help earns the standard rate. Mastered levels below the recommendation earn 100%, 75%, 50%, 25%, then 10% of their rate in successive blocks of ten Math or six coding answers. Short lessons and mixed questions count toward those same blocks. Each skill and level keeps its fractional credit. The coach remembers up to 40 solved questions per unfinished skill and level across restarts. Completing practice releases those questions for future rounds.

New mastery earns 15 stars per level and 30 more for all four. Complete at least five questions independently at 90% accuracy at the recommended level for 3 extra stars, or 80% on a challenge for 5. Each category pays once per skill and level. Mixed rounds require 80% independent answers at or above each recommendation and pay 5 once per lowest level. Review pays 5 once for five different independent corrections. Each of the six new advanced badges pays 10 once. Open My plan for progress and My stars for the ledger.

Run `node --test tests/*.cjs` from the repository root. Developer Mode uses a tab-local copy. Save a test snapshot before using Reset sandbox, which starts the whole test tab fresh.

## Math Difficulty Settings

Edit the `LEVELS` array near the top of `js/subjects/math.js`. It is the single source for the four Math profiles. Each profile has `rules.add`, `rules.sub`, `rules.mul`, `rules.div`, `rules.frac`, and a `seconds` budget per operation. The level descriptions and each game's rule summary are derived from those values, not maintained separately.

| Level | Addition / Subtraction | Multiplication / Division | Fractions |
| --- | --- | --- | --- |
| 1: Rookie | Totals / starting numbers within 20 | Tables 1–5, using configured multipliers through 10 | Count shaded parts |
| 2: Explorer | Totals / starting numbers within 100 | Tables 2–10, using configured multipliers through 10 | Equivalent fractions and same-denominator addition |
| 3: Champion | Three-digit operands, no carrying or borrowing | Factors through 12; 40% missing-factor/divisor questions | Related-denominator addition and subtraction |
| 4: Math Wizard | Four-digit operands, 2–3 carries/borrows; subtraction difference at least 100 | Multiplication factors 12–25; divisors 12–25 and quotients 12–40; 50% missing-factor/divisor questions; multiples of 10 excluded | Reduced operands with unrelated denominators and a common denominator of at least 24 |

For example, to make level-4 multiplication harder later, edit `factorMax` and `multiplierMax` in the fourth profile's `rules.mul`. To change regrouping, edit `regroupingMin` and `regroupingMax`. To change fraction content, edit `types`, `denominators`, `relation`, and the minimum/common-denominator constraints. Changing a timer budget only requires editing that profile's `seconds` entry. Reload the page or start a new round to apply the updated rules.

Mixed Challenge calls the same configured addition, subtraction, multiplication, and division generators at the selected level. Its countdown budget sums the budgets for those actual questions. It does not have a second set of difficulty limits. Times Table Explorer remains a fixed reference tool under Fun facts, not a leveled game. Science retains its separate subject profiles.

Supported settings change the existing generators automatically. Entirely new mechanics, such as signed-number answers, remainder entry, or fraction multiplication, require code as well as a profile change. Invalid or impossible ranges fail with an explicit error rather than looping forever. Run the tests after every difficulty edit and check the layout if numbers become wider. Current guardrails allow arithmetic operands through 99999, factors through 999, base fraction denominators 2–24, and denominator scaling factors 2–12.

Best stopwatch times are keyed by the relevant question-rule configuration. Older best times remain in the Previous best times section of Math trophies, so a harder profile is not compared against an earlier easy record. Stars, completed-round counts, names, and earned badges are preserved. Number Jig lifetime stars are listed in the Math trophies page, and the top-bar available count refreshes right after a Jig solve.

## Fraction Fiesta

Fraction Fiesta at `#math/frac` shares the arithmetic game layout and round engine: ten question cards, the selected Math level, optional timers, hints after retries, stars, completion results, and trophy records. Level 1 uses shaded fraction bars; level 2 introduces equivalent fractions and same-denominator addition; levels 3 and 4 use addition and subtraction with common denominators. Learners enter the missing numerator as a whole number using the displayed denominator, so equivalent unreduced fractions remain intentional.

The Math menu places Fraction Fiesta before Mixed Challenge. Times Table Explorer is in the separate Fun facts section; trophies remain accessible from the top banner.

The older `#math/mission` link opens the redesigned fraction game. Previous starter-mission records are retained; new fraction rounds use Math progress under the `frac` game key. Mixed Challenge continues to contain only addition, subtraction, multiplication, and division.

## English Content

English at `#english` offers four challenge levels and three activities: Word Detective (context clues and word parts), Sentence Studio (sentence formation and editing), and Reading Clues (details, summaries, inferences, and evidence). Levels progress from everyday words and stated details to precise or figurative language, editing for clarity, and recognizing limits of evidence. These are challenge choices, not grade placements or measured ability levels.

The bank has 72 original questions: six per activity and level, including four original short reading passages. A round uses all six questions for its selected activity and level, with shuffled question and answer order. Deliberate replays repeat this small bank. Each question includes two optional hints and an explanation. Incorrect answers can be revised; hints or retries mark the answer as supported rather than independent. English uses a passage/context beside a single question, not Math's numeric grid, and has no timers.

Completing a round awards six English participation stars, including supported answers. Records track completed rounds, latest results, best independent-answer counts per activity/level, and three English badges. No stars are saved for partial rounds. Leaving or reloading a play route starts a fresh round at the saved English level; completed results and rewards persist. Replays can earn participation stars again. This is illustrative grades 3–5 enrichment with independent educator review pending, not complete standards coverage or a validated assessment.

Routes include `#english/vocabulary`, `#english/grammar`, `#english/reading`, their `/play` and `/results` routes, and `#english/trophies`. The older `#english/mission` link starts Reading Clues; `#english/results` still shows the original Garden Mystery starter-mission record without converting or deleting it. Invalid English subroutes return to the English hub. Add new content with stable IDs; do not silently reuse IDs for different questions. Change content versions and tests deliberately when changing the bank.

## Science Content

Three activities have four challenge levels each. The bank contains 240 contextual question instances built from 15 illustrative evidence scenarios and reusable question templates, not 240 independent experiments. Each activity/level has 20 questions across five scenarios; a round selects six and avoids the preceding six when possible. Option order is shuffled independently. Each task carries an objective, data context, explanation, two hints, feedback rationales, and relevant source references. New scenarios use stable IDs and bank version 2; their original classroom data is illustrative, not measured evidence or a live simulation.

Choose a challenge level on the Science menu, then select an investigation to start its six-question round immediately. Starting updates replay history; unfinished answers are not restored after leaving or reloading. The same level-then-activity flow applies to the other subjects.

To extend Science, update the scenarios and level-specific question definitions in `js/subjects/science.js`. Give new content stable IDs. Keep data, units, accepted answers, explanations, and hints consistent. Change bank versioning and tests deliberately when adding or retiring items. Do not silently reuse an existing ID for a different scientific question.

All data is explicitly illustrative. The content is grades 3–5 enrichment, not a complete standards-aligned curriculum or validated mastery assessment. Independent educator review and learner usability testing remain outstanding. External reference links are not endorsements or permission to copy source material.

## Computer Science Content

Robot Routes, Algorithm Adventures, Pattern Lab, Digital Detective, Binary Lightboard, Data Sorter, and Secret Code Studio each offer four selectable challenge levels. Algorithm Adventures covers ordering steps, finding and fixing bugs in step lists, repeats and if/otherwise rules, and testing edge cases. Each activity and level has six original challenges; rounds shuffle their order and choice answers. Robot Routes uses distinct boards with editable direction blocks, repeat counts, step-by-step execution, and collision checks. Pattern Lab also provides a small conditional-rule tester. Digital Detective covers input and output, privacy, respectful use, and checking information. Binary Lightboard uses on/off switches to build numbers. Data Sorter asks learners to calculate totals or changes from a table and rank players; the highest level also breaks ties alphabetically. Previous Data Sorter results remain available with their original questions. Secret Code Studio includes a letter-shift machine. The Pattern Lab and Secret Code Studio practice tools are available inside their rounds. The toy cipher is not password protection. Challenge levels are not grade placements.

Rounds are untimed. Hints and retries count as supported, while successful first attempts without hints count as independent. Each solved task saves Smart Stars credit. Completing a round saves its results. The round shows a neon robot-themed look with a star counter, a six-step challenge trail, and a robot buddy that reacts to hints and solves. Replays use the same small bank. Records are separate under `learningPlayground.coding.v1`; existing starter-mission records are retained. The old `#coding/mission` route starts Robot Routes, and `#coding/results` displays the old starter result. Activity routes are `#coding/robot`, `#coding/patterns`, `#coding/digital`, `#coding/bits`, `#coding/sorting`, and `#coding/cipher`, with `/play` and `/results` routes, plus `#coding/trophies`.

Content is illustrative grades 3–5 enrichment, not a complete standards-aligned curriculum or validated assessment. Independent educator review and learner usability testing remain outstanding.

## Number Jig And Future Puzzle Games

Number Jig appears as a tile on the Math menu and opens `#math/jig`. It lives in `js/subjects/puzzles.js`, not in the arithmetic `GAMES` registry, because its grids and checks are not question rounds. Puzzles are generated at random, so they are original rather than copied from printed puzzle books. Choosing a level or pressing New puzzle creates a new grid; solving one counts toward "Puzzles solved". The first solve of each puzzle without showing the answer earns one star per number in its bank, and the pet balance includes these stars. Revealing the answer closes that puzzle for star purposes, even if it is cleared and solved again. Jig stars are capped at 50 per local calendar day (the device's date); once today's 50 are used, puzzles can still be solved and count toward "Puzzles solved", but earn no stars until the next day. The pet cheer continues after the cap. Pet food costs 5 stars per growth point (Berry bowl: 5 stars for 1 growth; Rainbow snack: 10 stars for 2 growth). Saves made at the older rate of 2 stars per growth point remain valid. Jig progress, including today's star count, is stored under `learningPlayground.jig.v1`. When a Jig puzzle is solved, or a math, English, Science, or Computer Science round is finished, the virtual pet cheers in the message popup or results page.

To add another math puzzle type, put it in `js/subjects/puzzles.js` as a new engine with its own generator, pure checker, and renderer, then add a Math tile that routes to a new `#math/<key>` branch in `route()` in `js/app.js`. To add a letter puzzle (for example, a word jig), put it under English: reuse the string-based number-bank approach with a letter fill alphabet, and keep the generator and checker pure so `tests/puzzles.test.cjs`-style tests can cover them.

## Progress And Timers

Math retains `mathPlayground.v1`. Existing starter-mission records retain `learningPlayground.missions.v1`. English uses `learningPlayground.english.v1`; it does not import or alter starter-mission rewards. Science uses `learningPlayground.science.v1` and preserves an old Ramp Investigation as a legacy record without awarding retrospective stars. Computer Science uses `learningPlayground.coding.v1`. Each subject's progress, stars, levels, and records stay separate. The picker header totals all available subjects; a subject route shows only that subject's stars and record destination. Math and Computer Science track independent answers separately for Smart Stars.

Progress stays in the browser and origin. Use an exported backup to move from a local file to GitHub Pages. Writing responses in the retained future subjects are not saved. Storage-disabled play remains available with a warning.

Science rounds are untimed. Existing saved stopwatch/countdown results and timer preferences are retained for compatibility and remain available as historical trophy records; new rounds do not create timed records. Math timers are unchanged.

## Checks

With Node.js installed, run:

```sh
node --test tests/math.test.cjs tests/science.test.cjs tests/english.test.cjs tests/coding.test.cjs tests/activity-launch.test.cjs tests/pwa.test.cjs tests/puzzles.test.cjs
```

This checks every Math profile's bounds and regrouping, factor/quotient ranges, fraction constraints, answer correctness, future-rule mutation, mixed-game/timer inheritance, best-time isolation, Science bank integrity, scenario data ordering, randomized answer mapping, context diversity, replay selection, and English content, answer mapping, progress validation, award boundaries, persistence, and subject ordering. Browser testing should additionally cover Math regression, Science award boundaries, direct links and reloads, progress isolation, hints and retries, level selection and immediate launch, unavailable-subject routes, keyboard access, and phone/tablet/desktop layouts. Before publication, test direct hash links and reloads under a repository path such as `/playground/`, not only the site root.