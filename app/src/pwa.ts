export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;

  const host = window.location.hostname;
  const isWebOrigin =
    host === 'localhost' ||
    host === '127.0.0.1' ||
    (window.location.protocol === 'https:' && host !== 'tauri.localhost' && !host.endsWith('.localhost'));
  if (!isWebOrigin) return;

  window.addEventListener('load', () => {
    const scope = new URL('./', document.baseURI).pathname;
    const swUrl = new URL('sw.js', document.baseURI).href;
    navigator.serviceWorker.register(swUrl, { scope }).catch((error) => {
      console.warn('Atlas: service worker registration failed', error);
    });
  });
}
