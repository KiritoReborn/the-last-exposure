if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    // Let the first scene and its controls finish loading before warming the offline cache.
    window.setTimeout(() => {
      navigator.serviceWorker.register('/sw.js', { type: 'module' }).catch(() => {});
    }, 2400);
  }, { once: true });
}
