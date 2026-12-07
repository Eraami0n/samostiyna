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
  const CAROUSEL_STAR_IDS = [27, 31, 26, 28, 33, 29, 30, 32, 1, 8, 13, 17, 35, 36];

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
        'specialty кави'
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
