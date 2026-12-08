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

  /**
   * Branded accessible custom dropdown select (replaces native OS select menu)
   */
  function createSvgIcon(pathD, className) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', className);
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    path.setAttribute('stroke-width', '2.2');
    path.setAttribute('d', pathD);
    svg.appendChild(path);
    return svg;
  }

  function initCustomSelects() {
    const selects = Array.from(document.querySelectorAll('select[data-pa-select]'));
    if (!selects.length) return;

    const allMenus = [];

    function closeAll(except) {
      allMenus.forEach((ctrl) => {
        if (ctrl !== except) ctrl.close();
      });
    }

    selects.forEach((select, sIdx) => {
      if (select.dataset.paSelectReady === 'true') return;
      select.dataset.paSelectReady = 'true';

      const wrap = document.createElement('div');
      wrap.className = 'pa-select-wrap';
      select.parentNode.insertBefore(wrap, select);
      wrap.appendChild(select);

      select.classList.add('sr-only');
      select.tabIndex = -1;
      select.setAttribute('aria-hidden', 'true');

      const radiusClass = select.dataset.selectRadius || 'rounded-xl';
      const menuId = `${select.id || `pa-select-${sIdx}`}-listbox`;

      const trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = `pa-select-trigger ${radiusClass}`;
      trigger.setAttribute('role', 'combobox');
      trigger.setAttribute('aria-haspopup', 'listbox');
      trigger.setAttribute('aria-expanded', 'false');
      trigger.setAttribute('aria-controls', menuId);

      // Copy label accessibility
      const linkedLabel = select.id ? document.querySelector(`label[for="${select.id}"]`) : null;
      if (linkedLabel) {
        if (!linkedLabel.id) linkedLabel.id = `${select.id}-label`;
        trigger.setAttribute('aria-labelledby', linkedLabel.id);
        linkedLabel.addEventListener('click', (e) => {
          e.preventDefault();
          trigger.focus();
          ctrl.toggle();
        });
      }

      const valueSpan = document.createElement('span');
      valueSpan.className = 'truncate';
      const chevron = createSvgIcon('M6 9l6 6 6-6', 'pa-select-chevron');
      trigger.appendChild(valueSpan);
      trigger.appendChild(chevron);

      const menu = document.createElement('ul');
      menu.id = menuId;
      menu.className = 'pa-select-menu';
      menu.setAttribute('role', 'listbox');
      menu.tabIndex = -1;

      const optionNodes = [];
      let focusedIdx = Math.max(0, select.selectedIndex);

      Array.from(select.options).forEach((opt, optIdx) => {
        const li = document.createElement('li');
        li.id = `${menuId}-opt-${optIdx}`;
        li.className = 'pa-select-option';
        li.setAttribute('role', 'option');
        li.dataset.value = opt.value;

        const text = document.createElement('span');
        text.className = 'truncate';
        text.textContent = opt.textContent;

        const check = createSvgIcon('M5 13l4 4L19 7', 'pa-select-check');

        li.appendChild(text);
        li.appendChild(check);

        li.addEventListener('click', (e) => {
          e.stopPropagation();
          selectByIndex(optIdx, true);
          ctrl.close();
          trigger.focus();
        });

        li.addEventListener('pointerenter', () => {
          setFocusIndex(optIdx);
        });

        menu.appendChild(li);
        optionNodes.push(li);
      });

      function setFocusIndex(idx) {
        focusedIdx = Math.max(0, Math.min(optionNodes.length - 1, idx));
        optionNodes.forEach((node, i) => {
          node.classList.toggle('is-focused', i === focusedIdx);
        });
        if (optionNodes[focusedIdx]) {
          trigger.setAttribute('aria-activedescendant', optionNodes[focusedIdx].id);
        }
      }

      function syncFromNative() {
        const curIdx = Math.max(0, select.selectedIndex);
        const curOpt = select.options[curIdx];
        valueSpan.textContent = curOpt ? curOpt.textContent : '';
        optionNodes.forEach((node, i) => {
          node.setAttribute('aria-selected', String(i === curIdx));
        });
        focusedIdx = curIdx;
      }

      function selectByIndex(idx, emitChange) {
        if (idx < 0 || idx >= select.options.length) return;
        const changed = select.selectedIndex !== idx;
        select.selectedIndex = idx;
        syncFromNative();
        if (emitChange && changed) {
          select.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }

      const ctrl = {
        isOpen: false,
        open() {
          closeAll(ctrl);
          ctrl.isOpen = true;
          trigger.setAttribute('aria-expanded', 'true');
          menu.classList.add('is-open');
          setFocusIndex(Math.max(0, select.selectedIndex));
        },
        close() {
          if (!ctrl.isOpen) return;
          ctrl.isOpen = false;
          trigger.setAttribute('aria-expanded', 'false');
          trigger.removeAttribute('aria-activedescendant');
          menu.classList.remove('is-open');
          optionNodes.forEach((n) => n.classList.remove('is-focused'));
        },
        toggle() {
          if (ctrl.isOpen) ctrl.close();
          else ctrl.open();
        },
        sync: syncFromNative
      };

      select._paCustomSync = syncFromNative;
      allMenus.push(ctrl);

      trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        ctrl.toggle();
      });

      trigger.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (!ctrl.isOpen) ctrl.open();
          else setFocusIndex((focusedIdx + 1) % optionNodes.length);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (!ctrl.isOpen) ctrl.open();
          else setFocusIndex((focusedIdx - 1 + optionNodes.length) % optionNodes.length);
        } else if (e.key === 'Home' && ctrl.isOpen) {
          e.preventDefault();
          setFocusIndex(0);
        } else if (e.key === 'End' && ctrl.isOpen) {
          e.preventDefault();
          setFocusIndex(optionNodes.length - 1);
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (!ctrl.isOpen) ctrl.open();
          else {
            selectByIndex(focusedIdx, true);
            ctrl.close();
          }
        } else if (e.key === 'Escape' && ctrl.isOpen) {
          e.preventDefault();
          ctrl.close();
        } else if (e.key === 'Tab' && ctrl.isOpen) {
          ctrl.close();
        }
      });

      select.addEventListener('change', syncFromNative);
      if (select.form) {
        select.form.addEventListener('reset', () => {
          window.setTimeout(syncFromNative, 0);
        });
      }

      wrap.appendChild(trigger);
      wrap.appendChild(menu);
      syncFromNative();
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.pa-select-wrap')) closeAll();
    });
  }

  function syncCustomSelect(selectEl) {
    if (selectEl && typeof selectEl._paCustomSync === 'function') {
      selectEl._paCustomSync();
    }
  }

  /**
   * Branded Ukrainian Custom Calendar Datepicker (replaces OS <input type="date">)
   */
  function initCustomDatePickers() {
    const inputs = Array.from(document.querySelectorAll('input[type="date"][data-pa-date]'));
    if (!inputs.length) return;

    const MONTHS_UK = [
      'Січень',
      'Лютий',
      'Березень',
      'Квітень',
      'Травень',
      'Червень',
      'Липень',
      'Серпень',
      'Вересень',
      'Жовтень',
      'Листопад',
      'Грудень'
    ];
    const MONTHS_GEN_UK = [
      'січня',
      'лютого',
      'березня',
      'квітня',
      'травня',
      'червня',
      'липня',
      'серпня',
      'вересня',
      'жовтня',
      'листопада',
      'грудня'
    ];
    const WEEKDAYS_UK = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];

    function toIsoDate(d) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }

    function parseIsoDate(str) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(str || '')) return null;
      const [y, m, day] = str.split('-').map(Number);
      return new Date(y, m - 1, day);
    }

    function formatDisplayDate(str) {
      const d = parseIsoDate(str);
      if (!d) return 'Оберіть дату';
      return `${d.getDate()} ${MONTHS_GEN_UK[d.getMonth()]} ${d.getFullYear()}`;
    }

    const allPickers = [];
    function closeAll(except) {
      allPickers.forEach((p) => {
        if (p !== except) p.close();
      });
    }

    inputs.forEach((input, idx) => {
      if (input.dataset.paDateReady === 'true') return;
      input.dataset.paDateReady = 'true';

      const wrap = document.createElement('div');
      wrap.className = 'pa-date-wrap';
      input.parentNode.insertBefore(wrap, input);
      wrap.appendChild(input);

      input.classList.add('sr-only');
      input.tabIndex = -1;
      input.setAttribute('aria-hidden', 'true');

      const popoverId = `${input.id || `pa-date-${idx}`}-calendar`;
      const trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = 'pa-date-trigger';
      trigger.setAttribute('aria-haspopup', 'dialog');
      trigger.setAttribute('aria-expanded', 'false');
      trigger.setAttribute('aria-controls', popoverId);

      const linkedLabel = input.id ? document.querySelector(`label[for="${input.id}"]`) : null;
      if (linkedLabel) {
        if (!linkedLabel.id) linkedLabel.id = `${input.id}-label`;
        trigger.setAttribute('aria-labelledby', linkedLabel.id);
        linkedLabel.addEventListener('click', (e) => {
          e.preventDefault();
          trigger.focus();
          ctrl.toggle();
        });
      }

      const valueSpan = document.createElement('span');
      valueSpan.className = 'truncate';
      const calIcon = createSvgIcon(
        'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
        'w-4 h-4 shrink-0 text-[#9A6232] dark:text-[#DDA36A]'
      );
      trigger.appendChild(valueSpan);
      trigger.appendChild(calIcon);

      const popover = document.createElement('div');
      popover.id = popoverId;
      popover.className = 'pa-date-popover';
      popover.setAttribute('role', 'dialog');
      popover.setAttribute('aria-label', 'Вибір дати');

      const head = document.createElement('div');
      head.className = 'pa-date-head';

      const prevMonthBtn = document.createElement('button');
      prevMonthBtn.type = 'button';
      prevMonthBtn.className = 'pa-date-nav-btn';
      prevMonthBtn.setAttribute('aria-label', 'Попередній місяць');
      prevMonthBtn.textContent = '←';

      const monthLabel = document.createElement('span');
      monthLabel.className = 'pa-date-month-label';

      const nextMonthBtn = document.createElement('button');
      nextMonthBtn.type = 'button';
      nextMonthBtn.className = 'pa-date-nav-btn';
      nextMonthBtn.setAttribute('aria-label', 'Наступний місяць');
      nextMonthBtn.textContent = '→';

      head.appendChild(prevMonthBtn);
      head.appendChild(monthLabel);
      head.appendChild(nextMonthBtn);

      const weekdaysRow = document.createElement('div');
      weekdaysRow.className = 'pa-date-weekdays';
      WEEKDAYS_UK.forEach((wd) => {
        const span = document.createElement('span');
        span.className = 'pa-date-weekday';
        span.textContent = wd;
        weekdaysRow.appendChild(span);
      });

      const grid = document.createElement('div');
      grid.className = 'pa-date-grid';

      const footer = document.createElement('div');
      footer.className = 'pa-date-footer';

      const todayQuick = document.createElement('button');
      todayQuick.type = 'button';
      todayQuick.className = 'pa-date-quick-btn';
      todayQuick.textContent = 'Сьогодні';

      const tomorrowQuick = document.createElement('button');
      tomorrowQuick.type = 'button';
      tomorrowQuick.className = 'pa-date-quick-btn';
      tomorrowQuick.textContent = 'Завтра';

      footer.appendChild(todayQuick);
      footer.appendChild(tomorrowQuick);

      popover.appendChild(head);
      popover.appendChild(weekdaysRow);
      popover.appendChild(grid);
      popover.appendChild(footer);

      const now = new Date();
      let viewYear = now.getFullYear();
      let viewMonth = now.getMonth();

      function syncTrigger() {
        valueSpan.textContent = formatDisplayDate(input.value);
      }

      function selectIso(isoStr) {
        input.value = isoStr;
        syncTrigger();
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        input.dispatchEvent(new Event('blur', { bubbles: true }));
        ctrl.close();
        trigger.focus();
      }

      function renderCalendar() {
        const minStr = input.min || '';
        const selectedStr = input.value || '';
        const todayStr = toIsoDate(new Date());

        monthLabel.textContent = `${MONTHS_UK[viewMonth]} ${viewYear}`;

        if (minStr) {
          const minDate = parseIsoDate(minStr);
          const minYM = minDate.getFullYear() * 12 + minDate.getMonth();
          const curYM = viewYear * 12 + viewMonth;
          prevMonthBtn.disabled = curYM <= minYM;
        } else {
          prevMonthBtn.disabled = false;
        }

        grid.textContent = '';

        const firstDay = new Date(viewYear, viewMonth, 1);
        const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
        const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
        const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();
        const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

        for (let i = 0; i < totalCells; i += 1) {
          let cellDate;
          let outside = false;
          if (i < startOffset) {
            cellDate = new Date(viewYear, viewMonth - 1, prevMonthDays - startOffset + i + 1);
            outside = true;
          } else if (i >= startOffset + daysInMonth) {
            cellDate = new Date(viewYear, viewMonth + 1, i - (startOffset + daysInMonth) + 1);
            outside = true;
          } else {
            cellDate = new Date(viewYear, viewMonth, i - startOffset + 1);
          }

          const iso = toIsoDate(cellDate);
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'pa-date-day';
          btn.dataset.dateIso = iso;
          btn.textContent = String(cellDate.getDate());
          btn.setAttribute('aria-label', formatDisplayDate(iso));

          if (outside) btn.classList.add('is-outside');
          if (iso === todayStr) btn.classList.add('is-today');
          if (iso === selectedStr) {
            btn.classList.add('is-selected');
            btn.setAttribute('aria-pressed', 'true');
          }
          if (minStr && iso < minStr) {
            btn.disabled = true;
          } else {
            btn.addEventListener('click', (e) => {
              e.stopPropagation();
              selectIso(iso);
            });
          }
          grid.appendChild(btn);
        }
      }

      prevMonthBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        viewMonth -= 1;
        if (viewMonth < 0) {
          viewMonth = 11;
          viewYear -= 1;
        }
        renderCalendar();
      });

      nextMonthBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        viewMonth += 1;
        if (viewMonth > 11) {
          viewMonth = 0;
          viewYear += 1;
        }
        renderCalendar();
      });

      todayQuick.addEventListener('click', (e) => {
        e.stopPropagation();
        selectIso(toIsoDate(new Date()));
      });

      tomorrowQuick.addEventListener('click', (e) => {
        e.stopPropagation();
        selectIso(toIsoDate(new Date(Date.now() + 86400000)));
      });

      const ctrl = {
        isOpen: false,
        open() {
          closeAll(ctrl);
          const cur = parseIsoDate(input.value) || new Date();
          viewYear = cur.getFullYear();
          viewMonth = cur.getMonth();
          renderCalendar();
          ctrl.isOpen = true;
          trigger.setAttribute('aria-expanded', 'true');
          popover.classList.add('is-open');
        },
        close() {
          if (!ctrl.isOpen) return;
          ctrl.isOpen = false;
          trigger.setAttribute('aria-expanded', 'false');
          popover.classList.remove('is-open');
        },
        toggle() {
          if (ctrl.isOpen) ctrl.close();
          else ctrl.open();
        },
        sync: syncTrigger
      };

      input._paDateSync = syncTrigger;
      allPickers.push(ctrl);

      trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        ctrl.toggle();
      });

      popover.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          ctrl.close();
          trigger.focus();
        }
      });

      trigger.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && ctrl.isOpen) {
          ctrl.close();
        }
      });

      input.addEventListener('change', syncTrigger);
      if (input.form) {
        input.form.addEventListener('reset', () => {
          window.setTimeout(syncTrigger, 0);
        });
      }

      wrap.appendChild(trigger);
      wrap.appendChild(popover);
      // Sync once page scripts set default date value
      syncTrigger();
      window.setTimeout(syncTrigger, 60);
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.pa-date-wrap')) closeAll();
    });
  }

  function syncCustomDate(inputEl) {
    if (inputEl && typeof inputEl._paDateSync === 'function') {
      inputEl._paDateSync();
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    initThemeToggle();
    initLiveCafeStatus();
    initMobileNav();
    initFooterNewsletter();
    initFancybox();
    initCustomSelects();
    initCustomDatePickers();
  });

  window.ParkAvenue = {
    fetchSiteData,
    formatPrice,
    showToast,
    initFancybox,
    observeDessertCards,
    flashAddedButton,
    syncCustomSelect,
    syncCustomDate
  };
})();
