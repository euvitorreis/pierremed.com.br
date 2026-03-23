/* ═══════════════════════════════════════════════
   Pierre Med · script.js
   Diagnóstico Inteligente e Integrado
═══════════════════════════════════════════════ */

/* ═══════════════════
   THEME TOGGLE
═══════════════════ */
(function() {
  const html  = document.documentElement;
  const btn   = document.getElementById('themeToggle');
  const saved = localStorage.getItem('pm-theme') || 'dark';
  html.setAttribute('data-theme', saved);

  if (btn) btn.addEventListener('click', () => {
    const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', next);
    localStorage.setItem('pm-theme', next);
    if (window.initWebGL) window.initWebGL();
  });
})();

/* ═══════════════════
   WEBGL BACKGROUND — Particle field with parallax
═══════════════════ */
(function() {
  const canvas = document.getElementById('bgCanvas');
  if (!canvas) return;
  const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
  if (!gl) { canvas.style.display = 'none'; return; }

  let W, H, animId;
  let mouseX = 0.5, mouseY = 0.5;
  let targetX = 0.5, targetY = 0.5;

  const vsSrc = `
    attribute vec2 a_pos;
    attribute float a_size;
    attribute float a_alpha;
    uniform vec2 u_res;
    uniform vec2 u_mouse;
    uniform float u_time;
    varying float v_alpha;
    void main() {
      vec2 p = a_pos;
      p += (u_mouse - 0.5) * a_size * 0.018;
      p.y += sin(u_time * 0.4 + a_pos.x * 3.0) * 0.003;
      vec2 clip = (p / u_res) * 2.0 - 1.0;
      clip.y = -clip.y;
      gl_Position = vec4(clip, 0.0, 1.0);
      gl_PointSize = a_size;
      v_alpha = a_alpha;
    }
  `;
  const fsSrc = `
    precision mediump float;
    uniform vec3 u_color;
    varying float v_alpha;
    void main() {
      vec2 c = gl_PointCoord - 0.5;
      float d = length(c);
      if (d > 0.5) discard;
      float a = 1.0 - smoothstep(0.2, 0.5, d);
      gl_FragColor = vec4(u_color, v_alpha * a);
    }
  `;

  function compileShader(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
    return s;
  }

  const vs = compileShader(gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) { canvas.style.display = 'none'; return; }

  const prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  gl.useProgram(prog);

  const N = 180;
  const positions = new Float32Array(N * 2);
  const sizes     = new Float32Array(N);
  const alphas    = new Float32Array(N);

  function initParticles() {
    for (let i = 0; i < N; i++) {
      positions[i*2]   = Math.random() * W;
      positions[i*2+1] = Math.random() * H;
      sizes[i]   = Math.random() * 3 + 1;
      alphas[i]  = Math.random() * 0.5 + 0.1;
    }
  }

  const bufPos  = gl.createBuffer();
  const bufSize = gl.createBuffer();
  const bufAlph = gl.createBuffer();

  const aPos   = gl.getAttribLocation(prog, 'a_pos');
  const aSize  = gl.getAttribLocation(prog, 'a_size');
  const aAlpha = gl.getAttribLocation(prog, 'a_alpha');
  const uRes   = gl.getUniformLocation(prog, 'u_res');
  const uMouse = gl.getUniformLocation(prog, 'u_mouse');
  const uTime  = gl.getUniformLocation(prog, 'u_time');
  const uColor = gl.getUniformLocation(prog, 'u_color');

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
    gl.viewport(0, 0, W, H);
    initParticles();
    uploadBuffers();
  }

  function uploadBuffers() {
    gl.bindBuffer(gl.ARRAY_BUFFER, bufPos);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufSize);
    gl.bufferData(gl.ARRAY_BUFFER, sizes, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufAlph);
    gl.bufferData(gl.ARRAY_BUFFER, alphas, gl.STATIC_DRAW);
  }

  function render(t) {
    animId = requestAnimationFrame(render);
    const time = t * 0.001;

    mouseX += (targetX - mouseX) * 0.04;
    mouseY += (targetY - mouseY) * 0.04;

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const [r, g, b] = isDark ? [0.22, 0.71, 0.92] : [0.05, 0.64, 0.91];

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    gl.useProgram(prog);
    gl.uniform2f(uRes, W, H);
    gl.uniform2f(uMouse, mouseX, mouseY);
    gl.uniform1f(uTime, time);
    gl.uniform3f(uColor, r, g, b);

    gl.bindBuffer(gl.ARRAY_BUFFER, bufPos);
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, bufSize);
    gl.enableVertexAttribArray(aSize);
    gl.vertexAttribPointer(aSize, 1, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, bufAlph);
    gl.enableVertexAttribArray(aAlpha);
    gl.vertexAttribPointer(aAlpha, 1, gl.FLOAT, false, 0, 0);

    gl.drawArrays(gl.POINTS, 0, N);
  }

  window.addEventListener('mousemove', e => {
    targetX = e.clientX / window.innerWidth;
    targetY = e.clientY / window.innerHeight;
  });
  window.addEventListener('resize', resize);

  window.initWebGL = () => {};

  resize();
  render(0);
})();

/* ═══════════════════
   NAVBAR SCROLL BEHAVIOR + HERO LOGO SHRINK
═══════════════════ */
(function() {
  const nav        = document.getElementById('nav');
  const heroLogoW  = document.getElementById('heroLogoWrap');
  const scrollHint = document.getElementById('heroScrollHint');

  function onScroll() {
    const sy = window.scrollY;
    if (nav) nav.classList.toggle('scrolled', sy > 60);
    if (heroLogoW) {
      const op = Math.max(0, 1 - sy / 250);
      const sc = Math.max(0.5, 1 - sy / 800);
      heroLogoW.style.opacity = op;
      heroLogoW.style.transform = `scale(${sc}) translateY(${-sy * 0.15}px)`;
    }
    if (scrollHint) scrollHint.style.opacity = Math.max(0, 1 - sy / 120);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();

/* ═══════════════════
   BURGER MENU
═══════════════════ */
(function() {
  const burger = document.getElementById('burger');
  const links  = document.getElementById('navLinks');
  if (!burger || !links) return;

  // Toggle menu ao clicar no hamburger
  burger.addEventListener('click', () => {
    links.classList.toggle('open');
    burger.classList.toggle('open');
  });

  // Fechar ao clicar em qualquer link
  links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    links.classList.remove('open');
    burger.classList.remove('open');
  }));

  // Fechar ao clicar fora do menu
  document.addEventListener('click', (e) => {
    if (!links.contains(e.target) && !burger.contains(e.target)) {
      links.classList.remove('open');
      burger.classList.remove('open');
    }
  });
})();

/* ═══════════════════
   REVEAL ON SCROLL
═══════════════════ */
(function() {
  const items = document.querySelectorAll('[data-reveal]');
  if (!items.length) return;
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  items.forEach(el => io.observe(el));
})();

/* ═══════════════════
   COUNTER ANIMATION
═══════════════════ */
(function() {
  document.querySelectorAll('[data-count]').forEach(el => {
    const target = parseInt(el.getAttribute('data-count'), 10);
    const suffix = el.querySelector('span') ? el.querySelector('span').outerHTML : '';
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        io.unobserve(el);
        let start = 0;
        const dur = 1800;
        const step = ts => {
          if (!start) start = ts;
          const progress = Math.min((ts - start) / dur, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          el.innerHTML = Math.floor(eased * target) + '<span>' + (el.querySelector('span')?.textContent || '') + '</span>';
          if (progress < 1) requestAnimationFrame(step);
          else el.innerHTML = target + suffix;
        };
        requestAnimationFrame(step);
      });
    }, { threshold: 0.5 });
    io.observe(el);
  });
})();

/* ═══════════════════
   EXAM TABS — language-aware
═══════════════════ */
(function() {
  /* ── tabData factory — returns data in the current language ── */
  function getTabData(lang) {
    const T = (typeof TRANSLATIONS !== 'undefined' && TRANSLATIONS[lang]) ? TRANSLATIONS[lang] : {};
    const t = k => T[k] !== undefined ? T[k] : (TRANSLATIONS['pt'][k] || '');

    const high = t('ex_petct_finding_high') || 'Alto';
    const med  = t('ex_petct_finding_medium') || 'Médio';
    const low  = (T['spec_card_cardiaco_finding2'] || 'Baixo').split(' ')[0];

    return {
      petct: {
        img: 'https://sspark.genspark.ai/cfimages?u1=oFrgg7EClQLrEAue40RFN%2B0koF39Zk6cFkfXn99OdyM00jDQJvUKe6uaHvoYg5Zm3y9BnY9%2FnkRy%2FB3BUBdUB%2Fj9UIQsQDs621OjEfL47jBe1UTPi3ChJ1HpXvEUKZgv9wcKp2qsfAfGCekpb2a7TwNy9vM9uLZrUHnfGrNdeZtWxm1dI0PPw6g7BCmSbbZ%2BVD08%2BXAWsYJBNHq4pfmkT7uIaor%2F%2BK6s4yec65HphGDI84N2qLRdy1nqlf6KrCjhMhBB4eMx&u2=iZW2c4NoCulEvU9x&width=2560',
        alt: t('ex_petct_finding_nodule'),
        badge: t('ex_petct_title') || 'PET/CT · FDG Oncológico',
        examType: t('ex_petct_title') || 'PET/CT FDG',
        time: '87s', suv: '12,4', conf: '94%', findings: '2',
        conclusion: t('ex_petct_conclusion'),
        findingsHtml: `
          <div class="finding finding--high">
            <div class="finding__sev sev--high">${high}</div>
            <div class="finding__body">
              <div class="finding__name">${t('ex_petct_finding_nodule')}</div>
              <div class="finding__vals"><span>SUV max <strong>12,4</strong></span><span>SUV mean <strong>8,7</strong></span><span>Dim. <strong>1,8 × 1,6 cm</strong></span></div>
              <div class="finding__classif">${t('ex_petct_finding_deauville')}</div>
            </div>
          </div>
          <div class="finding finding--med">
            <div class="finding__sev sev--med">${med}</div>
            <div class="finding__body">
              <div class="finding__name">${t('ex_petct_finding_lymphnode')}</div>
              <div class="finding__vals"><span>SUV max <strong>4,2</strong></span><span>Dim. <strong>0,9 × 0,7 cm</strong></span></div>
              <div class="finding__classif">${t('ex_petct_finding_deauville2')}</div>
            </div>
          </div>`
      },
      ossea: {
        img: 'https://sspark.genspark.ai/cfimages?u1=QuUJtvnx5uTZClgCZBNntRmfP3OIDARuYSib%2BzqZ9wokrhSBYGUE6FRV6YHsOjEtcplfEz6aQUgE4HNtmOw75LdTnxHEv59v5pF%2FrtDnvQ%3D%3D&u2=m6gzWi3pZa8PLnQ0&width=2560',
        alt: t('spec_card_osseo_title'),
        badge: t('spec_card_osseo_title') || 'Cintilografia Óssea · MDP-Tc99m',
        examType: t('spec_card_osseo_title') || 'Cintilografia Óssea MDP',
        time: '91s', suv: '—', conf: '94%', findings: '11',
        conclusion: t('spec_card_osseo_conclusion'),
        findingsHtml: `
          <div class="finding finding--high">
            <div class="finding__sev sev--high">${high}</div>
            <div class="finding__body">
              <div class="finding__name">${t('spec_card_osseo_finding1').replace(/^Alto\s*/i,'').replace(/^High\s*/i,'').replace(/^Alto\s*/i,'').replace(/^Hoch\s*/i,'').replace(/^Élevé\s*/i,'').replace(/^高\s*/,'').replace(/^高い\s*/,'')}</div>
              <div class="finding__vals"><span>Costal: <strong>4</strong></span><span>Vertebral: <strong>4</strong></span><span>Pélvico: <strong>3</strong></span></div>
              <div class="finding__classif">${t('spec_card_osseo_finding1')}</div>
            </div>
          </div>`
      },
      cardiac: {
        img: 'https://sspark.genspark.ai/cfimages?u1=VxzY%2Frwb2qLpPzH1bbve8ks0Bu5Iqg6Jw5X7no0HD%2BKBKXREu7NNpbPsyPJlhuEe%2Fl%2B2cXV4CrBDx1bEKsFWajcadS1nFTpRr7DRAqY%3D&u2=PuVIw%2FpIN5cRWV2J&width=2560',
        alt: t('spec_card_cardiaco_title'),
        badge: t('spec_card_cardiaco_title') || 'SPECT Cardíaco · Sestamibi',
        examType: t('spec_card_cardiaco_title') || 'SPECT Cardíaco',
        time: '83s', suv: '—', conf: '92%', findings: '1',
        conclusion: t('spec_card_cardiaco_conclusion'),
        findingsHtml: `
          <div class="finding finding--med">
            <div class="finding__sev sev--med">${med}</div>
            <div class="finding__body">
              <div class="finding__name">${t('spec_card_cardiaco_finding1')}</div>
              <div class="finding__vals"><span>${t('spec_card_cardiaco_isquemia')} <strong>23% VE</strong></span><span>${t('spec_card_cardiaco_fe')} <strong>54%</strong></span></div>
              <div class="finding__classif">SDS 12</div>
            </div>
          </div>`
      },
      tireoid: {
        img: 'https://sspark.genspark.ai/cfimages?u1=pygSRvP0DaYmZbix56M%2BcV9sZJbgsH9gWbboKS9gD9F88o9HBDLD1qCdNa2WDS6WTY7Dpmp2854W2WR39eOmhOuutSeZ5m1EVE0SlVaZgkth2n%2FH&u2=p9PUGAgABfEEvCtM&width=2560',
        alt: t('spec_card_tireoide_title'),
        badge: t('spec_card_tireoide_title') || 'Tireoide · I-131',
        examType: t('spec_card_tireoide_title') || 'Cintilografia Tireoidiana',
        time: '55s', suv: '—', conf: '93%', findings: '1',
        conclusion: t('spec_card_tireoide_conclusion'),
        findingsHtml: `
          <div class="finding finding--high">
            <div class="finding__sev sev--high">${high}</div>
            <div class="finding__body">
              <div class="finding__name">${t('spec_card_tireoide_finding1')}</div>
              <div class="finding__vals"><span>${t('spec_card_tireoide_captacao')} <strong>${lang==='en'?'Low':lang==='es'?'Baja':lang==='fr'?'Faible':lang==='de'?'Niedrig':lang==='ja'?'低い':lang==='zh'?'低':'baixa'}</strong></span></div>
              <div class="finding__classif">${t('spec_card_tireoide_finding1')}</div>
            </div>
          </div>`
      }
    };
  }

  let currentTabKey = 'petct';
  let currentLang = localStorage.getItem('pm-lang') || 'pt';

  const tabs = document.querySelectorAll('.etab');
  const examImg      = document.getElementById('examImg');
  const examBadge    = document.getElementById('examModalityBadge');
  const reportExamType = document.getElementById('reportExamType');
  const reportFindings = document.getElementById('reportFindings');
  const reportConclusion = document.getElementById('reportConclusion');
  const metSuv  = document.getElementById('metSuv');
  const metConf = document.getElementById('metConf');
  const metTime = document.getElementById('metTime');
  const metFindings = document.getElementById('metFindings');

  function loadTab(key, lang) {
    const data = getTabData(lang)[key];
    if (!data) return;
    currentTabKey = key;
    if (examImg) { examImg.src = data.img; examImg.alt = data.alt; }
    if (examBadge) examBadge.textContent = data.badge;
    if (reportExamType) reportExamType.textContent = data.examType;
    if (reportFindings) reportFindings.innerHTML = data.findingsHtml;
    const T = (typeof TRANSLATIONS !== 'undefined' && TRANSLATIONS[lang]) ? TRANSLATIONS[lang] : {};
    const conclusionLabel = T['wf_pre_report_conclusion_title'] || 'Conclusão IA';
    if (reportConclusion) reportConclusion.innerHTML = `<strong>${conclusionLabel}:</strong> ` + data.conclusion;
    if (metSuv) metSuv.textContent = data.suv;
    if (metConf) metConf.textContent = data.conf;
    if (metTime) metTime.textContent = data.time;
    if (metFindings) metFindings.textContent = data.findings;
  }

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('etab--active'));
      tab.classList.add('etab--active');
      loadTab(tab.getAttribute('data-exam'), currentLang);
    });
  });

  // Expose rebuild for i18n
  window.rebuildTabData = function(lang) {
    currentLang = lang;
    loadTab(currentTabKey, lang);
  };

  // Initial load
  loadTab('petct', currentLang);
})();

/* ═══════════════════
   WORKFLOW CAROUSEL
═══════════════════ */
(function() {
  const slides     = document.querySelectorAll('.wf-slide');
  const dots       = document.querySelectorAll('.wf-dot');
  const stepsItems = document.querySelectorAll('.wf-steps-item');
  const prevBtn    = document.getElementById('wfPrev');
  const nextBtn    = document.getElementById('wfNext');
  if (!slides.length) return;

  let current = 0;
  let autoTimer = null;

  function goTo(idx) {
    slides[current].classList.remove('wf-slide--active');
    dots[current]?.classList.remove('wf-dot--active');
    stepsItems[current]?.classList.remove('wf-steps-item--active');
    current = ((idx % slides.length) + slides.length) % slides.length;
    slides[current].classList.add('wf-slide--active');
    dots[current]?.classList.add('wf-dot--active');
    stepsItems[current]?.classList.add('wf-steps-item--active');
    // Start countdown animation when on slide 2
    if (current === 1) startCountdown();
    else stopCountdown();
  }

  // Countdown for processing slide
  let cdTimer = null;
  let cdValue = 87;
  function startCountdown() {
    stopCountdown();
    cdValue = 87;
    const numEl = document.getElementById('wfTimerNum');
    const barEl = document.getElementById('wfProcBar');
    if (!numEl) return;
    cdTimer = setInterval(() => {
      cdValue -= 1;
      if (cdValue <= 0) {
        cdValue = 0;
        numEl.textContent = cdValue;
        stopCountdown();
        setTimeout(() => goTo(2), 600);
        return;
      }
      numEl.textContent = cdValue;
      if (barEl) barEl.style.animationPlayState = 'running';
    }, 1000);
  }
  function stopCountdown() {
    if (cdTimer) { clearInterval(cdTimer); cdTimer = null; }
  }

  function startAuto() {
    stopAuto();
    autoTimer = setInterval(() => goTo(current + 1), 5000);
  }
  function stopAuto() {
    if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
  }

  prevBtn?.addEventListener('click', () => { goTo(current - 1); stopAuto(); startAuto(); });
  nextBtn?.addEventListener('click', () => { goTo(current + 1); stopAuto(); startAuto(); });
  dots.forEach((dot, i) => dot.addEventListener('click', () => { goTo(i); stopAuto(); startAuto(); }));
  stepsItems.forEach((item, i) => item.addEventListener('click', () => { goTo(i); stopAuto(); startAuto(); }));

  // Touch swipe
  let touchX = null;
  const track = document.getElementById('wfTrack');
  if (track) {
    track.addEventListener('touchstart', e => { touchX = e.touches[0].clientX; }, { passive: true });
    track.addEventListener('touchend', e => {
      if (!touchX) return;
      const dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 50) { goTo(dx < 0 ? current + 1 : current - 1); stopAuto(); startAuto(); }
      touchX = null;
    }, { passive: true });
  }

  startAuto();
})();

/* ═══════════════════
   FLOATING SIDE NAV
═══════════════════ */
(function() {
  const sidenav = document.getElementById('sidenav');
  const items   = document.querySelectorAll('.sidenav__item');
  const sections = document.querySelectorAll('section[id]');
  if (!sidenav || !sections.length) return;

  window.addEventListener('scroll', () => {
    sidenav.classList.toggle('visible', window.scrollY > window.innerHeight * 0.6);
  }, { passive: true });

  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        const id = e.target.id;
        items.forEach(item => item.classList.toggle('active', item.getAttribute('data-section') === id));
      }
    });
  }, { threshold: 0.4, rootMargin: '-20% 0px -60% 0px' });

  sections.forEach(s => io.observe(s));

  items.forEach(item => {
    item.addEventListener('click', e => {
      e.preventDefault();
      const target = document.getElementById(item.getAttribute('data-section'));
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
})();

/* ═══════════════════
   ACTIVE NAV LINK
═══════════════════ */
(function() {
  const links = document.querySelectorAll('.nav__link[href^="#"]');
  const sections = document.querySelectorAll('section[id]');
  if (!links.length || !sections.length) return;

  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        const id = e.target.id;
        links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + id));
      }
    });
  }, { threshold: 0.4 });

  sections.forEach(s => io.observe(s));
})();

/* ═══════════════════
   BACK TO TOP
═══════════════════ */
(function() {
  const btn = document.getElementById('backTop');
  if (!btn) return;
  window.addEventListener('scroll', () => {
    btn.classList.toggle('visible', window.scrollY > 400);
  }, { passive: true });
  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
})();

/* ═══════════════════
   DEMO FORM
═══════════════════ */
(function() {
  const form    = document.getElementById('demoForm');
  const success = document.getElementById('demoSuccess');
  if (!form || !success) return;
  form.addEventListener('submit', e => {
    e.preventDefault();
    form.style.display = 'none';
    success.style.display = 'block';
  });
})();

/* ═══════════════════
   FOOTER SPECIALTY LINKS → scroll to exames + activate tab
═══════════════════ */
(function() {
  document.querySelectorAll('[data-filter]').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      const filter = link.getAttribute('data-filter');
      const examesSection = document.getElementById('exames');
      if (examesSection) examesSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => {
        const tab = document.querySelector(`.etab[data-exam="${filter}"]`);
        if (tab) tab.click();
      }, 600);
    });
  });
})();

/* ═══════════════════════════════
   CARD MODAL — language-aware
═══════════════════════════════ */
(function() {
  const overlay  = document.getElementById('cardModalOverlay');
  const closeBtn = document.getElementById('cardModalClose');
  const modal    = document.getElementById('cardModal');
  if (!overlay) return;

  /* ── CARD_DATA factory — returns data in given language ── */
  function getCardData(lang) {
    const T = (typeof TRANSLATIONS !== 'undefined' && TRANSLATIONS[lang]) ? TRANSLATIONS[lang] : {};
    const t = k => T[k] !== undefined ? T[k] : ((TRANSLATIONS['pt'] || {})[k] || '');

    const sevHigh = t('ex_petct_finding_high') || 'Alto';
    const sevMed  = t('ex_petct_finding_medium') || 'Médio';
    const sevLow  = { pt:'Baixo', en:'Low', es:'Bajo', fr:'Faible', de:'Niedrig', ja:'低い', zh:'低' }[lang] || 'Baixo';
    const confLbl = t('spec_card_pulmao_conf_ia') || 'Conf. IA:';
    const timeLbl = t('spec_card_pulmao_tempo') || 'Tempo:';
    const conclusionLabel = t('wf_pre_report_conclusion_title') || 'Conclusão IA';
    const patientLbl = { pt:'Paciente', en:'Patient', es:'Paciente', fr:'Patient', de:'Patient', ja:'患者', zh:'患者' }[lang] || 'Paciente';
    const examLbl    = { pt:'Exame', en:'Exam', es:'Examen', fr:'Examen', de:'Untersuchung', ja:'検査', zh:'检查' }[lang] || 'Exame';
    const dateLbl    = { pt:'Data', en:'Date', es:'Fecha', fr:'Date', de:'Datum', ja:'日付', zh:'日期' }[lang] || 'Data';
    const genLbl     = { pt:'Gerado em', en:'Generated in', es:'Generado en', fr:'Généré en', de:'Erstellt in', ja:'生成時間', zh:'生成时间' }[lang] || 'Gerado em';
    const findingsLbl= t('wf_pre_report_findings_title') || 'Achados';
    const illustLbl  = t('ex_petct_data_illustrative') || '⚠ Dados exclusivamente ilustrativos';
    const editLbl    = { pt:'Editar laudo', en:'Edit report', es:'Editar informe', fr:'Modifier rapport', de:'Bericht bearbeiten', ja:'レポート編集', zh:'编辑报告' }[lang] || 'Editar laudo';
    const signLbl    = { pt:'Assinar digitalmente ✓', en:'Sign digitally ✓', es:'Firmar digitalmente ✓', fr:'Signer numériquement ✓', de:'Digital signieren ✓', ja:'電子署名 ✓', zh:'数字签名 ✓' }[lang] || 'Assinar digitalmente ✓';
    const dateVal    = { pt:'--/--/-- (ilustrativo)', en:'--/--/-- (illustrative)', es:'--/--/-- (ilustrativo)', fr:'--/--/-- (illustratif)', de:'--/--/-- (illustrativ)', ja:'--/--/-- (例)', zh:'--/--/-- (示例)' }[lang] || '--/--/-- (ilustrativo)';
    const modLbl     = { pt:'Modalidade', en:'Modality', es:'Modalidad', fr:'Modalité', de:'Modalität', ja:'モダリティ', zh:'模态' }[lang] || 'Modalidade';

    return {
      lung: {
        title: t('spec_card_pulmao_title') || 'Pulmão · PET/CT FDG',
        badge: 'SUV max 12,4',
        badgeColor: 'rgba(220,38,38,.9)',
        imgSrc: 'https://sspark.genspark.ai/cfimages?u1=oFrgg7EClQLrEAue40RFN%2B0koF39Zk6cFkfXn99OdyM00jDQJvUKe6uaHvoYg5Zm3y9BnY9%2FnkRy%2FB3BUBdUB%2Fj9UIQsQDs621OjEfL47jBe1UTPi3ChJ1HpXvEUKZgv9wcKp2qsfAfGCekpb2a7TwNy9vM9uLZrUHnfGrNdeZtWxm1dI0PPw6g7BCmSbbZ%2BVD08%2BXAWsYJBNHq4pfmkT7uIaor%2F%2BK6s4yec65HphGDI84N2qLRdy1nqlf6KrCjhMhBB4eMx&u2=iZW2c4NoCulEvU9x&width=2560',
        modality: t('ex_petct_title') || 'PET/CT · FDG Oncológico',
        findings: [
          { sev: sevHigh, cls:'', text: t('spec_card_pulmao_finding1') },
          { sev: sevMed, cls:'med', text: t('spec_card_pulmao_finding2') }
        ],
        conclusion: t('spec_card_pulmao_conclusion'),
        metrics: [{ val:'12,4', lbl:'SUV max' }, { val:'97%', lbl:confLbl }, { val:'64s', lbl:timeLbl }],
        genTime: '64s',
        patientLbl, examLbl, dateLbl, genLbl, conclusionLabel, findingsLbl, illustLbl, editLbl, signLbl, dateVal, modLbl
      },
      bone: {
        title: t('spec_card_osseo_title') || 'Metástases Ósseas · Cintilografia MDP',
        badge: '11 ' + ({ pt:'lesões ósseas', en:'bone lesions', es:'lesiones óseas', fr:'lésions osseuses', de:'Knochenläsionen', ja:'骨病変', zh:'骨病灶' }[lang] || 'lesões ósseas'),
        badgeColor: 'rgba(234,88,12,.9)',
        imgSrc: 'https://sspark.genspark.ai/cfimages?u1=QuUJtvnx5uTZClgCZBNntRmfP3OIDARuYSib%2BzqZ9wokrhSBYGUE6FRV6YHsOjEtcplfEz6aQUgE4HNtmOw75LdTnxHEv59v5pF%2FrtDnvQ%3D%3D&u2=m6gzWi3pZa8PLnQ0&width=2560',
        modality: t('spec_card_osseo_title') || 'Cintilografia · MDP-Tc99m',
        findings: [
          { sev: sevHigh, cls:'', text: t('spec_card_osseo_finding1') }
        ],
        conclusion: t('spec_card_osseo_conclusion'),
        metrics: [{ val:'11', lbl:t('spec_card_pulmao_lesoes') }, { val:'94%', lbl:confLbl }, { val:'91s', lbl:timeLbl }],
        genTime: '91s',
        patientLbl, examLbl, dateLbl, genLbl, conclusionLabel, findingsLbl, illustLbl, editLbl, signLbl, dateVal, modLbl
      },
      lymph: {
        title: t('spec_card_linfoma_title') || 'Linfoma de Hodgkin · PET/CT FDG',
        badge: 'Deauville 4',
        badgeColor: 'rgba(124,58,237,.9)',
        imgSrc: 'https://sspark.genspark.ai/cfimages?u1=kB3GZmW8THGXyUR8KPOtXIfmMkm2DTfU8gEb0p1Q52tXLK9Wo1I7JFMguwZkrRXQGKPdRf6drFsfJOxvy8jW0vAgWE1qZdZal4MuZoxxs%2F%2FOc5%2BUVxZCZwDCYcT3f0K6wYA%2BRjvDxxgh43%2Bu3OCk4MyCBPssRTpprHjw0MDv&u2=rqg9Y1t3PbjPD%2BPg&width=2560',
        modality: 'PET/CT · FDG',
        findings: [
          { sev: sevMed, cls:'med', text: t('spec_card_linfoma_finding1') }
        ],
        conclusion: t('spec_card_linfoma_conclusion'),
        metrics: [{ val:'6,8', lbl:'SUV max' }, { val:'96%', lbl:confLbl }, { val:'78s', lbl:timeLbl }],
        genTime: '78s',
        patientLbl, examLbl, dateLbl, genLbl, conclusionLabel, findingsLbl, illustLbl, editLbl, signLbl, dateVal, modLbl
      },
      cardiac: {
        title: t('spec_card_cardiaco_title') || 'Isquemia Miocárdica · SPECT Sestamibi',
        badge: { pt:'Isquemia 23% VE', en:'Ischemia 23% LV', es:'Isquemia 23% VI', fr:'Ischémie 23% VG', de:'Ischämie 23% LV', ja:'虚血 23% LV', zh:'缺血 23% 左室' }[lang] || 'Isquemia 23% VE',
        badgeColor: 'rgba(14,165,233,.9)',
        imgSrc: 'img-cardiaco.jpg',
        modality: 'SPECT · Sestamibi Tc-99m',
        findings: [
          { sev: sevMed, cls:'med', text: t('spec_card_cardiaco_finding1') },
          { sev: sevLow, cls:'low', text: t('spec_card_cardiaco_finding2') }
        ],
        conclusion: t('spec_card_cardiaco_conclusion'),
        metrics: [{ val:'23%', lbl:t('spec_card_cardiaco_isquemia') }, { val:'92%', lbl:confLbl }, { val:'83s', lbl:timeLbl }],
        genTime: '83s',
        patientLbl, examLbl, dateLbl, genLbl, conclusionLabel, findingsLbl, illustLbl, editLbl, signLbl, dateVal, modLbl
      },
      thyroid: {
        title: t('spec_card_tireoide_title') || 'Câncer de Tireoide · I-131',
        badge: { pt:'Nódulo frio', en:'Cold nodule', es:'Nódulo frío', fr:'Nodule froid', de:'Kalter Knoten', ja:'冷結節', zh:'冷结节' }[lang] || 'Nódulo frio',
        badgeColor: 'rgba(13,148,136,.9)',
        imgSrc: 'https://sspark.genspark.ai/cfimages?u1=pygSRvP0DaYmZbix56M%2BcV9sZJbgsH9gWbboKS9gD9F88o9HBDLD1qCdNa2WDS6WTY7Dpmp2854W2WR39eOmhOuutSeZ5m1EVE0SlVaZgkth2n%2FH&u2=p9PUGAgABfEEvCtM&width=2560',
        modality: t('spec_card_tireoide_title') || 'Cintilografia · I-131',
        findings: [
          { sev: sevHigh, cls:'', text: t('spec_card_tireoide_finding1') }
        ],
        conclusion: t('spec_card_tireoide_conclusion'),
        metrics: [{ val:{ pt:'baixa', en:'low', es:'baja', fr:'faible', de:'niedrig', ja:'低い', zh:'低' }[lang]||'baixa', lbl:t('spec_card_tireoide_captacao') }, { val:'93%', lbl:confLbl }, { val:'55s', lbl:timeLbl }],
        genTime: '55s',
        patientLbl, examLbl, dateLbl, genLbl, conclusionLabel, findingsLbl, illustLbl, editLbl, signLbl, dateVal, modLbl
      },
      prostate: {
        title: t('spec_card_prostata_title') || 'Câncer de Próstata · PET/CT PSMA',
        badge: 'PSMA+ · N1M0',
        badgeColor: 'rgba(234,88,12,.9)',
        imgSrc: 'img-prostata.jpg',
        modality: 'PET/CT · 68Ga-PSMA-617',
        findings: [
          { sev: sevHigh, cls:'', text: t('spec_card_prostata_finding1') },
          { sev: sevHigh, cls:'', text: t('spec_card_prostata_finding2') },
          { sev: sevMed, cls:'med', text: t('spec_card_prostata_finding3') }
        ],
        conclusion: t('spec_card_prostata_conclusion'),
        metrics: [{ val:'18,4', lbl:'SUVmax' }, { val:'N1M0', lbl:t('spec_card_prostata_estadio') }, { val:'72s', lbl:timeLbl }],
        genTime: '72s',
        patientLbl, examLbl, dateLbl, genLbl, conclusionLabel, findingsLbl, illustLbl, editLbl, signLbl, dateVal, modLbl
      },
      breast: {
        title: t('spec_card_mama_title') || 'Câncer de Mama · Mamografia Digital',
        badge: 'BIRADS 5 · ' + ({ pt:'Maligno', en:'Malignant', es:'Maligno', fr:'Malin', de:'Maligne', ja:'悪性', zh:'恶性' }[lang] || 'Maligno'),
        badgeColor: 'rgba(220,38,38,.9)',
        imgSrc: 'img-mama.jpg',
        modality: { pt:'Mamografia Digital · IA', en:'Digital Mammography · AI', es:'Mamografía Digital · IA', fr:'Mammographie Numérique · IA', de:'Digitale Mammographie · KI', ja:'デジタルマンモグラフィ · AI', zh:'数字乳腺摄影 · AI' }[lang] || 'Mamografia Digital · IA',
        findings: [
          { sev: sevHigh, cls:'', text: t('spec_card_mama_finding1') },
          { sev: sevHigh, cls:'', text: t('spec_card_mama_finding2') },
          { sev: sevMed, cls:'med', text: t('spec_card_mama_finding3') }
        ],
        conclusion: t('spec_card_mama_conclusion'),
        metrics: [{ val:'BIRADS 5', lbl:t('spec_card_mama_birads') }, { val:'95%', lbl:confLbl }, { val:'68s', lbl:timeLbl }],
        genTime: '68s',
        patientLbl, examLbl, dateLbl, genLbl, conclusionLabel, findingsLbl, illustLbl, editLbl, signLbl, dateVal, modLbl
      },
      xray: {
        title: t('spec_card_rx_title') || 'Radiologia Geral · RX de Tórax',
        badge: { pt:'Nódulo 8mm · LID', en:'8mm nodule · RLL', es:'Nódulo 8mm · LID', fr:'Nodule 8mm · LID', de:'Knoten 8mm · RUL', ja:'結節 8mm', zh:'结节 8mm' }[lang] || 'Nódulo 8mm · LID',
        badgeColor: 'rgba(100,116,139,.9)',
        imgSrc: 'img-rxpulmao.jpg',
        modality: { pt:'Radiografia de Tórax PA', en:'PA Chest X-ray', es:'Radiografía de Tórax PA', fr:'Radiographie Thoracique PA', de:'Thorax-Röntgen PA', ja:'胸部X線PA', zh:'胸部X线PA' }[lang] || 'Radiografia de Tórax PA',
        findings: [
          { sev: sevMed, cls:'med', text: t('spec_card_rx_finding1') },
          { sev: sevLow, cls:'low', text: t('spec_card_rx_finding2') }
        ],
        conclusion: t('spec_card_rx_conclusion'),
        metrics: [{ val:'8mm', lbl:t('spec_card_rx_nodulo') }, { val:'91%', lbl:confLbl }, { val:'45s', lbl:timeLbl }],
        genTime: '45s',
        patientLbl, examLbl, dateLbl, genLbl, conclusionLabel, findingsLbl, illustLbl, editLbl, signLbl, dateVal, modLbl
      }
    };
  }

  let currentLang = localStorage.getItem('pm-lang') || 'pt';
  let currentCardKey = null;

  function buildModalContent(data) {
    const imgCol     = document.getElementById('cardModalImgCol');
    const placeholder= document.getElementById('cardModalImgPlaceholder');
    const badge      = document.getElementById('cardModalBadge');
    const title      = document.getElementById('cardModalTitle');
    const body       = document.getElementById('cardModalBody');

    placeholder.innerHTML = '';
    if (data.imgSrc) {
      const img = document.createElement('img');
      img.src = data.imgSrc;
      img.alt = data.title;
      img.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;';
      placeholder.appendChild(img);
    }

    badge.textContent = data.modality;
    badge.style.background = data.badgeColor;
    title.textContent = data.title;

    const findingsHtml = data.findings.map(f =>
      `<div class="cmr-finding ${f.cls}">
        <span class="cmr-sev ${f.cls}">${f.sev}</span>
        <span>${f.text}</span>
      </div>`
    ).join('');

    const metricsHtml = data.metrics.map(m =>
      `<div class="cmr-metric">
        <div class="cmr-metric__val">${m.val}</div>
        <div class="cmr-metric__lbl">${m.lbl}</div>
      </div>`
    ).join('');

    body.innerHTML = `
      <div class="cmr-meta">
        <div class="cmr-row"><span>${data.patientLbl}</span><strong>${{ pt:'Exemplo Demo', en:'Demo Example', es:'Ejemplo Demo', fr:'Exemple Démo', de:'Demo-Beispiel', ja:'デモ例', zh:'演示示例' }[currentLang] || 'Exemplo Demo'}</strong></div>
        <div class="cmr-row"><span>${data.examLbl}</span><strong>${data.modality}</strong></div>
        <div class="cmr-row"><span>${data.dateLbl}</span><strong>${data.dateVal}</strong></div>
        <div class="cmr-row"><span>${data.genLbl}</span><strong>${data.genTime}</strong></div>
      </div>
      <div class="cmr-disclaimer">${data.illustLbl}</div>
      <div class="cmr-section-title">${data.findingsLbl}</div>
      ${findingsHtml}
      <div class="cmr-section-title" style="margin-top:4px">${data.conclusionLabel}</div>
      <div class="cmr-conclusion">${data.conclusion}</div>
      <div class="cmr-metrics">${metricsHtml}</div>
      <div class="cmr-actions">
        <button class="btn btn-outline btn-sm" style="flex:1;justify-content:center">${data.editLbl}</button>
        <button class="btn btn-primary btn-sm" style="flex:1;justify-content:center">${data.signLbl}</button>
      </div>
    `;
  }

  function openModal(cardKey) {
    const data = getCardData(currentLang)[cardKey];
    if (!data) return;
    currentCardKey = cardKey;
    buildModalContent(data);
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    overlay.classList.remove('open');
    document.body.style.overflow = '';
  }

  document.querySelectorAll('.cancer-card').forEach(card => {
    card.addEventListener('click', e => {
      if (e.target.closest('.cancer-card__close')) return;
      const key = card.getAttribute('data-card');
      if (key) openModal(key);
    });
  });

  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  overlay.addEventListener('click', e => {
    if (e.target === overlay) closeModal();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeModal();
  });

  let touchStartY = 0;
  modal.addEventListener('touchstart', e => {
    touchStartY = e.touches[0].clientY;
  }, { passive: true });
  modal.addEventListener('touchmove', e => {
    const dy = e.touches[0].clientY - touchStartY;
    if (dy > 0) modal.style.transform = `translateY(${dy}px)`;
  }, { passive: true });
  modal.addEventListener('touchend', e => {
    const dy = e.changedTouches[0].clientY - touchStartY;
    modal.style.transform = '';
    if (dy > 80) closeModal();
  });

  // Expose rebuild for i18n
  window.rebuildCardData = function(lang) {
    currentLang = lang;
    if (currentCardKey && overlay.classList.contains('open')) {
      const data = getCardData(lang)[currentCardKey];
      if (data) buildModalContent(data);
    }
  };
})();

/* ═══════════════════════════════════════════
   SOURCES MODAL
═══════════════════════════════════════════ */
(function() {
  const modal    = document.getElementById('sourcesModal');
  const backdrop = document.getElementById('sourcesBackdrop');
  const openBtn  = document.getElementById('sourcesBtn');
  const closeBtn = document.getElementById('sourcesClose');
  if (!modal || !openBtn) return;

  function open() {
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
    closeBtn.focus();
  }
  function close() {
    modal.classList.remove('open');
    document.body.style.overflow = '';
    openBtn.focus();
  }

  openBtn.addEventListener('click', open);
  closeBtn.addEventListener('click', close);
  backdrop.addEventListener('click', close);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && modal.classList.contains('open')) close();
  });
})();
