/* ==========================================================================
   Cafe Park Avenue — Core Runtime (Theme, Data Fetch, Navigation, Status, Toast)
   ========================================================================== */

(function () {
  'use strict';

  const THEME_STORAGE_KEY = 'parkAvenue_theme';
  let cachedDataPromise = null;

  /**
   * Async data loader with file:// fallback
   * Always performs real fetch('./assets/data/data.json') over HTTP/HTTPS.
   */
  async function fetchSiteData() {
    if (cachedDataPromise) return cachedDataPromise;

    cachedDataPromise = (async () => {
      try {
        const response = await fetch('./assets/data/data.json', { cache: 'no-cache' });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status} while loading data.json`);
        }
        return await response.json();
      } catch (err) {
        if (window.__PARK_AVENUE_DATA__) {
          return window.__PARK_AVENUE_DATA__;
        }
        throw err;
      }
    })();

    return cachedDataPromise;
  }

  /**
   * Format price in UAH
   */
  function formatPrice(value) {
    const num = Math.round(Number(value) || 0);
    return `${num.toLocaleString('uk-UA')} ₴`;
  }

  /**
   * Apply Light/Dark theme and sync <meta name="color-scheme">
   */
  function applyTheme(theme) {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);

    const metaScheme = document.querySelector('meta[name="color-scheme"]');
    if (metaScheme) {
      metaScheme.setAttribute('content', isDark ? 'dark' : 'light');
    }

    const btn = document.getElementById('themeToggleBtn');
    if (btn) {
      btn.setAttribute('aria-pressed', String(isDark));
      btn.setAttribute(
        'aria-label',
        isDark ? 'Увімкнути світлу тему оформлення' : 'Увімкнути темну тему оформлення'
      );
      const sunIcon = btn.querySelector('[data-theme-icon="sun"]');
      const moonIcon = btn.querySelector('[data-theme-icon="moon"]');
      if (sunIcon && moonIcon) {
        sunIcon.classList.toggle('hidden', !isDark);
        moonIcon.classList.toggle('hidden', isDark);
      }
    }
  }

  function initThemeToggle() {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    const prefersDark =
      window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const initialTheme = saved === 'dark' || saved === 'light' ? saved : prefersDark ? 'dark' : 'light';
    applyTheme(initialTheme);

    const btn = document.getElementById('themeToggleBtn');
    if (btn) {
      btn.addEventListener('click', () => {
        const nextTheme = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
        localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
        applyTheme(nextTheme);
      });
    }
  }

  /**
   * Live cafe open/closed indicator (07:30 - 22:00 Europe/Kyiv)
   */
  function initLiveCafeStatus() {
    const textEls = document.querySelectorAll('[data-cafe-status-text]');
    const dotEls = document.querySelectorAll('[data-cafe-status-dot]');
    if (!textEls.length) return;

    let minutesNow;
    try {
      const parts = new Intl.DateTimeFormat('uk-UA', {
        timeZone: 'Europe/Kyiv',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).formatToParts(new Date());
      const h = Number(parts.find((p) => p.type === 'hour')?.value || 12);
      const m = Number(parts.find((p) => p.type === 'minute')?.value || 0);
      minutesNow = h * 60 + m;
    } catch (_) {
      const now = new Date();
      minutesNow = now.getHours() * 60 + now.getMinutes();
    }

    const isOpen = minutesNow >= 7 * 60 + 30 && minutesNow < 22 * 60;
    const statusText = isOpen
      ? 'Відчинено зараз • 07:30 – 22:00'
      : 'Зараз зачинено • Відкриємось о 07:30';

    textEls.forEach((el) => {
      el.textContent = statusText;
    });
    dotEls.forEach((dot) => {
      dot.classList.toggle('bg-emerald-500', isOpen);
      dot.classList.toggle('status-pulse', isOpen);
      dot.classList.toggle('bg-amber-500', !isOpen);
    });
  }

  /**
   * Native <dialog> mobile navigation drawer
   */
  function initMobileNav() {
    const openBtn = document.getElementById('mobileMenuOpenBtn');
    const dialog = document.getElementById('mobileNavDialog');
    const closeBtn = document.getElementById('mobileMenuCloseBtn');
    if (!openBtn || !dialog) return;

    openBtn.addEventListener('click', () => {
      if (!dialog.open) dialog.showModal();
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', () => dialog.close());
    }

    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) {
        dialog.close();
      }
    });

    dialog.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => dialog.close());
    });
  }

  /**
   * Accessible non-blocking Toast notification
   */
  function showToast(message, type = 'success') {
    let container = document.getElementById('paToastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'paToastContainer';
      container.setAttribute('aria-live', 'polite');
      container.setAttribute('role', 'status');
      container.className =
        'fixed bottom-5 right-5 z-[90] flex flex-col gap-2 max-w-sm w-[calc(100%-2.5rem)] pointer-events-none';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    const isError = type === 'error';
    toast.className = `pa-toast-enter pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-2xl shadow-xl border text-sm font-semibold ${
      isError
        ? 'bg-red-950 text-red-50 border-red-700'
        : 'bg-[#1E1410] dark:bg-[#F7F1E8] text-[#FBF8F3] dark:text-[#120D0B] border-[#9A6232]/40'
    }`;

    const textSpan = document.createElement('span');
    textSpan.textContent = message;

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Закрити сповіщення');
    closeBtn.className = 'opacity-70 hover:opacity-100 px-1 text-base leading-none';
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', () => toast.remove());

    toast.appendChild(textSpan);
    toast.appendChild(closeBtn);
    container.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 3400);
  }

  /**
   * Footer newsletter form with RegEx validation
   */
  function initFooterNewsletter() {
    const form = document.getElementById('newsletterForm');
    if (!form) return;

    const emailInput = document.getElementById('newsletterEmail');
    const errorEl = document.getElementById('newsletterError');
    const statusEl = document.getElementById('newsletterStatus');
    const EMAIL_REGEX = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/;

    function validateEmail() {
      const value = (emailInput.value || '').trim();
      if (!value) {
        setError('Введіть електронну адресу.');
        return false;
      }
      if (!EMAIL_REGEX.test(value)) {
        setError('Формат email: name@example.com');
        return false;
      }
      clearError();
      return true;
    }

    function setError(msg) {
      emailInput.setAttribute('aria-invalid', 'true');
      emailInput.dataset.valid = 'false';
      if (errorEl) {
        errorEl.textContent = msg;
        errorEl.classList.remove('hidden');
      }
      if (statusEl) statusEl.classList.add('hidden');
    }

    function clearError() {
      emailInput.setAttribute('aria-invalid', 'false');
      emailInput.dataset.valid = 'true';
      if (errorEl) {
        errorEl.textContent = '';
        errorEl.classList.add('hidden');
      }
    }

    emailInput.addEventListener('blur', validateEmail);
    emailInput.addEventListener('input', () => {
      if (emailInput.getAttribute('aria-invalid') === 'true') {
        validateEmail();
      }
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!validateEmail()) {
        emailInput.focus();
        return;
      }
      if (statusEl) {
        statusEl.textContent = `Дякуємо! Підписку для ${(emailInput.value || '').trim()} оформлено.`;
        statusEl.classList.remove('hidden');
      }
      showToast('Ви підписалися на новинки Cafe Park Avenue!');
      form.reset();
      emailInput.dataset.valid = '';
      emailInput.setAttribute('aria-invalid', 'false');
    });
  }

  /**
   * Bind Fancybox v5 safely if loaded
   */
  function initFancybox() {
    if (typeof window.Fancybox !== 'undefined') {
      window.Fancybox.bind('[data-fancybox]', {
        Thumbs: { autoStart: false },
        Toolbar: {
          display: {
            left: ['infobar'],
            middle: [],
            right: ['slideshow', 'thumbs', 'close']
          }
        }
      });
    }
  }

  /**
   * Staggered IntersectionObserver reveal for dessert cards
   */
  function observeDessertCards(root = document) {
    const cards = Array.from(root.querySelectorAll('.pa-dessert-card'));
    if (!cards.length) return;

    const reduceMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || typeof IntersectionObserver === 'undefined') {
      cards.forEach((c) => c.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    cards.forEach((card, idx) => {
      card.style.setProperty('--stagger', `${Math.min(idx % 6, 5) * 55}ms`);
      observer.observe(card);
    });
  }

  /**
   * Tactile "Додано ✓" feedback for Add-to-Cart buttons
   */
  function flashAddedButton(btn) {
    if (!btn) return;
    const orig = btn.dataset.origText || btn.textContent;
    btn.dataset.origText = orig;
    btn.textContent = 'Додано ✓';
    btn.classList.add('pa-btn-added');
    clearTimeout(btn._addedTimer);
    btn._addedTimer = setTimeout(() => {
      btn.textContent = orig;
      btn.classList.remove('pa-btn-added');
    }, 900);
  }

  document.addEventListener('DOMContentLoaded', () => {
    initThemeToggle();
    initLiveCafeStatus();
    initMobileNav();
    initFooterNewsletter();
    initFancybox();
  });

  window.ParkAvenue = {
    fetchSiteData,
    formatPrice,
    showToast,
    initFancybox,
    observeDessertCards,
    flashAddedButton
  };
})();
