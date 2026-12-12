/* Inca Land Tours — núcleo compartido:
   i18n ES/EN · toolbar de tours · armador de viaje (3 pasos, multi-tour con día de
   descanso) · favoritos y completados (localStorage) · compartir por WhatsApp ·
   animaciones con coreografía unificada.
   Sitio estático sin backend: el armador vive en memoria; favoritos/pasaporte en
   localStorage. El único "checkout" real es el link de WhatsApp. */
(() => {
  'use strict';

  const WHATSAPP = '59177544481';
  const reducirMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ===== Idioma: ?lang > localStorage > navegador (default EN si no es español) ===== */
  const urlLang = new URLSearchParams(location.search).get('lang');
  const lang = ['es', 'en'].includes(urlLang) ? urlLang
    : ['es', 'en'].includes(localStorage.getItem('ilt_lang')) ? localStorage.getItem('ilt_lang')
    : (navigator.language || 'en').toLowerCase().startsWith('es') ? 'es' : 'en';
  localStorage.setItem('ilt_lang', lang);
  document.documentElement.lang = lang;

  let STR = {};
  let TOURS = [];

  const t = (clave, vars) => {
    let s = (STR[lang] && STR[lang][clave]) || (STR.es && STR.es[clave]) || clave;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
    return s;
  };

  function setLang(nuevo) {
    localStorage.setItem('ilt_lang', nuevo);
    const url = new URL(location.href);
    url.searchParams.set('lang', nuevo);
    location.href = url.toString();
  }

  function urlConIdioma(href) {
    const url = new URL(href || location.href, location.href);
    url.searchParams.set('lang', lang);
    return url.toString();
  }

  function linkWhatsApp(texto) {
    return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;
  }

  /* ===== Coreografía única: tokens compartidos por todas las animaciones ===== */
  const css = `
    :root {
      --ease-sitio: cubic-bezier(0.22, 1, 0.36, 1);
      --dur-corta: 0.2s;
      --dur-media: 0.55s;
      --dur-larga: 0.7s;
    }
    .reveal { opacity: 0; transform: translateY(26px); transition: opacity var(--dur-larga) var(--ease-sitio), transform var(--dur-larga) var(--ease-sitio); transition-delay: var(--rd, 0s); }
    .reveal.visible { opacity: 1; transform: none; }

    .armador-badge {
      position: absolute; top: 2px; right: 0;
      min-width: 17px; height: 17px; padding: 0 4px;
      display: none; align-items: center; justify-content: center;
      background: #E5231B; color: #fff;
      font-size: 10px; font-weight: 700; line-height: 1;
      border-radius: 999px;
    }
    .armador-badge.visible { display: inline-flex; }
    @keyframes armador-rebote {
      0%, 100% { transform: scale(1); }
      30% { transform: scale(1.45); }
      60% { transform: scale(0.9); }
    }
    .armador-rebote { animation: armador-rebote var(--dur-media) var(--ease-sitio); }

    .armador-velo { position: fixed; inset: 0; z-index: 70; background: rgba(0,0,0,.55); opacity: 0; pointer-events: none; transition: opacity var(--dur-corta) ease; }
    .armador-velo.abierto { opacity: 1; pointer-events: auto; }
    .armador-panel {
      position: fixed; top: 0; right: 0; bottom: 0; z-index: 71;
      width: 100%; max-width: 440px;
      background: #0A0A0A; color: #fff;
      border-left: 1px solid rgba(255,255,255,.12);
      transform: translateX(100%); transition: transform var(--dur-media) var(--ease-sitio);
      display: flex; flex-direction: column;
      font-family: 'Public Sans', system-ui, sans-serif;
    }
    .armador-panel.abierto { transform: translateX(0); }

    .armador-cabecera { display: flex; align-items: center; justify-content: space-between; padding: 18px 24px 14px; border-bottom: 1px solid rgba(255,255,255,.12); }
    .armador-cabecera h2 { font-family: Fraunces, Georgia, serif; font-size: 22px; font-weight: 600; }
    .armador-cabecera p { font-size: 10px; letter-spacing: .3em; text-transform: uppercase; color: #FFD200; font-weight: 600; margin-bottom: 2px; }
    .armador-cerrar { background: none; border: 1px solid rgba(255,255,255,.2); color: #fff; width: 36px; height: 36px; cursor: pointer; font-size: 16px; }
    .armador-cerrar:hover { border-color: #FFD200; color: #FFD200; }

    .armador-pasos { display: flex; gap: 4px; padding: 12px 24px; border-bottom: 1px solid rgba(255,255,255,.12); }
    .armador-paso-chip { flex: 1; text-align: center; font-size: 9.5px; font-weight: 700; letter-spacing: .18em; text-transform: uppercase; color: rgba(255,255,255,.35); padding: 7px 2px; border-bottom: 2px solid rgba(255,255,255,.12); transition: color var(--dur-corta) ease, border-color var(--dur-corta) ease; }
    .armador-paso-chip.activo { color: #FFD200; border-bottom-color: #FFD200; }
    .armador-paso-chip.hecho { color: rgba(255,255,255,.7); border-bottom-color: rgba(255,210,0,.4); }

    .armador-cuerpo { flex: 1; overflow-y: auto; padding: 20px 24px; }
    .armador-vacio { color: rgba(255,255,255,.55); font-size: 14px; line-height: 1.6; padding: 28px 0; text-align: center; }
    .armador-vacio strong { color: #FFD200; font-weight: 600; }
    .armador-nota-orden { font-size: 11.5px; color: rgba(255,255,255,.5); line-height: 1.5; margin-bottom: 14px; }

    .armador-item { border: 1px solid rgba(255,255,255,.12); padding: 16px; margin-bottom: 14px; }
    .armador-item.superpuesto { border-color: #E5231B; }
    .armador-item-cabecera { display: flex; justify-content: space-between; gap: 10px; align-items: baseline; }
    .armador-item-orden { display: inline-flex; gap: 4px; margin-right: 8px; vertical-align: middle; }
    .armador-item-orden button { width: 24px; height: 24px; border: 1px solid rgba(255,255,255,.2); background: none; color: rgba(255,255,255,.6); cursor: pointer; font-size: 11px; line-height: 1; }
    .armador-item-orden button:hover:not(:disabled) { border-color: #FFD200; color: #FFD200; }
    .armador-item-orden button:disabled { opacity: .25; cursor: default; }
    .armador-item-nombre { font-family: Fraunces, Georgia, serif; font-size: 17px; font-weight: 500; }
    .armador-item-precio { color: #FFD200; font-weight: 700; font-size: 14px; white-space: nowrap; }
    .armador-quitar { background: none; border: none; color: rgba(255,255,255,.45); cursor: pointer; font-size: 12px; text-decoration: underline; padding: 0; margin-top: 10px; }
    .armador-quitar:hover { color: #E5231B; }

    .armador-campos { display: grid; grid-template-columns: 1fr 88px; gap: 10px; margin-top: 12px; }
    .armador-campo label { display: block; font-size: 9px; letter-spacing: .25em; text-transform: uppercase; color: rgba(255,255,255,.5); margin-bottom: 4px; font-weight: 600; }
    .armador-campo input { width: 100%; background: transparent; border: 1px solid rgba(255,255,255,.2); color: #fff; padding: 9px 10px; font-size: 13.5px; font-family: inherit; color-scheme: dark; }
    .armador-campo input:focus { outline: 2px solid #FFD200; outline-offset: 2px; }
    .armador-campo + .armador-campo { margin-top: 12px; }

    .armador-alerta { display: flex; gap: 8px; align-items: flex-start; border: 1px solid #E5231B; background: rgba(229,35,27,.12); color: #fff; font-size: 12.5px; line-height: 1.5; padding: 12px 14px; margin-bottom: 14px; }
    .armador-alerta strong { color: #E5231B; }

    .armador-resumen-linea { display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,.1); font-size: 13.5px; }
    .armador-resumen-linea span:last-child { color: #FFD200; font-weight: 700; white-space: nowrap; }
    .armador-resumen-meta { font-size: 11.5px; color: rgba(255,255,255,.5); margin-top: 2px; }
    .armador-confianza { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 16px; }
    .armador-confianza span { font-size: 10px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; border: 1px solid rgba(255,210,0,.35); color: rgba(255,255,255,.75); padding: 5px 10px; }

    .armador-pie { border-top: 1px solid rgba(255,255,255,.12); padding: 16px 24px 20px; }
    .armador-total { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 13px; }
    .armador-total span { font-size: 11px; letter-spacing: .25em; text-transform: uppercase; color: rgba(255,255,255,.55); font-weight: 600; }
    .armador-total strong { font-family: Fraunces, Georgia, serif; font-size: 26px; color: #FFD200; font-weight: 600; }

    .armador-btn { display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; border: none; cursor: pointer; text-decoration: none; font-size: 14px; font-weight: 700; padding: 15px 12px; background: #FFD200; color: #000; transition: background var(--dur-corta) ease, color var(--dur-corta) ease; font-family: inherit; }
    .armador-btn:hover { background: #fff; }
    .armador-btn:disabled { opacity: .35; cursor: not-allowed; }
    .armador-whatsapp { background: #E5231B; color: #fff; }
    .armador-whatsapp:hover { background: #FFD200; color: #000; }
    .armador-volver { background: none; border: none; color: rgba(255,255,255,.55); font-size: 12px; text-decoration: underline; cursor: pointer; display: block; margin: 12px auto 0; font-family: inherit; }
    .armador-volver:hover { color: #FFD200; }

    .armador-muchos { border: 1px solid #FFD200; padding: 16px; margin-bottom: 14px; }
    .armador-muchos h3 { font-family: Fraunces, Georgia, serif; font-size: 17px; margin-bottom: 6px; }
    .armador-muchos p { font-size: 12.5px; color: rgba(255,255,255,.65); line-height: 1.55; }

    .armador-pagos { border: 1px dashed rgba(255,255,255,.2); padding: 12px 14px; margin-bottom: 14px; }
    .armador-pagos-fila { display: flex; gap: 8px; margin-bottom: 8px; }
    .armador-pago { flex: 1; border: 1px solid rgba(255,255,255,.15); color: rgba(255,255,255,.35); background: transparent; font-size: 11px; font-weight: 700; padding: 9px 4px; letter-spacing: .06em; cursor: not-allowed; filter: grayscale(1); font-family: inherit; }
    .armador-pagos-nota { font-size: 11px; color: rgba(255,255,255,.5); line-height: 1.5; }
    .armador-pagos-nota b { color: #FFD200; font-weight: 600; }

    .armador-toast { position: fixed; left: 50%; bottom: 26px; transform: translate(-50%, 20px); z-index: 80; background: #000; color: #fff; border: 1px solid #FFD200; font-family: 'Public Sans', system-ui, sans-serif; font-size: 13px; font-weight: 600; padding: 12px 22px; opacity: 0; pointer-events: none; transition: opacity var(--dur-corta) ease, transform var(--dur-corta) var(--ease-sitio); }
    .armador-toast.visible { opacity: 1; transform: translate(-50%, 0); }

    /* Calendario */
    .cal { border: 1px solid rgba(0,0,0,.15); background: #fff; }
    .cal-cabecera { display: flex; align-items: center; justify-content: space-between; padding: 14px 16px; border-bottom: 1px solid rgba(0,0,0,.1); }
    .cal-mes { font-family: Fraunces, Georgia, serif; font-size: 18px; font-weight: 600; text-transform: capitalize; }
    .cal-nav { display: flex; gap: 6px; }
    .cal-nav button { width: 34px; height: 34px; border: 1px solid rgba(0,0,0,.2); background: none; cursor: pointer; font-size: 14px; transition: all var(--dur-corta) ease; }
    .cal-nav button:hover:not(:disabled) { background: #000; color: #FFD200; border-color: #000; }
    .cal-nav button:disabled { opacity: .3; cursor: not-allowed; }
    .cal-grilla { display: grid; grid-template-columns: repeat(7, 1fr); gap: 3px; padding: 12px; }
    .cal-dow { text-align: center; font-size: 9px; font-weight: 700; letter-spacing: .15em; text-transform: uppercase; color: #6B6558; padding: 6px 0; }
    .cal-dia { aspect-ratio: 1; display: flex; align-items: center; justify-content: center; font-size: 13.5px; font-weight: 600; border: 1px solid transparent; background: none; cursor: pointer; font-family: inherit; transition: border-color var(--dur-corta) ease, background var(--dur-corta) ease; }
    .cal-dia:hover:not(:disabled) { border-color: #000; }
    .cal-dia:disabled { color: rgba(0,0,0,.25); cursor: not-allowed; text-decoration: line-through; }
    .cal-dia.agotado { color: rgba(0,0,0,.3); background: rgba(0,0,0,.05); text-decoration: line-through; cursor: not-allowed; }
    .cal-dia.elegido { background: #FFD200; border-color: #000; }
    .cal-leyenda { display: flex; gap: 16px; padding: 0 16px 14px; font-size: 10.5px; color: #6B6558; }
    .cal-leyenda i { font-style: normal; display: inline-flex; align-items: center; gap: 5px; }
    .cal-leyenda b { width: 11px; height: 11px; display: inline-block; }

    .stepper { display: inline-flex; align-items: stretch; border: 1px solid rgba(0,0,0,.2); }
    .stepper button { width: 44px; border: none; background: none; font-size: 18px; cursor: pointer; font-family: inherit; transition: all var(--dur-corta) ease; }
    .stepper button:hover:not(:disabled) { background: #000; color: #FFD200; }
    .stepper button:disabled { opacity: .3; cursor: not-allowed; }
    .stepper output { min-width: 56px; display: flex; align-items: center; justify-content: center; font-weight: 700; border-inline: 1px solid rgba(0,0,0,.15); font-size: 15px; }

    .nivel-medidor { display: inline-flex; gap: 3px; align-items: flex-end; }
    .nivel-medidor i { width: 9px; background: rgba(0,0,0,.15); display: inline-block; }
    .nivel-medidor i:nth-child(1) { height: 7px; } .nivel-medidor i:nth-child(2) { height: 10px; }
    .nivel-medidor i:nth-child(3) { height: 13px; } .nivel-medidor i:nth-child(4) { height: 16px; }
    .nivel-medidor i:nth-child(5) { height: 19px; }
    .nivel-medidor i.lleno { background: #FFD200; }
    .nivel-medidor.extremo i.lleno { background: #E5231B; }

    /* Megamenú de tours */
    .menu-tours { display: grid; grid-template-columns: repeat(2, minmax(210px, 1fr)); gap: 0 18px; max-height: 68vh; overflow-y: auto; }
    .menu-tours h4 { grid-column: 1 / -1; font-size: 10px; font-weight: 700; letter-spacing: .3em; text-transform: uppercase; color: #FFD200; padding: 10px 12px 4px; }
    .menu-tours a { display: block; padding: 5px 12px; font-size: 12.5px; color: rgba(255,255,255,.75); text-decoration: none; transition: color var(--dur-corta) ease; }
    .menu-tours a:hover { color: #FFD200; }
    .menu-tours .todos { grid-column: 1 / -1; margin-top: 8px; border-top: 1px solid rgba(255,255,255,.12); font-weight: 700; color: #fff; padding-top: 10px; }

    .selector-idioma { display: inline-flex; border: 1px solid rgba(255,255,255,.25); }
    .selector-idioma button { padding: 4px 9px; font-size: 10.5px; font-weight: 700; letter-spacing: .1em; background: none; border: none; color: rgba(255,255,255,.55); cursor: pointer; font-family: inherit; }
    .selector-idioma button.activo { background: #FFD200; color: #000; }

    @media (prefers-reduced-motion: reduce) {
      .reveal { transition: none; opacity: 1; transform: none; }
      .armador-panel, .armador-velo, .armador-toast { transition: none; }
      .armador-rebote { animation: none; }
    }
  `;
  const estilo = document.createElement('style');
  estilo.textContent = css;
  document.head.appendChild(estilo);

  /* ===== Reveal on scroll (idempotente) =====
     Con GSAP + ScrollTrigger disponibles usa la coreografía premium (stagger,
     ribetes que se dibujan, contadores). Sin GSAP cae al IntersectionObserver. */
  let io = null;
  const usaGsap = () => window.gsap && window.ScrollTrigger && !reducirMovimiento;

  function revealGsap(els) {
    gsap.registerPlugin(ScrollTrigger);
    els.forEach(el => el.classList.add('reveal-listo'));
    gsap.set(els, { opacity: 0, y: 34 });
    ScrollTrigger.batch(els, {
      start: 'top 88%',
      once: true,
      onEnter: lote => gsap.to(lote, {
        opacity: 1, y: 0,
        duration: 0.85, ease: 'power3.out',
        stagger: 0.09, overwrite: true, clearProps: 'transform',
      }),
    });

    // Ribetes aguayo: la costura se "teje" de izquierda a derecha al entrar
    document.querySelectorAll('.ribete:not(.ribete-listo)').forEach(r => {
      r.classList.add('ribete-listo');
      gsap.from(r, {
        scaleX: 0, transformOrigin: 'left center',
        duration: 1.1, ease: 'power3.inOut',
        scrollTrigger: { trigger: r, start: 'top 92%', once: true },
      });
    });

    // Contadores editoriales (barra de confianza)
    document.querySelectorAll('[data-contador]:not(.contador-listo)').forEach(c => {
      c.classList.add('contador-listo');
      const destino = Number(c.dataset.contador);
      const obj = { v: 0 };
      gsap.to(obj, {
        v: destino, duration: 1.6, ease: 'power2.out',
        scrollTrigger: { trigger: c, start: 'top 90%', once: true },
        onUpdate: () => { c.textContent = Math.round(obj.v).toLocaleString('en-US'); },
      });
    });
  }

  function iniciarReveal() {
    // Solo elementos visibles: los que están dentro de contenedores ocultos
    // (p. ej. el template del tour antes de hidratarse) se procesan en la
    // próxima llamada, cuando ya se muestran.
    const els = Array.from(document.querySelectorAll('[data-reveal]'))
      .filter(el => !el.classList.contains('reveal') && !el.classList.contains('reveal-listo'))
      .filter(el => el.offsetParent !== null);
    if (usaGsap()) { revealGsap(els); return; }
    if (!els.length) return;
    els.forEach(el => el.classList.add('reveal'));
    if (reducirMovimiento || !('IntersectionObserver' in window)) {
      els.forEach(el => el.classList.add('visible'));
      return;
    }
    els.forEach(el => {
      const hermanos = el.parentElement ? Array.from(el.parentElement.children).filter(c => c.hasAttribute('data-reveal')) : [el];
      el.style.setProperty('--rd', `${Math.min(hermanos.indexOf(el), 5) * 0.09}s`);
    });
    if (!io) {
      io = new IntersectionObserver(entradas => {
        entradas.forEach(e => {
          if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    }
    els.forEach(el => io.observe(el));
  }

  /* ===== i18n: aplicar a los atributos data-i18n* ===== */
  function aplicarTextos(raiz) {
    const r = raiz || document;
    r.querySelectorAll('[data-i18n]').forEach(el => {
      const s = t(el.dataset.i18n);
      if (s.includes('\n')) el.innerHTML = s.split('\n').map(x => x.trim()).join('<br />');
      else el.textContent = s;
    });
    r.querySelectorAll('[data-i18n-html]').forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
    r.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
    r.querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  }

  /* ===== Toolbar: megamenú con los 46 tours ===== */
  const ORDEN_CATS = ['Trekking', 'Climbing', 'Adventure', 'Culture', 'Amazonia'];
  function construirMenus() {
    const porCat = {};
    TOURS.forEach(tr => (porCat[tr.categoria] = porCat[tr.categoria] || []).push(tr));

    document.querySelectorAll('[data-menu-tours]').forEach(cont => {
      cont.innerHTML = `<div class="menu-tours">` + ORDEN_CATS.map(cat =>
        `<h4>${cat}</h4>` + (porCat[cat] || []).map(tr =>
          `<a href="${`tour.html?t=${tr.slug}&lang=${lang}`}">${tr.nombre[lang]}</a>`
        ).join('')
      ).join('') + `<a class="todos" href="catalogo.html?lang=${lang}">${t('nav.vertodos')} →</a></div>`;
    });

    document.querySelectorAll('[data-menu-tours-mobile]').forEach(cont => {
      cont.innerHTML = ORDEN_CATS.map(cat =>
        `<p class="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-[0.3em] text-amarillo">${cat}</p>` +
        (porCat[cat] || []).map(tr =>
          `<a href="tour.html?t=${tr.slug}&lang=${lang}" class="block px-3 py-1.5 text-sm text-white/75 hover:text-amarillo">${tr.nombre[lang]}</a>`
        ).join('')
      ).join('');
    });
  }

  /* ===== Selector de idioma ===== */
  function construirSelectorIdioma() {
    document.querySelectorAll('[data-selector-idioma]').forEach(cont => {
      cont.innerHTML = `
        <span class="selector-idioma" role="group" aria-label="${t('idioma.selector')}">
          <button data-lang="es" class="${lang === 'es' ? 'activo' : ''}">ES</button>
          <button data-lang="en" class="${lang === 'en' ? 'activo' : ''}">EN</button>
        </span>`;
    });
  }

  /* ===== Favoritos y completados (localStorage) ===== */
  const leerLS = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
  const guardarLS = (k, v) => localStorage.setItem(k, JSON.stringify(v));

  const fav = {
    all: () => leerLS('ilt_favoritos'),
    has: slug => leerLS('ilt_favoritos').includes(slug),
    toggle(slug) {
      const f = leerLS('ilt_favoritos');
      const i = f.indexOf(slug);
      i > -1 ? f.splice(i, 1) : f.push(slug);
      guardarLS('ilt_favoritos', f);
      return i === -1;
    },
  };
  const completados = {
    all: () => leerLS('ilt_completados'),
    has: slug => leerLS('ilt_completados').includes(slug),
    toggle(slug) {
      const c = leerLS('ilt_completados');
      const i = c.indexOf(slug);
      i > -1 ? c.splice(i, 1) : c.push(slug);
      guardarLS('ilt_completados', c);
      return i === -1;
    },
  };

  /* ===== Armador de viaje (memoria de sesión) ===== */
  const items = [];
  const contacto = { nombre: '', email: '', whatsapp: '' };
  let paso = 1;
  let secuencia = 0;

  const fmtUSD = n => '$' + n.toLocaleString('en-US');
  const fechaLegible = iso => {
    if (!iso) return t('armador.sinfecha');
    const [a, m, d] = iso.split('-').map(Number);
    return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${a}`;
  };
  const rango = it => {
    if (!it.fecha) return null;
    const ini = new Date(it.fecha + 'T00:00:00');
    const fin = new Date(ini);
    fin.setDate(fin.getDate() + Math.max(1, it.dias || 1) - 1);
    return [ini, fin];
  };

  // Regla multi-tour: mínimo 1 día completo de descanso entre tours consecutivos (en el orden elegido)
  function conflictos() {
    const uids = new Set();
    for (let i = 0; i < items.length - 1; i++) {
      const a = rango(items[i]), b = rango(items[i + 1]);
      if (!a || !b) continue;
      const descanso = Math.round((b[0] - a[1]) / 86400000) - 1; // días libres entre fin y comienzo
      if (descanso < 1) { uids.add(items[i].uid); uids.add(items[i + 1].uid); }
    }
    return uids;
  }

  const total = () => items.reduce((s, it) => s + it.precio * it.personas, 0);

  function mensajeWhatsApp() {
    const lineas = items.map((it, i) =>
      `${items.length > 1 ? (i + 1) + '. ' : '• '}${it.nombre} — ${fechaLegible(it.fecha)} — ${it.personas} ${it.personas > 1 ? t('armador.personas.pl') : t('armador.persona')} — ${fmtUSD(it.precio * it.personas)}`
    );
    const canales = [contacto.whatsapp && `WhatsApp: ${contacto.whatsapp}`, contacto.email && `Email: ${contacto.email}`].filter(Boolean).join(' · ');
    const texto = [
      `${t('armador.wa.hola')} ${contacto.nombre ? t('armador.wa.soy', { nombre: contacto.nombre }) + ' ' : ''}${t('armador.wa.quiero')}`,
      '',
      ...lineas,
      ...(items.length > 1 ? ['', t('armador.wa.orden')] : []),
      '',
      t('armador.wa.total', { total: fmtUSD(total()) }),
      ...(canales ? [`${t('armador.wa.contacto')} ${canales}`] : []),
      t('armador.wa.confirman'),
    ].join('\n');
    return linkWhatsApp(texto);
  }

  function mensajeMuchosTours() {
    const lineas = items.map((it, i) => `${i + 1}. ${it.nombre} (${fmtUSD(it.precio)})`);
    return linkWhatsApp(`${t('armador.wa.hola')} ${t('armador.wa.quiero')}\n\n${lineas.join('\n')}\n\n${t('armador.muchos.texto', { n: items.length })}`);
  }

  /* --- Drawer --- */
  let velo, panel, cuerpo, pie, pasosEl, badge, toast, toastTimer;

  function inyectarDrawer() {
    document.body.insertAdjacentHTML('beforeend', `
      <div class="armador-velo" id="armador-velo"></div>
      <aside class="armador-panel" id="armador-panel" role="dialog" aria-modal="true" aria-label="${t('armador.titulo')}">
        <div class="armador-cabecera">
          <div>
            <p>${t('armador.eyebrow')}</p>
            <h2>${t('armador.titulo')}</h2>
          </div>
          <button class="armador-cerrar" id="armador-cerrar" aria-label="${t('armador.cerrar')}">✕</button>
        </div>
        <div class="armador-pasos" id="armador-pasos" aria-hidden="true"></div>
        <div class="armador-cuerpo" id="armador-cuerpo"></div>
        <div class="armador-pie" id="armador-pie"></div>
      </aside>
      <div class="armador-toast" id="armador-toast" role="status"></div>
    `);
    velo = document.getElementById('armador-velo');
    panel = document.getElementById('armador-panel');
    cuerpo = document.getElementById('armador-cuerpo');
    pie = document.getElementById('armador-pie');
    pasosEl = document.getElementById('armador-pasos');
    toast = document.getElementById('armador-toast');
    velo.addEventListener('click', cerrar);
    document.getElementById('armador-cerrar').addEventListener('click', cerrar);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrar(); });
  }

  const abrir = () => { velo.classList.add('abierto'); panel.classList.add('abierto'); };
  const cerrar = () => { velo.classList.remove('abierto'); panel.classList.remove('abierto'); };

  function avisar(texto) {
    toast.textContent = texto;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visible'), 2400);
  }

  function guardarCamposDatos() {
    const f = id => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };
    if (document.getElementById('dato-nombre')) {
      contacto.nombre = f('dato-nombre');
      contacto.email = f('dato-email');
      contacto.whatsapp = f('dato-whatsapp');
    }
  }

  function render() {
    if (badge) {
      badge.textContent = items.length;
      badge.classList.toggle('visible', items.length > 0);
    }
    if (!panel) return;
    if (items.length === 0) paso = 1;

    pasosEl.innerHTML = [t('armador.paso1'), t('armador.paso2'), t('armador.paso3')].map((n, i) =>
      `<span class="armador-paso-chip ${i + 1 === paso ? 'activo' : i + 1 < paso ? 'hecho' : ''}">${n}</span>`
    ).join('');

    const totalHTML = `<div class="armador-total"><span>${t('armador.total')}</span><strong>${fmtUSD(total())}</strong></div>`;
    const demasiados = items.length > 3;

    if (paso === 1) {
      if (items.length === 0) {
        cuerpo.innerHTML = `<p class="armador-vacio">${t('armador.vacio')}</p>`;
        pie.innerHTML = totalHTML + `<button class="armador-btn" disabled>${t('armador.continuar')}</button>`;
        return;
      }
      const malos = conflictos();
      cuerpo.innerHTML =
        (items.length > 1 && !demasiados ? `<p class="armador-nota-orden">${t('armador.orden.nota')}</p>` : '') +
        (malos.size ? `<div class="armador-alerta"><span>⚠</span><span>${t('armador.alerta.descanso')}</span></div>` : '') +
        items.map((it, i) => `
        <div class="armador-item ${malos.has(it.uid) ? 'superpuesto' : ''}">
          <div class="armador-item-cabecera">
            <span>
              ${items.length > 1 && items.length <= 3 ? `
              <span class="armador-item-orden">
                <button data-mover="${it.uid}:-1" ${i === 0 ? 'disabled' : ''} aria-label="${t('armador.subir')}">↑</button>
                <button data-mover="${it.uid}:1" ${i === items.length - 1 ? 'disabled' : ''} aria-label="${t('armador.bajar')}">↓</button>
              </span>` : ''}
              <span class="armador-item-nombre">${it.nombre}</span>
            </span>
            <span class="armador-item-precio">${fmtUSD(it.precio * it.personas)}</span>
          </div>
          <div class="armador-campos">
            <div class="armador-campo">
              <label for="fecha-${it.uid}">${t('armador.fecha')}</label>
              <input type="date" id="fecha-${it.uid}" value="${it.fecha}" data-uid="${it.uid}" data-campo="fecha" />
            </div>
            <div class="armador-campo">
              <label for="pers-${it.uid}">${t('armador.personas')}</label>
              <input type="number" id="pers-${it.uid}" min="${it.minPersonas || 1}" max="30" value="${it.personas}" data-uid="${it.uid}" data-campo="personas" />
            </div>
          </div>
          ${(it.minPersonas || 1) > 1 ? `<p class="armador-resumen-meta">${t('armador.min', { n: it.minPersonas })}</p>` : ''}
          <button class="armador-quitar" data-quitar="${it.uid}">${t('armador.quitar')}</button>
        </div>`).join('');

      if (demasiados) {
        // Con más de 3 tours no auto-organizamos: lo arma el equipo por WhatsApp
        pie.innerHTML = totalHTML + `
          <div class="armador-muchos">
            <h3>${t('armador.muchos.titulo')}</h3>
            <p>${t('armador.muchos.texto', { n: items.length })}</p>
          </div>
          <a class="armador-btn armador-whatsapp" href="${mensajeMuchosTours()}" target="_blank" rel="noopener">${t('armador.muchos.cta')}</a>`;
      } else {
        pie.innerHTML = totalHTML + `<button class="armador-btn" id="armador-continuar">${t('armador.continuar')}</button>`;
        document.getElementById('armador-continuar').addEventListener('click', () => { paso = 2; render(); });
      }

    } else if (paso === 2) {
      cuerpo.innerHTML = `
        <p style="font-size:13px;color:rgba(255,255,255,.6);line-height:1.6;margin-bottom:18px;">${t('armador.datos.nota')}</p>
        <div class="armador-campo"><label for="dato-nombre">${t('armador.datos.nombre')}</label><input type="text" id="dato-nombre" autocomplete="name" value="${contacto.nombre}" /></div>
        <div class="armador-campo"><label for="dato-whatsapp">${t('armador.datos.whatsapp')}</label><input type="tel" id="dato-whatsapp" autocomplete="tel" placeholder="+1 ..." value="${contacto.whatsapp}" /></div>
        <div class="armador-campo"><label for="dato-email">${t('armador.datos.email')}</label><input type="email" id="dato-email" autocomplete="email" value="${contacto.email}" /></div>
        <p id="armador-error" style="display:none;color:#E5231B;font-size:12px;margin-top:12px;font-weight:600;"></p>`;
      pie.innerHTML = totalHTML + `
        <button class="armador-btn" id="armador-revisar">${t('armador.revisar')}</button>
        <button class="armador-volver" id="armador-volver">${t('armador.volver.viaje')}</button>`;
      document.getElementById('armador-revisar').addEventListener('click', () => {
        guardarCamposDatos();
        if (!contacto.nombre || !(contacto.whatsapp || contacto.email)) {
          const err = document.getElementById('armador-error');
          err.textContent = t('armador.datos.error');
          err.style.display = 'block';
          return;
        }
        paso = 3; render();
      });
      document.getElementById('armador-volver').addEventListener('click', () => { guardarCamposDatos(); paso = 1; render(); });

    } else {
      const malos = conflictos();
      cuerpo.innerHTML = `
        ${malos.size ? `<div class="armador-alerta"><span>⚠</span><span>${t('armador.alerta.confirmar')}</span></div>` : ''}
        ${items.map(it => `
          <div class="armador-resumen-linea">
            <span>${it.nombre}<span class="armador-resumen-meta" style="display:block">${fechaLegible(it.fecha)} · ${it.personas} ${it.personas > 1 ? t('armador.personas.pl') : t('armador.persona')}</span></span>
            <span>${fmtUSD(it.precio * it.personas)}</span>
          </div>`).join('')}
        <div class="armador-resumen-linea">
          <span>${contacto.nombre}<span class="armador-resumen-meta" style="display:block">${[contacto.whatsapp, contacto.email].filter(Boolean).join(' · ')}</span></span>
          <span></span>
        </div>
        <div class="armador-confianza">
          <span>${t('tour.chip.tripadvisor')}</span><span>${t('tour.chip.anios')}</span><span>${t('tour.chip.guias')}</span><span>${t('tour.chip.flexible')}</span>
        </div>`;
      pie.innerHTML = totalHTML + `
        <!-- Métodos de pago: solo referencia visual — sin backend no se procesan pagos. -->
        <div class="armador-pagos">
          <div class="armador-pagos-fila">
            <button class="armador-pago" disabled aria-disabled="true">VISA / MC</button>
            <button class="armador-pago" disabled aria-disabled="true">PAYPAL</button>
            <button class="armador-pago" disabled aria-disabled="true">QR BOLIVIA</button>
          </div>
          <p class="armador-pagos-nota">${t('armador.pagos.nota')}</p>
        </div>
        <a class="armador-btn armador-whatsapp" href="${mensajeWhatsApp()}" target="_blank" rel="noopener">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.5 14.1c-.2.6-1.2 1.2-1.7 1.2-.4.1-1 .1-1.6-.1a14 14 0 0 1-1.5-.5c-2.6-1.1-4.3-3.7-4.4-3.9-.1-.2-1.1-1.4-1.1-2.7 0-1.3.7-1.9.9-2.2.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.4l.9 2.1c.1.2.1.4 0 .6l-.4.6-.5.5c-.2.2-.3.4-.1.7.2.3.8 1.3 1.7 2.1 1.2 1.1 2.2 1.4 2.5 1.5.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2 .9c.3.2.5.3.6.4 0 .1 0 .7-.2 1.1Z"/></svg>
          ${t('armador.whatsapp')}
        </a>
        <button class="armador-volver" id="armador-volver">${t('armador.volver.datos')}</button>`;
      document.getElementById('armador-volver').addEventListener('click', () => { paso = 2; render(); });
    }
  }

  function agregar(tour) {
    items.push({
      uid: ++secuencia,
      id: tour.id,
      nombre: tour.nombre,
      precio: Number(tour.precio) || 0,
      dias: Number(tour.dias) || 1,
      minPersonas: Number(tour.minPersonas) || 1,
      fecha: tour.fecha || '',
      personas: Math.max(Number(tour.personas) || 1, Number(tour.minPersonas) || 1),
    });
    paso = 1;
    render();
    avisar(t('armador.agregado', { tour: tour.nombre }));
    if (badge && !reducirMovimiento) {
      const icono = badge.closest('button') || badge;
      icono.classList.remove('armador-rebote');
      void icono.offsetWidth;
      icono.classList.add('armador-rebote');
    }
  }

  /* --- Eventos delegados --- */
  document.addEventListener('click', e => {
    const btnLang = e.target.closest('[data-lang]');
    if (btnLang) { setLang(btnLang.dataset.lang); return; }

    const btnTour = e.target.closest('[data-tour]');
    if (btnTour) {
      e.preventDefault();
      let datos;
      try { datos = JSON.parse(btnTour.dataset.tour); } catch { return; }
      datos.fecha = btnTour.dataset.fecha || datos.fecha || '';
      agregar(datos);
      return;
    }
    if (e.target.closest('#btn-armador')) { e.preventDefault(); render(); abrir(); return; }

    const mover = e.target.closest('[data-mover]');
    if (mover) {
      const [uid, dir] = mover.dataset.mover.split(':').map(Number);
      const i = items.findIndex(it => it.uid === uid);
      const j = i + dir;
      if (i > -1 && j >= 0 && j < items.length) {
        [items[i], items[j]] = [items[j], items[i]];
        render();
      }
      return;
    }
    const quitar = e.target.closest('[data-quitar]');
    if (quitar) {
      const i = items.findIndex(it => it.uid === Number(quitar.dataset.quitar));
      if (i > -1) items.splice(i, 1);
      render();
    }
  });

  document.addEventListener('change', e => {
    const campo = e.target.closest('[data-campo]');
    if (!campo) return;
    const it = items.find(x => x.uid === Number(campo.dataset.uid));
    if (!it) return;
    if (campo.dataset.campo === 'fecha') it.fecha = campo.value;
    if (campo.dataset.campo === 'personas') it.personas = Math.max(it.minPersonas || 1, Math.min(30, Number(campo.value) || 1));
    render();
  });

  /* ===== Init ===== */
  const _v = Date.now();
  const listo = Promise.all([
    fetch('strings.json?v=' + _v).then(r => r.json()),
    fetch('tours-data.json?v=' + _v).then(r => r.json()),
  ]).then(([strings, datos]) => {
    STR = strings;
    TOURS = datos.tours;
    badge = document.getElementById('armador-badge');
    aplicarTextos();
    construirMenus();
    construirSelectorIdioma();
    inyectarDrawer();
    render();
    iniciarReveal();
    document.dispatchEvent(new CustomEvent('sitio:listo'));
  });

  window.Sitio = {
    lang, t, setLang, urlConIdioma, linkWhatsApp,
    agregar, abrir, reveal: iniciarReveal, aplicarTextos,
    fav, completados,
    get tours() { return TOURS; },
    listo,
  };
})();
