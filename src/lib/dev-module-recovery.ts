/** Runs before React imports, which cannot recover their own failed bootstrap. */
export const DEV_MODULE_RECOVERY_SCRIPT = `(() => {
  const key = 'isa_dev_bootstrap_reload_at';
  const recover = (event) => {
    const target = event.target;
    const url = target && (target.src || target.href) || '';
    const message = String(event.message || event.reason?.message || event.reason || '');
    const staleModule = /\\/node_modules\\/\\.vite\\/deps\\//.test(url + message);
    const failedImport = /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(message);
    if (!staleModule && !failedImport) return;
    try {
      const last = Number(sessionStorage.getItem(key) || 0);
      if (Date.now() - last < 60000) return;
      sessionStorage.setItem(key, String(Date.now()));
    } catch { return; }
    event.preventDefault();
    window.location.reload();
  };
  window.addEventListener('error', recover, true);
  window.addEventListener('unhandledrejection', recover);
})();`;