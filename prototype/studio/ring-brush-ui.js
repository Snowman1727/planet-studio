import { t } from './i18n.js';
import { coordinatesFromDirection, directionFromCoordinates } from './object-edit.js';

export function bindRingBrush({ store, scene, getLocale, getType, enabled, onStart, onComplete, announce }) {
  const $ = id => document.getElementById(id);
  const fields = ['latitude', 'longitude'].map(axis => $(`ring-center-${axis}`));
  let active = false;
  let hovering = null;
  function read() {
    if (fields.every(input => input.value === '')) return null;
    if (fields.some(input => input.value.trim() === '' || !input.validity.valid)) throw new Error('invalidRing');
    return directionFromCoordinates(...fields.map(input => Number(input.value)));
  }
  const options = center => ({ type: getType(), center, radius: Number($('ring-radius').value), spacing: Number($('ring-spacing').value) });
  function render() {
    $('ring-options').hidden = !active;
    if (active) $('stage').dataset.arrangement = 'ring';
    for (const id of ['ring-radius', 'ring-spacing']) {
      $(`${id}-value`).value = `${$(id).value}°`;
      $(id).disabled = !enabled();
    }
    fields.forEach(input => { input.disabled = !enabled(); });
    let center = null, result = null, error = null;
    if (active && enabled()) {
      try {
        center = read();
        if (center || hovering) result = store.previewRing(options(center || hovering));
      } catch (failure) { error = failure.code || failure.message; }
    }
    if (active) scene?.linePreview(result?.objects ?? [], result?.points ?? [], center ? [center] : hovering ? [hovering] : []);
    $('confirm-ring').disabled = !active || !enabled() || !center || !result?.objects.length || Boolean(error);
    $('cancel-ring').disabled = !active || !enabled() || fields.every(input => input.value === '') && !hovering;
    const key = error ? ['ringTooSparse', 'lineBusy'].includes(error) ? error : 'invalidRing'
      : result ? 'lineSummary' : 'ringCenterPending';
    $('ring-feedback').textContent = t(getLocale(), key, { count: result?.objects.length, blocked: result?.blocked, limited: result?.limited });
    $('ring-feedback').dataset.error = String(Boolean(error));
  }
  function cancel() {
    fields.forEach(input => { input.value = ''; });
    hovering = null;
    render();
  }
  fields.forEach(input => input.addEventListener('input', () => { hovering = null; render(); }));
  for (const id of ['ring-radius', 'ring-spacing']) $(id).addEventListener('input', render);
  $('cancel-ring').addEventListener('click', () => { cancel(); announce('ringCanceled'); });
  $('confirm-ring').addEventListener('click', () => {
    if (!active || !enabled()) return;
    try {
      const changed = store.commitRing(options(read()));
      cancel();
      onComplete(changed ? 'ringDone' : 'noChange');
    } catch (failure) {
      announce(['ringTooSparse', 'lineBusy'].includes(failure.code) ? failure.code : 'invalidRing', true);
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
      const values = coordinatesFromDirection(direction);
      ['latitude', 'longitude'].forEach((axis, i) => { fields[i].value = values[axis].toFixed(6); });
      hovering = null;
      render();
    },
    hover(direction) { if (!active || !enabled()) return; hovering = direction; render(); },
    rotate() { hovering = null; render(); },
    cancel, render,
  };
}
