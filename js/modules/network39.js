let pending = new AbortController();
export function offline() {
  try {
    return localStorage.getItem('escale-pref:offline38') === '1';
  } catch {
    return false;
  }
}
export function restrict() {
  if (!offline()) return;
  pending.abort();
  pending = new AbortController();
  document.querySelectorAll('iframe[src^="https:"]').forEach((el) => el.remove());
}
export async function remote(url, options = {}) {
  if (offline()) throw Error('offline');
  const abort = new AbortController(),
    signal = pending.signal;
  const cancel = () => abort.abort();
  if (options.signal?.aborted) cancel();
  signal.addEventListener('abort', cancel);
  options.signal?.addEventListener('abort', cancel);
  try {
    return await fetch(url, { ...options, signal: abort.signal });
  } finally {
    signal.removeEventListener('abort', cancel);
    options.signal?.removeEventListener('abort', cancel);
  }
}
