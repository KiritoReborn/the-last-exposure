import { createSound } from './sound.js';

const sound = document.querySelector('#sound-toggle');
if (sound) {
  createSound(sound);
  sound.hidden = false;
}

const digits = document.querySelector('#visit-digits');
if (digits) {
  let count = 0;
  try { count = Math.min(9999, Math.max(0, Number(localStorage.getItem('forgotten-exchange.visits')) || 0)); } catch {}
  digits.setAttribute('aria-label', `${count} interrupted calls received`);
  String(count).padStart(4, '0').split('').forEach((digit, i) => {
    digits.children[i].textContent = digit;
    digits.children[i].setAttribute('aria-hidden', 'true');
  });
}

const dialog = document.querySelector('#inspect');
if (dialog?.showModal) {
  const image = dialog.querySelector('#inspect-img');
  const caption = dialog.querySelector('#inspect-caption');
  const close = dialog.querySelector('#inspect-close');
  for (const print of document.querySelectorAll('[data-inspect]')) {
    print.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.button !== 0) return;
      event.preventDefault();
      image.src = print.href;
      image.alt = print.querySelector('img').alt;
      caption.textContent = print.querySelector('.caption').textContent;
      dialog.showModal();
      close.focus();
    });
  }
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
}
