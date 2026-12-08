/* ==========================================================================
   Cafe Park Avenue — Cross-Page Shopping Cart (<dialog> + localStorage)
   Supports standard menu items + custom cakes & coffee bar drinks
   ========================================================================== */

(function () {
  'use strict';

  const CART_STORAGE_KEY = 'parkAvenue_cart_v2';
  const PROMO_CODES = {
    PARK10: { discount: 0.1, label: 'Знижка 10% (PARK10)' },
    MONASTYRYSHCHE: { discount: 0.05, label: 'Знижка 5% для гостей міста' }
  };

  let state = {
    items: [],
    promo: null,
    fulfillment: 'pickup' // 'pickup' | 'delivery'
  };

  function loadCart() {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.items)) state.items = parsed.items;
      if (parsed.promo && PROMO_CODES[parsed.promo]) state.promo = parsed.promo;
      if (parsed.fulfillment === 'delivery' || parsed.fulfillment === 'pickup') {
        state.fulfillment = parsed.fulfillment;
      }
    } catch (_) {
      state = { items: [], promo: null, fulfillment: 'pickup' };
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function getTotalCount() {
    return state.items.reduce((sum, item) => sum + item.qty, 0);
  }

  function getTotals() {
    const subtotal = state.items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const discountRate = state.promo && PROMO_CODES[state.promo] ? PROMO_CODES[state.promo].discount : 0;
    const discountAmount = Math.round(subtotal * discountRate);
    const afterDiscount = Math.max(0, subtotal - discountAmount);
    const deliveryFee =
      state.fulfillment === 'delivery' && afterDiscount > 0 && afterDiscount < 600 ? 70 : 0;
    const total = afterDiscount + deliveryFee;

    return { subtotal, discountAmount, deliveryFee, total };
  }

  function addItem(item) {
    const key = String(item.key || item.id);
    const existing = state.items.find((entry) => entry.key === key);
    const addQty = Math.max(1, Math.min(20, Number(item.qty) || 1));

    if (existing) {
      existing.qty = Math.min(20, existing.qty + addQty);
    } else {
      state.items.push({
        key,
        id: item.id,
        title: String(item.title || 'Десерт'),
        subtitle: String(item.subtitle || ''),
        price: Math.max(1, Math.round(Number(item.price) || 0)),
        image: String(item.image || 'assets/images/logo-mark.svg?v=2'),
        qty: addQty
      });
    }
    saveCart();
    updateCartUI();
    window.dispatchEvent(new CustomEvent('parkavenue:cart-updated'));
    if (window.ParkAvenue?.showToast) {
      window.ParkAvenue.showToast(`Додано в кошик: ${item.title}`);
    }
  }

  function updateQty(key, delta) {
    const idx = state.items.findIndex((entry) => entry.key === key);
    if (idx === -1) return;
    const nextQty = state.items[idx].qty + delta;
    if (nextQty <= 0) {
      state.items.splice(idx, 1);
    } else {
      state.items[idx].qty = Math.min(20, nextQty);
    }
    saveCart();
    updateCartUI();
    window.dispatchEvent(new CustomEvent('parkavenue:cart-updated'));
  }

  function removeItem(key) {
    state.items = state.items.filter((entry) => entry.key !== key);
    saveCart();
    updateCartUI();
    window.dispatchEvent(new CustomEvent('parkavenue:cart-updated'));
  }

  function clearCart() {
    state.items = [];
    state.promo = null;
    saveCart();
    updateCartUI();
    window.dispatchEvent(new CustomEvent('parkavenue:cart-updated'));
  }

  function getItemQty(key) {
    const found = state.items.find((entry) => entry.key === String(key));
    return found ? found.qty : 0;
  }

  function updateBadges() {
    const count = getTotalCount();
    document.querySelectorAll('[data-cart-badge]').forEach((badge) => {
      badge.textContent = String(count);
      badge.classList.toggle('hidden', count === 0);
    });
  }

  function renderCartItems() {
    const listEl = document.getElementById('cartItemsList');
    const emptyEl = document.getElementById('cartEmptyState');
    const bodyWrapEl = document.getElementById('cartFilledWrap');
    const summaryEl = document.getElementById('cartSummaryBlock');
    if (!listEl || !emptyEl || !bodyWrapEl) return;

    listEl.textContent = '';

    if (state.items.length === 0) {
      emptyEl.classList.remove('hidden');
      bodyWrapEl.classList.add('hidden');
      if (summaryEl) summaryEl.classList.add('hidden');
      return;
    }

    emptyEl.classList.add('hidden');
    bodyWrapEl.classList.remove('hidden');
    if (summaryEl) summaryEl.classList.remove('hidden');

    const fmt = window.ParkAvenue?.formatPrice || ((n) => `${n} ₴`);

    function createCustomCakeHeartTile(label) {
      const box = document.createElement('div');
      box.className =
        'w-16 h-20 rounded-xl shrink-0 bg-[#7C2D36]/10 dark:bg-[#DDA36A]/15 border border-[#7C2D36]/25 dark:border-[#DDA36A]/30 flex items-center justify-center text-[#7C2D36] dark:text-[#DDA36A]';
      box.setAttribute('role', 'img');
      box.setAttribute('aria-label', label);

      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('fill', 'currentColor');
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('class', 'w-8 h-8 drop-shadow-sm');

      const path = document.createElementNS(ns, 'path');
      path.setAttribute(
        'd',
        'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z'
      );
      svg.appendChild(path);
      box.appendChild(svg);
      return box;
    }

    state.items.forEach((item) => {
      const row = document.createElement('li');
      row.className =
        'flex gap-3.5 p-3 rounded-2xl bg-[#FBF8F3] dark:bg-[#261D19] border border-[#E6DDD0] dark:border-[#332722]';

      const isCustomCake =
        item.icon === 'heart' || String(item.key || '').startsWith('custom-cake-');

      let mediaEl;
      if (isCustomCake) {
        mediaEl = createCustomCakeHeartTile(item.title);
      } else {
        const img = document.createElement('img');
        img.src = item.image;
        img.alt = item.title;
        img.width = 64;
        img.height = 80;
        img.className = 'w-16 h-20 rounded-xl object-cover shrink-0 bg-[#F4ECE1] dark:bg-[#1C1512]';
        mediaEl = img;
      }

      const info = document.createElement('div');
      info.className = 'flex-1 min-w-0';

      const topRow = document.createElement('div');
      topRow.className = 'flex items-start justify-between gap-2';

      const title = document.createElement('h4');
      title.className = 'font-semibold text-sm text-[#1E1410] dark:text-[#F7F1E8] leading-snug';
      title.textContent = item.title;

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className =
        'text-xs text-[#68564E] dark:text-[#BCAE9F] hover:text-red-600 px-1.5 py-0.5 rounded';
      delBtn.setAttribute('aria-label', `Видалити ${item.title}`);
      delBtn.textContent = '✕';
      delBtn.addEventListener('click', () => removeItem(item.key));

      topRow.appendChild(title);
      topRow.appendChild(delBtn);
      info.appendChild(topRow);

      if (item.subtitle) {
        const sub = document.createElement('p');
        sub.className = 'text-xs text-[#68564E] dark:text-[#BCAE9F] mt-0.5 line-clamp-2';
        sub.textContent = item.subtitle;
        info.appendChild(sub);
      }

      const bottomRow = document.createElement('div');
      bottomRow.className = 'flex items-center justify-between gap-2 mt-2.5';

      const qtyCtrl = document.createElement('div');
      qtyCtrl.className =
        'inline-flex items-center rounded-full border border-[#E6DDD0] dark:border-[#332722] bg-white dark:bg-[#1C1512]';

      const minusBtn = document.createElement('button');
      minusBtn.type = 'button';
      minusBtn.className = 'w-7 h-7 flex items-center justify-center text-sm font-bold hover:text-[#7C2D36]';
      minusBtn.setAttribute('aria-label', `Зменшити кількість ${item.title}`);
      minusBtn.textContent = '−';
      minusBtn.addEventListener('click', () => updateQty(item.key, -1));

      const qtySpan = document.createElement('span');
      qtySpan.className = 'px-2 text-xs font-bold tabular-nums';
      qtySpan.textContent = String(item.qty);

      const plusBtn = document.createElement('button');
      plusBtn.type = 'button';
      plusBtn.className = 'w-7 h-7 flex items-center justify-center text-sm font-bold hover:text-[#7C2D36]';
      plusBtn.setAttribute('aria-label', `Збільшити кількість ${item.title}`);
      plusBtn.textContent = '+';
      plusBtn.addEventListener('click', () => updateQty(item.key, 1));

      qtyCtrl.appendChild(minusBtn);
      qtyCtrl.appendChild(qtySpan);
      qtyCtrl.appendChild(plusBtn);

      const priceEl = document.createElement('span');
      priceEl.className = 'font-bold text-sm text-[#7C2D36] dark:text-[#DDA36A] tabular-nums';
      priceEl.textContent = fmt(item.price * item.qty);

      bottomRow.appendChild(qtyCtrl);
      bottomRow.appendChild(priceEl);
      info.appendChild(bottomRow);

      row.appendChild(mediaEl);
      row.appendChild(info);
      listEl.appendChild(row);
    });

    const totals = getTotals();
    const subtotalEl = document.getElementById('cartSubtotal');
    const discountRow = document.getElementById('cartDiscountRow');
    const discountEl = document.getElementById('cartDiscountValue');
    const deliveryEl = document.getElementById('cartDeliveryValue');
    const totalEl = document.getElementById('cartTotalValue');

    if (subtotalEl) subtotalEl.textContent = fmt(totals.subtotal);
    if (discountRow && discountEl) {
      discountRow.classList.toggle('hidden', totals.discountAmount === 0);
      discountEl.textContent = `−${fmt(totals.discountAmount)}`;
    }
    if (deliveryEl) {
      deliveryEl.textContent =
        state.fulfillment === 'pickup'
          ? '0 ₴ (Самовивіз)'
          : totals.deliveryFee === 0
          ? 'Безкоштовно (від 600 ₴)'
          : fmt(totals.deliveryFee);
    }
    if (totalEl) totalEl.textContent = fmt(totals.total);
  }

  function updateCartUI() {
    updateBadges();
    renderCartItems();
  }

  function openCart() {
    const dialog = document.getElementById('cartDialog');
    if (dialog && !dialog.open) {
      const receipt = document.getElementById('cartOrderReceipt');
      if (receipt) receipt.classList.add('hidden');
      updateCartUI();
      dialog.showModal();
    }
  }

  function initCartDialog() {
    const dialog = document.getElementById('cartDialog');
    if (!dialog) return;

    document.querySelectorAll('[data-open-cart]').forEach((btn) => {
      btn.addEventListener('click', openCart);
    });

    const closeBtn = document.getElementById('cartCloseBtn');
    if (closeBtn) closeBtn.addEventListener('click', () => dialog.close());

    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });

    const clearBtn = document.getElementById('cartClearBtn');
    if (clearBtn) clearBtn.addEventListener('click', clearCart);

    // Fulfillment toggle
    dialog.querySelectorAll('input[name="cart_fulfillment"]').forEach((radio) => {
      radio.checked = radio.value === state.fulfillment;
      radio.addEventListener('change', () => {
        if (radio.checked) {
          state.fulfillment = radio.value;
          saveCart();
          updateCartUI();
        }
      });
    });

    // Promo code handler
    const promoForm = document.getElementById('cartPromoForm');
    const promoInput = document.getElementById('cartPromoInput');
    const promoMsg = document.getElementById('cartPromoMsg');
    if (promoForm && promoInput && promoMsg) {
      if (state.promo && PROMO_CODES[state.promo]) {
        promoInput.value = state.promo;
        promoMsg.textContent = `Активовано: ${PROMO_CODES[state.promo].label}`;
        promoMsg.className = 'text-xs font-semibold text-emerald-700 dark:text-emerald-400 mt-1.5';
        promoMsg.classList.remove('hidden');
      }

      promoForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const code = (promoInput.value || '').trim().toUpperCase();
        if (!code) {
          promoMsg.textContent = 'Введіть промокод (наприклад: PARK10).';
          promoMsg.className = 'text-xs font-semibold text-red-600 dark:text-red-400 mt-1.5';
          promoMsg.classList.remove('hidden');
          return;
        }
        if (!PROMO_CODES[code]) {
          state.promo = null;
          saveCart();
          updateCartUI();
          promoMsg.textContent = 'Промокод не знайдено. Спробуйте PARK10.';
          promoMsg.className = 'text-xs font-semibold text-red-600 dark:text-red-400 mt-1.5';
          promoMsg.classList.remove('hidden');
          return;
        }
        state.promo = code;
        saveCart();
        updateCartUI();
        promoMsg.textContent = `Активовано: ${PROMO_CODES[code].label}`;
        promoMsg.className = 'text-xs font-semibold text-emerald-700 dark:text-emerald-400 mt-1.5';
        promoMsg.classList.remove('hidden');
      });
    }

    // Checkout form with RegEx validation (safe DOM updates only)
    const checkoutForm = document.getElementById('cartCheckoutForm');
    const nameInput = document.getElementById('cartCustName');
    const phoneInput = document.getElementById('cartCustPhone');
    const checkoutErr = document.getElementById('cartCheckoutError');
    const receiptBox = document.getElementById('cartOrderReceipt');
    const receiptText = document.getElementById('cartOrderReceiptText');

    const NAME_REGEX = /^[А-ЯІЇЄҐа-яіїєґA-Za-zʼ'`\-]{2,}(?:\s+[А-ЯІЇЄҐа-яіїєґA-Za-zʼ'`\-]{2,})*$/u;

    function normalizeUaPhone(raw) {
      const cleaned = String(raw || '').trim();
      if (!cleaned || /[^\d+\s()-]/.test(cleaned)) return null;
      const digits = cleaned.replace(/\D/g, '');
      if (/^380\d{9}$/.test(digits)) return `+${digits}`;
      if (/^0\d{9}$/.test(digits)) return `+38${digits}`;
      if (/^\d{9}$/.test(digits)) return `+380${digits}`;
      return null;
    }

    if (checkoutForm && nameInput && phoneInput && checkoutErr) {
      checkoutForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (state.items.length === 0) return;

        const name = (nameInput.value || '').trim();
        const normalizedPhone = normalizeUaPhone(phoneInput.value);

        if (!NAME_REGEX.test(name)) {
          checkoutErr.textContent = "Вкажіть коректне ім'я (від 2 літер).";
          checkoutErr.classList.remove('hidden');
          nameInput.setAttribute('aria-invalid', 'true');
          nameInput.focus();
          return;
        }
        nameInput.setAttribute('aria-invalid', 'false');

        if (!normalizedPhone) {
          checkoutErr.textContent =
            'Введіть коректний номер (наприклад: 0681234567 або +380681234567).';
          checkoutErr.classList.remove('hidden');
          phoneInput.setAttribute('aria-invalid', 'true');
          phoneInput.focus();
          return;
        }
        phoneInput.setAttribute('aria-invalid', 'false');
        checkoutErr.classList.add('hidden');

        const totals = getTotals();
        const orderCode = `#PA-${Math.floor(1000 + Math.random() * 9000)}`;
        const fmt = window.ParkAvenue?.formatPrice || ((n) => `${n} ₴`);

        if (receiptBox && receiptText) {
          receiptText.textContent = `Замовлення ${orderCode} на суму ${fmt(totals.total)} для ${name} (${normalizedPhone}) прийнято! Очікуйте дзвінок менеджера протягом 10 хвилин.`;
          receiptBox.classList.remove('hidden');
        }

        clearCart();
        checkoutForm.reset();
        if (window.ParkAvenue?.showToast) {
          window.ParkAvenue.showToast(`Замовлення ${orderCode} успішно оформлено!`);
        }
      });
    }
  }

  loadCart();
  document.addEventListener('DOMContentLoaded', () => {
    initCartDialog();
    updateCartUI();
  });

  window.ParkAvenueCart = {
    addItem,
    updateQty,
    removeItem,
    clearCart,
    getItemQty,
    getTotalCount,
    openCart
  };
})();
