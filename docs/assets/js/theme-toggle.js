document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.getElementById('theme-toggle');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const saved = localStorage.getItem('vladimir-theme');

    const setTheme = (theme) => {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('vladimir-theme', theme);
        toggle.textContent = theme === 'dark' ? '🌌 Midnight Aqua' : '☀️ Solar Dawn';
    };

    // Initial theme
    setTheme(saved || (prefersDark ? 'dark' : 'light'));

    // Toggle on click
    toggle.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme');
        setTheme(current === 'dark' ? 'light' : 'dark');
    });
});
