'use strict';
const Backup = (() => {
  const APP = 'ollies-learning';
  const VERSION = 1;
  const PREFIXES = ['learningPlayground.', 'mathPlayground.'];

  function isProgressKey(key) {
    return PREFIXES.some(prefix => key.startsWith(prefix)) && !key.endsWith('.write');
  }

  function collect(storage) {
    const data = {};
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (isProgressKey(key)) data[key] = storage.getItem(key);
    }
    return data;
  }

  function buildFile(storage, now = new Date()) {
    return JSON.stringify({app: APP, version: VERSION, savedAt: now.toISOString(), data: collect(storage)}, null, 2);
  }

  function parseFile(text) {
    let file;
    try { file = JSON.parse(text); } catch (e) { throw new Error('That file is not a progress backup.'); }
    if (!file || file.app !== APP || file.version !== VERSION || !file.data || typeof file.data !== 'object' || Array.isArray(file.data)) {
      throw new Error("That file is not a progress backup from Ollie's Learning.");
    }
    const entries = Object.entries(file.data);
    if (!entries.length) throw new Error('The backup has no progress in it.');
    for (const [key, value] of entries) {
      if (!isProgressKey(key) || typeof value !== 'string') throw new Error('The backup contains unexpected data.');
      try { JSON.parse(value); } catch (e) { throw new Error('The backup contains damaged progress data.'); }
    }
    return {savedAt: typeof file.savedAt === 'string' ? file.savedAt : '', data: file.data};
  }

  function restore(storage, data) {
    Object.keys(collect(storage)).forEach(key => { if (!Object.hasOwn(data, key)) storage.removeItem(key); });
    Object.entries(data).forEach(([key, value]) => storage.setItem(key, value));
  }

  function download(text, filename) {
    const url = URL.createObjectURL(new Blob([text], {type: 'application/json'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function panel() {
    const status = document.createElement('p');
    status.setAttribute('role', 'status');
    status.className = 'quiet';
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.hidden = true;
    input.setAttribute('aria-label', 'Choose a progress backup file');

    const save = document.createElement('button');
    save.type = 'button';
    save.className = 'btn small';
    save.textContent = 'Save progress to a file';
    save.addEventListener('click', () => {
      try {
        const stamp = new Date().toISOString().slice(0, 10);
        download(buildFile(AppStore), `ollies-learning-progress-${stamp}.json`);
        status.textContent = 'Progress file saved. Keep it somewhere safe, like Files or iCloud Drive.';
      } catch (e) {
        status.textContent = 'Progress could not be saved to a file on this device.';
      }
    });

    const restoreButton = document.createElement('button');
    restoreButton.type = 'button';
    restoreButton.className = 'btn small';
    restoreButton.textContent = 'Restore progress from a file';
    restoreButton.addEventListener('click', () => input.click());

    input.addEventListener('change', async () => {
      const file = input.files && input.files[0];
      input.value = '';
      if (!file) return;
      let backup;
      try { backup = parseFile(await file.text()); }
      catch (e) { status.textContent = e.message; return; }
      const when = backup.savedAt ? new Date(backup.savedAt).toLocaleDateString() : 'an unknown date';
      if (!window.confirm(`Replace the progress on this device with the backup from ${when}? This can also replace progress on connected devices. Save a copy first.`)) {
        status.textContent = 'Restore cancelled. Your progress was not changed.';
        return;
      }
      try {
        restore(AppStore, backup.data);
        location.reload();
      } catch (e) {
        status.textContent = 'Progress could not be restored. Storage may be full or unavailable.';
      }
    });

    const section = document.createElement('section');
    section.className = 'backup-panel';
    section.setAttribute('aria-labelledby', 'backupTitle');
    const copy = document.createElement('div');
    copy.className = 'backup-copy';
    const title = document.createElement('b');
    title.id = 'backupTitle';
    title.textContent = 'Save or restore progress';
    const intro = document.createElement('small');
    intro.className = 'quiet';
    intro.textContent = 'Save a copy before you delete and re-add this app to the home screen.';
    copy.append(title, intro);
    const buttons = document.createElement('div');
    buttons.className = 'backup-actions';
    buttons.append(save, restoreButton, input);
    if (AppStore.getItem('ollie.recovery.v1')) {
      const recovery = document.createElement('button');
      recovery.type = 'button';
      recovery.className = 'btn small';
      recovery.textContent = 'Download pre-sync backup';
      recovery.onclick = () => download(AppStore.getItem('ollie.recovery.v1'), 'before-sync.json');
      buttons.append(recovery);
    }
    section.append(copy, buttons, status);
    return section;
  }

  return {download,buildFile, parseFile, restore, collect, panel};
})();
if (typeof module !== 'undefined') module.exports = Backup;
