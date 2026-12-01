/* Tamizh Thedal · Shared Shell: Background, Theme (iravu/pagal), Language, Sound */
const TTShell = (() => {
  function normalizeTheme(val) {
    if (val === 'pagal' || val === 'light' || val === 'olai') return 'pagal';
    return 'iravu';
  }

  function getTheme() {
    const raw = localStorage.getItem('noorpa_theme') || localStorage.getItem('tt_theme') || 'iravu';
    return normalizeTheme(raw);
  }

  function applyTheme(next) {
    const t = normalizeTheme(next);
    document.documentElement.setAttribute('data-theme', t);
    localStorage.setItem('noorpa_theme', t);
    localStorage.setItem('tt_theme', t);
    const btn = document.getElementById('ttThemeBtn');
    if (btn) btn.textContent = t === 'iravu' ? 'பகல்' : 'இரவு';
    return t;
  }

  function toggleTheme() {
    return applyTheme(getTheme() === 'iravu' ? 'pagal' : 'iravu');
  }

  function mountBackground() {
    if (document.querySelector('.tt-bg')) return;
    const bg = document.createElement('div');
    bg.className = 'tt-bg';
    bg.setAttribute('aria-hidden', 'true');
    bg.innerHTML = `
      <div class="tt-blob a"></div>
      <div class="tt-blob b"></div>
      <div class="tt-blob c"></div>
      <div class="tt-dots"></div>
    `;
    document.body.prepend(bg);
  }

  function mountFooter() {
    if (document.querySelector('.tt-initiative-footer')) return;
    const host = document.querySelector('.tt-shell') || document.body;
    const ft = document.createElement('footer');
    ft.className = 'tt-initiative-footer';
    ft.style.cssText = 'margin-top:auto;padding:14px 4px 4px;border-top:1px solid var(--glass-border);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;font-size:12.5px;color:var(--muted);';
    ft.innerHTML = '<span><strong style="color:var(--manjal);font-weight:600;">கிரியேட்டிவ் கூடம்</strong> முன்னெடுப்பு · An initiative by <strong style="color:var(--text);font-weight:600;">Creative Koodam</strong></span><span>Open-Source Tamil Linguistic Suite · MIT License</span>';
    host.appendChild(ft);
  }

  function init() {
    mountBackground();
    mountFooter();
    applyTheme(getTheme());
    if ((navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) ||
        (navigator.deviceMemory && navigator.deviceMemory <= 2)) {
      document.documentElement.setAttribute('data-lite', '1');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  return { getTheme, applyTheme, toggleTheme };
})();
