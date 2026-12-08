/* ==========================================================================
   Cafe Park Avenue — Interactive 3D Cake Studio (Three.js + OrbitControls)
   Real-time procedural patisserie cake: 1 & 2 tiers, velvet/mirror/cream-cheese
   PBR materials, 3D cutaway slice with live sponge & cream layers, berries,
   French macarons, 24K gold leaf, animated flickering candles & chocolate plaque.
   ========================================================================== */

(function () {
  'use strict';

  const STATE = {
    initialized: false,
    failed: false,
    container: null,
    fallbackEl: null,
    scene: null,
    camera: null,
    renderer: null,
    controls: null,
    cakeRoot: null,
    standGroup: null,
    candleLight: null,
    ambientLight: null,
    hemiLight: null,
    keyLight: null,
    rimLight: null,
    flames: [],
    rafId: null,
    clock: null,
    sliceMode: false,
    autoRotate: true,
    resizeObserver: null,
    themeObserver: null,
    textures: {},
    config: {
      baseColor: '#F3DFB8',
      creamColor: '#C95D6D',
      coatingColor: '#F8F3EC',
      coatingId: 'cream-cheese',
      weightKg: 1.5,
      decors: ['berries'],
      inscription: ''
    }
  };

  function isDarkTheme() {
    return document.documentElement.classList.contains('dark');
  }

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /* ------------------------------------------------------------------------
     Procedural Canvas Textures (Velvet grain, Cream spatula, Chocolate Plaque)
     ------------------------------------------------------------------------ */
  function createNoiseBumpTexture(THREE, grainScale, horizontalStreaks) {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const imgData = ctx.createImageData(size, size);
    const data = imgData.data;

    for (let y = 0; y < size; y += 1) {
      const streak = horizontalStreaks ? Math.sin(y * 0.45) * 14 : 0;
      for (let x = 0; x < size; x += 1) {
        const idx = (y * size + x) * 4;
        const n = (Math.random() - 0.5) * grainScale + 128 + streak;
        const v = Math.max(0, Math.min(255, Math.round(n)));
        data[idx] = v;
        data[idx + 1] = v;
        data[idx + 2] = v;
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(imgData, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    return tex;
  }

  function createPlaqueTexture(THREE, text) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');

    // Rich tempered dark chocolate gradient
    const grad = ctx.createLinearGradient(0, 0, 512, 192);
    grad.addColorStop(0, '#2B1810');
    grad.addColorStop(0.5, '#3D2217');
    grad.addColorStop(1, '#24130C');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 192);

    // Gold inner frame
    ctx.strokeStyle = '#DDA36A';
    ctx.lineWidth = 6;
    ctx.strokeRect(14, 14, 484, 164);

    // Corner filigree dots
    ctx.fillStyle = '#F5C96B';
    [
      [26, 26],
      [486, 26],
      [26, 166],
      [486, 166]
    ].forEach(([cx, cy]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // Gold calligraphy text
    const safeText = (text || '').trim().slice(0, 50);
    ctx.fillStyle = '#F7DFB0';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const fontSize = safeText.length > 26 ? 26 : safeText.length > 16 ? 32 : 40;
    ctx.font = `italic 700 ${fontSize}px "Playfair Display", Georgia, serif`;

    // Wrap into max 2 lines if long
    if (safeText.length > 22 && safeText.includes(' ')) {
      const words = safeText.split(/\s+/);
      const mid = Math.ceil(words.length / 2);
      const line1 = words.slice(0, mid).join(' ');
      const line2 = words.slice(mid).join(' ');
      ctx.fillText(line1, 256, 74, 440);
      ctx.fillText(line2, 256, 122, 440);
    } else {
      ctx.fillText(safeText, 256, 98, 440);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  /* ------------------------------------------------------------------------
     Memory Cleanup Helper
     ------------------------------------------------------------------------ */
  function disposeObject3D(obj) {
    if (!obj) return;
    obj.traverse((child) => {
      if (child.geometry) {
        child.geometry.dispose();
      }
      if (child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((m) => {
          if (m.map && m.map !== STATE.textures.velvet && m.map !== STATE.textures.cream) {
            m.map.dispose();
          }
          m.dispose();
        });
      }
    });
  }

  function toLinearColor(THREE, hex) {
    return new THREE.Color(hex).convertSRGBToLinear();
  }

  /* ------------------------------------------------------------------------
     Materials Factory
     ------------------------------------------------------------------------ */
  function createCoatingMaterial(THREE, coatingId, colorHex) {
    const color = toLinearColor(THREE, colorHex || '#F8F3EC');
    if (coatingId === 'velvet-berry') {
      return new THREE.MeshStandardMaterial({
        color,
        roughness: 0.9,
        metalness: 0.02,
        bumpMap: STATE.textures.velvet,
        bumpScale: 0.032
      });
    }
    if (coatingId === 'mirror-caramel') {
      return new THREE.MeshPhysicalMaterial({
        color,
        roughness: 0.14,
        metalness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        reflectivity: 0.95
      });
    }
    // cream-cheese satin finish
    return new THREE.MeshStandardMaterial({
      color,
      roughness: 0.56,
      metalness: 0.02,
      bumpMap: STATE.textures.cream,
      bumpScale: 0.014
    });
  }

  /* ------------------------------------------------------------------------
     Build Ceramic Pedestal Stand
     ------------------------------------------------------------------------ */
  function buildCakeStand(THREE) {
    const group = new THREE.Group();
    const dark = isDarkTheme();

    // Sculpted ceramic profile via LatheGeometry
    const points = [
      new THREE.Vector2(0.0, -0.76),
      new THREE.Vector2(0.88, -0.76),
      new THREE.Vector2(0.84, -0.68),
      new THREE.Vector2(0.55, -0.62),
      new THREE.Vector2(0.24, -0.45),
      new THREE.Vector2(0.20, -0.22),
      new THREE.Vector2(0.42, -0.10),
      new THREE.Vector2(1.72, -0.07),
      new THREE.Vector2(1.80, 0.0),
      new THREE.Vector2(1.74, 0.04),
      new THREE.Vector2(1.62, 0.01),
      new THREE.Vector2(0.0, 0.01)
    ];

    const standGeo = new THREE.LatheGeometry(points, 64);
    const standMat = new THREE.MeshPhysicalMaterial({
      color: dark ? 0x2a211d : 0xfaf5ee,
      roughness: 0.24,
      metalness: 0.05,
      clearcoat: 0.6,
      clearcoatRoughness: 0.2
    });
    const standMesh = new THREE.Mesh(standGeo, standMat);
    standMesh.receiveShadow = true;
    standMesh.castShadow = true;
    group.add(standMesh);

    // Subtle champagne gold rim
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xdda36a,
      roughness: 0.25,
      metalness: 0.88
    });
    const rimRing = new THREE.Mesh(new THREE.TorusGeometry(1.76, 0.018, 12, 72), goldMat);
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = 0.02;
    group.add(rimRing);

    // Subtle shadow catcher plane beneath pedestal
    const shadowPlane = new THREE.Mesh(
      new THREE.CircleGeometry(3.2, 48),
      new THREE.ShadowMaterial({ opacity: dark ? 0.35 : 0.16 })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.765;
    shadowPlane.receiveShadow = true;
    group.add(shadowPlane);

    return group;
  }

  /* ------------------------------------------------------------------------
     Build a Single Cake Tier (Full 360° or 3D Cutaway Slice with Layers!)
     ------------------------------------------------------------------------ */
  function buildTierGroup(THREE, opts) {
    const {
      radius,
      height,
      yOffset,
      coatingMat,
      spongeColor,
      creamColor,
      coatingId,
      sliceMode
    } = opts;

    const tierGroup = new THREE.Group();
    tierGroup.position.y = yOffset;

    const wedgeAngle = sliceMode ? Math.PI * 0.44 : 0; // ~79 degrees cutaway
    const thetaStart = sliceMode ? wedgeAngle * 0.5 : 0;
    const thetaLength = Math.PI * 2 - wedgeAngle;

    // Main outer cake body
    const bodyGeo = new THREE.CylinderGeometry(
      radius,
      radius * 1.015,
      height,
      64,
      1,
      false,
      thetaStart,
      thetaLength
    );
    const bodyMesh = new THREE.Mesh(bodyGeo, coatingMat);
    bodyMesh.position.y = height / 2;
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    tierGroup.add(bodyMesh);

    // Slightly rounded top bevel ring (only on full 360° cake so cutaway stays razor-clean)
    if (!sliceMode) {
      const bevelGeo = new THREE.TorusGeometry(radius - 0.035, 0.038, 12, 64, Math.PI * 2);
      const bevelMesh = new THREE.Mesh(bevelGeo, coatingMat);
      bevelMesh.rotation.x = Math.PI / 2;
      bevelMesh.position.y = height - 0.01;
      tierGroup.add(bevelMesh);
    }

    // Exposed Interior Layers when 3D Slice / Cutaway mode is active
    if (sliceMode) {
      const spongeMat = new THREE.MeshStandardMaterial({
        color: toLinearColor(THREE, spongeColor),
        roughness: 0.94,
        metalness: 0.0,
        bumpMap: STATE.textures.velvet,
        bumpScale: 0.035
      });
      const creamMat = new THREE.MeshStandardMaterial({
        color: toLinearColor(THREE, creamColor),
        roughness: 0.45,
        metalness: 0.02
      });

      const layers = [
        { h: 0.22, mat: spongeMat },
        { h: 0.14, mat: creamMat },
        { h: 0.22, mat: spongeMat },
        { h: 0.14, mat: creamMat },
        { h: 0.22, mat: spongeMat }
      ];
      const totalFrac = layers.reduce((s, l) => s + l.h, 0);
      const innerR = radius - 0.032;
      const innerH = height - 0.04;

      const cutAngles = [thetaStart, thetaStart + thetaLength];
      cutAngles.forEach((angle, sideIdx) => {
        const faceGroup = new THREE.Group();
        let curY = 0.02;

        // Backing coating rim on cut face
        const coatFrame = new THREE.Mesh(
          new THREE.PlaneGeometry(radius, height),
          coatingMat
        );
        coatFrame.position.set(radius / 2, height / 2, sideIdx === 0 ? -0.002 : 0.002);
        if (sideIdx === 1) coatFrame.rotation.y = Math.PI;
        faceGroup.add(coatFrame);

        layers.forEach((layer) => {
          const lh = (layer.h / totalFrac) * innerH;
          const plane = new THREE.Mesh(new THREE.PlaneGeometry(innerR, lh), layer.mat);
          plane.position.set(innerR / 2, curY + lh / 2, sideIdx === 0 ? 0.004 : -0.004);
          if (sideIdx === 1) plane.rotation.y = Math.PI;
          faceGroup.add(plane);
          curY += lh;
        });

        // Orient cut face to match CylinderGeometry theta convention (sin(theta), cos(theta))
        faceGroup.rotation.y = angle - Math.PI / 2;
        tierGroup.add(faceGroup);
      });
    }

    // Piped cream pearl border at base of tier
    const pearlMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(coatingId === 'velvet-berry' ? '#F8F3EC' : '#FFFDF9'),
      roughness: 0.42,
      metalness: 0.02
    });
    const pearlCount = Math.round(radius * 32);
    const pearlGeo = new THREE.SphereGeometry(0.052, 10, 10);
    for (let i = 0; i < pearlCount; i += 1) {
      const a = (i / pearlCount) * Math.PI * 2;
      if (sliceMode && (a < thetaStart || a > thetaStart + thetaLength)) continue;
      const pearl = new THREE.Mesh(pearlGeo, pearlMat);
      pearl.position.set(
        Math.sin(a) * (radius + 0.022),
        0.042,
        Math.cos(a) * (radius + 0.022)
      );
      pearl.scale.set(1, 0.85, 1);
      pearl.castShadow = true;
      tierGroup.add(pearl);
    }

    // Glossy caramel/chocolate drip crown for mirror-caramel coating
    if (coatingId === 'mirror-caramel') {
      const dripMat = new THREE.MeshPhysicalMaterial({
        color: toLinearColor(THREE, '#4A200E'),
        roughness: 0.12,
        metalness: 0.06,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05
      });
      const dripCount = Math.round(radius * 22);
      for (let i = 0; i < dripCount; i += 1) {
        const a = (i / dripCount) * Math.PI * 2;
        if (sliceMode && (a < thetaStart + 0.06 || a > thetaStart + thetaLength - 0.06)) continue;
        const dripLen = height * (0.18 + ((i * 37) % 10) * 0.032);
        const dripR = 0.034;
        const cyl = new THREE.Mesh(
          new THREE.CylinderGeometry(dripR * 0.8, dripR, dripLen, 8),
          dripMat
        );
        const x = Math.sin(a) * (radius + 0.008);
        const z = Math.cos(a) * (radius + 0.008);
        cyl.position.set(x, height - dripLen / 2 - 0.01, z);
        tierGroup.add(cyl);

        const drop = new THREE.Mesh(new THREE.SphereGeometry(dripR * 1.15, 10, 10), dripMat);
        drop.position.set(x, height - dripLen - 0.01, z);
        tierGroup.add(drop);
      }
    }

    return tierGroup;
  }

  /* ------------------------------------------------------------------------
     Build 3D Decors: Berries, Macarons, 24K Gold Leaf, Animated Candles, Plaque
     ------------------------------------------------------------------------ */
  function buildBerriesDecor(THREE, topRadius, topY, sliceMode) {
    const group = new THREE.Group();
    const raspMat1 = new THREE.MeshStandardMaterial({ color: toLinearColor(THREE, '#8F1D2C'), roughness: 0.44 });
    const raspMat2 = new THREE.MeshStandardMaterial({ color: toLinearColor(THREE, '#B91C3C'), roughness: 0.38 });
    const blueMat = new THREE.MeshStandardMaterial({ color: toLinearColor(THREE, '#1E254F'), roughness: 0.32, metalness: 0.05 });
    const mintMat = new THREE.MeshStandardMaterial({ color: toLinearColor(THREE, '#2E6B3A'), roughness: 0.52, side: THREE.DoubleSide });

    const ringR = topRadius * 0.68;
    const count = 14;
    const startAngle = sliceMode ? 0.85 : 0;
    const endAngle = sliceMode ? Math.PI * 2 - 0.85 : Math.PI * 2;

    for (let i = 0; i < count; i += 1) {
      const t = i / count;
      const angle = startAngle + t * (endAngle - startAngle);
      const rJitter = ringR + (i % 2 === 0 ? 0.05 : -0.05);
      const bx = Math.sin(angle) * rJitter;
      const bz = Math.cos(angle) * rJitter;

      if (i % 3 !== 2) {
        // Raspberry cluster
        const berry = new THREE.Group();
        const mat = i % 2 === 0 ? raspMat1 : raspMat2;
        const core = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), mat);
        core.scale.set(1, 1.18, 1);
        berry.add(core);
        for (let d = 0; d < 6; d += 1) {
          const da = (d / 6) * Math.PI * 2;
          const drupe = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), mat);
          drupe.position.set(Math.cos(da) * 0.055, (d % 2) * 0.03, Math.sin(da) * 0.055);
          berry.add(drupe);
        }
        berry.position.set(bx, topY + 0.08, bz);
        berry.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.25;
        berry.castShadow = true;
        group.add(berry);
      } else {
        // Blueberry + mint leaf
        const blue = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 12), blueMat);
        blue.scale.set(1, 0.86, 1);
        blue.position.set(bx, topY + 0.06, bz);
        blue.castShadow = true;
        group.add(blue);

        const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.11, 8), mintMat);
        leaf.scale.set(1.3, 0.58, 1);
        leaf.position.set(bx * 1.07, topY + 0.04, bz * 1.07);
        leaf.rotation.x = -Math.PI / 2 + 0.25;
        leaf.rotation.z = angle;
        group.add(leaf);
      }
    }
    return group;
  }

  function buildMacaronsDecor(THREE, topRadius, topY, sliceMode) {
    const group = new THREE.Group();
    const palette = [0xe8a5b2, 0x9cb887, 0xe4b986, 0xf2e4cf, 0xc76b7b];
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xfff8ee, roughness: 0.45 });

    const count = 5;
    const macR = topRadius * 0.72;
    for (let i = 0; i < count; i += 1) {
      const angle = sliceMode
        ? 1.05 + (i / (count - 1)) * (Math.PI * 2 - 2.1)
        : (i / count) * Math.PI * 2 + 0.35;

      const mac = new THREE.Group();
      const shellMat = new THREE.MeshPhysicalMaterial({
        color: palette[i % palette.length],
        roughness: 0.35,
        clearcoat: 0.3
      });

      const shellGeo = new THREE.SphereGeometry(0.135, 16, 10);
      const topShell = new THREE.Mesh(shellGeo, shellMat);
      topShell.scale.set(1, 0.42, 1);
      topShell.position.y = 0.055;

      const botShell = new THREE.Mesh(shellGeo, shellMat);
      botShell.scale.set(1, 0.42, 1);
      botShell.position.y = -0.055;

      const filling = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.055, 16), creamMat);

      mac.add(topShell, botShell, filling);
      mac.position.set(Math.sin(angle) * macR, topY + 0.125, Math.cos(angle) * macR);
      mac.rotation.y = angle;
      mac.rotation.z = 0.52;
      mac.castShadow = true;
      group.add(mac);
    }
    return group;
  }

  function buildGoldLeafDecor(THREE, radius, height, yOffset, sliceMode) {
    const group = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({
      color: toLinearColor(THREE, '#F5C451'),
      emissive: toLinearColor(THREE, '#7A520B'),
      emissiveIntensity: 0.55,
      metalness: 0.48,
      roughness: 0.24,
      side: THREE.DoubleSide
    });

    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0.05);
    leafShape.lineTo(0.04, 0.01);
    leafShape.lineTo(0.02, -0.05);
    leafShape.lineTo(-0.035, -0.02);
    leafShape.closePath();
    const leafGeo = new THREE.ShapeGeometry(leafShape);

    const flakes = 14;
    for (let i = 0; i < flakes; i += 1) {
      const angle = sliceMode
        ? 0.9 + (i / flakes) * (Math.PI * 2 - 1.8)
        : (i / flakes) * Math.PI * 2 + 0.2;
      const scale = 0.8 + (i % 3) * 0.32;
      const flake = new THREE.Mesh(leafGeo, goldMat);
      flake.scale.set(scale, scale, 1);
      const fy = yOffset + height * (0.24 + ((i * 19) % 10) * 0.06);
      flake.position.set(
        Math.sin(angle) * (radius + 0.016),
        fy,
        Math.cos(angle) * (radius + 0.016)
      );
      flake.rotation.y = angle;
      flake.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.45;
      group.add(flake);
    }
    return group;
  }

  function buildCandlesDecor(THREE, topRadius, topY, hasPlaque) {
    const group = new THREE.Group();
    STATE.flames = [];

    const candleColors = ['#F7EDE2', '#DDA36A', '#E8A5B2', '#DDA36A', '#F7EDE2'];
    const holderMat = new THREE.MeshStandardMaterial({
      color: toLinearColor(THREE, '#DDA36A'),
      emissive: toLinearColor(THREE, '#5A3B12'),
      emissiveIntensity: 0.35,
      metalness: 0.5,
      roughness: 0.26
    });
    const wickMat = new THREE.MeshBasicMaterial({ color: 0x1a1410 });
    const flameOuterMat = new THREE.MeshBasicMaterial({
      color: 0xff9f2e,
      transparent: true,
      opacity: 0.94
    });
    const flameInnerMat = new THREE.MeshBasicMaterial({ color: 0xfff4c2 });

    const ringR = Math.min(0.42, topRadius * 0.4);
    const count = 5;

    for (let i = 0; i < count; i += 1) {
      // Arrange behind plaque in a clean arc when inscription plaque is active
      const angle = hasPlaque
        ? Math.PI * 0.62 + (i / (count - 1)) * Math.PI * 0.76
        : (i / count) * Math.PI * 2 + 0.4;
      const cx = Math.sin(angle) * ringR;
      const cz = Math.cos(angle) * ringR;
      const cHeight = 0.44 + (i % 2) * 0.08;

      const candle = new THREE.Group();
      candle.position.set(cx, topY, cz);

      const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.055, 0.04, 12), holderMat);
      holder.position.y = 0.02;
      candle.add(holder);

      const wax = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.034, cHeight, 12),
        new THREE.MeshStandardMaterial({ color: toLinearColor(THREE, candleColors[i % candleColors.length]), roughness: 0.4 })
      );
      wax.position.y = cHeight / 2 + 0.02;
      wax.castShadow = true;
      candle.add(wax);

      const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.045, 6), wickMat);
      wick.position.y = cHeight + 0.04;
      candle.add(wick);

      const flameGroup = new THREE.Group();
      flameGroup.position.y = cHeight + 0.1;

      const outer = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), flameOuterMat);
      outer.scale.set(0.85, 1.85, 0.85);
      const inner = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), flameInnerMat);
      inner.scale.set(0.75, 1.5, 0.75);
      inner.position.y = -0.012;

      flameGroup.add(outer, inner);
      candle.add(flameGroup);
      STATE.flames.push({ group: flameGroup, phase: i * 1.4 });
      group.add(candle);
    }

    return group;
  }

  function buildInscriptionPlaque(THREE, text, topRadius, topY) {
    const clean = (text || '').trim();
    if (!clean) return null;

    const tex = createPlaqueTexture(THREE, clean);
    tex.encoding = THREE.sRGBEncoding;
    const darkChocMat = new THREE.MeshStandardMaterial({ color: toLinearColor(THREE, '#2B1810'), roughness: 0.35 });
    const frontMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.32 });

    const plaqueW = Math.min(1.08, topRadius * 0.96);
    const plaqueH = plaqueW * 0.375;
    const plaqueGeo = new THREE.BoxGeometry(plaqueW, plaqueH, 0.035);
    const materials = [darkChocMat, darkChocMat, darkChocMat, darkChocMat, frontMat, darkChocMat];
    const plaque = new THREE.Mesh(plaqueGeo, materials);

    plaque.position.set(0, topY + plaqueH * 0.5, topRadius * 0.36);
    plaque.rotation.x = -0.28;
    plaque.castShadow = true;
    return plaque;
  }

  /* ------------------------------------------------------------------------
     Rebuild Entire Cake Mesh from STATE.config
     ------------------------------------------------------------------------ */
  function rebuildCake() {
    if (!STATE.initialized || !window.THREE) return;
    const THREE = window.THREE;

    if (STATE.cakeRoot) {
      STATE.scene.remove(STATE.cakeRoot);
      disposeObject3D(STATE.cakeRoot);
    }

    STATE.flames = [];
    const root = new THREE.Group();
    const cfg = STATE.config;
    const weight = Number(cfg.weightKg) || 1.5;
    const isTwoTier = weight >= 5.0;

    // Proportional sizing based on weight
    const scaleFactor =
      weight <= 1.5 ? 0.92 : weight <= 2.0 ? 1.0 : weight <= 2.5 ? 1.08 : weight <= 3.5 ? 1.16 : 1.18;

    const baseRadius = 1.18 * scaleFactor;
    const baseHeight = isTwoTier ? 0.88 : 0.96 * (0.94 + (scaleFactor - 0.92) * 0.35);

    const coatingMat = createCoatingMaterial(THREE, cfg.coatingId, cfg.coatingColor);

    // Bottom Tier
    const tier1 = buildTierGroup(THREE, {
      radius: baseRadius,
      height: baseHeight,
      yOffset: 0.015,
      coatingMat,
      spongeColor: cfg.baseColor,
      creamColor: cfg.creamColor,
      coatingId: cfg.coatingId,
      sliceMode: STATE.sliceMode
    });
    root.add(tier1);

    let topRadius = baseRadius;
    let topY = 0.015 + baseHeight;

    // Upper Tier for 5.0 kg Banquet Cake
    if (isTwoTier) {
      const tier2Radius = baseRadius * 0.66;
      const tier2Height = 0.74;
      const tier2 = buildTierGroup(THREE, {
        radius: tier2Radius,
        height: tier2Height,
        yOffset: topY,
        coatingMat,
        spongeColor: cfg.baseColor,
        creamColor: cfg.creamColor,
        coatingId: cfg.coatingId,
        sliceMode: STATE.sliceMode
      });
      root.add(tier2);
      topRadius = tier2Radius;
      topY += tier2Height;
    }

    const decorSet = new Set(cfg.decors || []);

    if (decorSet.has('berries')) {
      root.add(buildBerriesDecor(THREE, topRadius, topY, STATE.sliceMode));
      if (isTwoTier) {
        // Accent berries along lower tier ledge
        root.add(buildBerriesDecor(THREE, baseRadius * 1.16, 0.015 + baseHeight, STATE.sliceMode));
      }
    }

    if (decorSet.has('macarons')) {
      root.add(buildMacaronsDecor(THREE, topRadius, topY, STATE.sliceMode));
    }

    if (decorSet.has('gold')) {
      root.add(buildGoldLeafDecor(THREE, baseRadius, baseHeight, 0.015, STATE.sliceMode));
      if (isTwoTier) {
        root.add(buildGoldLeafDecor(THREE, topRadius, 0.74, 0.015 + baseHeight, STATE.sliceMode));
      }
    }

    const hasPlaque = Boolean(cfg.inscription && cfg.inscription.trim());
    const hasCandles = decorSet.has('candles');
    if (hasCandles) {
      root.add(buildCandlesDecor(THREE, topRadius, topY, hasPlaque));
    }

    if (STATE.candleLight) {
      STATE.candleLight.intensity = hasCandles ? 1.35 : 0;
      STATE.candleLight.position.set(0, topY + 0.75, 0);
    }

    if (hasPlaque) {
      const plaque = buildInscriptionPlaque(THREE, cfg.inscription, topRadius, topY);
      if (plaque) root.add(plaque);
    }

    // Center vertical look target based on 1 vs 2 tiers
    if (STATE.controls) {
      STATE.controls.target.set(0, isTwoTier ? 0.82 : 0.45, 0);
      STATE.controls.update();
    }

    STATE.cakeRoot = root;
    STATE.scene.add(root);
  }

  /* ------------------------------------------------------------------------
     Theme Sync (Light / Dark Studio Lighting)
     ------------------------------------------------------------------------ */
  function syncTheme() {
    if (!STATE.initialized || !window.THREE) return;
    const THREE = window.THREE;
    const dark = isDarkTheme();

    if (STATE.hemiLight) {
      STATE.hemiLight.color.setHex(dark ? 0xffe4c4 : 0xfffaf2);
      STATE.hemiLight.groundColor.setHex(dark ? 0x261a14 : 0xdccbb8);
      STATE.hemiLight.intensity = dark ? 0.82 : 0.95;
    }
    if (STATE.keyLight) {
      STATE.keyLight.intensity = dark ? 1.15 : 1.05;
    }
    if (STATE.rimLight) {
      STATE.rimLight.intensity = dark ? 0.95 : 0.55;
    }
    if (STATE.standGroup) {
      STATE.scene.remove(STATE.standGroup);
      disposeObject3D(STATE.standGroup);
      STATE.standGroup = buildCakeStand(THREE);
      STATE.scene.add(STATE.standGroup);
    }
  }

  /* ------------------------------------------------------------------------
     Resize & Render Loop
     ------------------------------------------------------------------------ */
  function handleResize() {
    if (!STATE.initialized || !STATE.container || !STATE.renderer || !STATE.camera) return;
    const rect = STATE.container.getBoundingClientRect();
    const w = Math.max(240, Math.floor(rect.width));
    const h = Math.max(240, Math.floor(rect.height));
    STATE.camera.aspect = w / h;
    STATE.camera.updateProjectionMatrix();
    STATE.renderer.setSize(w, h, false);
  }

  function animate() {
    if (!STATE.initialized) return;
    STATE.rafId = window.requestAnimationFrame(animate);

    const elapsed = STATE.clock ? STATE.clock.getElapsedTime() : 0;

    if (STATE.controls) {
      STATE.controls.autoRotate = STATE.autoRotate && !prefersReducedMotion();
      STATE.controls.update();
    }

    // Flicker candle flames organically
    if (STATE.flames.length) {
      STATE.flames.forEach((f) => {
        const s = 1 + Math.sin(elapsed * 11 + f.phase) * 0.1 + Math.cos(elapsed * 17 + f.phase) * 0.06;
        f.group.scale.set(0.95 + (s - 1) * 0.5, s, 0.95 + (s - 1) * 0.5);
        f.group.rotation.z = Math.sin(elapsed * 7 + f.phase) * 0.09;
      });
      if (STATE.candleLight && STATE.candleLight.intensity > 0) {
        STATE.candleLight.intensity = 1.25 + Math.sin(elapsed * 13) * 0.16;
      }
    }

    STATE.renderer.render(STATE.scene, STATE.camera);
  }

  /* ------------------------------------------------------------------------
     Public API
     ------------------------------------------------------------------------ */
  function init(containerId, fallbackId) {
    if (STATE.initialized) return true;
    const container = document.getElementById(containerId);
    const fallbackEl = fallbackId ? document.getElementById(fallbackId) : null;
    if (!container) return false;

    STATE.container = container;
    STATE.fallbackEl = fallbackEl;

    if (!window.THREE || !window.THREE.OrbitControls) {
      STATE.failed = true;
      return false;
    }

    const THREE = window.THREE;
    try {
      const rect = container.getBoundingClientRect();
      const width = Math.max(280, Math.floor(rect.width || 360));
      const height = Math.max(280, Math.floor(rect.height || 320));

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance'
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.domElement.className = 'w-full h-full block cursor-grab active:cursor-grabbing touch-none';
      renderer.domElement.setAttribute('aria-label', 'Інтерактивна 3D-модель вашого торта. Перетягніть для обертання на 360 градусів.');

      container.textContent = '';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
      camera.position.set(0.3, 2.25, 4.65);

      const controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.enablePan = false;
      controls.minDistance = 2.8;
      controls.maxDistance = 7.2;
      controls.minPolarAngle = 0.35;
      controls.maxPolarAngle = Math.PI * 0.48;
      controls.autoRotate = !prefersReducedMotion();
      controls.autoRotateSpeed = 1.35;
      controls.target.set(0, 0.45, 0);
      controls.update();

      // Hide drag hint on first user interaction
      controls.addEventListener('start', () => {
        const hint = document.getElementById('cake3dDragHint');
        if (hint) hint.classList.add('opacity-0', 'pointer-events-none');
      });

      // Studio 3-Point Lighting
      const hemiLight = new THREE.HemisphereLight(0xfffaf2, 0xdccbb8, 0.92);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xfff4e4, 1.08);
      keyLight.position.set(3.4, 5.2, 3.6);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 14;
      keyLight.shadow.camera.left = -2.6;
      keyLight.shadow.camera.right = 2.6;
      keyLight.shadow.camera.top = 3.2;
      keyLight.shadow.camera.bottom = -1.6;
      keyLight.shadow.bias = -0.0005;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xf6c98e, 0.65);
      rimLight.position.set(-3.8, 2.8, -3.2);
      scene.add(rimLight);

      const candleLight = new THREE.PointLight(0xffae42, 0, 4.5, 2);
      scene.add(candleLight);

      STATE.textures.velvet = createNoiseBumpTexture(THREE, 95, false);
      STATE.textures.cream = createNoiseBumpTexture(THREE, 28, true);

      STATE.scene = scene;
      STATE.camera = camera;
      STATE.renderer = renderer;
      STATE.controls = controls;
      STATE.hemiLight = hemiLight;
      STATE.keyLight = keyLight;
      STATE.rimLight = rimLight;
      STATE.candleLight = candleLight;
      STATE.clock = new THREE.Clock();
      STATE.standGroup = buildCakeStand(THREE);
      scene.add(STATE.standGroup);
      STATE.initialized = true;

      if (fallbackEl) fallbackEl.classList.add('hidden');
      container.classList.remove('hidden');

      syncTheme();
      rebuildCake();
      animate();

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
      STATE.failed = true;
      if (fallbackEl) fallbackEl.classList.remove('hidden');
      return false;
    }
  }

  function updateConfig(nextConfig) {
    STATE.config = Object.assign({}, STATE.config, nextConfig);
    if (STATE.initialized) {
      rebuildCake();
    }
  }

  function setSliceMode(enabled) {
    STATE.sliceMode = Boolean(enabled);
    if (STATE.initialized) {
      rebuildCake();
      // Gently orient camera toward the front cutaway wedge when enabled
      if (STATE.sliceMode && STATE.camera && STATE.controls) {
        STATE.camera.position.set(0.0, 2.05, 4.45);
        STATE.controls.update();
      }
    }
    return STATE.sliceMode;
  }

  function toggleSliceMode() {
    return setSliceMode(!STATE.sliceMode);
  }

  function setAutoRotate(enabled) {
    STATE.autoRotate = Boolean(enabled);
    return STATE.autoRotate;
  }

  function toggleAutoRotate() {
    return setAutoRotate(!STATE.autoRotate);
  }

  function resetCamera() {
    if (!STATE.initialized || !STATE.camera || !STATE.controls) return;
    const isTwoTier = Number(STATE.config.weightKg) >= 5.0;
    STATE.camera.position.set(0.3, isTwoTier ? 2.75 : 2.25, isTwoTier ? 5.65 : 4.65);
    STATE.controls.target.set(0, isTwoTier ? 0.92 : 0.45, 0);
    STATE.controls.update();
  }

  function exportSnapshot() {
    if (!STATE.initialized || !STATE.renderer) return false;
    STATE.renderer.render(STATE.scene, STATE.camera);
    const srcCanvas = STATE.renderer.domElement;

    const out = document.createElement('canvas');
    out.width = srcCanvas.width;
    out.height = srcCanvas.height;
    const ctx = out.getContext('2d');

    // Warm studio backdrop for downloaded PNG
    const dark = isDarkTheme();
    const grad = ctx.createRadialGradient(
      out.width / 2,
      out.height * 0.42,
      out.width * 0.08,
      out.width / 2,
      out.height / 2,
      out.width * 0.7
    );
    grad.addColorStop(0, dark ? '#2D221D' : '#FFFDF9');
    grad.addColorStop(1, dark ? '#16100D' : '#EFE5D8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(srcCanvas, 0, 0);

    // Subtle Cafe Park Avenue signature watermark
    ctx.fillStyle = dark ? 'rgba(221, 163, 106, 0.85)' : 'rgba(124, 45, 54, 0.85)';
    ctx.font = '700 18px "Playfair Display", Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText('Cafe Park Avenue • 3D Ательє', out.width - 20, out.height - 18);

    const link = document.createElement('a');
    link.download = `cafe-park-avenue-cake-${STATE.config.weightKg}kg.png`;
    link.href = out.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    link.remove();
    return true;
  }

  window.ParkAvenueCake3D = {
    init,
    updateConfig,
    setSliceMode,
    toggleSliceMode,
    setAutoRotate,
    toggleAutoRotate,
    resetCamera,
    exportSnapshot,
    isReady: () => STATE.initialized
  };
})();
