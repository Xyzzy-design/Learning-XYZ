'use strict';
// Number Jig: fill the white squares with digits 1–9 so every across and down run
// (two or more squares) matches the number bank exactly. Puzzles are generated here,
// so they are original rather than copied from printed puzzle books.
const PuzzleJig = (() => {
  const KEY = 'learningPlayground.jig.v1';
  const DIGIT_RE = /^[1-9]$/;
  const DAILY_STAR_CAP = 50;
  const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
  const LEVELS = [
    {size: 5, black: 0.22, given: 0.3, minRuns: 6, name: 'Starter', desc: '5 × 5 grid'},
    {size: 6, black: 0.28, given: 0.2, minRuns: 8, name: 'Explorer', desc: '6 × 6 grid'},
    {size: 7, black: 0.3, given: 0.12, minRuns: 10, name: 'Challenger', desc: '7 × 7 grid'},
    {size: 8, black: 0.32, given: 0.08, minRuns: 12, name: 'Master', desc: '8 × 8 grid'},
  ];
  let api = null;
  let state = null;
  let gridCells = [];
  let statusEl = null;
  let countEl = null;
  let chipEls = [];
  let bankCountEl = null;

  const clampLevel = n => Math.min(LEVELS.length, Math.max(1, parseInt(n, 10) || 1));
  const byLengthThenValue = (a, b) => a.length - b.length || (a < b ? -1 : a > b ? 1 : 0);

  // Every maximal run of two or more white squares, across and down.
  function findRuns(isWhite, size) {
    const runs = [];
    const scan = cellAt => {
      for (let i = 0; i < size; i++) {
        let run = [];
        for (let j = 0; j <= size; j++) {
          if (j < size && isWhite(...cellAt(i, j))) run.push(cellAt(i, j));
          else {
            if (run.length >= 2) runs.push({cells: run});
            run = [];
          }
        }
      }
    };
    scan((i, j) => [i, j]);
    scan((i, j) => [j, i]);
    return runs;
  }

  // Random black squares, then black out any white square that would not sit in a run of two.
  function makeBlackMask(size, pBlack, rand) {
    const black = Array.from({length: size}, () => Array.from({length: size}, () => rand() < pBlack));
    let changed = true;
    while (changed) {
      changed = false;
      for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
        if (black[r][c]) continue;
        const linked = (c > 0 && !black[r][c - 1]) || (c < size - 1 && !black[r][c + 1]) ||
          (r > 0 && !black[r - 1][c]) || (r < size - 1 && !black[r + 1][c]);
        if (!linked) { black[r][c] = true; changed = true; }
      }
    }
    return black;
  }

  function generatePuzzle(level, rand = Math.random) {
    const index = clampLevel(level) - 1;
    const cfg = LEVELS[index];
    let puzzle = null;
    for (let attempt = 0; attempt < 500; attempt++) {
      const black = makeBlackMask(cfg.size, cfg.black, rand);
      const solution = black.map(row => row.map(isBlack => isBlack ? null : String(1 + Math.floor(rand() * 9))));
      const bank = findRuns((r, c) => solution[r][c] !== null, cfg.size)
        .map(run => run.cells.map(([r, c]) => solution[r][c]).join(''))
        .sort(byLengthThenValue);
      const cells = solution.map((row, r) => row.map((value, c) =>
        value === null ? null : {given: rand() < cfg.given ? value : ''}));
      puzzle = {level: index + 1, size: cfg.size, cells, solution, bank};
      if (bank.length >= cfg.minRuns) break;
    }
    return puzzle;
  }

  // entries[r][c] is '' or a digit string. Pure: no DOM access.
  function checkEntries(puzzle, entries) {
    const {size, cells} = puzzle;
    const valueAt = (r, c) => (entries[r] && entries[r][c]) || '';
    const isWhite = (r, c) => cells[r][c] !== null;
    const whites = [];
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (isWhite(r, c)) whites.push([r, c]);
    const filled = whites.every(([r, c]) => DIGIT_RE.test(valueAt(r, c)));
    const givensOk = whites.every(([r, c]) => !cells[r][c].given || valueAt(r, c) === cells[r][c].given);
    const remaining = new Map();
    for (const value of puzzle.bank) remaining.set(value, (remaining.get(value) || 0) + 1);
    const runs = findRuns(isWhite, size).map(({cells: list}) => {
      const value = list.map(([r, c]) => valueAt(r, c)).join('');
      const count = remaining.get(value) || 0;
      const ok = /^[1-9]+$/.test(value) && value.length === list.length && count > 0;
      if (ok) remaining.set(value, count - 1);
      return {cells: list, value, ok};
    });
    const solved = filled && givensOk && runs.length === puzzle.bank.length && runs.every(run => run.ok);
    return {filled, givensOk, solved, runs};
  }

  // Which bank chips are crossed off. manual[i] is true or false after the player taps chip i;
  // null means the chip follows the grid. Each completed run crosses off one matching chip.
  function crossedFlags(puzzle, entries, manual) {
    const completed = new Map();
    for (const run of checkEntries(puzzle, entries).runs) {
      if (/^[1-9]+$/.test(run.value) && run.value.length === run.cells.length) {
        completed.set(run.value, (completed.get(run.value) || 0) + 1);
      }
    }
    const groups = new Map();
    puzzle.bank.forEach((value, i) => {
      if (!groups.has(value)) groups.set(value, []);
      groups.get(value).push(i);
    });
    const flags = puzzle.bank.map((_, i) => manual[i] === true);
    for (const [value, indexes] of groups) {
      let need = Math.min(completed.get(value) || 0, indexes.length) -
        indexes.filter(i => manual[i] === true).length;
      for (const i of indexes) {
        if (need <= 0) break;
        if (manual[i] !== true && manual[i] !== false) {
          flags[i] = true;
          need -= 1;
        }
      }
    }
    return flags;
  }

  const isPuzzle = p => p && Number.isInteger(p.size) && p.size >= LEVELS[0].size && p.size <= LEVELS[LEVELS.length - 1].size &&
    Array.isArray(p.cells) && p.cells.length === p.size && Array.isArray(p.solution) && Array.isArray(p.bank);

  function freshEntries(puzzle) {
    return puzzle.cells.map(row => row.map(cell => cell === null ? '' : cell.given));
  }

  function restoreEntries(puzzle, saved) {
    return puzzle.cells.map((row, r) => row.map((cell, c) => {
      if (cell === null) return '';
      if (cell.given) return cell.given;
      const value = saved[r] && saved[r][c];
      return DIGIT_RE.test(value) ? value : '';
    }));
  }

  // Local calendar date, so the daily limit resets at the device's midnight.
  function todayKey(now = new Date()) {
    const pad = n => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  }

  // Stars already earned today; a stored count from an earlier day no longer applies.
  function starsToday(current = state, day = todayKey()) {
    return current && current.day === day ? current.dayStars : 0;
  }

  function newState(level) {
    const puzzle = generatePuzzle(level);
    return {level: puzzle.level, puzzle, entries: freshEntries(puzzle), manual: puzzle.bank.map(() => null),
      revealed: false, counted: false, solved: 0, stars: 0, petEarned: 0, day: null, dayStars: 0};
  }

  function loadState() {
    let saved = null;
    try { saved = JSON.parse(AppStore.getItem(KEY)); } catch (e) { saved = null; }
    if (!saved || typeof saved !== 'object' || !isPuzzle(saved.puzzle) || !Array.isArray(saved.entries)) {
      return newState(1);
    }
    const solved = Number.isSafeInteger(saved.solved) && saved.solved >= 0 ? saved.solved : 0;
    const stars = Number.isSafeInteger(saved.stars) && saved.stars >= 0 ? saved.stars : 0;
    const petEarned = Number.isSafeInteger(saved.petEarned) && saved.petEarned >= 0 ? saved.petEarned : stars;
    const day = typeof saved.day === 'string' && DAY_RE.test(saved.day) ? saved.day : null;
    const dayStars = Number.isSafeInteger(saved.dayStars) && saved.dayStars >= 0 ? Math.min(saved.dayStars, DAILY_STAR_CAP) : 0;
    const bankLength = saved.puzzle.bank.length;
    const manual = Array.isArray(saved.manual) && saved.manual.length === bankLength
      ? saved.manual.map(v => (v === true || v === false ? v : null))
      : saved.puzzle.bank.map(() => null);
    return {
      level: clampLevel(saved.level),
      puzzle: saved.puzzle,
      entries: restoreEntries(saved.puzzle, saved.entries),
      manual,
      revealed: saved.revealed === true,
      counted: saved.counted === true,
      solved,
      stars,
      petEarned,
      day,
      dayStars,
    };
  }

  function save() {
    try { AppStore.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage unavailable */ }
  }

  function setStatus(message) {
    if (statusEl) statusEl.textContent = message;
  }

  function writeCells() {
    const {size, cells} = state.puzzle;
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
      const input = gridCells[r] && gridCells[r][c];
      if (!input) continue;
      input.value = state.entries[r][c];
      input.classList.remove('jig-bad');
    }
  }

  function onDigit(input, r, c) {
    const digit = input.value.replace(/[^1-9]/g, '').slice(-1);
    input.value = digit;
    state.entries[r][c] = digit;
    input.classList.remove('jig-bad');
    save();
    refreshChips();
    if (digit) {
      const inputs = [...input.closest('.jig-grid').querySelectorAll('input:not([readonly])')];
      const next = inputs[inputs.indexOf(input) + 1];
      if (next) next.focus();
    }
  }

  function check() {
    const result = checkEntries(state.puzzle, state.entries);
    const {size} = state.puzzle;
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (gridCells[r] && gridCells[r][c]) gridCells[r][c].classList.remove('jig-bad');
    const wrong = result.runs.filter(run => !run.ok && run.value.length === run.cells.length);
    for (const run of wrong) for (const [r, c] of run.cells) gridCells[r][c].classList.add('jig-bad');
    if (result.solved) {
      if (!state.revealed && !state.counted) {
        const today = todayKey();
        const alreadyToday = starsToday(state, today);
        const bankSize = state.puzzle.bank.length;
        const earned = Math.max(0, Math.min(bankSize, DAILY_STAR_CAP - alreadyToday));
        state.counted = true;
        const before = challenges();
        state.solved += 1;
        const unlocked = newAwards(before,challenges());
        state.day = today;
        state.dayStars = alreadyToday + earned;
        state.stars = Math.min(Number.MAX_SAFE_INTEGER, state.stars + earned);
        state.petEarned = Math.min(Number.MAX_SAFE_INTEGER, state.petEarned + earned);
        save();
        if (typeof api.updateHeader === 'function') api.updateHeader();
        if (countEl) countEl.textContent = countText();
        if (earned === bankSize) setStatus(`Solved! You earned ${earned} ⭐ for this puzzle. Try a New puzzle for another one.`);
        else if (earned > 0) setStatus(`Solved! You earned ${earned} ⭐, which reaches today's limit of ${DAILY_STAR_CAP} stars. Puzzles still count as solved; more stars come back tomorrow.`);
        else setStatus(`Solved! You already reached today's limit of ${DAILY_STAR_CAP} stars, so this puzzle earns none. Keep practising; stars come back tomorrow.`);
        if (unlocked) statusEl.append(api.el('strong',{class:'award-news'},unlocked));
        const cheer = typeof api.cheer === 'function' ? api.cheer('Amazing, you solved the Number Jig!') : null;
        if (cheer) statusEl.after(cheer);
      } else {
        setStatus('Solved! Every number matches the bank. Try a New puzzle for another one. Stars are only earned for puzzles you solve without showing the answer.');
      }
      api.SND.puzzle();
      api.confetti();
      return;
    }
    if (!result.filled) setStatus('Keep going: fill every white square with a digit from 1 to 9.');
    else if (wrong.length) setStatus('Not yet. Red squares are in a number that is not in the bank.');
    else setStatus('Not yet. Every number so far is in the bank, but some numbers are still missing.');
    api.SND.bad();
  }

  function clearAll() {
    state.entries = freshEntries(state.puzzle);
    state.manual = state.puzzle.bank.map(() => null);
    state.revealed = false;
    save();
    writeCells();
    refreshChips();
    setStatus('Cleared. The given digits stay in place.');
  }

  function reveal() {
    state.entries = state.puzzle.solution.map(row => row.map(value => value || ''));
    state.revealed = true;
    state.counted = true;
    save();
    writeCells();
    refreshChips();
    setStatus('Here is one answer. Start a New puzzle to practise on your own.');
  }

  // Shows which bank numbers are used: completed runs cross them off automatically,
  // and tapping a chip overrides that until Clear or a New puzzle.
  function refreshChips() {
    if (!state || !chipEls.length) return;
    const flags = crossedFlags(state.puzzle, state.entries, state.manual);
    chipEls.forEach((chip, i) => {
      chip.classList.toggle('jig-crossed', flags[i]);
      chip.setAttribute('aria-pressed', String(flags[i]));
    });
    if (bankCountEl) {
      const crossed = flags.filter(Boolean).length;
      bankCountEl.textContent = `Crossed off: ${crossed} of ${flags.length}`;
    }
  }

  function toggleChip(i) {
    const flags = crossedFlags(state.puzzle, state.entries, state.manual);
    const nowCrossed = !flags[i];
    api.SND.switch(nowCrossed);
    const autoFlags = crossedFlags(state.puzzle, state.entries, state.puzzle.bank.map(() => null));
    state.manual[i] = nowCrossed === autoFlags[i] ? null : nowCrossed;
    save();
    refreshChips();
    setStatus(`${state.puzzle.bank[i]} ${nowCrossed ? 'crossed off' : 'back in the bank'}.`);
  }


  function newPuzzle(level = state.level) {
    state = {...newState(level), solved: state.solved, stars: state.stars, petEarned: state.petEarned,
      day: state.day, dayStars: state.dayStars};
    save();
    render();
    setStatus('New puzzle ready. Fill the squares.');
  }

  function countText() {
    return `Puzzles solved: ${state.solved} · Stars earned: ${state.stars} · Today: ${starsToday(state)} of ${DAILY_STAR_CAP} stars`;
  }

  function render() {
    const {puzzle} = state;
    const {size, cells} = puzzle;
    gridCells = [];
    const grid = api.el('div', {class: 'jig-grid', style: `grid-template-columns:repeat(${size},1fr)`,
      role: 'group', 'aria-label': 'Number Jig grid'});
    for (let r = 0; r < size; r++) {
      gridCells.push([]);
      for (let c = 0; c < size; c++) {
        if (cells[r][c] === null) {
          grid.append(api.el('div', {class: 'jig-black', 'aria-hidden': 'true'}));
          gridCells[r].push(null);
          continue;
        }
        const given = Boolean(cells[r][c].given);
        const input = api.el('input', {class: 'jig-cell' + (given ? ' jig-given' : ''), type: 'text', inputmode: 'numeric',
          maxlength: '1', autocomplete: 'off', 'aria-label': `Row ${r + 1}, column ${c + 1}${given ? ', given' : ''}`,
          oninput: event => onDigit(event.target, r, c)});
        input.value = state.entries[r][c];
        if (given) input.readOnly = true;
        gridCells[r].push(input);
        grid.append(input);
      }
    }

    const byLength = new Map();
    puzzle.bank.forEach((value, index) => {
      if (!byLength.has(value.length)) byLength.set(value.length, []);
      byLength.get(value.length).push({value, index});
    });
    chipEls = [];
    const bankChips = [...byLength.entries()].map(([length, items]) =>
      api.el('div', {class: 'jig-chips', role: 'group', 'aria-label': `${length}-digit numbers`},
        api.el('b', {}, `${length} digits:`),
        ...items.map(({value, index}) => {
          const chip = api.el('button', {class: 'jig-chip', type: 'button', 'aria-pressed': 'false',
            onclick: () => toggleChip(index)}, value);
          chipEls[index] = chip;
          return chip;
        })));

    statusEl = api.el('p', {class: 'jig-status', role: 'status', 'aria-live': 'polite'});
    const levelButtons = LEVELS.map((l, i) => Activities.labeled(api.el('button', {class: 'btn small jig-level' + (state.level === i + 1 ? ' sel' : ''),
      'aria-pressed': String(state.level === i + 1), onclick: () => newPuzzle(i + 1)}),'jig',i+1,`Level ${i+1}`));

    api.$('#game').replaceChildren(
      api.el('div', {class: 'bar'}, api.el('button', {class: 'btn small', onclick: () => api.navigate('math')}, '← Math'),
        api.el('h1', {}, '🔢 Number Jig'),Guide.tutorial('jig'),Activities.favorite('jig')),
      api.el('p', {class: 'quiet'}, 'Fill every white square with a digit from 1 to 9. Each run of two or more squares across or down makes a number. Together, those numbers must be exactly the numbers in the bank, and each bank number is used once.'),
      api.el('div', {class: 'row', role: 'group', 'aria-label': 'Choose a level'}, ...levelButtons),
      grid,
      api.el('section', {class: 'jig-bank', 'aria-labelledby': 'jigBankTitle'},
        api.el('h2', {id: 'jigBankTitle'}, `Number bank (${puzzle.bank.length})`),
        ...bankChips,
        bankCountEl = api.el('p', {class: 'quiet jig-count'}, '')),
      api.el('div', {class: 'row'},
        api.el('button', {class: 'btn', onclick: check}, 'Check'),
        api.el('button', {class: 'btn', onclick: clearAll}, 'Clear'),
        api.el('button', {class: 'btn', onclick: reveal}, 'Show answer'),
        api.el('button', {class: 'btn', onclick: () => newPuzzle()}, 'New puzzle')),
      statusEl,
      countEl = api.el('p', {class: 'quiet'}, countText()));
    writeCells();
    refreshChips();
  }

  function init(apiObject) {
    api = apiObject;
  }

  function open() {
    if (!api) return;
    if (!state) state = loadState();
    render();
    api.show('game');
    api.focusHeading();
  }

  // Spendable stars, read the same way other subjects expose theirs to the pet.
  function petEarnedTotal() {
    if (!state) state = loadState();
    return state.petEarned;
  }

  // Lifetime stars, shown on the Math trophy page.
  function starsTotal() {
    if (!state) state = loadState();
    return state.stars;
  }

  function challenges() {
    if (!state) state = loadState();
    return [25,100,250].map((goal,i) => challenge(['Grid Scout','Grid Expert','Grid Legend'][i],
      ['🔎','💎','🏰'][i], 'Solve ' + goal + ' puzzles without showing the answer.', state.solved,goal));
  }

  return {init, challenges, open, generatePuzzle, checkEntries, crossedFlags, findRuns, petEarnedTotal, starsTotal, starsToday, todayKey, DAILY_STAR_CAP};
})();
