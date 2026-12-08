/* ==========================================================================
   Cafe Park Avenue — Menu Catalog Logic (menu.html)
   - Async fetch data.json (25 items)
   - Category tabs + ?category= URL sync + Favorites ♥ (localStorage)
   - Dietary/Flavor tag chips + Search (debounced) + Sort + Max Price slider
   - Quick View native <dialog id="productQuickView">
   ========================================================================== */

(function () {
  'use strict';

  const FAVORITES_KEY = 'parkAvenue_favorites_v1';
  let allItems = [];
  let categories = [];
  let tags = [];
  let favorites = new Set();

  const filterState = {
    category: 'all',
    tag: 'all',
    search: '',
    sort: 'featured',
    maxPrice: 450
  };

  function loadFavorites() {
    try {
      const raw = localStorage.getItem(FAVORITES_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) favorites = new Set(arr.map(Number));
      }
    } catch (_) {}
  }

  function saveFavorites() {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify([...favorites]));
    } catch (_) {}
  }

  function toggleFavorite(id) {
    if (favorites.has(id)) {
      favorites.delete(id);
    } else {
      favorites.add(id);
      window.ParkAvenue?.showToast('Додано до обраних десертів ♥');
    }
    saveFavorites();
    renderCategoryTabs();
    renderGrid();
  }

  function renderCategoryTabs() {
    const container = document.getElementById('catalogCategoryTabs');
    if (!container) return;
    container.textContent = '';

    const tabList = [
      ...categories.map((cat) => ({
        id: cat.id,
        label: cat.label,
        count:
          cat.id === 'all'
            ? allItems.length
            : allItems.filter((item) => item.category === cat.id).length
      })),
      {
        id: 'favorites',
        label: 'Обране ♥',
        count: favorites.size
      }
    ];

    tabList.forEach((tab) => {
      const isActive = filterState.category === tab.id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-pressed', String(isActive));
      btn.className = `px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all whitespace-nowrap border ${
        isActive
          ? 'bg-[#7C2D36] dark:bg-[#DDA36A] text-white dark:text-[#120D0B] border-transparent shadow-sm'
          : 'bg-white dark:bg-[#1C1512] text-[#1E1410] dark:text-[#F7F1E8] border-[#E6DDD0] dark:border-[#332722] hover:border-[#7C2D36] dark:hover:border-[#DDA36A]'
      }`;
      btn.textContent = `${tab.label} (${tab.count})`;
      btn.addEventListener('click', () => {
        filterState.category = tab.id;
        renderCategoryTabs();
        renderGrid();
      });
      container.appendChild(btn);
    });
  }

  function renderTagChips() {
    const container = document.getElementById('catalogTagChips');
    if (!container) return;
    container.textContent = '';

    const allChip = [{ id: 'all', label: 'Усі смаки' }, ...tags];
    allChip.forEach((t) => {
      const isActive = filterState.tag === t.id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-pressed', String(isActive));
      btn.className = `px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all border ${
        isActive
          ? 'bg-[#1E1410] dark:bg-[#F7F1E8] text-[#FBF8F3] dark:text-[#120D0B] border-transparent'
          : 'bg-[#F4ECE1]/70 dark:bg-[#261D19] text-[#68564E] dark:text-[#BCAE9F] border-[#E6DDD0] dark:border-[#332722] hover:text-[#1E1410] dark:hover:text-[#F7F1E8]'
      }`;
      btn.textContent = t.label;
      btn.addEventListener('click', () => {
        filterState.tag = t.id;
        renderTagChips();
        renderGrid();
      });
      container.appendChild(btn);
    });
  }

  function getFilteredItems() {
    const q = filterState.search.trim().toLowerCase();
    let result = allItems.filter((item) => {
      if (filterState.category === 'favorites') {
        if (!favorites.has(item.id)) return false;
      } else if (filterState.category !== 'all' && item.category !== filterState.category) {
        return false;
      }

      if (filterState.tag !== 'all' && !item.tags.includes(filterState.tag)) {
        return false;
      }

      if (item.price > filterState.maxPrice) return false;

      if (q) {
        const hay = `${item.title} ${item.description} ${item.ingredients}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (filterState.sort === 'price-asc') {
      result = [...result].sort((a, b) => a.price - b.price);
    } else if (filterState.sort === 'price-desc') {
      result = [...result].sort((a, b) => b.price - a.price);
    } else if (filterState.sort === 'kcal-asc') {
      result = [...result].sort((a, b) => a.kcal - b.kcal);
    } else {
      result = [...result].sort((a, b) => Number(b.featured) - Number(a.featured) || a.id - b.id);
    }

    return result;
  }

  function openQuickView(item) {
    const dialog = document.getElementById('productQuickView');
    if (!dialog) return;

    const fmt = window.ParkAvenue.formatPrice;
    document.getElementById('qvImage').src = item.image;
    document.getElementById('qvImage').alt = item.title;
    document.getElementById('qvTitle').textContent = item.title;
    document.getElementById('qvMeta').textContent = `${item.weight} • ${item.kcal} ккал`;
    document.getElementById('qvPrice').textContent = fmt(item.price);
    document.getElementById('qvDesc').textContent = item.description;
    document.getElementById('qvIngredients').textContent = item.ingredients;

    const allergensWrap = document.getElementById('qvAllergens');
    allergensWrap.textContent = '';
    item.allergens.forEach((alg) => {
      const span = document.createElement('span');
      span.className =
        'text-xs font-semibold px-2.5 py-1 rounded-full bg-[#F4ECE1] dark:bg-[#261D19] text-[#68564E] dark:text-[#BCAE9F] border border-[#E6DDD0] dark:border-[#332722]';
      span.textContent = alg;
      allergensWrap.appendChild(span);
    });

    const addBtn = document.getElementById('qvAddBtn');
    const newBtn = addBtn.cloneNode(true);
    addBtn.parentNode.replaceChild(newBtn, addBtn);
    newBtn.addEventListener('click', () => {
      window.ParkAvenueCart?.addItem({
        key: `menu-${item.id}`,
        id: item.id,
        title: item.title,
        subtitle: item.weight,
        price: item.price,
        image: item.image
      });
      dialog.close();
    });

    if (!dialog.open) dialog.showModal();
  }

  function createCatalogCard(item) {
    const fmt = window.ParkAvenue.formatPrice;
    const isFav = favorites.has(item.id);
    const inCartQty = window.ParkAvenueCart ? window.ParkAvenueCart.getItemQty(`menu-${item.id}`) : 0;

    const card = document.createElement('article');
    card.className =
      'pa-dessert-card group bg-white dark:bg-[#1C1512] rounded-3xl overflow-hidden border border-[#E6DDD0] dark:border-[#332722] shadow-sm transition-all duration-300 flex flex-col';

    const media = document.createElement('div');
    media.className = 'pa-dessert-media relative aspect-[4/5] overflow-hidden bg-[#F4ECE1] dark:bg-[#261D19]';

    const imgLink = document.createElement('a');
    imgLink.href = item.image;
    imgLink.setAttribute('data-fancybox', 'catalog-gallery');
    imgLink.setAttribute('data-caption', `${item.title} — ${item.weight} (${fmt(item.price)})`);
    imgLink.className = 'block w-full h-full cursor-zoom-in';

    const img = document.createElement('img');
    img.src = item.image;
    img.alt = item.title;
    img.width = 900;
    img.height = 1125;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.className =
      'w-full h-full object-cover group-hover:scale-105 transition-transform duration-500';
    imgLink.appendChild(img);
    media.appendChild(imgLink);

    if (item.badge) {
      const badge = document.createElement('span');
      badge.className =
        'pa-dessert-badge absolute top-3 left-3 z-10 px-3 py-1 rounded-full text-[11px] font-bold bg-[#7C2D36] dark:bg-[#DDA36A] text-white dark:text-[#120D0B] shadow';
      badge.textContent = item.badge;
      media.appendChild(badge);
    }

    const favBtn = document.createElement('button');
    favBtn.type = 'button';
    favBtn.setAttribute('aria-pressed', String(isFav));
    favBtn.setAttribute('aria-label', isFav ? `Прибрати ${item.title} з обраного` : `Додати ${item.title} в обране`);
    favBtn.className = `absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md transition-transform active:scale-90 shadow ${
      isFav
        ? 'bg-[#7C2D36] text-white'
        : 'bg-white/90 dark:bg-[#1C1512]/90 text-[#1E1410] dark:text-[#F7F1E8] hover:text-[#7C2D36]'
    }`;
    favBtn.textContent = isFav ? '♥' : '♡';
    favBtn.addEventListener('click', () => toggleFavorite(item.id));
    media.appendChild(favBtn);

    const body = document.createElement('div');
    body.className = 'p-5 flex flex-col flex-1';

    const meta = document.createElement('div');
    meta.className =
      'flex items-center justify-between text-xs font-semibold text-[#68564E] dark:text-[#BCAE9F] mb-1.5';
    meta.innerHTML = '';
    const wSpan = document.createElement('span');
    wSpan.textContent = item.weight;
    const kSpan = document.createElement('span');
    kSpan.textContent = `${item.kcal} ккал`;
    meta.appendChild(wSpan);
    meta.appendChild(kSpan);

    const title = document.createElement('h2');
    title.className =
      'font-serif text-lg sm:text-xl font-bold text-[#1E1410] dark:text-[#F7F1E8] mb-1.5 leading-snug';
    title.textContent = item.title;

    const desc = document.createElement('p');
    desc.className =
      'text-xs sm:text-sm text-[#68564E] dark:text-[#BCAE9F] leading-relaxed mb-4 flex-1 line-clamp-3';
    desc.textContent = item.description;

    const actions = document.createElement('div');
    actions.className =
      'pt-3.5 border-t border-[#E6DDD0] dark:border-[#332722] flex items-center justify-between gap-2';

    const price = document.createElement('span');
    price.className = 'text-lg font-extrabold text-[#7C2D36] dark:text-[#DDA36A] tabular-nums';
    price.textContent = fmt(item.price);

    const btnGroup = document.createElement('div');
    btnGroup.className = 'flex items-center gap-2';

    const infoBtn = document.createElement('button');
    infoBtn.type = 'button';
    infoBtn.setAttribute('aria-label', `Детальніше про ${item.title}`);
    infoBtn.className =
      'min-h-[38px] px-3 py-1.5 rounded-full border border-[#E6DDD0] dark:border-[#332722] text-xs font-bold text-[#68564E] dark:text-[#BCAE9F] hover:border-[#7C2D36] hover:text-[#7C2D36] dark:hover:text-[#DDA36A] transition-colors';
    infoBtn.textContent = 'Склад';
    infoBtn.addEventListener('click', () => openQuickView(item));
    btnGroup.appendChild(infoBtn);

    if (inCartQty > 0) {
      const stepper = document.createElement('div');
      stepper.className =
        'inline-flex items-center min-h-[38px] rounded-full bg-[#7C2D36] dark:bg-[#DDA36A] text-white dark:text-[#120D0B] px-1.5 gap-1.5';

      const mBtn = document.createElement('button');
      mBtn.type = 'button';
      mBtn.className = 'w-6 h-7 font-bold text-sm';
      mBtn.setAttribute('aria-label', `Зменшити кількість ${item.title}`);
      mBtn.textContent = '−';
      mBtn.addEventListener('click', () => window.ParkAvenueCart?.updateQty(`menu-${item.id}`, -1));

      const qText = document.createElement('span');
      qText.className = 'text-xs font-extrabold tabular-nums';
      qText.textContent = String(inCartQty);

      const pBtn = document.createElement('button');
      pBtn.type = 'button';
      pBtn.className = 'w-6 h-7 font-bold text-sm';
      pBtn.setAttribute('aria-label', `Збільшити кількість ${item.title}`);
      pBtn.textContent = '+';
      pBtn.addEventListener('click', () => window.ParkAvenueCart?.updateQty(`menu-${item.id}`, 1));

      stepper.appendChild(mBtn);
      stepper.appendChild(qText);
      stepper.appendChild(pBtn);
      btnGroup.appendChild(stepper);
    } else {
      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className =
        'min-h-[38px] px-4 py-1.5 rounded-full bg-[#7C2D36] hover:bg-[#5F2028] dark:bg-[#DDA36A] dark:hover:bg-[#E7B684] text-white dark:text-[#120D0B] text-xs font-bold transition-colors';
      addBtn.textContent = 'До кошика';
      addBtn.addEventListener('click', () => {
        window.ParkAvenueCart?.addItem({
          key: `menu-${item.id}`,
          id: item.id,
          title: item.title,
          subtitle: item.weight,
          price: item.price,
          image: item.image
        });
      });
      btnGroup.appendChild(addBtn);
    }

    actions.appendChild(price);
    actions.appendChild(btnGroup);

    body.appendChild(meta);
    body.appendChild(title);
    body.appendChild(desc);
    body.appendChild(actions);

    card.appendChild(media);
    card.appendChild(body);
    return card;
  }

  function renderGrid() {
    const grid = document.getElementById('catalogGrid');
    const empty = document.getElementById('catalogEmptyState');
    const countEl = document.getElementById('catalogResultsCount');
    if (!grid || !empty) return;

    const items = getFilteredItems();
    grid.textContent = '';

    if (countEl) {
      countEl.textContent = `Знайдено позицій: ${items.length}`;
    }

    if (items.length === 0) {
      empty.classList.remove('hidden');
      return;
    }

    empty.classList.add('hidden');
    items.forEach((item) => grid.appendChild(createCatalogCard(item)));
    window.ParkAvenue.observeDessertCards?.(grid);
    window.ParkAvenue.initFancybox();
  }

  function resetAllFilters() {
    filterState.category = 'all';
    filterState.tag = 'all';
    filterState.search = '';
    filterState.sort = 'featured';
    filterState.maxPrice = 450;

    const searchInput = document.getElementById('catalogSearchInput');
    const sortSelect = document.getElementById('catalogSortSelect');
    const priceRange = document.getElementById('catalogPriceRange');
    const priceLabel = document.getElementById('catalogPriceValue');

    if (searchInput) searchInput.value = '';
    if (sortSelect) {
      sortSelect.value = 'featured';
      window.ParkAvenue?.syncCustomSelect?.(sortSelect);
    }
    if (priceRange) priceRange.value = '450';
    if (priceLabel) priceLabel.textContent = 'до 450 ₴';

    renderCategoryTabs();
    renderTagChips();
    renderGrid();
  }

  document.addEventListener('DOMContentLoaded', async () => {
    loadFavorites();

    const params = new URLSearchParams(window.location.search);
    const urlCat = params.get('category');
    if (urlCat) filterState.category = urlCat;

    const qvDialog = document.getElementById('productQuickView');
    const qvClose = document.getElementById('qvCloseBtn');
    if (qvDialog && qvClose) {
      qvClose.addEventListener('click', () => qvDialog.close());
      qvDialog.addEventListener('click', (e) => {
        if (e.target === qvDialog) qvDialog.close();
      });
    }

    const searchInput = document.getElementById('catalogSearchInput');
    let searchTimer = null;
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
          filterState.search = searchInput.value;
          renderGrid();
        }, 160);
      });
    }

    const sortSelect = document.getElementById('catalogSortSelect');
    if (sortSelect) {
      sortSelect.addEventListener('change', () => {
        filterState.sort = sortSelect.value;
        renderGrid();
      });
    }

    const priceRange = document.getElementById('catalogPriceRange');
    const priceLabel = document.getElementById('catalogPriceValue');
    if (priceRange && priceLabel) {
      priceRange.addEventListener('input', () => {
        filterState.maxPrice = Number(priceRange.value) || 450;
        priceLabel.textContent = `до ${filterState.maxPrice} ₴`;
        renderGrid();
      });
    }

    const resetBtn = document.getElementById('catalogResetBtn');
    if (resetBtn) resetBtn.addEventListener('click', resetAllFilters);

    window.addEventListener('parkavenue:cart-updated', renderGrid);

    try {
      const data = await window.ParkAvenue.fetchSiteData();
      allItems = data.menuItems || [];
      categories = data.categories || [];
      tags = data.tags || [];

      if (urlCat && !categories.some((c) => c.id === urlCat) && urlCat !== 'favorites') {
        filterState.category = 'all';
      }

      renderCategoryTabs();
      renderTagChips();
      renderGrid();
    } catch (err) {
      console.error('Catalog load error:', err);
    }
  });
})();
