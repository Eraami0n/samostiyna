/* ==========================================================================
   Cafe Park Avenue — Interactive 3D Specialty Coffee Cup (Hero Showcase)
   Three.js + OrbitControls: Cappuccino with Latte Art Rosetta, Ceremonial
   Matcha Latte, and Layered Iced Latte with bobbing 3D ice cubes & straw,
   plus animated 3D rising steam wisps and Light/Dark theme adaptation.
   ========================================================================== */

(function () {
  'use strict';

  const DRINKS = {
    cappuccino: {
      id: 'hero-cappuccino',
      title: 'Specialty Капучино',
      meta: 'Ефіопія Сидамо • 250 мл',
      price: 75,
      image: 'assets/images/coffee-atelier.webp'
    },
    matcha: {
      id: 'hero-matcha',
      title: 'Церемоніальна Матча Лате',
      meta: 'Японська Uji • на вівсяному молоці',
      price: 95,
      image: 'assets/images/coffee-atelier.webp'
    },
    iced: {
      id: 'hero-iced-latte',
      title: 'Айс-латте Карамель',
      meta: 'Подвійний еспресо + лід • 350 мл',
      price: 85,
      image: 'assets/images/coffee-atelier.webp'
    }
  };

  const STATE = {
    initialized: false,
    container: null,
    fallbackEl: null,
    scene: null,
    camera: null,
    renderer: null,
    controls: null,
    drinkRoot: null,
    steamParticles: [],
    iceCubes: [],
    hemiLight: null,
    keyLight: null,
    rimLight: null,
    steamTexture: null,
    clock: null,
    rafId: null,
    resizeObserver: null,
    themeObserver: null,
    currentDrink: 'cappuccino'
  };

  function isDarkTheme() {
    return document.documentElement.classList.contains('dark');
  }

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function toLinearColor(THREE, hex) {
    return new THREE.Color(hex).convertSRGBToLinear();
  }

  function disposeObject3D(obj) {
    if (!obj) return;
    obj.traverse((child) => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((m) => {
          if (m.map && m.map !== STATE.steamTexture) m.map.dispose();
          m.dispose();
        });
      }
    });
  }

  /* ------------------------------------------------------------------------
     Procedural Canvas Textures: Latte Art & Soft Steam Wisp
     ------------------------------------------------------------------------ */
  function createLatteArtTexture(THREE, mode) {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const cx = size / 2;
    const cy = size / 2;

    // Base crema radial gradient
    const bg = ctx.createRadialGradient(cx, cy, 20, cx, cy, size * 0.5);
    if (mode === 'matcha') {
      bg.addColorStop(0, '#6B9E45');
      bg.addColorStop(0.75, '#4F7B32');
      bg.addColorStop(1, '#3D6226');
    } else {
      bg.addColorStop(0, '#9C5C2E');
      bg.addColorStop(0.75, '#763E1B');
      bg.addColorStop(1, '#582B11');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Subtle microfoam ring around rim
    ctx.strokeStyle = 'rgba(255, 248, 236, 0.35)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.44, 0, Math.PI * 2);
    ctx.stroke();

    // Silky ivory microfoam tulip/rosetta latte art
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#FFF7EB';
    ctx.shadowColor = 'rgba(255, 247, 235, 0.35)';
    ctx.shadowBlur = 8;

    // 3 layered tulip petals
    const petals = [
      { y: 58, rx: 112, ry: 66 },
      { y: 0, rx: 94, ry: 56 },
      { y: -58, rx: 68, ry: 44 }
    ];
    petals.forEach((p) => {
      ctx.beginPath();
      ctx.ellipse(0, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Carve inner crema crescent to create tulip wrap
      ctx.save();
      ctx.fillStyle = mode === 'matcha' ? '#5E8E3B' : '#854921';
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.ellipse(0, p.y - p.ry * 0.46, p.rx * 0.72, p.ry * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Top foam heart
    ctx.fillStyle = '#FFF9F0';
    ctx.beginPath();
    ctx.moveTo(0, -56);
    ctx.bezierCurveTo(-48, -96, -54, -142, 0, -118);
    ctx.bezierCurveTo(54, -142, 48, -96, 0, -56);
    ctx.fill();

    // Central pull stem
    ctx.strokeStyle = '#FFF9F0';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -110);
    ctx.lineTo(0, 128);
    ctx.stroke();

    ctx.restore();

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  function createSteamTexture(THREE) {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
    grad.addColorStop(0, 'rgba(255, 250, 244, 0.55)');
    grad.addColorStop(0.45, 'rgba(255, 245, 235, 0.22)');
    grad.addColorStop(1, 'rgba(255, 245, 235, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  /* ------------------------------------------------------------------------
     Build Hot Ceramic Cup (Cappuccino or Matcha)
     ------------------------------------------------------------------------ */
  function buildHotCup(THREE, mode) {
    const group = new THREE.Group();
    const isMatcha = mode === 'matcha';
    const dark = isDarkTheme();

    const porcelainColor = isMatcha ? '#F3EFE6' : dark ? '#FAF4EC' : '#FFFFFF';
    const porcelainMat = new THREE.MeshPhysicalMaterial({
      color: toLinearColor(THREE, porcelainColor),
      roughness: isMatcha ? 0.36 : 0.16,
      metalness: 0.04,
      clearcoat: isMatcha ? 0.35 : 0.85,
      clearcoatRoughness: 0.12
    });

    const goldMat = new THREE.MeshStandardMaterial({
      color: toLinearColor(THREE, '#DDA36A'),
      emissive: toLinearColor(THREE, '#5C3C14'),
      emissiveIntensity: 0.32,
      metalness: 0.52,
      roughness: 0.24
    });

    // Sculpted saucer
    const saucerPts = [
      new THREE.Vector2(0.0, -0.14),
      new THREE.Vector2(0.75, -0.14),
      new THREE.Vector2(1.42, -0.05),
      new THREE.Vector2(1.56, 0.04),
      new THREE.Vector2(1.52, 0.08),
      new THREE.Vector2(1.34, 0.01),
      new THREE.Vector2(0.62, -0.06),
      new THREE.Vector2(0.0, -0.06)
    ];
    const saucer = new THREE.Mesh(new THREE.LatheGeometry(saucerPts, 64), porcelainMat);
    saucer.receiveShadow = true;
    saucer.castShadow = true;
    group.add(saucer);

    // Gold accent rim on saucer
    const saucerRim = new THREE.Mesh(new THREE.TorusGeometry(1.53, 0.014, 10, 64), goldMat);
    saucerRim.rotation.x = Math.PI / 2;
    saucerRim.position.y = 0.06;
    group.add(saucerRim);

    // Tulip cappuccino cup body (outer + inner cavity)
    const cupPts = [
      new THREE.Vector2(0.0, -0.05),
      new THREE.Vector2(0.56, -0.05),
      new THREE.Vector2(0.68, 0.14),
      new THREE.Vector2(0.86, 0.56),
      new THREE.Vector2(0.98, 1.06),
      new THREE.Vector2(1.02, 1.18),
      new THREE.Vector2(0.95, 1.19),
      new THREE.Vector2(0.90, 1.02),
      new THREE.Vector2(0.76, 0.48),
      new THREE.Vector2(0.50, 0.04),
      new THREE.Vector2(0.0, 0.04)
    ];
    const cupMesh = new THREE.Mesh(new THREE.LatheGeometry(cupPts, 64), porcelainMat);
    cupMesh.castShadow = true;
    cupMesh.receiveShadow = true;
    group.add(cupMesh);

    // Gold lip trim on cup
    const cupRim = new THREE.Mesh(new THREE.TorusGeometry(0.985, 0.014, 10, 64), goldMat);
    cupRim.rotation.x = Math.PI / 2;
    cupRim.position.y = 1.185;
    group.add(cupRim);

    // Curved ergonomic cup handle
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.91, 0.96, 0),
      new THREE.Vector3(1.36, 0.94, 0),
      new THREE.Vector3(1.42, 0.56, 0),
      new THREE.Vector3(1.18, 0.28, 0),
      new THREE.Vector3(0.74, 0.24, 0)
    ]);
    const handle = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 32, 0.072, 12, false), porcelainMat);
    handle.castShadow = true;
    group.add(handle);

    // Latte Art Surface Disk
    const latteTex = createLatteArtTexture(THREE, mode);
    const coffeeTop = new THREE.Mesh(
      new THREE.CircleGeometry(0.915, 48),
      new THREE.MeshStandardMaterial({
        map: latteTex,
        roughness: 0.34,
        metalness: 0.02
      })
    );
    coffeeTop.rotation.x = -Math.PI / 2;
    coffeeTop.rotation.z = -0.35;
    coffeeTop.position.y = 1.08;
    group.add(coffeeTop);

    // Brass espresso spoon resting on saucer
    const spoon = new THREE.Group();
    const spoonHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.024, 1.05, 10), goldMat);
    spoonHandle.rotation.z = Math.PI / 2;
    const spoonBowl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), goldMat);
    spoonBowl.scale.set(1.4, 0.26, 0.88);
    spoonBowl.position.set(0.56, -0.01, 0);
    spoon.add(spoonHandle, spoonBowl);
    spoon.position.set(-0.32, 0.03, 1.08);
    spoon.rotation.y = 0.22;
    group.add(spoon);

    // Roasted coffee beans accent on saucer (for cappuccino)
    if (!isMatcha) {
      const beanMat = new THREE.MeshStandardMaterial({
        color: toLinearColor(THREE, '#3C2012'),
        roughness: 0.45
      });
      [
        [0.92, 0.02, 0.72, 0.4],
        [1.06, 0.02, 0.58, -0.6]
      ].forEach(([bx, by, bz, rot]) => {
        const bean = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), beanMat);
        bean.scale.set(1.3, 0.65, 0.85);
        bean.position.set(bx, by, bz);
        bean.rotation.y = rot;
        bean.castShadow = true;
        group.add(bean);
      });
    }

    // Animated 3D Rising Steam Wisps
    STATE.steamParticles = [];
    for (let i = 0; i < 8; i += 1) {
      const mat = new THREE.SpriteMaterial({
        map: STATE.steamTexture,
        transparent: true,
        opacity: 0.35,
        depthWrite: false
      });
      const sprite = new THREE.Sprite(mat);
      const startPhase = i / 8;
      sprite.position.set(
        Math.cos(i * 1.9) * 0.24,
        1.18 + startPhase * 1.15,
        Math.sin(i * 1.9) * 0.24
      );
      sprite.scale.set(0.55, 0.55, 1);
      group.add(sprite);
      STATE.steamParticles.push({
        sprite,
        phase: startPhase,
        seed: i * 1.7
      });
    }

    // Shadow catcher beneath saucer
    const shadowPlane = new THREE.Mesh(
      new THREE.CircleGeometry(2.4, 40),
      new THREE.ShadowMaterial({ opacity: dark ? 0.38 : 0.16 })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.145;
    shadowPlane.receiveShadow = true;
    group.add(shadowPlane);

    return group;
  }

  /* ------------------------------------------------------------------------
     Build Tall Crystal Iced Latte Glass with Bobbing Ice Cubes & Straw
     ------------------------------------------------------------------------ */
  function buildIcedLatte(THREE) {
    const group = new THREE.Group();
    const dark = isDarkTheme();
    STATE.steamParticles = [];
    STATE.iceCubes = [];

    // Translucent crystal glass
    const glassPts = [
      new THREE.Vector2(0.0, -0.12),
      new THREE.Vector2(0.58, -0.12),
      new THREE.Vector2(0.62, 0.0),
      new THREE.Vector2(0.76, 1.56),
      new THREE.Vector2(0.78, 1.62),
      new THREE.Vector2(0.72, 1.62),
      new THREE.Vector2(0.58, 0.04),
      new THREE.Vector2(0.0, 0.04)
    ];
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: toLinearColor(THREE, '#FFFFFF'),
      roughness: 0.08,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide
    });
    const glassMesh = new THREE.Mesh(new THREE.LatheGeometry(glassPts, 56), glassMat);
    glassMesh.renderOrder = 3;
    group.add(glassMesh);

    // Layer 1: Cold creamy milk bottom
    const milkLayer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.56, 0.72, 48),
      new THREE.MeshStandardMaterial({
        color: toLinearColor(THREE, '#F4E4CE'),
        roughness: 0.35
      })
    );
    milkLayer.position.y = 0.42;
    group.add(milkLayer);

    // Layer 2: Rich swirled espresso upper layer
    const espressoLayer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.70, 0.65, 0.54, 48),
      new THREE.MeshStandardMaterial({
        color: toLinearColor(THREE, '#6D3B1D'),
        roughness: 0.25
      })
    );
    espressoLayer.position.y = 1.05;
    group.add(espressoLayer);

    // Cold foam cap
    const foamLayer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.71, 0.70, 0.14, 48),
      new THREE.MeshStandardMaterial({
        color: toLinearColor(THREE, '#FFF6E8'),
        roughness: 0.5
      })
    );
    foamLayer.position.y = 1.38;
    group.add(foamLayer);

    // Floating Translucent 3D Ice Cubes
    const iceMat = new THREE.MeshPhysicalMaterial({
      color: toLinearColor(THREE, '#E9F6FF'),
      roughness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.72
    });
    const iceSpecs = [
      [-0.22, 1.38, 0.16, 0.3, 0.5],
      [0.2, 1.42, -0.12, -0.4, 0.2],
      [0.02, 1.36, -0.24, 0.25, -0.4],
      [-0.14, 1.44, -0.05, 0.5, 0.3]
    ];
    iceSpecs.forEach(([x, y, z, rx, rz], idx) => {
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.24), iceMat);
      cube.position.set(x, y, z);
      cube.rotation.set(rx, idx * 0.9, rz);
      group.add(cube);
      STATE.iceCubes.push({ mesh: cube, baseY: y, phase: idx * 1.5 });
    });

    // Champagne gold reusable metallic straw
    const strawMat = new THREE.MeshStandardMaterial({
      color: toLinearColor(THREE, '#DDA36A'),
      emissive: toLinearColor(THREE, '#5A3A14'),
      emissiveIntensity: 0.32,
      metalness: 0.55,
      roughness: 0.22
    });
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 2.25, 16), strawMat);
    straw.position.set(0.22, 1.08, -0.08);
    straw.rotation.z = -0.18;
    group.add(straw);

    // Coaster beneath iced glass
    const coaster = new THREE.Mesh(
      new THREE.CylinderGeometry(1.08, 1.12, 0.07, 48),
      new THREE.MeshStandardMaterial({
        color: toLinearColor(THREE, dark ? '#2A211D' : '#EFE5D8'),
        roughness: 0.55
      })
    );
    coaster.position.y = -0.16;
    coaster.receiveShadow = true;
    group.add(coaster);

    const coasterRim = new THREE.Mesh(new THREE.TorusGeometry(1.09, 0.015, 10, 56), strawMat);
    coasterRim.rotation.x = Math.PI / 2;
    coasterRim.position.y = -0.125;
    group.add(coasterRim);

    return group;
  }

  /* ------------------------------------------------------------------------
     Rebuild Active Drink
     ------------------------------------------------------------------------ */
  function setDrink(drinkKey) {
    if (!DRINKS[drinkKey]) return;
    STATE.currentDrink = drinkKey;

    if (STATE.initialized && window.THREE) {
      const THREE = window.THREE;
      if (STATE.drinkRoot) {
        STATE.scene.remove(STATE.drinkRoot);
        disposeObject3D(STATE.drinkRoot);
      }
      STATE.drinkRoot =
        drinkKey === 'iced' ? buildIcedLatte(THREE) : buildHotCup(THREE, drinkKey);
      STATE.scene.add(STATE.drinkRoot);

      if (STATE.controls) {
        STATE.controls.target.set(0, drinkKey === 'iced' ? 0.72 : 0.62, 0);
        STATE.controls.update();
      }
    }

    // Update Hero caption UI
    const info = DRINKS[drinkKey];
    const titleEl = document.getElementById('heroCoffeeTitle');
    const metaEl = document.getElementById('heroCoffeeMeta');
    const priceEl = document.getElementById('heroCoffeePrice');
    if (titleEl) titleEl.textContent = info.title;
    if (metaEl) metaEl.textContent = info.meta;
    if (priceEl) priceEl.textContent = `${info.price} ₴`;

    document.querySelectorAll('[data-hero-drink]').forEach((btn) => {
      const active = btn.dataset.heroDrink === drinkKey;
      btn.setAttribute('aria-pressed', String(active));
      btn.classList.toggle('bg-[#7C2D36]', active);
      btn.classList.toggle('dark:bg-[#DDA36A]', active);
      btn.classList.toggle('text-white', active);
      btn.classList.toggle('dark:text-[#120D0B]', active);
      btn.classList.toggle('shadow-sm', active);
      btn.classList.toggle('text-[#1E1410]', !active);
      btn.classList.toggle('dark:text-[#F7F1E8]', !active);
    });
  }

  function syncTheme() {
    if (!STATE.initialized) return;
    const dark = isDarkTheme();
    if (STATE.hemiLight) {
      STATE.hemiLight.color.setHex(dark ? 0xffe6cc : 0xfffaf2);
      STATE.hemiLight.groundColor.setHex(dark ? 0x261a14 : 0xdccbb8);
      STATE.hemiLight.intensity = dark ? 0.85 : 0.95;
    }
    if (STATE.rimLight) {
      STATE.rimLight.intensity = dark ? 1.05 : 0.62;
    }
    setDrink(STATE.currentDrink);
  }

  function handleResize() {
    if (!STATE.initialized || !STATE.container || !STATE.renderer || !STATE.camera) return;
    const rect = STATE.container.getBoundingClientRect();
    const w = Math.max(240, Math.floor(rect.width));
    const h = Math.max(260, Math.floor(rect.height));
    STATE.camera.aspect = w / h;
    STATE.camera.updateProjectionMatrix();
    STATE.renderer.setSize(w, h, false);
  }

  function animate() {
    if (!STATE.initialized) return;
    STATE.rafId = window.requestAnimationFrame(animate);

    const elapsed = STATE.clock ? STATE.clock.getElapsedTime() : 0;
    const reduced = prefersReducedMotion();

    if (STATE.controls) {
      STATE.controls.autoRotate = !reduced;
      STATE.controls.update();
    }

    // Animate rising 3D steam wisps
    if (STATE.steamParticles.length && !reduced) {
      STATE.steamParticles.forEach((p) => {
        const cycle = (p.phase + elapsed * 0.22) % 1;
        p.sprite.position.y = 1.18 + cycle * 1.25;
        p.sprite.position.x = Math.sin(elapsed * 1.4 + p.seed) * (0.14 + cycle * 0.22);
        p.sprite.position.z = Math.cos(elapsed * 1.2 + p.seed) * (0.12 + cycle * 0.18);
        const s = 0.42 + cycle * 0.65;
        p.sprite.scale.set(s, s, 1);
        const fade = cycle < 0.2 ? cycle / 0.2 : 1 - (cycle - 0.2) / 0.8;
        p.sprite.material.opacity = fade * (isDarkTheme() ? 0.36 : 0.48);
      });
    }

    // Gently bob ice cubes in Iced Latte
    if (STATE.iceCubes.length && !reduced) {
      STATE.iceCubes.forEach((c) => {
        c.mesh.position.y = c.baseY + Math.sin(elapsed * 2.1 + c.phase) * 0.025;
        c.mesh.rotation.y += 0.002;
      });
    }

    STATE.renderer.render(STATE.scene, STATE.camera);
  }

  function init() {
    const container = document.getElementById('heroCoffee3dViewport');
    const fallbackEl = document.getElementById('heroCoffeeFallback');
    if (!container || STATE.initialized) return false;

    STATE.container = container;
    STATE.fallbackEl = fallbackEl;

    if (!window.THREE || !window.THREE.OrbitControls) {
      return false;
    }

    const THREE = window.THREE;
    try {
      const rect = container.getBoundingClientRect();
      const width = Math.max(280, Math.floor(rect.width || 420));
      const height = Math.max(280, Math.floor(rect.height || 340));

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance'
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.domElement.className = 'w-full h-full block cursor-grab active:cursor-grabbing touch-pan-y';
      renderer.domElement.setAttribute(
        'aria-label',
        'Інтерактивна 3D-чашка specialty кави Cafe Park Avenue. Перетягніть для обертання на 360 градусів.'
      );

      container.textContent = '';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 30);
      camera.position.set(0.45, 2.25, 4.15);

      const controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.enablePan = false;
      controls.enableZoom = false; // Never hijack page vertical scroll on Hero
      controls.minPolarAngle = 0.38;
      controls.maxPolarAngle = Math.PI * 0.46;
      controls.autoRotate = !prefersReducedMotion();
      controls.autoRotateSpeed = 1.15;
      controls.target.set(0, 0.62, 0);
      controls.update();

      controls.addEventListener('start', () => {
        const hint = document.getElementById('heroCoffeeDragHint');
        if (hint) hint.classList.add('opacity-0', 'pointer-events-none');
      });

      const hemiLight = new THREE.HemisphereLight(0xfffaf2, 0xdccbb8, 0.92);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xfff4e4, 1.15);
      keyLight.position.set(3.2, 5.2, 3.6);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      keyLight.shadow.bias = -0.0005;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xf6c98e, 0.72);
      rimLight.position.set(-3.5, 2.8, -3.0);
      scene.add(rimLight);

      STATE.steamTexture = createSteamTexture(THREE);
      STATE.scene = scene;
      STATE.camera = camera;
      STATE.renderer = renderer;
      STATE.controls = controls;
      STATE.hemiLight = hemiLight;
      STATE.keyLight = keyLight;
      STATE.rimLight = rimLight;
      STATE.clock = new THREE.Clock();
      STATE.initialized = true;

      if (fallbackEl) fallbackEl.classList.add('hidden');
      container.classList.remove('hidden');

      setDrink('cappuccino');
      animate();

      // Drink switcher buttons
      document.querySelectorAll('[data-hero-drink]').forEach((btn) => {
        btn.addEventListener('click', () => setDrink(btn.dataset.heroDrink));
      });

      // Quick add active 3D drink to cart
      const addBtn = document.getElementById('heroCoffeeAddBtn');
      if (addBtn) {
        addBtn.addEventListener('click', () => {
          const d = DRINKS[STATE.currentDrink];
          if (!d) return;
          window.ParkAvenueCart?.addItem({
            key: d.id,
            id: Date.now(),
            title: d.title,
            subtitle: d.meta,
            price: d.price,
            qty: 1,
            image: d.image
          });
        });
      }

      if (window.ResizeObserver) {
        STATE.resizeObserver = new ResizeObserver(() => handleResize());
        STATE.resizeObserver.observe(container);
      } else {
        window.addEventListener('resize', handleResize);
      }

      if (window.MutationObserver) {
        STATE.themeObserver = new MutationObserver(() => syncTheme());
        STATE.themeObserver.observe(document.documentElement, {
          attributes: true,
          attributeFilter: ['class']
        });
      }

      return true;
    } catch (err) {
      if (fallbackEl) fallbackEl.classList.remove('hidden');
      return false;
    }
  }

  window.ParkAvenueCoffee3D = {
    init,
    setDrink,
    isReady: () => STATE.initialized
  };

  document.addEventListener('DOMContentLoaded', init);
})();
