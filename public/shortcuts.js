const announcer = document.createElement('span');
announcer.className = 'practical-sr-only';
announcer.setAttribute('role', 'status');
announcer.setAttribute('aria-live', 'polite');
announcer.setAttribute('aria-atomic', 'true');
document.body.append(announcer);
let announcementId = 0;

if (!document.querySelector('link[rel="stylesheet"][href="/practical.css"]')) {
  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = '/practical.css';
  document.head.append(stylesheet);
}

function announce(message) {
  const id = ++announcementId;
  announcer.textContent = '';
  setTimeout(() => {
    if (id === announcementId) announcer.textContent = message;
  }, 50);
}

const dialog = document.createElement('dialog');
dialog.className = 'shortcut-dialog';
dialog.setAttribute('aria-labelledby', 'shortcut-title');
dialog.setAttribute('aria-describedby', 'shortcut-description');
dialog.innerHTML = `
  <div class="shortcut-panel">
    <h2 id="shortcut-title">Operator’s shortcuts</h2>
    <p id="shortcut-description">Use these keys anywhere outside a text field.</p>
    <dl class="shortcut-list">
      <div><dt>?</dt><dd>Open this guide</dd></div>
      <div><dt>H</dt><dd>Go home</dd></div>
      <div><dt>B</dt><dd>Go back</dd></div>
      <div><dt>/</dt><dd>Focus help search</dd></div>
      <div><dt>L</dt><dd>Toggle the lamp</dd></div>
      <div><dt>S</dt><dd>Toggle sound</dd></div>
      <div><dt>C</dt><dd>Connect me</dd></div>
    </dl>
    <button class="shortcut-close" type="button">Close</button>
  </div>`;
document.body.append(dialog);

const closeButton = dialog.querySelector('.shortcut-close');
let opener = null;
closeButton.addEventListener('click', () => dialog.close());
dialog.addEventListener('cancel', (event) => {
  event.preventDefault();
  dialog.close();
});
dialog.addEventListener('close', () => {
  opener?.focus();
});
dialog.addEventListener('keydown', (event) => {
  if (event.key !== 'Tab') return;
  const focusable = [...dialog.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])')];
  if (!focusable.length) {
    event.preventDefault();
    return;
  }
  const first = focusable[0];
  const last = focusable.at(-1);
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});

function isTyping(target) {
  return target instanceof Element &&
    (target.isContentEditable || target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])'));
}

function clickControl(selector, unavailableMessage, successMessage) {
  const control = [...document.querySelectorAll(selector)]
    .find((candidate) => !candidate.hidden && !candidate.disabled);
  if (!control) {
    announce(unavailableMessage);
    return;
  }
  control.click();
  announce(successMessage);
}

function copyFallback(text) {
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.className = 'practical-sr-only';
  document.body.append(field);
  field.select();
  const copied = document.execCommand('copy');
  field.remove();
  if (!copied) throw new Error('The browser refused to copy the address.');
}

for (const button of document.querySelectorAll('[data-copy-page-link]')) {
  const originalLabel = button.textContent;
  button.addEventListener('click', async () => {
    try {
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(location.href);
        } catch {
          copyFallback(location.href);
        }
      } else {
        copyFallback(location.href);
      }
      button.textContent = 'Copied';
      announce('Copied link to this page.');
      setTimeout(() => { button.textContent = originalLabel; }, 1800);
    } catch {
      announce('Could not copy this link.');
    }
  });
}

document.addEventListener('keydown', (event) => {
  if (event.defaultPrevented || event.repeat || event.ctrlKey || event.altKey || event.metaKey ||
      isTyping(event.target)) return;

  if (dialog.open) {
    if (event.key === 'Escape') {
      event.preventDefault();
      dialog.close();
    }
    return;
  }

  const key = event.key.toLowerCase();
  if (event.key === '?') {
    event.preventDefault();
    opener = document.activeElement;
    dialog.showModal();
    closeButton.focus();
    announce('Operator’s shortcuts opened.');
  } else if (key === 'h') {
    announce('Going to the front desk.');
    location.assign('/');
  } else if (key === 'b') {
    if (history.length > 1) {
      announce('Going back.');
      history.back();
    } else {
      announce('No previous page. Going to the front desk.');
      location.assign('/');
    }
  } else if (key === '/') {
    const search = document.querySelector('#help-search');
    if (search) {
      event.preventDefault();
      const hiddenAncestor = search.closest('[hidden]');
      if (hiddenAncestor) hiddenAncestor.hidden = false;
      search.focus();
      announce('Help search focused.');
    } else {
      announce('Help search is not available here.');
    }
  } else if (key === 'l') {
    clickControl('[data-lamp], button[aria-label*="lamp" i], #lamp-toggle, #torch',
      'The lamp control is not available here.', 'Lamp toggled.');
  } else if (key === 's') {
    clickControl('[data-sound-toggle], #sound-toggle',
      'Sound is not available here.', 'Sound toggled.');
  } else if (key === 'c') {
    clickControl('[data-connect-me], #quick-connect',
      'Connect me is not available here.', 'Connect me started.');
  }
});
