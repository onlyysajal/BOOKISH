'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface LibrarySceneProps {
  dimmed?: boolean;
  paused?: boolean;
  dayMode?: boolean;
  tintHex?: string;
}

const JEWEL_BOOK_COLORS = [
  0x9a3412, // burnt sienna leather
  0x1e40af, // royal sapphire cloth
  0x065f46, // forest emerald
  0x6b21a8, // plum leather
  0x991b1b, // oxblood crimson
  0xb45309, // antique amber
  0x3730a3, // deep indigo
  0x115e59, // peacock teal
  0x78350f, // chestnut
  0x3f3f46, // slate buckram
];

function createRealisticSpineTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Base neutral greyscale leather grain (tinted per instance via instanceColor)
    const grad = ctx.createLinearGradient(0, 0, 128, 0);
    grad.addColorStop(0, '#969696');
    grad.addColorStop(0.22, '#e2e2e2');
    grad.addColorStop(0.5, '#ffffff');
    grad.addColorStop(0.78, '#dcdcdc');
    grad.addColorStop(1, '#858585');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 512);

    // Subtle leather grain noise
    ctx.fillStyle = 'rgba(0,0,0,0.06)';
    for (let y = 0; y < 512; y += 4) {
      for (let x = 0; x < 128; x += 6) {
        if ((x * 13 + y * 7) % 11 === 0) {
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }

    // Raised spine ribs & gold foil bands
    const bandPositions = [42, 118, 250, 392, 466];
    for (const by of bandPositions) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
      ctx.fillRect(0, by - 5, 128, 12);
      ctx.fillStyle = '#f5d47a';
      ctx.fillRect(8, by - 2, 112, 4);
    }

    // Gold stamped title plaque near upper spine
    ctx.fillStyle = 'rgba(20, 14, 10, 0.35)';
    ctx.fillRect(18, 140, 92, 88);
    ctx.strokeStyle = '#f5d47a';
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 140, 92, 88);

    ctx.fillStyle = '#f8e3a3';
    ctx.fillRect(30, 166, 68, 6);
    ctx.fillRect(36, 184, 56, 5);
    ctx.fillRect(42, 200, 44, 4);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createOpenPageTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f7edd8';
    ctx.fillRect(0, 0, 256, 256);

    // Subtle printed text lines on the open pages
    ctx.fillStyle = 'rgba(65, 45, 28, 0.34)';
    for (let y = 28; y < 224; y += 11) {
      const w = y % 33 === 0 ? 140 : 196;
      ctx.fillRect(28, y, w, 3);
    }
    // Center gutter shading
    const g = ctx.createLinearGradient(0, 0, 32, 0);
    g.addColorStop(0, 'rgba(0,0,0,0.22)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function LibraryScene({
  dimmed = false,
  paused = false,
  dayMode = false,
  tintHex,
}: LibrarySceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const dimmedRef = useRef(dimmed);
  const pausedRef = useRef(paused);
  const dayModeRef = useRef(dayMode);

  useEffect(() => {
    dimmedRef.current = dimmed;
  }, [dimmed]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    dayModeRef.current = dayMode;
  }, [dayMode]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let cleanupFns: (() => void)[] = [];

    const bootTimer = setTimeout(() => {
      if (disposed || !container) return;

      try {
        const isMobile = window.innerWidth < 768;
        renderer = new THREE.WebGLRenderer({
          antialias: !isMobile,
          alpha: true,
          powerPreference: 'high-performance',
        });

        const prefersReducedMotion = window.matchMedia(
          '(prefers-reduced-motion: reduce)'
        ).matches;

        renderer.setPixelRatio(isMobile ? 1 : Math.min(window.devicePixelRatio, 1.4));
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = dayModeRef.current ? 1.45 : 1.25;
        container.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const nightFogColor = new THREE.Color(0x050b16);
        const dayFogColor = new THREE.Color(0xcde1f5);
        const fog = new THREE.FogExp2(
          dayModeRef.current ? dayFogColor.getHex() : nightFogColor.getHex(),
          dayModeRef.current ? 0.032 : 0.042
        );
        scene.fog = fog;

        const camera = new THREE.PerspectiveCamera(
          isMobile ? 60 : 50,
          window.innerWidth / window.innerHeight,
          0.1,
          55
        );
        camera.position.set(0, 1.6, 8.2);

        const ambient = new THREE.AmbientLight(0xdbeafe, dayModeRef.current ? 1.25 : 0.72);
        scene.add(ambient);

        const accentColor = tintHex
          ? new THREE.Color(tintHex)
          : new THREE.Color(0x2dd4bf);

        const keyLantern = new THREE.PointLight(0x38bdf8, 26, 26, 1.4);
        keyLantern.position.set(-2.2, 4.4, 4.5);
        scene.add(keyLantern);

        const fillLantern = new THREE.PointLight(accentColor, 22, 26, 1.4);
        fillLantern.position.set(2.4, 3.8, -1.8);
        scene.add(fillLantern);

        const atriumGlow = new THREE.PointLight(0xe0f2fe, 28, 32, 1.3);
        atriumGlow.position.set(0, 5.8, -11.0);
        scene.add(atriumGlow);

        const rimLight = new THREE.DirectionalLight(0xe2e8f0, 1.0);
        rimLight.position.set(0, 9, 6);
        scene.add(rimLight);

        const spineTex = createRealisticSpineTexture();
        const pageTex = createOpenPageTexture();

        const woodMat = new THREE.MeshStandardMaterial({
          color: 0x0f1b2e,
          roughness: 0.68,
          metalness: 0.16,
        });
        const goldTrimMat = new THREE.MeshStandardMaterial({
          color: 0x5eead4,
          roughness: 0.28,
          metalness: 0.8,
          emissive: 0x0f766e,
          emissiveIntensity: 0.3,
        });
        const floorMat = new THREE.MeshStandardMaterial({
          color: 0x070d19,
          roughness: 0.45,
          metalness: 0.24,
        });
        const paperEdgeMat = new THREE.MeshStandardMaterial({
          color: 0xf4e6cc,
          roughness: 0.85,
        });

        const floor = new THREE.Mesh(new THREE.PlaneGeometry(32, 44), floorMat);
        floor.rotation.x = -Math.PI / 2;
        floor.position.set(0, -2.4, -8);
        scene.add(floor);

        const archGeo = new THREE.TorusGeometry(3.8, 0.08, 12, 48, Math.PI);
        const archMesh = new THREE.Mesh(archGeo, goldTrimMat);
        archMesh.position.set(0, 1.6, -15.5);
        scene.add(archMesh);

        const shelfPlanks: THREE.Matrix4[] = [];
        const goldStrips: THREE.Matrix4[] = [];
        const bookTransforms: { matrix: THREE.Matrix4; color: THREE.Color }[] = [];
        const pageCaps: THREE.Matrix4[] = [];
        const dummy = new THREE.Object3D();

        let seed = 2026;
        const rand = () => {
          seed = (seed * 16807) % 2147483647;
          return (seed - 1) / 2147483646;
        };

        const addShelfUnit = (
          cx: number,
          cz: number,
          rotY: number,
          width: number,
          tiers: number
        ) => {
          const shelfHeight = 1.2;
          const startY = -1.9;

          for (let t = 0; t <= tiers; t++) {
            const y = startY + t * shelfHeight;
            dummy.position.set(cx, y, cz);
            dummy.rotation.set(0, rotY, 0);
            dummy.scale.set(width, 0.08, 0.65);
            dummy.updateMatrix();
            shelfPlanks.push(dummy.matrix.clone());

            dummy.position.set(
              cx + Math.sin(rotY) * 0.33,
              y + 0.01,
              cz + Math.cos(rotY) * 0.33
            );
            dummy.scale.set(width, 0.02, 0.02);
            dummy.updateMatrix();
            goldStrips.push(dummy.matrix.clone());

            if (t < tiers) {
              let cursor = -width / 2 + 0.22;
              const endCursor = width / 2 - 0.22;
              while (cursor < endCursor) {
                const thickness = (isMobile ? 0.17 : 0.12) + rand() * 0.07;
                const height = 0.72 + rand() * 0.32;
                const depth = 0.42 + rand() * 0.1;
                const tilt = rand() > 0.88 ? (rand() - 0.5) * 0.18 : 0;
                const localX = cursor + thickness / 2;
                const localZ = 0.1 + (rand() - 0.5) * 0.06;

                const worldX = cx + Math.cos(rotY) * localX + Math.sin(rotY) * localZ;
                const worldZ = cz - Math.sin(rotY) * localX + Math.cos(rotY) * localZ;

                dummy.position.set(worldX, y + 0.04 + height / 2, worldZ);
                dummy.rotation.set(0, rotY, tilt);
                dummy.scale.set(thickness, height, depth);
                dummy.updateMatrix();

                const hex =
                  JEWEL_BOOK_COLORS[Math.floor(rand() * JEWEL_BOOK_COLORS.length)];
                const color = new THREE.Color(hex);
                color.offsetHSL((rand() - 0.5) * 0.03, 0.04, (rand() - 0.5) * 0.06);
                bookTransforms.push({ matrix: dummy.matrix.clone(), color });

                // Cream paper block top edge protruding slightly
                dummy.position.set(worldX, y + 0.04 + height + 0.005, worldZ);
                dummy.scale.set(thickness * 0.78, 0.018, depth * 0.92);
                dummy.updateMatrix();
                pageCaps.push(dummy.matrix.clone());

                cursor += thickness + 0.022 + rand() * 0.025;
              }
            }
          }
        };

        const aisleZ = isMobile ? [4.8, 0.0, -4.8, -9.6] : [5.2, 0.4, -4.4, -9.2, -14.0];
        const tiers = isMobile ? 4 : 6;
        for (const z of aisleZ) {
          addShelfUnit(-4.8, z, Math.PI / 2, 4.3, tiers);
          addShelfUnit(4.8, z, -Math.PI / 2, 4.3, tiers);
        }
        addShelfUnit(-2.3, -16.2, 0, 4.5, tiers);
        addShelfUnit(2.3, -16.2, 0, 4.5, tiers);

        const unitBox = new THREE.BoxGeometry(1, 1, 1);
        const plankInst = new THREE.InstancedMesh(unitBox, woodMat, shelfPlanks.length);
        shelfPlanks.forEach((m, i) => plankInst.setMatrixAt(i, m));
        plankInst.instanceMatrix.needsUpdate = true;
        scene.add(plankInst);

        const stripInst = new THREE.InstancedMesh(unitBox, goldTrimMat, goldStrips.length);
        goldStrips.forEach((m, i) => stripInst.setMatrixAt(i, m));
        stripInst.instanceMatrix.needsUpdate = true;
        scene.add(stripInst);

        const bookMat = new THREE.MeshStandardMaterial({
          map: spineTex,
          roughness: 0.48,
          metalness: 0.22,
        });
        const bookInst = new THREE.InstancedMesh(unitBox, bookMat, bookTransforms.length);
        bookTransforms.forEach((b, i) => {
          bookInst.setMatrixAt(i, b.matrix);
          bookInst.setColorAt(i, b.color);
        });
        bookInst.instanceMatrix.needsUpdate = true;
        if (bookInst.instanceColor) bookInst.instanceColor.needsUpdate = true;
        scene.add(bookInst);

        const pageCapInst = new THREE.InstancedMesh(unitBox, paperEdgeMat, pageCaps.length);
        pageCaps.forEach((m, i) => pageCapInst.setMatrixAt(i, m));
        pageCapInst.instanceMatrix.needsUpdate = true;
        scene.add(pageCapInst);

        // Realistic floating OPEN books with angled covers, printed pages & silk ribbon bookmark
        const floatingBooks: {
          grp: THREE.Group;
          baseY: number;
          radius: number;
          speed: number;
          angle: number;
        }[] = [];

        const wingCoverGeo = new THREE.BoxGeometry(0.46, 0.64, 0.025);
        const wingPageGeo = new THREE.BoxGeometry(0.43, 0.6, 0.035);
        const openPageMat = new THREE.MeshStandardMaterial({
          map: pageTex,
          roughness: 0.8,
        });
        const ribbonMat = new THREE.MeshStandardMaterial({
          color: 0xdc2626,
          roughness: 0.4,
        });
        const ribbonGeo = new THREE.BoxGeometry(0.03, 0.35, 0.01);

        const floatConfigs = [
          { color: 0x9a3412, y: 2.3, radius: 2.6, speed: 0.2, angle: 0.4 },
          { color: 0x1e40af, y: 1.7, radius: 2.9, speed: -0.16, angle: 2.2 },
          { color: 0x991b1b, y: 2.6, radius: 2.4, speed: 0.18, angle: 4.1 },
          { color: 0x065f46, y: 1.9, radius: 3.1, speed: -0.14, angle: 5.3 },
        ];

        floatConfigs.forEach((cfg) => {
          const grp = new THREE.Group();
          const covMat = new THREE.MeshStandardMaterial({
            color: cfg.color,
            roughness: 0.4,
            metalness: 0.25,
          });

          const leftWing = new THREE.Group();
          const lc = new THREE.Mesh(wingCoverGeo, covMat);
          lc.position.set(-0.23, 0, -0.02);
          const lp = new THREE.Mesh(wingPageGeo, openPageMat);
          lp.position.set(-0.22, 0, 0.01);
          leftWing.add(lc, lp);
          leftWing.rotation.y = 0.36;

          const rightWing = new THREE.Group();
          const rc = new THREE.Mesh(wingCoverGeo, covMat);
          rc.position.set(0.23, 0, -0.02);
          const rp = new THREE.Mesh(wingPageGeo, openPageMat);
          rp.position.set(0.22, 0, 0.01);
          rightWing.add(rc, rp);
          rightWing.rotation.y = -0.36;

          const ribbon = new THREE.Mesh(ribbonGeo, ribbonMat);
          ribbon.position.set(0, -0.34, 0.03);
          ribbon.rotation.z = 0.12;

          grp.add(leftWing, rightWing, ribbon);
          grp.rotation.x = 0.35;
          grp.position.set(
            Math.cos(cfg.angle) * cfg.radius,
            cfg.y,
            -3.5 + Math.sin(cfg.angle) * 2.2
          );
          scene.add(grp);
          floatingBooks.push({
            grp,
            baseY: cfg.y,
            radius: cfg.radius,
            speed: cfg.speed,
            angle: cfg.angle,
          });
        });

        const moteCount = isMobile ? 75 : 160;
        const motePositions = new Float32Array(moteCount * 3);
        for (let i = 0; i < moteCount; i++) {
          motePositions[i * 3] = (rand() - 0.5) * 11;
          motePositions[i * 3 + 1] = rand() * 6.5 - 1.2;
          motePositions[i * 3 + 2] = rand() * 22 - 14;
        }
        const moteGeo = new THREE.BufferGeometry();
        moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
        const moteMat = new THREE.PointsMaterial({
          color: 0xffdf91,
          size: isMobile ? 0.065 : 0.055,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const motes = new THREE.Points(moteGeo, moteMat);
        scene.add(motes);

        let mouseX = 0;
        let mouseY = 0;
        let scrollRatio = 0;

        const handlePointerMove = (e: PointerEvent) => {
          mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
          mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
        };

        const handleScroll = () => {
          const maxScroll = Math.max(
            1,
            document.documentElement.scrollHeight - window.innerHeight
          );
          scrollRatio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
        };

        const handleResize = () => {
          if (!renderer) return;
          camera.aspect = window.innerWidth / window.innerHeight;
          camera.updateProjectionMatrix();
          renderer.setSize(window.innerWidth, window.innerHeight);
        };

        window.addEventListener('pointermove', handlePointerMove, { passive: true });
        window.addEventListener('scroll', handleScroll, { passive: true });
        window.addEventListener('resize', handleResize);
        handleScroll();

        const clock = new THREE.Clock();
        const frameIntervalMs = isMobile ? 33 : 22; // ~30fps mobile, ~45fps desktop for silky UI
        let lastFrameTime = 0;

        const animate = (now: number) => {
          rafId = requestAnimationFrame(animate);
          if (document.hidden || pausedRef.current || !renderer) return;
          if (now - lastFrameTime < frameIntervalMs) return;
          lastFrameTime = now;

          const t = clock.getElapsedTime();
          const driftX = prefersReducedMotion ? 0 : Math.sin(t * 0.22) * 0.25;
          const targetX = (prefersReducedMotion ? 0 : mouseX * 0.4) + driftX;
          const targetY = prefersReducedMotion ? 1.5 : 1.55 - mouseY * 0.22;
          const targetZ = prefersReducedMotion ? 7.6 : 8.2 - scrollRatio * 6.5;

          camera.position.x += (targetX - camera.position.x) * 0.06;
          camera.position.y += (targetY - camera.position.y) * 0.06;
          camera.position.z += (targetZ - camera.position.z) * 0.06;
          camera.lookAt(mouseX * 0.18, 1.4 - mouseY * 0.1, camera.position.z - 12);

          // Smooth Day/Night & Dimming transitions
          const isDay = dayModeRef.current;
          const targetFog = isDay ? dayFogColor : nightFogColor;
          fog.color.lerp(targetFog, 0.08);
          fog.density += ((isDay ? 0.032 : 0.042) - fog.density) * 0.08;
          ambient.intensity += ((isDay ? 1.25 : 0.72) - ambient.intensity) * 0.08;

          const targetExposure = dimmedRef.current
            ? 0.36
            : isDay
              ? 1.48
              : 1.25;
          renderer.toneMappingExposure +=
            (targetExposure - renderer.toneMappingExposure) * 0.08;

          if (!prefersReducedMotion) {
            keyLantern.intensity = 25 + Math.sin(t * 2.1) * 1.4;
            fillLantern.intensity = 21 + Math.cos(t * 1.7) * 1.3;
            motes.rotation.y = t * 0.018;
            motes.position.y = Math.sin(t * 0.45) * 0.14;

            for (const fb of floatingBooks) {
              const a = fb.angle + t * fb.speed;
              fb.grp.position.x = Math.cos(a) * fb.radius;
              fb.grp.position.z = -3.8 + Math.sin(a) * 2.2;
              fb.grp.position.y = fb.baseY + Math.sin(t * 0.9 + fb.angle) * 0.2;
              fb.grp.rotation.y = a + Math.PI / 2;
              fb.grp.rotation.z = Math.sin(t * 0.6 + fb.angle) * 0.1;
            }
          }

          renderer.render(scene, camera);
        };

        rafId = requestAnimationFrame(animate);

        cleanupFns = [
          () => window.removeEventListener('pointermove', handlePointerMove),
          () => window.removeEventListener('scroll', handleScroll),
          () => window.removeEventListener('resize', handleResize),
          () => {
            unitBox.dispose();
            archGeo.dispose();
            wingCoverGeo.dispose();
            wingPageGeo.dispose();
            ribbonGeo.dispose();
            moteGeo.dispose();
            spineTex.dispose();
            pageTex.dispose();
            woodMat.dispose();
            goldTrimMat.dispose();
            floorMat.dispose();
            paperEdgeMat.dispose();
            openPageMat.dispose();
            ribbonMat.dispose();
            bookMat.dispose();
            moteMat.dispose();
            renderer?.dispose();
            renderer?.forceContextLoss();
            if (renderer?.domElement.parentNode === container) {
              container.removeChild(renderer.domElement);
            }
          },
        ];
      } catch {
        // Fallback to CSS gradient backdrop
      }
    }, 25);

    return () => {
      disposed = true;
      clearTimeout(bootTimer);
      cancelAnimationFrame(rafId);
      cleanupFns.forEach((fn) => fn());
    };
  }, [tintHex]);

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 -z-10 overflow-hidden pointer-events-none transition-colors duration-700 ${
        dayMode
          ? 'bg-[radial-gradient(ellipse_at_top,_#eef6ff_0%,_#cde0f5_55%,_#9fbde0_100%)]'
          : 'bg-[radial-gradient(ellipse_at_top,_#0f2442_0%,_#070d1b_54%,_#04070f_100%)]'
      }`}
    >
      <div ref={containerRef} className="w-full h-full" />
      <div
        className={`absolute inset-0 transition-all duration-700 ${
          dimmed
            ? 'bg-black/78'
            : dayMode
              ? 'bg-gradient-to-b from-[#f8fbff]/35 via-[#e2eefb]/15 to-[#c4dbf3]/45'
              : 'bg-gradient-to-b from-[#050a14]/22 via-transparent to-[#04070f]/65'
        }`}
      />
    </div>
  );
}
