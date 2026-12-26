// Runs before the page is drawn, so the theme never flashes.
const root = document.documentElement;
try {
  const chosen = localStorage.getItem('venra-theme');
  root.classList.toggle('dark', chosen ? chosen === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
} catch { /* Storage may be off. */ }

const recoveryCodes = () => [...document.querySelectorAll('[data-each="recoveryCodes"] li')].map((code) => code.textContent).join('\n');

const press = {
  theme() {
    const dark = root.classList.toggle('dark');
    try { localStorage.setItem('venra-theme', dark ? 'dark' : 'light'); } catch { /* The theme still holds for this page. */ }
  },
  show(button) {
    const input = button.previousElementSibling;
    const hidden = input.type === 'password';
    input.type = hidden ? 'text' : 'password';
    button.textContent = hidden ? 'Hide' : 'Show';
    button.setAttribute('aria-pressed', hidden);
  },
  async copy(button) {
    const done = await navigator.clipboard.writeText(recoveryCodes()).then(() => true, () => false);
    button.textContent = done ? 'Copied' : 'Copying failed';
  },
  download(button) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([`Recovery codes for ${button.value}\nEach code works once.\n\n${recoveryCodes()}\n`], { type: 'text/plain' }));
    link.download = 'recovery-codes.txt';
    link.click();
    URL.revokeObjectURL(link.href);
  },
};
document.addEventListener('click', ({ target }) => {
  const button = target.closest('button[data-press]');
  if (button) press[button.dataset.press](button);
});

/** Counts the ticked boxes beside each `[data-ticked]`. */
function count() {
  for (const place of document.querySelectorAll('[data-ticked]')) {
    const boxes = [...place.closest('fieldset, form').querySelectorAll('[type="checkbox"]')];
    place.textContent = `${boxes.filter((box) => box.checked).length}/${boxes.length}`;
  }
}

const scrolled = () => document.querySelector('.header')?.classList.toggle('scrolled', scrollY > 20);
addEventListener('scroll', scrolled, { passive: true });
document.addEventListener('DOMContentLoaded', () => { scrolled(); count(); });
document.addEventListener('input', count);
document.addEventListener('venra:update', count);
