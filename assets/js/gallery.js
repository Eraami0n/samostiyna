/* ==========================================================================
   Maison Park Avenue — About & Gallery Page Logic (about.html)
   - Renders full dessert & atelier photo gallery (29 total photos via data.json + galleryExtras)
   - Category filter tabs + Fancybox v5 lightbox
   ========================================================================== */

(function () {
  'use strict';

  let galleryItems = [];
  let activeCat = 'all';

  const FILTER_TABS = [
    { id: 'all', label: 'Усі роботи' },
    { id: 'cakes', label: 'Святкові торти' },
    { id: 'sculpted', label: 'Корпусні тістечка' },
    { id: 'pastry', label: 'Випічка & Еклери' },
    { id: 'cookies-savory', label: 'Печиво & Піца' }
  ];

  function renderTabs() {
    const wrap = document.getElementById('aboutGalleryTabs');
    if (!wrap) return;
    wrap.textContent = '';

    FILTER_TABS.forEach((tab) => {
      const active = activeCat === tab.id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-pressed', String(active));
      btn.className = `px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all border ${
        active
          ? 'bg-[#7C2D36] dark:bg-[#DDA36A] text-white dark:text-[#120D0B] border-transparent shadow-sm'
          : 'bg-white dark:bg-[#1C1512] text-[#1E1410] dark:text-[#F7F1E8] border-[#E6DDD0] dark:border-[#332722]'
      }`;
      btn.textContent = tab.label;
      btn.addEventListener('click', () => {
        activeCat = tab.id;
        renderTabs();
        renderGallery();
      });
      wrap.appendChild(btn);
    });
  }

  function renderGallery() {
    const grid = document.getElementById('aboutGalleryGrid');
    if (!grid) return;
    grid.textContent = '';

    const items =
      activeCat === 'all'
        ? galleryItems
        : galleryItems.filter((item) => item.category === activeCat);

    items.forEach((item) => {
      const a = document.createElement('a');
      a.href = item.image;
      a.setAttribute('data-fancybox', 'atelier-full-gallery');
      a.setAttribute('data-caption', item.caption || item.title);
      a.className =
        'group relative overflow-hidden rounded-3xl aspect-[4/5] bg-[#F4ECE1] dark:bg-[#261D19] border border-[#E6DDD0] dark:border-[#332722] shadow-sm hover:shadow-xl transition-all block';

      const img = document.createElement('img');
      img.src = item.image;
      img.alt = item.title;
      img.width = 900;
      img.height = 1125;
      img.loading = 'lazy';
      img.decoding = 'async';
      img.className =
        'w-full h-full object-cover group-hover:scale-105 transition-transform duration-500';

      const overlay = document.createElement('div');
      overlay.className =
        'absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/80 via-black/35 to-transparent text-white';
      const title = document.createElement('p');
      title.className = 'font-serif text-base font-bold leading-snug';
      title.textContent = item.title;
      overlay.appendChild(title);

      a.appendChild(img);
      a.appendChild(overlay);
      grid.appendChild(a);
    });

    window.ParkAvenue.initFancybox();
  }

  document.addEventListener('DOMContentLoaded', async () => {
    try {
      const data = await window.ParkAvenue.fetchSiteData();
      const base = (data.menuItems || []).map((m) => ({
        title: m.title,
        category: m.category,
        caption: `${m.title} — ${m.description}`,
        image: m.image
      }));
      const extras = data.galleryExtras || [];
      galleryItems = [...base, ...extras];
      renderTabs();
      renderGallery();
    } catch (err) {
      console.error('About gallery error:', err);
    }
  });
})();
