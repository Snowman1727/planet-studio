import { t } from './i18n.js';
import { coordinatesFromDirection, directionFromCoordinates } from './object-edit.js';

export function bindLineBrush({ store, scene, getLocale, getType, enabled, onStart, onComplete, announce }) {
  const $ = id => document.getElementById(id);
  const fields = ['start', 'end'].flatMap(point => ['latitude', 'longitude'].map(axis => $(`line-${point}-${axis}`)));
  let active = false;
  let hovering = null;
  let result = null;
  let error = null;
  function read(point) {
    const inputs = ['latitude', 'longitude'].map(axis => $(`line-${point}-${axis}`));
    if (inputs.every(input => input.value === '')) return null;
    if (inputs.some(input => input.value.trim() === '' || !input.validity.valid)) throw new Error('invalidLine');
    return directionFromCoordinates(...inputs.map(input => Number(input.value)));
  }
  const options = (start, end) => ({ type: getType(), start, end, spacing: Number($('line-spacing').value) });
  function render() {
    $('line-options').hidden = !active;
    $('stage').dataset.arrangement = active ? 'line' : 'area';
    $('line-spacing-value').value = `${$('line-spacing').value}°`;
    for (const input of [...fields, $('line-spacing')]) input.disabled = !enabled();
    result = null; error = null;
    let start = null, end = null;
    if (active && enabled()) {
      try {
        start = read('start'); end = read('end');
        if (start && (end || hovering)) result = store.previewLine(options(start, end || hovering));
      } catch (failure) { error = failure.code || failure.message; }
    }
    scene?.linePreview(result?.objects ?? [], result?.points ?? (start ? [start] : []));
    $('confirm-line').disabled = !active || !enabled() || !end || !result?.objects.length || Boolean(error);
    $('cancel-line').disabled = !active || !enabled() || fields.every(input => input.value === '') && !hovering;
    const key = error ? ['lineAmbiguous', 'lineBusy'].includes(error) ? error : 'invalidLine'
      : result ? 'lineSummary' : start ? 'lineEndPending' : 'lineStartPending';
    $('line-feedback').textContent = t(getLocale(), key, { count: result?.objects.length, blocked: result?.blocked, limited: result?.limited });
    $('line-feedback').dataset.error = String(Boolean(error));
  }
  function cancel() {
    fields.forEach(input => { input.value = ''; });
    hovering = null;
    render();
  }
  function write(point, direction) {
    const values = coordinatesFromDirection(direction);
    for (const axis of ['latitude', 'longitude']) $(`line-${point}-${axis}`).value = values[axis].toFixed(6);
  }
  fields.forEach(input => input.addEventListener('input', () => { hovering = null; render(); }));
  $('line-spacing').addEventListener('input', render);
  $('cancel-line').addEventListener('click', () => { cancel(); announce('lineCanceled'); });
  $('confirm-line').addEventListener('click', () => {
    if (!active || !enabled()) return;
    try {
      const start = read('start'), end = read('end');
      const changed = store.commitLine(options(start, end));
      cancel();
      onComplete(changed ? 'lineDone' : 'noChange');
    } catch (failure) {
      announce(['lineAmbiguous', 'lineBusy'].includes(failure.code) ? failure.code : 'invalidLine', true);
      render();
    }
  });
  render();
  return {
    get active() { return active; },
    setActive(value) { active = Boolean(value); cancel(); if (active) onStart(); },
    pick(direction) {
      if (!active || !enabled() || !direction) return;
      onStart();
      let start;
      try { start = read('start'); } catch { /* A new pick replaces an invalid start. */ }
      write(start ? 'end' : 'start', direction);
      hovering = null;
      render();
    },
    hover(direction) { if (!active || !enabled()) return; hovering = direction; render(); },
    rotate() { hovering = null; render(); },
    cancel, render,
  };
}
