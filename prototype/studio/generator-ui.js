import { generatePlanet } from './generator.js';
import { t } from './i18n.js';

const errorKeys = new Set(['invalidGeneratorTheme', 'invalidGeneratorSeed', 'generatorFailed']);
const $ = (id) => document.getElementById(id);

function randomSeed() {
  return crypto.getRandomValues(new Uint32Array(1))[0];
}

export function bindGenerator({ getLocale, onOpen, onGenerate, announce }) {
  let feedback = null;
  $('generator-seed').value = String(randomSeed());

  function render() {
    $('generator-feedback').textContent = feedback ? t(getLocale(), feedback.key) : '';
    $('generator-feedback').dataset.error = String(Boolean(feedback?.error));
  }

  function fail(key) {
    feedback = { key, error: true };
    render();
    announce(key, true);
  }

  $('open-generator').addEventListener('click', () => {
    onOpen();
    feedback = null;
    render();
    $('generator-dialog').showModal();
    document.querySelector('input[name="generator-theme"]:checked').focus();
  });

  $('randomize-seed').addEventListener('click', () => {
    $('generator-seed').value = String(randomSeed());
    feedback = null;
    render();
    $('generator-seed').focus();
  });

  $('generator-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const theme = document.querySelector('input[name="generator-theme"]:checked')?.value;
    const rawSeed = $('generator-seed').value.trim();
    const seed = rawSeed ? Number(rawSeed) : NaN;
    try {
      const next = generatePlanet(theme, seed, getLocale());
      $('generator-dialog').close();
      onGenerate(next);
    } catch (error) {
      fail(errorKeys.has(error?.code) ? error.code : 'generatorFailed');
    }
  });

  render();
  return { render };
}
