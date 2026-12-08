/* ==========================================================================
   Cafe Park Avenue — Home Page Logic (index.html)
   - Async fetch data.json
   - Interactive Dessert Showcase Carousel (Swiper.js v11 + filter tabs + animations)
   - Featured 6 Bestsellers rendering
   - Swiper.js v11 Reviews Carousel
   - Typed.js Hero accent (single-line phrases, respecting prefers-reduced-motion)
   ========================================================================== */

(function () {
  'use strict';

  let dessertsSwiper = null;
  const HERO_DECK_IDS = [27, 13, 31, 28, 33, 26, 8];
  const CAROUSEL_STAR_IDS = [27, 31, 26, 28, 33, 29, 30, 32, 1, 8, 13, 17, 35, 36];

  function initHeroDeck(menuItems) {
    const stage = document.getElementById('heroDeckStage');
    const prevBtn = document.getElementById('heroDeckPrev');
    const nextBtn = document.getElementById('heroDeckNext');
    const dotsWrap = document.getElementById('heroDeckDots');
    const counterEl = document.getElementById('heroDeckCounter');
    if (!stage || !Array.isArray(menuItems)) return;

    const deckItems = HERO_DECK_IDS.map((id) => menuItems.find((m) => m.id === id)).filter(Boolean);
    if (!deckItems.length) return;

    const fmt = window.ParkAvenue.formatPrice;
    const total = deckItems.length;
    let activeIdx = 0;
    let isAnimating = false;
    const cardEls = [];

    stage.textContent = '';

    deckItems.forEach((item, idx) => {
      const card = document.createElement('article');
      card.className =
        'pa-deck-card border border-[#E6DDD0] dark:border-[#332722] bg-[#1C1512]';
      card.dataset.index = String(idx);

      const img = document.createElement('img');
      img.src = item.image;
      img.alt = item.title;
      img.width = 900;
      img.height = 1125;
      img.loading = idx < 2 ? 'eager' : 'lazy';
      if (idx === 0) img.fetchPriority = 'high';
      img.decoding = 'async';
      img.className = 'w-full h-full object-cover';

      const sheen = document.createElement('div');
      sheen.className = 'pa-deck-sheen';

      const topBar = document.createElement('div');
      topBar.className =
        'pa-deck-overlay absolute top-3.5 left-3.5 right-3.5 z-10 flex items-center justify-between gap-2 pointer-events-none';

      const badge = document.createElement('span');
      badge.className =
        'px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-[#7C2D36]/95 dark:bg-[#DDA36A] text-white dark:text-[#120D0B] shadow-md backdrop-blur-sm';
      badge.textContent = item.badge || 'Хіт вітрини';

      const weightChip = document.createElement('span');
      weightChip.className =
        'px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#120D0B]/70 text-[#FBF8F3] backdrop-blur-md border border-white/15';
      weightChip.textContent = item.weight;

      topBar.appendChild(badge);
      topBar.appendChild(weightChip);

      const scrim = document.createElement('div');
      scrim.className =
        'pointer-events-none absolute inset-x-0 bottom-0 h-[56%] bg-gradient-to-t from-[#120D0B]/95 via-[#120D0B]/70 to-transparent';

      const info = document.createElement('div');
      info.className = 'pa-deck-overlay absolute inset-x-0 bottom-0 z-10 p-4 sm:p-5 text-[#FBF8F3]';

      const title = document.createElement('h2');
      title.className = 'font-serif text-xl sm:text-2xl font-bold leading-tight drop-shadow-sm';
      title.textContent = item.title;

      const desc = document.createElement('p');
      desc.className = 'text-xs sm:text-[13px] text-[#FBF8F3]/80 mt-1 line-clamp-2 leading-snug';
      desc.textContent = item.description;

      const row = document.createElement('div');
      row.className = 'flex items-center justify-between gap-3 mt-3.5 pt-3 border-t border-white/15';

      const priceWrap = document.createElement('div');
      const priceLabel = document.createElement('span');
      priceLabel.className = 'block text-[10px] uppercase tracking-wider text-[#DDA36A] font-bold';
      priceLabel.textContent = `${item.kcal} ккал`;
      const priceVal = document.createElement('span');
      priceVal.className = 'font-serif text-xl sm:text-2xl font-bold text-white tabular-nums';
      priceVal.textContent = fmt(item.price);
      priceWrap.appendChild(priceLabel);
      priceWrap.appendChild(priceVal);

      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.dataset.deckCartBtn = 'true';
      addBtn.className =
        'min-h-[40px] px-4 py-2 rounded-full bg-[#FBF8F3] hover:bg-[#DDA36A] text-[#1E1410] text-xs font-extrabold shadow-md transition-colors shrink-0 cursor-pointer';
      addBtn.textContent = 'У кошик +';
      addBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
      addBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        window.ParkAvenueCart?.addItem({
          key: `menu-${item.id}`,
          id: item.id,
          title: item.title,
          subtitle: item.weight,
          price: item.price,
          image: item.image
        });
        window.ParkAvenue.flashAddedButton?.(addBtn);
      });

      row.appendChild(priceWrap);
      row.appendChild(addBtn);
      info.appendChild(title);
      info.appendChild(desc);
      info.appendChild(row);

      card.appendChild(img);
      card.appendChild(sheen);
      card.appendChild(topBar);
      card.appendChild(scrim);
      card.appendChild(info);
      stage.appendChild(card);
      cardEls.push(card);
    });

    function renderDots() {
      if (!dotsWrap) return;
      dotsWrap.textContent = '';
      deckItems.forEach((item, idx) => {
        const active = idx === activeIdx;
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.setAttribute('role', 'tab');
        dot.setAttribute('aria-selected', String(active));
        dot.setAttribute('aria-label', `Показати ${item.title}`);
        dot.className = active
          ? 'h-2 w-6 rounded-full bg-[#7C2D36] dark:bg-[#DDA36A] transition-all'
          : 'h-2 w-2 rounded-full bg-[#68564E]/35 dark:bg-[#BCAE9F]/35 hover:bg-[#7C2D36]/70 transition-all';
        dot.addEventListener('click', () => {
          if (idx === activeIdx || isAnimating) return;
          activeIdx = idx;
          applyDepths();
        });
        dotsWrap.appendChild(dot);
      });
    }

    function applyDepths() {
      cardEls.forEach((card, idx) => {
        const rel = (idx - activeIdx + total) % total;
        card.classList.remove('is-dragging', 'is-exiting-left', 'is-exiting-right');
        card.style.transform = '';
        if (rel === 0) card.dataset.depth = '0';
        else if (rel === 1) card.dataset.depth = '1';
        else if (rel === 2) card.dataset.depth = '2';
        else card.dataset.depth = 'hidden';
      });
      if (counterEl) counterEl.textContent = `${activeIdx + 1} / ${total}`;
      renderDots();
    }

    function stepDeck(direction, exitSide) {
      if (isAnimating) return;
      const topCard = cardEls[activeIdx];
      if (!topCard) return;

      const reduceMotion =
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduceMotion) {
        activeIdx = (activeIdx + direction + total) % total;
        applyDepths();
        return;
      }

      isAnimating = true;
      const side = exitSide || (direction > 0 ? 'left' : 'right');
      topCard.style.transform = '';
      topCard.classList.remove('is-dragging');
      topCard.classList.add(side === 'left' ? 'is-exiting-left' : 'is-exiting-right');

      window.setTimeout(() => {
        activeIdx = (activeIdx + direction + total) % total;
        applyDepths();
        isAnimating = false;
      }, 280);
    }

    // Pointer drag & swipe physics + quick tap to advance + sheen tracking
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let deltaX = 0;
    let activePointerId = null;

    stage.addEventListener('pointermove', (e) => {
      const topCard = cardEls[activeIdx];
      if (!topCard) return;

      if (!dragging) {
        const rect = topCard.getBoundingClientRect();
        const mx = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
        const my = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
        topCard.style.setProperty('--mx', `${mx.toFixed(1)}%`);
        topCard.style.setProperty('--my', `${my.toFixed(1)}%`);
        return;
      }

      if (e.pointerId !== activePointerId) return;
      deltaX = e.clientX - startX;
      const deltaY = e.clientY - startY;
      const rot = Math.max(-18, Math.min(18, deltaX * 0.055));
      topCard.style.transform = `translate3d(${deltaX}px, ${deltaY * 0.14}px, 0) rotate(${rot}deg)`;
    });

    stage.addEventListener('pointerdown', (e) => {
      if (isAnimating) return;
      if (e.target.closest('[data-deck-cart-btn]')) return;
      const topCard = cardEls[activeIdx];
      if (!topCard) return;

      dragging = true;
      activePointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      deltaX = 0;
      topCard.classList.add('is-dragging');
      if (stage.setPointerCapture) {
        try {
          stage.setPointerCapture(e.pointerId);
        } catch (err) {
          // ignore if pointer cannot be captured
        }
      }
    });

    function finishDrag(e) {
      if (!dragging || (e && activePointerId !== null && e.pointerId !== activePointerId)) return;
      dragging = false;
      const topCard = cardEls[activeIdx];
      activePointerId = null;
      if (!topCard) return;

      if (Math.abs(deltaX) >= 70) {
        stepDeck(1, deltaX < 0 ? 'left' : 'right');
      } else if (Math.abs(deltaX) < 8) {
        // Quick tap/click advances deck smoothly
        stepDeck(1, 'left');
      } else {
        // Snap back elastically
        topCard.classList.remove('is-dragging');
        topCard.style.transform = '';
      }
      deltaX = 0;
    }

    stage.addEventListener('pointerup', finishDrag);
    stage.addEventListener('pointercancel', finishDrag);

    prevBtn?.addEventListener('click', () => stepDeck(-1, 'right'));
    nextBtn?.addEventListener('click', () => stepDeck(1, 'left'));

    stage.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        stepDeck(1, 'left');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepDeck(-1, 'right');
      }
    });

    applyDepths();
  }

  function initHeroTyped() {
    const target = document.getElementById('typedHeroAccent');
    if (!target) return;
    const reduceMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || typeof window.Typed === 'undefined') return;

    new window.Typed('#typedHeroAccent', {
      strings: [
        'авторських десертів',
        'святкових тортів',
        'корпусних тістечок',
        'французької випічки',
        'ароматної кави'
      ],
      typeSpeed: 48,
      backSpeed: 28,
      backDelay: 2200,
      loop: true,
      smartBackspace: true
    });
  }

  function createDessertCard(item, fancyGroup) {
    const fmt = window.ParkAvenue.formatPrice;
    const article = document.createElement('article');
    article.className =
      'pa-dessert-card h-full group bg-white dark:bg-[#1C1512] rounded-3xl overflow-hidden border border-[#E6DDD0] dark:border-[#332722] shadow-sm transition-all duration-300 flex flex-col';

    const mediaWrap = document.createElement('div');
    mediaWrap.className =
      'pa-dessert-media relative aspect-[4/5] overflow-hidden bg-[#F4ECE1] dark:bg-[#261D19]';

    const link = document.createElement('a');
    link.href = item.image;
    link.setAttribute('data-fancybox', fancyGroup);
    link.setAttribute('data-caption', `${item.title} — ${item.weight} (${fmt(item.price)})`);
    link.className = 'block w-full h-full cursor-zoom-in';

    const img = document.createElement('img');
    img.src = item.image;
    img.alt = item.title;
    img.width = 900;
    img.height = 1125;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.className = 'w-full h-full object-cover';
    link.appendChild(img);
    mediaWrap.appendChild(link);

    if (item.badge) {
      const badge = document.createElement('span');
      badge.className =
        'pa-dessert-badge absolute top-3.5 left-3.5 z-10 px-3 py-1 rounded-full text-xs font-bold bg-[#7C2D36] dark:bg-[#DDA36A] text-white dark:text-[#120D0B] shadow';
      badge.textContent = item.badge;
      mediaWrap.appendChild(badge);
    }

    const body = document.createElement('div');
    body.className = 'p-5 flex flex-col flex-1';

    const metaRow = document.createElement('div');
    metaRow.className =
      'flex items-center justify-between text-xs font-semibold text-[#68564E] dark:text-[#BCAE9F] mb-1.5';
    const weightSpan = document.createElement('span');
    weightSpan.textContent = item.weight;
    const kcalSpan = document.createElement('span');
    kcalSpan.textContent = `${item.kcal} ккал`;
    metaRow.appendChild(weightSpan);
    metaRow.appendChild(kcalSpan);

    const h3 = document.createElement('h3');
    h3.className =
      'font-serif text-xl font-bold text-[#1E1410] dark:text-[#F7F1E8] mb-2 leading-snug';
    h3.textContent = item.title;

    const desc = document.createElement('p');
    desc.className =
      'text-sm text-[#68564E] dark:text-[#BCAE9F] leading-relaxed mb-5 flex-1 line-clamp-3';
    desc.textContent = item.description;

    const footer = document.createElement('div');
    footer.className =
      'pt-4 border-t border-[#E6DDD0] dark:border-[#332722] flex items-center justify-between gap-3';

    const price = document.createElement('span');
    price.className = 'text-lg font-extrabold text-[#7C2D36] dark:text-[#DDA36A] tabular-nums';
    price.textContent = fmt(item.price);

    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className =
      'inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-full bg-[#7C2D36] hover:bg-[#5F2028] dark:bg-[#DDA36A] dark:hover:bg-[#E7B684] text-white dark:text-[#120D0B] text-xs font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7C2D36]';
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
      window.ParkAvenue.flashAddedButton?.(addBtn);
    });

    footer.appendChild(price);
    footer.appendChild(addBtn);

    body.appendChild(metaRow);
    body.appendChild(h3);
    body.appendChild(desc);
    body.appendChild(footer);

    article.appendChild(mediaWrap);
    article.appendChild(body);
    return article;
  }

  function initDessertCarousel(menuItems) {
    const wrapper = document.getElementById('dessertsSwiperWrapper');
    const tabsWrap = document.getElementById('carouselFilterTabs');
    if (!wrapper || !tabsWrap || !Array.isArray(menuItems)) return;

    const starItems = CAROUSEL_STAR_IDS.map((id) => menuItems.find((m) => m.id === id)).filter(Boolean);
    const tabs = [
      { id: 'all', label: `Усі зірки (${starItems.length})` },
      { id: 'sculpted', label: 'Корпусні ілюзії' },
      { id: 'cakes', label: 'Авторські торти' },
      { id: 'pastry', label: 'Випічка & Еклери' }
    ];
    let activeFilter = 'all';

    function renderTabs() {
      tabsWrap.textContent = '';
      tabs.forEach((t) => {
        const active = t.id === activeFilter;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('aria-pressed', String(active));
        btn.className = `px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all whitespace-nowrap ${
          active
            ? 'bg-[#7C2D36] dark:bg-[#DDA36A] text-white dark:text-[#120D0B] border-transparent shadow-sm'
            : 'bg-white dark:bg-[#1C1512] text-[#1E1410] dark:text-[#F7F1E8] border-[#E6DDD0] dark:border-[#332722] hover:border-[#7C2D36]'
        }`;
        btn.textContent = t.label;
        btn.addEventListener('click', () => {
          activeFilter = t.id;
          renderTabs();
          renderSlides();
        });
        tabsWrap.appendChild(btn);
      });
    }

    function renderSlides() {
      if (dessertsSwiper) {
        dessertsSwiper.destroy(true, true);
        dessertsSwiper = null;
      }

      const items =
        activeFilter === 'all'
          ? starItems
          : menuItems.filter((item) => item.category === activeFilter);

      wrapper.textContent = '';
      items.forEach((item) => {
        const slide = document.createElement('div');
        slide.className = 'swiper-slide';
        const card = createDessertCard(item, 'carousel-desserts');
        card.classList.add('is-visible');
        slide.appendChild(card);
        wrapper.appendChild(slide);
      });

      const reduceMotion =
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (typeof window.Swiper !== 'undefined') {
        dessertsSwiper = new window.Swiper('.desserts-swiper', {
          slidesPerView: 1.15,
          spaceBetween: 16,
          speed: 700,
          grabCursor: true,
          watchSlidesProgress: true,
          loop: items.length > 4,
          keyboard: { enabled: true },
          autoplay: reduceMotion
            ? false
            : {
                delay: 3400,
                disableOnInteraction: false,
                pauseOnMouseEnter: true
              },
          pagination: {
            el: '.desserts-swiper-pagination',
            clickable: true
          },
          navigation: {
            nextEl: '.desserts-swiper-next',
            prevEl: '.desserts-swiper-prev'
          },
          breakpoints: {
            640: { slidesPerView: 2.2, spaceBetween: 20 },
            1024: { slidesPerView: 3.2, spaceBetween: 24 },
            1280: { slidesPerView: 4, spaceBetween: 24 }
          }
        });
      }

      window.ParkAvenue.initFancybox();
    }

    renderTabs();
    renderSlides();
  }

  function renderReviews(reviews) {
    const wrapper = document.getElementById('reviewsSwiperWrapper');
    if (!wrapper || !Array.isArray(reviews)) return;
    wrapper.textContent = '';

    reviews.forEach((rev) => {
      const slide = document.createElement('div');
      slide.className = 'swiper-slide';

      const card = document.createElement('blockquote');
      card.className =
        'h-full bg-white dark:bg-[#1C1512] p-6 sm:p-7 rounded-3xl border border-[#E6DDD0] dark:border-[#332722] shadow-sm flex flex-col justify-between';

      const top = document.createElement('div');
      const head = document.createElement('div');
      head.className = 'flex items-center justify-between gap-2 mb-3';

      const stars = document.createElement('span');
      stars.className = 'text-amber-500 text-base tracking-wide';
      stars.setAttribute('aria-label', `Оцінка ${rev.rating} з 5`);
      stars.textContent = '★'.repeat(rev.rating) + '☆'.repeat(5 - rev.rating);

      const tag = document.createElement('span');
      tag.className =
        'text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#F4ECE1] dark:bg-[#261D19] text-[#7C2D36] dark:text-[#DDA36A]';
      tag.textContent = rev.item;

      head.appendChild(stars);
      head.appendChild(tag);

      const p = document.createElement('p');
      p.className =
        'text-sm sm:text-base text-[#1E1410] dark:text-[#F7F1E8] leading-relaxed italic mb-5';
      p.textContent = `«${rev.text}»`;

      top.appendChild(head);
      top.appendChild(p);

      const footer = document.createElement('footer');
      footer.className = 'pt-4 border-t border-[#E6DDD0] dark:border-[#332722]';
      const cite = document.createElement('cite');
      cite.className = 'not-italic font-bold text-sm text-[#1E1410] dark:text-[#F7F1E8] block';
      cite.textContent = rev.author;
      const role = document.createElement('span');
      role.className = 'text-xs text-[#68564E] dark:text-[#BCAE9F]';
      role.textContent = rev.role;

      footer.appendChild(cite);
      footer.appendChild(role);

      card.appendChild(top);
      card.appendChild(footer);
      slide.appendChild(card);
      wrapper.appendChild(slide);
    });

    if (typeof window.Swiper !== 'undefined') {
      new window.Swiper('.reviews-swiper', {
        slidesPerView: 1,
        spaceBetween: 20,
        grabCursor: true,
        pagination: {
          el: '.reviews-swiper-pagination',
          clickable: true
        },
        navigation: {
          nextEl: '.reviews-swiper-next',
          prevEl: '.reviews-swiper-prev'
        },
        breakpoints: {
          640: { slidesPerView: 2, spaceBetween: 24 },
          1024: { slidesPerView: 3, spaceBetween: 28 }
        }
      });
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    initHeroTyped();
    try {
      const data = await window.ParkAvenue.fetchSiteData();
      initHeroDeck(data.menuItems);
      initDessertCarousel(data.menuItems);

      const grid = document.getElementById('featuredMenuGrid');
      if (grid && Array.isArray(data.menuItems)) {
        grid.textContent = '';
        const featured = data.menuItems.filter((item) => item.featured).slice(0, 6);
        featured.forEach((item) => grid.appendChild(createDessertCard(item, 'featured-bestsellers')));
        window.ParkAvenue.observeDessertCards?.(grid);
      }

      renderReviews(data.reviews);
      window.ParkAvenue.initFancybox();
    } catch (err) {
      console.error('Home page load error:', err);
    }
  });
})();
