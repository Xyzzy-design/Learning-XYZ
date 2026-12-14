'use strict';
const MoneyManagement = (() => {
  const KEY = 'learningPlayground.money.v1';
  const TYPES = {
    starting: {label: 'Starting balance', sign: 1},
    earned: {label: 'Earned', sign: 1},
    gift: {label: 'Gift', sign: 1},
    spent: {label: 'Spent', sign: -1},
  };
  let H = {};
  let state = {version: 1, entries: [], goal: null};
  let ready = false;
  let storageMessage = '';

  function parseAmount(value) {
    const match = String(value).trim().match(/^(\d+)(?:\.(\d{1,2}))?$/);
    if (!match) return null;
    const cents = Number(match[1]) * 100 + Number((match[2] || '').padEnd(2, '0'));
    return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
  }

  function formatMoney(cents) {
    return new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD'}).format(cents / 100);
  }

  function validDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }

  function balanceCents(entries) {
    return entries.reduce((balance, entry) => balance + TYPES[entry.type].sign * entry.cents, 0);
  }

  function normalize(saved) {
    if (!saved || saved.version !== 1 || !Array.isArray(saved.entries) || saved.entries.length > 5000) return null;
    const ids = new Set();
    let startingCount = 0;
    for (const entry of saved.entries) {
      if (!entry || typeof entry.id !== 'string' || !entry.id || ids.has(entry.id) ||
          !Object.hasOwn(TYPES, entry.type) || !Number.isSafeInteger(entry.cents) || entry.cents <= 0 ||
          typeof entry.description !== 'string' || entry.description.length > 80 || !validDate(entry.date)) return null;
      ids.add(entry.id);
      if (entry.type === 'starting') startingCount++;
    }
    const balance = balanceCents(saved.entries);
    if (startingCount > 1 || !Number.isSafeInteger(balance) || balance < 0) return null;
    let goal = null;
    if (saved.goal != null) {
      if (!saved.goal || typeof saved.goal.title !== 'string' || !saved.goal.title.trim() ||
          saved.goal.title.length > 50 || !Number.isSafeInteger(saved.goal.targetCents) || saved.goal.targetCents <= 0) return null;
      goal = {title: saved.goal.title.trim(), targetCents: saved.goal.targetCents};
    }
    return {version: 1, entries: saved.entries, goal};
  }

  function load() {
    state = {version: 1, entries: [], goal: null};
    ready = false;
    storageMessage = '';
    try {
      const saved = localStorage.getItem(KEY);
      if (saved == null) { ready = true; return; }
      const parsed = JSON.parse(saved);
      const normalized = normalize(parsed);
      if (!normalized) throw new Error('Invalid saved money records.');
      state = normalized;
      ready = true;
    } catch (error) {
      ready = false;
      storageMessage = 'Money records could not be read. They have not been changed; check this device’s saved data before continuing.';
    }
  }

  function save(next) {
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
      state = next;
      storageMessage = '';
      return true;
    } catch (error) {
      storageMessage = 'This device could not save the money record. No changes were made.';
      return false;
    }
  }

  function localDate() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }

  function uniqueId() {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  }

  function entryForm(message = '') {
    const type = H.el('select', {name: 'type', class: 'money-field', 'aria-label': 'Record type'},
      Object.entries(TYPES).filter(([key]) => key !== 'starting' || !state.entries.some(entry => entry.type === 'starting'))
        .map(([key, value]) => H.el('option', {value: key}, value.label)));
    const description = H.el('input', {name: 'description', class: 'money-field', maxlength: '80', type: 'text',
      placeholder: 'What was it for?', 'aria-label': 'What was it for?'});
    const amount = H.el('input', {name: 'amount', class: 'money-field', type: 'text', inputmode: 'decimal',
      placeholder: '0.00', autocomplete: 'off', 'aria-label': 'Amount in dollars'});
    const date = H.el('input', {name: 'date', class: 'money-field', type: 'date', value: localDate(), 'aria-label': 'Date'});
    const status = H.el('p', {class: 'money-status', role: 'status'}, message);
    const form = H.el('form', {class: 'money-form', onsubmit: event => {
      event.preventDefault();
      const cents = parseAmount(amount.value);
      const kind = type.value;
      if (!Object.hasOwn(TYPES, kind)) { status.textContent = 'Choose a valid entry type.'; type.focus(); return; }
      const note = kind === 'starting' && !description.value.trim() ? 'Money already saved' : description.value.trim();
      if (!cents) { status.textContent = 'Enter an amount greater than $0.00, using up to two decimal places.'; amount.focus(); return; }
      if (!note) { status.textContent = 'Add a short note so you remember what this entry was for.'; description.focus(); return; }
      if (note.length > 80) { status.textContent = 'Keep the note to 80 characters or fewer.'; description.focus(); return; }
      if (!validDate(date.value)) { status.textContent = 'Choose a valid date for this entry.'; date.focus(); return; }
      if (kind === 'starting' && state.entries.some(entry => entry.type === 'starting')) {
        status.textContent = 'A starting balance has already been recorded.'; return;
      }
      if (kind === 'spent' && cents > balanceCents(state.entries)) {
        status.textContent = 'That amount is more than the recorded balance. Check the amount or record money first.'; amount.focus(); return;
      }
      if (state.entries.length >= 5000) { status.textContent = 'This record has reached its entry limit. Save a backup before continuing.'; return; }
      const entry = {id: uniqueId(), type: kind, cents, description: note, date: date.value};
      const next = {...state, entries: [...state.entries, entry]};
      if (!Number.isSafeInteger(balanceCents(next.entries))) { status.textContent = 'That amount is too large to add safely.'; amount.focus(); return; }
      if (save(next)) render(messageFor(entry));
      else status.textContent = storageMessage;
    }},
      H.el('label', {}, 'Type', type),
      H.el('label', {}, 'Amount ($)', amount),
      H.el('label', {}, 'Note', description),
      H.el('label', {}, 'Date', date),
      H.el('button', {class: 'btn money-button', type: 'submit'}, 'Record money'),
      status);
    return form;
  }

  function messageFor(entry) {
    return `${TYPES[entry.type].label} recorded. Current balance: ${formatMoney(balanceCents(state.entries))}.`;
  }

  function goalPanel(message = '') {
    const title = H.el('input', {name: 'goalTitle', class: 'money-field', maxlength: '50', type: 'text',
      value: state.goal?.title || '', placeholder: 'What are you saving for?', 'aria-label': 'Savings goal'});
    const target = H.el('input', {name: 'goalTarget', class: 'money-field', type: 'text', inputmode: 'decimal',
      value: state.goal ? (state.goal.targetCents / 100).toFixed(2) : '', placeholder: '0.00',
      autocomplete: 'off', 'aria-label': 'Goal amount in dollars'});
    const status = H.el('p', {class: 'money-status', role: 'status'}, message);
    const form = H.el('form', {class: 'money-goal-form', onsubmit: event => {
      event.preventDefault();
      if (!title.value.trim() && !target.value.trim() && state.goal) {
        if (save({...state, goal: null})) render('Savings goal removed.');
        else status.textContent = storageMessage;
        return;
      }
      const cents = parseAmount(target.value);
      if (!title.value.trim() || title.value.trim().length > 50) {
        status.textContent = 'Add a goal name of up to 50 characters.'; title.focus(); return;
      }
      if (!cents) { status.textContent = 'Enter a goal amount greater than $0.00.'; target.focus(); return; }
      if (save({...state, goal: {title: title.value.trim(), targetCents: cents}})) render('Savings goal saved.');
      else status.textContent = storageMessage;
    }},
      H.el('label', {}, 'Goal', title),
      H.el('label', {}, 'Target ($)', target),
      H.el('button', {class: 'btn money-button', type: 'submit'}, state.goal ? 'Update goal' : 'Set a savings goal'),
      state.goal ? H.el('small', {class: 'money-hint'}, 'Clear both fields and choose Update goal to remove this goal.') : null,
      status);
    const root = H.el('section', {class: 'money-panel', 'aria-labelledby': 'moneyGoalTitle'},
      H.el('h2', {id: 'moneyGoalTitle'}, state.goal ? 'Savings goal' : 'Want to save for something?'),
      state.goal ? goalProgress() : H.el('p', {}, 'A goal can make it easier to plan what to save for.'),
      form);
    return root;
  }

  function goalProgress() {
    const balance = Math.max(0, balanceCents(state.entries));
    const percent = Math.min(100, Math.round(balance / state.goal.targetCents * 100));
    return H.el('div', {class: 'money-goal-progress'},
      H.el('p', {}, `Saving for ${state.goal.title}`),
      H.el('progress', {max: '100', value: String(percent), 'aria-label': `Savings goal ${percent}% complete`}),
      H.el('p', {class: 'money-hint'}, `${formatMoney(balance)} of ${formatMoney(state.goal.targetCents)} · ${percent}%`),
      H.el('small', {class: 'money-hint'}, 'Progress uses the current balance; money is not set aside separately.'));
  }

  function ledger() {
    const entries = [...state.entries].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
    if (!entries.length) return H.el('p', {class: 'money-empty'}, 'No money entries yet. A parent can add a starting balance or record money earned, a gift, or spending.');
    return H.el('ol', {class: 'money-ledger'}, entries.map(entry => {
      const type = TYPES[entry.type];
      const amount = type.sign * entry.cents;
      return H.el('li', {class: 'money-entry'},
        H.el('div', {class: 'money-entry-copy'},
          H.el('strong', {}, type.label),
          H.el('span', {}, entry.description),
          H.el('time', {datetime: entry.date}, new Date(`${entry.date}T00:00:00`).toLocaleDateString())),
        H.el('span', {class: `money-amount ${amount < 0 ? 'money-debit' : 'money-credit'}`},
          `${amount < 0 ? '−' : '+'}${formatMoney(Math.abs(amount))}`),
        H.el('button', {class: 'money-remove', type: 'button', 'aria-label': `Remove ${type.label.toLowerCase()} entry: ${entry.description}`,
          onclick: () => removeEntry(entry.id)}, 'Remove'));
    }));
  }

  function removeEntry(id) {
    const entry = state.entries.find(item => item.id === id);
    if (!entry || !confirm(`Remove this ${TYPES[entry.type].label.toLowerCase()} entry? The balance will change.`)) return;
    const entries = state.entries.filter(item => item.id !== id);
    if (balanceCents(entries) < 0) {
      render('This entry cannot be removed because the remaining spending would exceed the recorded balance.');
      return;
    }
    if (save({...state, entries})) render('Entry removed. The balance has been updated.');
    else render(storageMessage);
  }

  function render(message = '') {
    const root = H.$('#money');
    const balance = balanceCents(state.entries);
    root.replaceChildren(
      H.el('div', {class: 'money-bar'},
        H.el('button', {class: 'btn small', onclick: () => H.navigate('subjects')}, '← Home'),
        H.el('h1', {tabindex: '-1'}, 'Money Management')),
      H.el('p', {class: 'money-disclaimer'}, 'A parent-managed record only. This app does not hold, move, or verify money.'),
      !ready ? H.el('p', {class: 'money-error', role: 'alert'}, storageMessage) :
        H.el('div', {class: 'money-layout'},
          H.el('div', {class: 'money-main'},
            H.el('section', {class: 'money-balance', 'aria-label': 'Current recorded balance'},
              H.el('span', {}, 'Current balance'),
              H.el('strong', {}, formatMoney(balance))),
            H.el('section', {class: 'money-panel', 'aria-labelledby': 'moneyRecordTitle'},
              H.el('h2', {id: 'moneyRecordTitle'}, 'Record money'),
              H.el('p', {class: 'money-hint'}, 'Parents can record daily earnings, gifts, and spending here.'),
              entryForm(message)),
            goalPanel()),
          H.el('section', {class: 'money-panel money-history', 'aria-labelledby': 'moneyHistoryTitle'},
            H.el('h2', {id: 'moneyHistoryTitle'}, 'Money history'),
            ledger())));
    H.show('money');
    H.focusHeading();
  }

  function handleRoute(path) {
    if (path !== 'money') return false;
    render();
    return true;
  }

  function init(helpers) {
    H = helpers;
    load();
  }

  return {init, handleRoute, parseAmount, formatMoney, balanceCents, normalize};
})();
if (typeof module !== 'undefined') module.exports = MoneyManagement;
