(() => {
  const root = document.documentElement;
  const preference = matchMedia('(prefers-color-scheme: dark)');
  const storageKey = 'sentinel-docs-theme';
  const codeStyles = document.querySelectorAll('[data-code-theme]');
  const applyTheme = (theme) => {
    root.dataset.theme = theme;
    for (const stylesheet of codeStyles) {
      stylesheet.media = stylesheet.dataset.codeTheme === theme ? 'all' : 'not all';
    }
  };
  try {
    const saved = localStorage.getItem(storageKey) ?? localStorage.getItem('sentinal-docs-theme');
    if (saved === 'light' || saved === 'dark') applyTheme(saved);
  } catch {
    // This visit can still use the system preference and the theme control.
  }

  document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.querySelector('[data-theme-toggle]');
    const icons = toggle.querySelectorAll('[data-theme-icon]');
    const current = () => root.dataset.theme ?? (preference.matches ? 'dark' : 'light');
    const updateLabel = () => {
      const next = current() === 'dark' ? 'Light' : 'Dark';
      const label = 'Use ' + next.toLowerCase() + ' theme';
      toggle.setAttribute('aria-label', label);
      toggle.title = label;
      for (const icon of icons) icon.hidden = icon.dataset.themeIcon !== next.toLowerCase();
    };
    toggle.addEventListener('click', () => {
      applyTheme(current() === 'dark' ? 'light' : 'dark');
      try {
        localStorage.setItem(storageKey, root.dataset.theme);
      } catch {
        // The selected theme still applies to this page.
      }
      updateLabel();
    });
    preference.addEventListener('change', updateLabel);
    updateLabel();
    toggle.hidden = false;
  });
})();
