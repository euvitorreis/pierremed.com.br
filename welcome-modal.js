/* ═══════════════════════════════════════════
   Pierre Med · welcome-modal.js
   Modal de boas-vindas — idioma + tema
   Aparece SEMPRE ao carregar/recarregar
═══════════════════════════════════════════ */
(function () {

  // Labels do botão "Entrar" em cada idioma
  const enterLabels = {
    pt: 'Entrar',
    en: 'Enter',
    es: 'Entrar',
    fr: 'Accéder',
    ja: '入る',
    zh: '进入',
    de: 'Eintreten'
  };

  // Labels do título em cada idioma
  const titleLabels = {
    pt: 'Escolha seu idioma',
    en: 'Choose your language',
    es: 'Elige tu idioma',
    fr: 'Choisissez votre langue',
    ja: '言語を選んでください',
    zh: '选择您的语言',
    de: 'Wählen Sie Ihre Sprache'
  };

  // Labels do tema em cada idioma
  const themeLabels = {
    pt: 'Tema',
    en: 'Theme',
    es: 'Tema',
    fr: 'Thème',
    ja: 'テーマ',
    zh: '主题',
    de: 'Design'
  };

  // Labels dark/light em cada idioma
  const darkLabels = {
    pt: 'Escuro', en: 'Dark', es: 'Oscuro',
    fr: 'Sombre', ja: 'ダーク', zh: '深色', de: 'Dunkel'
  };
  const lightLabels = {
    pt: 'Claro', en: 'Light', es: 'Claro',
    fr: 'Clair', ja: 'ライト', zh: '浅色', de: 'Hell'
  };

  let selectedLang = null;
  let selectedTheme = 'dark';

  const modal    = document.getElementById('welcomeModal');
  const langBtns = document.querySelectorAll('.wm-lang-btn');
  const darkBtn  = document.getElementById('wmDarkBtn');
  const lightBtn = document.getElementById('wmLightBtn');
  const enterBtn = document.getElementById('wmEnterBtn');
  const enterLbl = document.getElementById('wmEnterLabel');
  const titleEl  = document.getElementById('wm-title');
  const themeLbl = document.getElementById('wm-theme-label');

  if (!modal) return;

  // ─── Detectar idioma do navegador ─────────────────
  function detectBrowserLang() {
    const nav = (navigator.language || navigator.userLanguage || 'pt').toLowerCase();
    if (nav.startsWith('pt')) return 'pt';
    if (nav.startsWith('en')) return 'en';
    if (nav.startsWith('es')) return 'es';
    if (nav.startsWith('fr')) return 'fr';
    if (nav.startsWith('ja')) return 'ja';
    if (nav.startsWith('zh')) return 'zh';
    if (nav.startsWith('de')) return 'de';
    return 'pt'; // default
  }

  // ─── Pré-selecionar idioma detectado ──────────────
  function preselectLang(lang) {
    selectedLang = lang;
    langBtns.forEach(btn => {
      const isSelected = btn.getAttribute('data-lang') === lang;
      btn.classList.toggle('selected', isSelected);
    });
    updateEnterBtn();
    updateLabels(lang);
  }

  // ─── Atualizar textos do modal conforme idioma ────
  function updateLabels(lang) {
    if (titleEl)  titleEl.textContent  = titleLabels[lang]  || titleLabels.pt;
    if (themeLbl) themeLbl.textContent = themeLabels[lang]  || themeLabels.pt;
    if (enterLbl) enterLbl.textContent = enterLabels[lang]  || enterLabels.pt;

    // Labels dark/light
    if (darkBtn)  darkBtn.innerHTML  = `<span>☽</span> ${darkLabels[lang]  || darkLabels.pt}`;
    if (lightBtn) lightBtn.innerHTML = `<span>☀</span> ${lightLabels[lang] || lightLabels.pt}`;

    // Reaplica active nos botões de tema após innerHTML
    darkBtn.classList.toggle('active',  selectedTheme === 'dark');
    lightBtn.classList.toggle('active', selectedTheme === 'light');
  }

  // ─── Atualizar botão de entrar ─────────────────────
  function updateEnterBtn() {
    enterBtn.disabled = !selectedLang;
  }

  // ─── Aplicar tema imediatamente ────────────────────
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    selectedTheme = theme;
    darkBtn.classList.toggle('active',  theme === 'dark');
    lightBtn.classList.toggle('active', theme === 'light');
    localStorage.setItem('pm-theme', theme);
  }

  // ─── Fechar modal e entrar ─────────────────────────
  function enterSite() {
    if (!selectedLang) return;

    // Esconder modal com animação
    modal.style.opacity = '0';
    modal.style.transform = 'scale(0.96)';
    modal.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
    setTimeout(() => {
      modal.classList.add('hidden');
      // Aplicar idioma depois que o modal fechar
      if (window.applyLanguage) {
        window.applyLanguage(selectedLang);
      } else {
        localStorage.setItem('pm-lang', selectedLang);
      }
    }, 300);
  }

  // ─── Event listeners ───────────────────────────────
  langBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const lang = btn.getAttribute('data-lang');
      preselectLang(lang);
    });
  });

  darkBtn.addEventListener('click',  () => applyTheme('dark'));
  lightBtn.addEventListener('click', () => applyTheme('light'));
  enterBtn.addEventListener('click', enterSite);

  // Enter por teclado
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && selectedLang && !modal.classList.contains('hidden')) {
      enterSite();
    }
  });

  // ─── Inicializar ───────────────────────────────────
  function init() {
    // Restaurar tema salvo (ou manter dark default)
    const savedTheme = localStorage.getItem('pm-theme') || 'dark';
    applyTheme(savedTheme);

    // Pré-selecionar idioma do navegador
    const detectedLang = detectBrowserLang();
    preselectLang(detectedLang);

    // Mostrar modal (SEMPRE, sem verificar localStorage)
    modal.classList.remove('hidden');
    modal.style.opacity = '';
    modal.style.transform = '';
    modal.style.transition = '';
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
