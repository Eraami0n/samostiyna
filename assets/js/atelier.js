/* ==========================================================================
   Cafe Park Avenue — Atelier Interactive Widgets (atelier.html)
   1. Custom Cake Configurator with Live SVG Cross-Section & Edge Case Validation
   2. Specialty Coffee & Matcha Lab Configurator with Live Cup Visualizer
   3. AI Dessert Sommelier 3-Step Quiz
   ========================================================================== */

(function () {
  'use strict';

  let siteData = null;

  function initTabs() {
    const tabBtns = Array.from(document.querySelectorAll('[data-atelier-tab]'));
    const panels = Array.from(document.querySelectorAll('[data-atelier-panel]'));
    if (!tabBtns.length) return;

    function activateTab(tabId) {
      tabBtns.forEach((btn) => {
        const active = btn.dataset.atelierTab === tabId;
        btn.setAttribute('aria-selected', String(active));
        btn.classList.toggle('bg-[#7C2D36]', active);
        btn.classList.toggle('dark:bg-[#DDA36A]', active);
        btn.classList.toggle('text-white', active);
        btn.classList.toggle('dark:text-[#120D0B]', active);
        btn.classList.toggle('shadow-md', active);
        btn.classList.toggle('bg-white', !active);
        btn.classList.toggle('dark:bg-[#1C1512]', !active);
        btn.classList.toggle('text-[#1E1410]', !active);
        btn.classList.toggle('dark:text-[#F7F1E8]', !active);
      });

      panels.forEach((panel) => {
        panel.classList.toggle('hidden', panel.dataset.atelierPanel !== tabId);
      });
    }

    tabBtns.forEach((btn, index) => {
      btn.addEventListener('click', () => activateTab(btn.dataset.atelierTab));
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') {
          const next = tabBtns[(index + 1) % tabBtns.length];
          next.focus();
          activateTab(next.dataset.atelierTab);
        } else if (e.key === 'ArrowLeft') {
          const prev = tabBtns[(index - 1 + tabBtns.length) % tabBtns.length];
          prev.focus();
          activateTab(prev.dataset.atelierTab);
        }
      });
    });

    const hash = window.location.hash.replace('#', '');
    if (hash === 'coffee-lab' || hash === 'sommelier') {
      activateTab(hash);
    } else {
      activateTab('cake-builder');
    }
  }

  /* ------------------------------------------------------------------------
     1. CUSTOM CAKE BUILDER
     ------------------------------------------------------------------------ */
  function initCakeBuilder(cfg, cafeInfo) {
    const baseSelect = document.getElementById('cakeBaseGroup');
    const creamSelect = document.getElementById('cakeCreamGroup');
    const coatingSelect = document.getElementById('cakeCoatingGroup');
    const weightSelect = document.getElementById('cakeWeightGroup');
    const decorGroup = document.getElementById('cakeDecorGroup');
    const guestsInput = document.getElementById('cakeGuestsInput');
    const guestsHint = document.getElementById('cakeGuestsHint');
    const guestsError = document.getElementById('cakeGuestsError');
    const qtyInput = document.getElementById('cakeQtyInput');
    const qtyError = document.getElementById('cakeQtyError');
    const inscriptionInput = document.getElementById('cakeInscription');
    const inscriptionError = document.getElementById('cakeInscriptionError');
    const dateInput = document.getElementById('cakeDeliveryDate');
    const dateError = document.getElementById('cakeDateError');
    const addBtn = document.getElementById('addCustomCakeBtn');

    if (!baseSelect || !creamSelect || !coatingSelect || !weightSelect) return;

    const todayStr = new Date().toISOString().split('T')[0];
    if (dateInput) {
      dateInput.min = todayStr;
      const defaultDate = new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0];
      dateInput.value = defaultDate;
    }

    const cakeState = {
      baseId: cfg.bases[0].id,
      creamId: cfg.creams[0].id,
      coatingId: cfg.coatings[0].id,
      weightKg: cfg.weights[0].kg,
      decors: new Set(['berries'])
    };

    function renderRadioCards(container, items, groupName, currentVal, getMeta) {
      container.textContent = '';
      items.forEach((item) => {
        const val = item.id ?? item.kg;
        const active = val === currentVal;
        const label = document.createElement('label');
        label.className = `cursor-pointer rounded-2xl p-3.5 border transition-all flex items-start gap-3 ${
          active
            ? 'border-[#7C2D36] dark:border-[#DDA36A] bg-[#7C2D36]/5 dark:bg-[#DDA36A]/10 ring-1 ring-[#7C2D36] dark:ring-[#DDA36A]'
            : 'border-[#E6DDD0] dark:border-[#332722] bg-white dark:bg-[#1C1512] hover:border-[#9A6232]'
        }`;

        const input = document.createElement('input');
        input.type = 'radio';
        input.name = groupName;
        input.value = String(val);
        input.checked = active;
        input.className = 'mt-1 accent-[#7C2D36] dark:accent-[#DDA36A]';

        const info = document.createElement('div');
        info.className = 'flex-1 min-w-0';
        const title = document.createElement('span');
        title.className = 'block font-bold text-sm text-[#1E1410] dark:text-[#F7F1E8]';
        title.textContent = item.title || item.label;

        const desc = document.createElement('span');
        desc.className = 'block text-xs text-[#68564E] dark:text-[#BCAE9F] mt-0.5';
        desc.textContent = getMeta(item);

        info.appendChild(title);
        info.appendChild(desc);
        label.appendChild(input);
        label.appendChild(info);
        container.appendChild(label);
      });
    }

    function renderDecorCheckboxes() {
      decorGroup.textContent = '';
      cfg.decors.forEach((dec) => {
        const active = cakeState.decors.has(dec.id);
        const label = document.createElement('label');
        label.className = `cursor-pointer rounded-2xl p-3.5 border transition-all flex items-center justify-between gap-3 ${
          active
            ? 'border-[#7C2D36] dark:border-[#DDA36A] bg-[#7C2D36]/5 dark:bg-[#DDA36A]/10'
            : 'border-[#E6DDD0] dark:border-[#332722] bg-white dark:bg-[#1C1512]'
        }`;

        const left = document.createElement('span');
        left.className = 'flex items-center gap-2.5';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.value = dec.id;
        cb.checked = active;
        cb.className = 'accent-[#7C2D36] dark:accent-[#DDA36A]';
        cb.addEventListener('change', () => {
          if (cb.checked) cakeState.decors.add(dec.id);
          else cakeState.decors.delete(dec.id);
          renderDecorCheckboxes();
          updateCakePreview();
        });

        const title = document.createElement('span');
        title.className = 'text-sm font-semibold text-[#1E1410] dark:text-[#F7F1E8]';
        title.textContent = dec.title;
        left.appendChild(cb);
        left.appendChild(title);

        const price = document.createElement('span');
        price.className = 'text-xs font-bold text-[#7C2D36] dark:text-[#DDA36A] shrink-0';
        price.textContent = `+${dec.price} ₴`;

        label.appendChild(left);
        label.appendChild(price);
        decorGroup.appendChild(label);
      });
    }

    function renderAllCakeControls() {
      renderRadioCards(baseSelect, cfg.bases, 'atelier_base', cakeState.baseId, (i) =>
        i.extraPerKg > 0 ? `${i.desc} (+${i.extraPerKg} ₴/кг)` : i.desc
      );
      renderRadioCards(creamSelect, cfg.creams, 'atelier_cream', cakeState.creamId, (i) =>
        i.extraPerKg > 0 ? `${i.desc} (+${i.extraPerKg} ₴/кг)` : i.desc
      );
      renderRadioCards(coatingSelect, cfg.coatings, 'atelier_coating', cakeState.coatingId, (i) =>
        i.extra > 0 ? `${i.desc} (+${i.extra} ₴)` : i.desc
      );
      renderRadioCards(weightSelect, cfg.weights, 'atelier_weight', cakeState.weightKg, (i) => i.guests);
      renderDecorCheckboxes();
    }

    function validateCakeInputs() {
      let valid = true;

      // Edge Case 1: Guests count
      const guestsVal = Number(guestsInput.value);
      if (
        !guestsInput.value ||
        !Number.isInteger(guestsVal) ||
        guestsVal < cfg.minGuests ||
        guestsVal > cfg.maxGuests
      ) {
        guestsError.textContent = `Вкажіть ціле число гостей від ${cfg.minGuests} до ${cfg.maxGuests}.`;
        guestsError.classList.remove('hidden');
        guestsInput.setAttribute('aria-invalid', 'true');
        valid = false;
      } else {
        guestsError.classList.add('hidden');
        guestsInput.setAttribute('aria-invalid', 'false');
        const recommendedKg = ((guestsVal * cfg.gramsPerGuest) / 1000).toFixed(1);
        if (guestsHint) {
          guestsHint.textContent = `Рекомендована вага для ${guestsVal} гостей: ~${recommendedKg} кг (по ${cfg.gramsPerGuest} г на особу).`;
        }
      }

      // Edge Case 2: Quantity of cakes (1..10)
      const qtyVal = Number(qtyInput.value);
      if (!qtyInput.value || !Number.isInteger(qtyVal) || qtyVal < 1 || qtyVal > 10) {
        qtyError.textContent = 'Кількість тортів має бути цілим числом від 1 до 10.';
        qtyError.classList.remove('hidden');
        qtyInput.setAttribute('aria-invalid', 'true');
        valid = false;
      } else {
        qtyError.classList.add('hidden');
        qtyInput.setAttribute('aria-invalid', 'false');
      }

      // Edge Case 3: Inscription XSS/HTML tag guard & length
      const rawText = (inscriptionInput.value || '').trim();
      if (/[<>]/.test(rawText)) {
        inscriptionError.textContent = 'Символи < та > заборонені у вітальному написі.';
        inscriptionError.classList.remove('hidden');
        inscriptionInput.setAttribute('aria-invalid', 'true');
        valid = false;
      } else if (rawText.length > 50) {
        inscriptionError.textContent = 'Максимум 50 символів для шоколадної таблички.';
        inscriptionError.classList.remove('hidden');
        inscriptionInput.setAttribute('aria-invalid', 'true');
        valid = false;
      } else {
        inscriptionError.classList.add('hidden');
        inscriptionInput.setAttribute('aria-invalid', 'false');
      }

      // Edge Case 4: Delivery date cannot be in the past
      if (dateInput && dateInput.value && dateInput.value < todayStr) {
        dateError.textContent = 'Дата видачі не може бути в минулому.';
        dateError.classList.remove('hidden');
        dateInput.setAttribute('aria-invalid', 'true');
        valid = false;
      } else if (dateError) {
        dateError.classList.add('hidden');
        if (dateInput) dateInput.setAttribute('aria-invalid', 'false');
      }

      return valid;
    }

    function updateCakePreview() {
      const base = cfg.bases.find((b) => b.id === cakeState.baseId) || cfg.bases[0];
      const cream = cfg.creams.find((c) => c.id === cakeState.creamId) || cfg.creams[0];
      const coating = cfg.coatings.find((c) => c.id === cakeState.coatingId) || cfg.coatings[0];
      const qtyVal = Math.max(1, Math.min(10, Math.round(Number(qtyInput.value) || 1)));

      const kgRate = cfg.pricePerKg + base.extraPerKg + cream.extraPerKg;
      const decorSum = [...cakeState.decors].reduce((s, id) => {
        const d = cfg.decors.find((x) => x.id === id);
        return s + (d ? d.price : 0);
      }, 0);

      const unitPrice = Math.round(kgRate * cakeState.weightKg + coating.extra + decorSum);
      const totalPrice = unitPrice * qtyVal;
      const fmt = window.ParkAvenue.formatPrice;

      // Update live 2D SVG cross-section layer colors & decors
      document.querySelectorAll('[data-svg-sponge]').forEach((el) => el.setAttribute('fill', base.color));
      document.querySelectorAll('[data-svg-cream]').forEach((el) => el.setAttribute('fill', cream.color));
      const coatEl = document.getElementById('svgCakeCoating');
      if (coatEl) coatEl.setAttribute('stroke', coating.color);

      const berryGrp = document.getElementById('svgCakeBerries');
      if (berryGrp) berryGrp.classList.toggle('hidden', !cakeState.decors.has('berries'));
      const macaronGrp = document.getElementById('svgCakeMacarons');
      if (macaronGrp) macaronGrp.classList.toggle('hidden', !cakeState.decors.has('macarons'));
      const goldGrp = document.getElementById('svgCakeGold');
      if (goldGrp) goldGrp.classList.toggle('hidden', !cakeState.decors.has('gold'));
      const candleGrp = document.getElementById('svgCakeCandles');
      if (candleGrp) candleGrp.classList.toggle('hidden', !cakeState.decors.has('candles'));

      document.getElementById('cakePreviewSummary').textContent =
        `${base.title} • ${cream.title} • ${coating.title} • ${cakeState.weightKg} кг`;
      document.getElementById('cakePreviewInscription').textContent =
        (inscriptionInput.value || '').trim() || 'Без напису';
      document.getElementById('cakePreviewUnitPrice').textContent = `${fmt(unitPrice)} / шт.`;
      document.getElementById('cakePreviewTotalPrice').textContent = fmt(totalPrice);
      document.getElementById('cakePreviewPortions').textContent =
        `≈ ${Math.round((cakeState.weightKg * 1000) / cfg.gramsPerGuest)} порцій по ${cfg.gramsPerGuest} г`;

      return { base, cream, coating, unitPrice, qtyVal };
    }

    baseSelect.addEventListener('change', (e) => {
      cakeState.baseId = e.target.value;
      renderAllCakeControls();
      updateCakePreview();
    });
    creamSelect.addEventListener('change', (e) => {
      cakeState.creamId = e.target.value;
      renderAllCakeControls();
      updateCakePreview();
    });
    coatingSelect.addEventListener('change', (e) => {
      cakeState.coatingId = e.target.value;
      renderAllCakeControls();
      updateCakePreview();
    });
    weightSelect.addEventListener('change', (e) => {
      cakeState.weightKg = Number(e.target.value);
      renderAllCakeControls();
      updateCakePreview();
    });

    guestsInput.addEventListener('input', () => {
      validateCakeInputs();
      const g = Number(guestsInput.value);
      if (Number.isInteger(g) && g >= cfg.minGuests && g <= cfg.maxGuests) {
        const targetKg = (g * cfg.gramsPerGuest) / 1000;
        const best = cfg.weights.find((w) => w.kg >= targetKg) || cfg.weights[cfg.weights.length - 1];
        cakeState.weightKg = best.kg;
        renderAllCakeControls();
        updateCakePreview();
      }
    });

    [qtyInput, inscriptionInput, dateInput].forEach((el) => {
      if (!el) return;
      el.addEventListener('input', () => {
        validateCakeInputs();
        updateCakePreview();
      });
    });

    addBtn.addEventListener('click', () => {
      if (!validateCakeInputs()) {
        window.ParkAvenue.showToast('Перевірте коректність параметрів торта.', 'error');
        return;
      }
      const { base, cream, coating, unitPrice, qtyVal } = updateCakePreview();
      const text = (inscriptionInput.value || '').trim();
      const subtitle = `${base.title}, ${cream.title}, ${coating.title}, ${cakeState.weightKg} кг${
        text ? `, напис: «${text}»` : ''
      }`;

      window.ParkAvenueCart?.addItem({
        key: `custom-cake-${base.id}-${cream.id}-${coating.id}-${cakeState.weightKg}-${text}`,
        id: Date.now(),
        title: `Авторський торт (${cakeState.weightKg} кг)`,
        subtitle,
        price: unitPrice,
        qty: qtyVal,
        image: 'assets/images/menu/saint-honore-cake.webp'
      });
    });

    renderAllCakeControls();
    validateCakeInputs();
    updateCakePreview();
  }

  /* ------------------------------------------------------------------------
     2. SPECIALTY COFFEE & MATCHA LAB
     ------------------------------------------------------------------------ */
  function initCoffeeBuilder(cfg) {
    const drinkGroup = document.getElementById('coffeeDrinkGroup');
    const sizeGroup = document.getElementById('coffeeSizeGroup');
    const milkGroup = document.getElementById('coffeeMilkGroup');
    const syrupGroup = document.getElementById('coffeeSyrupGroup');
    const tempBtns = document.querySelectorAll('[data-coffee-temp]');
    const addBtn = document.getElementById('addCustomCoffeeBtn');
    if (!drinkGroup || !sizeGroup || !milkGroup || !syrupGroup) return;

    const creamList = cfg.creams?.length
      ? cfg.creams
      : [{ id: 'cream-10', title: 'Вершки класичні 10%', priceAdd: 0, kcalAdd: 0 }];
    const espressoSizes = cfg.espressoSizes?.length
      ? cfg.espressoSizes
      : [
          { id: '30', label: '30 мл (Одинарний)', priceAdd: 0, kcalMult: 1, caffeineAdd: 0, coffeeRatio: 48 },
          { id: '60', label: '60 мл (Допіо)', priceAdd: 20, kcalMult: 2, caffeineAdd: 75, coffeeRatio: 68 }
        ];

    const defaultDrink = cfg.drinks.find((d) => d.id === 'cappuccino') || cfg.drinks[0];
    const coffeeState = {
      drinkId: defaultDrink.id,
      sizeId: cfg.sizes[1].id,
      espressoSizeId: espressoSizes[0].id,
      milkId: cfg.milks[0].id,
      creamId: creamList[0].id,
      syrups: new Set(),
      temp: 'hot'
    };

    function getActiveDrink() {
      return cfg.drinks.find((d) => d.id === coffeeState.drinkId) || cfg.drinks[0];
    }

    function isCreamDrink(drink) {
      return drink.baseType === 'cream';
    }

    function isBlackDrink(drink) {
      return drink.baseType === 'none';
    }

    function isEspressoDrink(drink) {
      return drink.sizeType === 'espresso';
    }

    function renderRadioList(container, items, name, currentVal, labelFn) {
      container.textContent = '';
      items.forEach((item) => {
        const active = item.id === currentVal;
        const label = document.createElement('label');
        label.className = `cursor-pointer rounded-2xl px-4 py-3 border transition-all flex items-center justify-between gap-2 ${
          active
            ? 'border-[#7C2D36] dark:border-[#DDA36A] bg-[#7C2D36]/5 dark:bg-[#DDA36A]/10 ring-1 ring-[#7C2D36] dark:ring-[#DDA36A]'
            : 'border-[#E6DDD0] dark:border-[#332722] bg-white dark:bg-[#1C1512]'
        }`;

        const left = document.createElement('span');
        left.className = 'flex items-center gap-2.5';
        const radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = name;
        radio.value = item.id;
        radio.checked = active;
        radio.className = 'accent-[#7C2D36] dark:accent-[#DDA36A]';

        const title = document.createElement('span');
        title.className = 'text-sm font-bold text-[#1E1410] dark:text-[#F7F1E8]';
        title.textContent = item.title || item.label;

        left.appendChild(radio);
        left.appendChild(title);

        const right = document.createElement('span');
        right.className = 'text-xs font-bold text-[#68564E] dark:text-[#BCAE9F]';
        right.textContent = labelFn(item);

        label.appendChild(left);
        label.appendChild(right);
        container.appendChild(label);
      });
    }

    function renderSyrups() {
      syrupGroup.textContent = '';
      cfg.syrups.forEach((s) => {
        const active = coffeeState.syrups.has(s.id);
        const label = document.createElement('label');
        label.className = `cursor-pointer rounded-2xl px-3.5 py-2.5 border transition-all flex items-center justify-between gap-2 ${
          active
            ? 'border-[#7C2D36] dark:border-[#DDA36A] bg-[#7C2D36]/5 dark:bg-[#DDA36A]/10'
            : 'border-[#E6DDD0] dark:border-[#332722] bg-white dark:bg-[#1C1512]'
        }`;

        const left = document.createElement('span');
        left.className = 'flex items-center gap-2';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = active;
        cb.className = 'accent-[#7C2D36] dark:accent-[#DDA36A]';
        cb.addEventListener('change', () => {
          if (cb.checked) coffeeState.syrups.add(s.id);
          else coffeeState.syrups.delete(s.id);
          renderSyrups();
          updateCoffeePreview();
        });
        const t = document.createElement('span');
        t.className = 'text-xs sm:text-sm font-semibold text-[#1E1410] dark:text-[#F7F1E8]';
        t.textContent = s.title;
        left.appendChild(cb);
        left.appendChild(t);

        const p = document.createElement('span');
        p.className = 'text-xs font-bold text-[#7C2D36] dark:text-[#DDA36A]';
        p.textContent = `+${s.priceAdd} ₴`;

        label.appendChild(left);
        label.appendChild(p);
        syrupGroup.appendChild(label);
      });
    }

    function renderLayersLegend(drink, foamColor, middleColor, coffeeColor, coffeeVisualRatio) {
      const legend = document.getElementById('cupLayersLegend');
      if (!legend) return;
      legend.textContent = '';

      const isPureEspresso = isEspressoDrink(drink);
      const middleLabel =
        drink.id === 'americano' && coffeeState.temp === 'iced'
          ? 'Холодна вода + лід'
          : drink.middleLabel || (isCreamDrink(drink) ? 'Вершки' : 'Молоко');

      const items = isPureEspresso
        ? [{ label: drink.coffeeLabel || 'Еспресо', ratio: 100, color: coffeeColor }]
        : [
            { label: drink.coffeeLabel || 'Еспресо', ratio: coffeeVisualRatio, color: coffeeColor },
            { label: middleLabel, ratio: drink.milkRatio, color: middleColor },
            { label: drink.foamLabel || 'Піна', ratio: drink.foamRatio, color: foamColor }
          ];

      items.forEach((entry) => {
        if (!entry.ratio) return;
        const pill = document.createElement('span');
        pill.className =
          'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-[#1C1512] border border-[#E6DDD0] dark:border-[#332722] text-[#1E1410] dark:text-[#F7F1E8]';

        const dot = document.createElement('span');
        dot.className = 'w-2.5 h-2.5 rounded-full border border-black/15 shrink-0';
        dot.style.backgroundColor = entry.color;

        const txt = document.createElement('span');
        txt.textContent = `${entry.label} ${entry.ratio}%`;

        pill.appendChild(dot);
        pill.appendChild(txt);
        legend.appendChild(pill);
      });
    }

    function updateCoffeePreview() {
      const drink = getActiveDrink();
      const usesCream = isCreamDrink(drink);
      const isBlack = isBlackDrink(drink);
      const isEsp = isEspressoDrink(drink);
      const size = isEsp
        ? espressoSizes.find((s) => s.id === coffeeState.espressoSizeId) || espressoSizes[0]
        : cfg.sizes.find((s) => s.id === coffeeState.sizeId) || cfg.sizes[1];
      const baseDairy = isBlack
        ? null
        : usesCream
          ? creamList.find((c) => c.id === coffeeState.creamId) || creamList[0]
          : cfg.milks.find((m) => m.id === coffeeState.milkId) || cfg.milks[0];

      let syrupPrice = 0;
      let syrupKcal = 0;
      let syrupCaff = 0;
      const syrupTitles = [];

      coffeeState.syrups.forEach((id) => {
        const s = cfg.syrups.find((x) => x.id === id);
        if (s) {
          syrupPrice += s.priceAdd;
          syrupKcal += s.kcalAdd;
          syrupCaff += s.caffeineAdd || 0;
          syrupTitles.push(s.title);
        }
      });

      const dairyPrice = baseDairy ? baseDairy.priceAdd : 0;
      const dairyKcal = baseDairy ? baseDairy.kcalAdd : 0;
      const price = drink.basePrice + size.priceAdd + dairyPrice + syrupPrice;
      const kcal = Math.max(5, Math.round(drink.baseKcal * size.kcalMult + dairyKcal + syrupKcal));
      const caffeine = drink.caffeineMg + (size.caffeineAdd || 0) + syrupCaff;

      // Update cup visual layers & exact chart proportions
      const foamLayer = document.getElementById('cupFoamLayer');
      const milkLayer = document.getElementById('cupMilkLayer');
      const espressoLayer = document.getElementById('cupEspressoLayer');
      const iceBadge = document.getElementById('cupIceBadge');

      const coffeeColor = drink.color || '#3D2218';
      const middleColor = drink.middleColor || (usesCream ? '#F3E1BE' : '#E8D4BE');
      const foamColor = usesCream ? '#FFF6E5' : '#FAF6F0';
      const coffeeVisualRatio = isEsp && size.coffeeRatio ? size.coffeeRatio : drink.coffeeRatio;

      if (foamLayer && milkLayer && espressoLayer) {
        foamLayer.style.height = `${drink.foamRatio}%`;
        foamLayer.style.backgroundColor = foamColor;
        foamLayer.classList.toggle('border-b', drink.foamRatio > 0);
        milkLayer.style.height = `${drink.milkRatio}%`;
        milkLayer.style.backgroundColor = middleColor;
        milkLayer.classList.toggle('border-b', drink.milkRatio > 0);
        espressoLayer.style.height = `${coffeeVisualRatio}%`;
        espressoLayer.style.backgroundColor = coffeeColor;
      }
      renderLayersLegend(drink, foamColor, middleColor, coffeeColor, coffeeVisualRatio);

      if (iceBadge) {
        iceBadge.classList.toggle('hidden', coffeeState.temp !== 'iced');
      }

      const baseLine = isBlack
        ? drink.id === 'americano'
          ? coffeeState.temp === 'iced'
            ? 'Чорна кава з холодною водою та льодом'
            : 'Чорна кава на гарячій воді'
          : 'Чистий еспресо (100% Арабіка)'
        : `${usesCream ? 'Основа' : 'Молоко'}: ${baseDairy.title}`;

      document.getElementById('coffeePreviewTitle').textContent =
        `${coffeeState.temp === 'iced' ? 'Айс ' : ''}${drink.title} • ${size.label}`;
      document.getElementById('coffeePreviewDetails').textContent =
        `${baseLine}${syrupTitles.length ? ` • Додатки: ${syrupTitles.join(', ')}` : ''}`;
      document.getElementById('coffeePreviewPrice').textContent = window.ParkAvenue.formatPrice(price);
      document.getElementById('coffeePreviewKcal').textContent = `${kcal} ккал`;
      document.getElementById('coffeePreviewCaffeine').textContent = `${caffeine} мг кофеїну`;

      return { drink, size, baseDairy, isBlack, syrupTitles, price };
    }

    function renderAllCoffeeControls() {
      const drink = getActiveDrink();
      const usesCream = isCreamDrink(drink);
      const isBlack = isBlackDrink(drink);
      const isEsp = isEspressoDrink(drink);
      const baseHeading = document.getElementById('coffeeBaseHeading');
      const baseNote = document.getElementById('coffeeBaseNote');

      if (baseHeading) {
        if (isBlack) {
          baseHeading.textContent = '3. Основа напою';
        } else if (usesCream) {
          baseHeading.textContent = '3. Вершки для Рафу (класичні / альтернативні)';
        } else {
          baseHeading.textContent = '3. Молоко (класичне / альтернативне)';
        }
      }
      if (baseNote) {
        if (usesCream) {
          baseNote.textContent =
            'Раф традиційно готується на вершках, збитих парою разом з еспресо — не на молоці.';
          baseNote.classList.remove('hidden');
        } else if (isBlack) {
          baseNote.textContent =
            drink.id === 'americano'
              ? 'Американо готується з еспресо та води без молока й вершків.'
              : 'Класичний еспресо готується без молока та вершків.';
          baseNote.classList.remove('hidden');
        } else {
          baseNote.classList.add('hidden');
        }
      }

      milkGroup.classList.toggle('hidden', isBlack);

      renderRadioList(drinkGroup, cfg.drinks, 'coffee_drink', coffeeState.drinkId, (d) => `${d.basePrice} ₴`);
      renderRadioList(
        sizeGroup,
        isEsp ? espressoSizes : cfg.sizes,
        'coffee_size',
        isEsp ? coffeeState.espressoSizeId : coffeeState.sizeId,
        (s) => (s.priceAdd > 0 ? `+${s.priceAdd} ₴` : 'База')
      );
      if (!isBlack) {
        renderRadioList(
          milkGroup,
          usesCream ? creamList : cfg.milks,
          'coffee_milk',
          usesCream ? coffeeState.creamId : coffeeState.milkId,
          (m) => (m.priceAdd > 0 ? `+${m.priceAdd} ₴` : '0 ₴')
        );
      }
      renderSyrups();
    }

    drinkGroup.addEventListener('change', (e) => {
      coffeeState.drinkId = e.target.value;
      renderAllCoffeeControls();
      updateCoffeePreview();
    });
    sizeGroup.addEventListener('change', (e) => {
      if (isEspressoDrink(getActiveDrink())) {
        coffeeState.espressoSizeId = e.target.value;
      } else {
        coffeeState.sizeId = e.target.value;
      }
      renderAllCoffeeControls();
      updateCoffeePreview();
    });
    milkGroup.addEventListener('change', (e) => {
      if (isCreamDrink(getActiveDrink())) {
        coffeeState.creamId = e.target.value;
      } else {
        coffeeState.milkId = e.target.value;
      }
      renderAllCoffeeControls();
      updateCoffeePreview();
    });

    tempBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        coffeeState.temp = btn.dataset.coffeeTemp;
        tempBtns.forEach((b) => {
          const active = b.dataset.coffeeTemp === coffeeState.temp;
          b.setAttribute('aria-pressed', String(active));
          b.classList.toggle('bg-[#7C2D36]', active);
          b.classList.toggle('dark:bg-[#DDA36A]', active);
          b.classList.toggle('text-white', active);
          b.classList.toggle('dark:text-[#120D0B]', active);
        });
        updateCoffeePreview();
      });
    });

    addBtn.addEventListener('click', () => {
      const { drink, size, baseDairy, isBlack, syrupTitles, price } = updateCoffeePreview();
      const title = `${coffeeState.temp === 'iced' ? 'Айс ' : ''}${drink.title} • ${size.label}`;
      const basePart = isBlack
        ? drink.id === 'americano'
          ? 'Чорна кава на воді'
          : 'Чистий еспресо'
        : baseDairy.title;
      const subtitle = `${basePart}${syrupTitles.length ? ` • ${syrupTitles.join(', ')}` : ''}`;
      window.ParkAvenueCart?.addItem({
        key: `coffee-${drink.id}-${size.id}-${baseDairy ? baseDairy.id : 'black'}-${coffeeState.temp}-${syrupTitles.join('-')}`,
        id: Date.now(),
        title,
        subtitle,
        price,
        image: 'assets/images/coffee-atelier.webp'
      });
    });

    renderAllCoffeeControls();
    updateCoffeePreview();
  }

  /* ------------------------------------------------------------------------
     3. AI DESSERT SOMMELIER QUIZ
     ------------------------------------------------------------------------ */
  function initSommelierQuiz(quizSteps, menuItems) {
    const container = document.getElementById('sommelierQuizBox');
    const resultBox = document.getElementById('sommelierResults');
    if (!container || !resultBox || !quizSteps?.length) return;

    const answers = {};

    function renderQuiz() {
      container.textContent = '';
      quizSteps.forEach((step, idx) => {
        const block = document.createElement('div');
        block.className = 'space-y-3';

        const qTitle = document.createElement('h3');
        qTitle.className = 'font-serif text-xl font-bold text-[#1E1410] dark:text-[#F7F1E8]';
        qTitle.textContent = `${idx + 1}. ${step.question}`;
        block.appendChild(qTitle);

        const optsGrid = document.createElement('div');
        optsGrid.className = 'grid grid-cols-1 sm:grid-cols-3 gap-3';

        step.options.forEach((opt) => {
          const active = answers[step.id]?.id === opt.id;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.setAttribute('aria-pressed', String(active));
          btn.className = `p-4 rounded-2xl border text-left text-sm font-semibold transition-all ${
            active
              ? 'border-[#7C2D36] dark:border-[#DDA36A] bg-[#7C2D36] dark:bg-[#DDA36A] text-white dark:text-[#120D0B] shadow-md'
              : 'border-[#E6DDD0] dark:border-[#332722] bg-white dark:bg-[#1C1512] text-[#1E1410] dark:text-[#F7F1E8] hover:border-[#7C2D36]'
          }`;
          btn.textContent = opt.label;
          btn.addEventListener('click', () => {
            answers[step.id] = opt;
            renderQuiz();
            if (Object.keys(answers).length === quizSteps.length) {
              renderRecommendations();
            }
          });
          optsGrid.appendChild(btn);
        });

        block.appendChild(optsGrid);
        container.appendChild(block);
      });
    }

    function renderRecommendations() {
      const selectedOpts = Object.values(answers);
      const preferredTags = selectedOpts.flatMap((o) => o.tags || []);
      const preferredCats = selectedOpts.flatMap((o) => o.categories || []);

      const scored = menuItems
        .map((item) => {
          let score = item.featured ? 1 : 0;
          item.tags.forEach((t) => {
            if (preferredTags.includes(t)) score += 3;
          });
          if (preferredCats.includes(item.category)) score += 2;
          return { item, score };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 3);

      resultBox.textContent = '';
      resultBox.classList.remove('hidden');

      const heading = document.createElement('h3');
      heading.className =
        'font-serif text-2xl font-bold text-[#7C2D36] dark:text-[#DDA36A] mb-4';
      heading.textContent = 'Персональна добірка від ШІ-Сомельє:';
      resultBox.appendChild(heading);

      const grid = document.createElement('div');
      grid.className = 'grid grid-cols-1 md:grid-cols-3 gap-5';

      scored.forEach(({ item }, rank) => {
        const card = document.createElement('div');
        card.className =
          'bg-white dark:bg-[#1C1512] rounded-3xl overflow-hidden border border-[#E6DDD0] dark:border-[#332722] p-4 flex flex-col gap-3 shadow-sm';

        const img = document.createElement('img');
        img.src = item.image;
        img.alt = item.title;
        img.width = 400;
        img.height = 500;
        img.className = 'w-full aspect-[4/5] object-cover rounded-2xl';

        const match = document.createElement('span');
        match.className =
          'text-xs font-extrabold uppercase tracking-wider text-[#9A6232] dark:text-[#DDA36A]';
        match.textContent = `Рекомендація #${rank + 1} • Збіг ${Math.min(99, 86 + (3 - rank) * 4)}%`;

        const title = document.createElement('h4');
        title.className = 'font-serif text-lg font-bold text-[#1E1410] dark:text-[#F7F1E8]';
        title.textContent = item.title;

        const desc = document.createElement('p');
        desc.className = 'text-xs text-[#68564E] dark:text-[#BCAE9F] flex-1';
        desc.textContent = item.description;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className =
          'w-full min-h-[40px] rounded-full bg-[#7C2D36] hover:bg-[#5F2028] dark:bg-[#DDA36A] dark:hover:bg-[#E7B684] text-white dark:text-[#120D0B] text-xs font-bold transition-colors';
        btn.textContent = `В кошик • ${window.ParkAvenue.formatPrice(item.price)}`;
        btn.addEventListener('click', () => {
          window.ParkAvenueCart?.addItem({
            key: `menu-${item.id}`,
            id: item.id,
            title: item.title,
            subtitle: item.weight,
            price: item.price,
            image: item.image
          });
        });

        card.appendChild(img);
        card.appendChild(match);
        card.appendChild(title);
        card.appendChild(desc);
        card.appendChild(btn);
        grid.appendChild(card);
      });

      resultBox.appendChild(grid);
    }

    renderQuiz();
  }

  document.addEventListener('DOMContentLoaded', async () => {
    initTabs();
    try {
      siteData = await window.ParkAvenue.fetchSiteData();
      initCakeBuilder(siteData.cakeBuilder, siteData.cafeInfo);
      initCoffeeBuilder(siteData.coffeeBuilder);
      initSommelierQuiz(siteData.sommelierQuiz, siteData.menuItems);
    } catch (err) {
      console.error('Atelier init error:', err);
    }
  });
})();
