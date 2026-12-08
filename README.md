# Cafe Park Avenue — Самостійна робота (Багатосторінковий вебдодаток)

[![CI/CD Quality & Vercel Deploy](https://github.com/Eraami0n/samostiyna/actions/workflows/deploy.yml/badge.svg)](https://github.com/Eraami0n/samostiyna/actions/workflows/deploy.yml)

> **Дисципліна:** Технології веброзробки та дизайну  
> **Тип роботи:** Підсумкова самостійна робота (MVP рівня A / Відмінно)  
> **Бізнес-тематика:** Кав'ярня-кондитерська **«Cafe Park Avenue»** (м. Монастирище, вул. Соборна, 132, Instagram `@park.avenue.mon`)  
> **Репозиторій GitHub:** [https://github.com/Eraami0n/samostiyna](https://github.com/Eraami0n/samostiyna)  
> **Опублікований сайт (Vercel):** [https://samostiyna.vercel.app/](https://samostiyna.vercel.app/)

---

## Архітектура багатосторінкового сайту (5 логічних сторінок)

1. **`index.html` — Головна сторінка:** асиметричний Editorial Hero з динамічним `Typed.js`, Bento-сітка напрямків, 6 бестселерів вітрини з `data.json`, промо-блок Ательє та карусель відгуків гостей на **Swiper.js v11**.
2. **`menu.html` — Меню вітрини (36 позицій):** асинхронне завантаження `assets/data/data.json` (`fetch/async-await`), фільтрація за 4 категоріями та смаковими тегами, живий пошук, сортування, фільтр ціни, система «Обране ♥» (`localStorage`), модалка швидкого перегляду складу та алергенів (`<dialog>`) і зум фото у **Fancybox v5**.
3. **`atelier.html` — Інтерактивне Ательє (3 інструменти):**
   - **3D-конструктор авторського торта на Three.js (`cake3d.js` + `OrbitControls`):** інтерактивне обертання 3D-торта на 360° мишею або пальцем, перемикання на **3D-розріз шарів** (бісквіт + крем у реальному часі), автоматична побудова 1 або 2 ярусів (5 кг), фізичні PBR-матеріали (крем-чіз, велюр, дзеркальна карамель із патьоками), 3D-декори (ягідний вінок, макарони, сусальне золото 24K, анімовані мерехтливі свічки), жива шоколадна табличка з написом (`CanvasTexture`), експорт фото 3D-торта у PNG, перевірка Edge Cases (XSS-захист, дати, кількість) та SVG-fallback.
   - **Specialty Кава-бар (Coffee & Matcha Lab)** з візуалізацією рівнів напою, вибором об'єму, альтернативного молока, сиропів і підрахунком ціни, ккал та кофеїну.
   - **ШІ-Сомельє десертів** — інтерактивний 3-кроковий тест для персонального підбору топ-3 позицій із каталогу.
4. **`about.html` — Про кондитерську та Галерея:** філософія закладу, HTML5-відео з цеху, повна фільтрована фотогалерея всіх 41 фотографії десертів у форматі WebP та семантичний FAQ (`<details>`).
5. **`contacts.html` — Контакти та Бронювання:** адреса, розклад трьох хвиль випічки, карта Google Maps та форма бронювання столика з клієнтською **RegEx-валідацією** (`+380XXXXXXXXX`, email, ім'я, дата, кількість гостей) і доступними ARIA-станами.

---

## Реалізовані вимоги рівня «Відмінно»

- **Повністю оновлена дизайн-система («Warm Chantilly & Bordeaux Berry» / «Midnight Roast & Champagne Gold»)** із використанням Tailwind CSS (`dark:`), `Playfair Display` + `Manrope`, портретних карток `aspect-[4/5]` та плавних переходів `@view-transition`.
- **Dark / Light Mode** з миттєвою ініціалізацією без миготіння (FOUC), синхронізацією `<meta name="color-scheme">` та збереженням вибору в `localStorage`.
- **Наскрізний кошик покупок (`cart.js`)** у нативному slide-over `<dialog>` зі збереженням у `localStorage`, промокодами (`PARK10`, `MONASTYRYSHCHE`), вибором доставки/самовивозу та швидким оформленням.
- **Робота з Mock-даними (`assets/data/data.json`)** через `fetch()` + `async/await`.
- **WebP-оптимізація** всіх 41 фотографій із реального Instagram-асортименту кондитерської та **WebGL 3D-студія (Three.js)** з автоматичною адаптацією під Dark / Light Mode.
- **SEO, Аналітика та CI/CD:** Open Graph метатеги, `canonical`, `sitemap.xml`, `robots.txt`, JSON-LD `Bakery`, Vercel Web Analytics та GitHub Actions workflow `.github/workflows/deploy.yml`.
