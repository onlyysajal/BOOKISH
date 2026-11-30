'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface LibrarySceneProps {
  dimmed?: boolean;
  paused?: boolean;
  tintHex?: string;
}

const JEWEL_BOOK_COLORS = [
  0xc2410c, // warm terracotta
  0x2563eb, // royal sapphire
  0x059669, // jewel emerald
  0x7c3aed, // amethyst
  0xdc2626, // ruby leather
  0xd97706, // burnished gold
  0x4f46e5, // indigo
  0x0d9488, // peacock teal
  0xb45309, // cognac
  0x9333ea, // plum
];

export default function LibraryScene({
  dimmed = false,
  paused = false,
  tintHex,
}: LibrarySceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const dimmedRef = useRef(dimmed);
  const pausedRef = useRef(paused);

  useEffect(() => {
    dimmedRef.current = dimmed;
  }, [dimmed]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let cleanupFns: (() => void)[] = [];

    // Defer WebGL initialization briefly so first paint (search, contact, covers) appears immediately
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

        renderer.setPixelRatio(isMobile ? 1 : Math.min(window.devicePixelRatio, 1.5));
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.25;
        container.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        scene.fog = new THREE.FogExp2(0x120b14, 0.042);

        const camera = new THREE.PerspectiveCamera(
          isMobile ? 60 : 50,
          window.innerWidth / window.innerHeight,
          0.1,
          55
        );
        camera.position.set(0, 1.6, 8.2);

        // Catchy warm golden + accent lighting
        const ambient = new THREE.AmbientLight(0xffe6bd, 0.72);
        scene.add(ambient);

        const accentColor = tintHex ? new THREE.Color(tintHex) : new THREE.Color(0xffb347);

        const keyLantern = new THREE.PointLight(0xffb85c, 26, 26, 1.4);
        keyLantern.position.set(-2.2, 4.4, 4.5);
        scene.add(keyLantern);

        const fillLantern = new THREE.PointLight(accentColor, 22, 26, 1.4);
        fillLantern.position.set(2.4, 3.8, -1.8);
        scene.add(fillLantern);

        const atriumGlow = new THREE.PointLight(0xffd27d, 28, 32, 1.3);
        atriumGlow.position.set(0, 5.8, -11.0);
        scene.add(atriumGlow);

        const rimLight = new THREE.DirectionalLight(0xffe4b5, 0.9);
        rimLight.position.set(0, 9, 6);
        scene.add(rimLight);

        const woodMat = new THREE.MeshStandardMaterial({
          color: 0x3b2010,
          roughness: 0.7,
          metalness: 0.12,
        });
        const goldTrimMat = new THREE.MeshStandardMaterial({
          color: 0xe6b84d,
          roughness: 0.28,
          metalness: 0.8,
          emissive: 0x5c3a00,
          emissiveIntensity: 0.35,
        });
        const floorMat = new THREE.MeshStandardMaterial({
          color: 0x1a100a,
          roughness: 0.45,
          metalness: 0.25,
        });

        const floor = new THREE.Mesh(new THREE.PlaneGeometry(32, 44), floorMat);
        floor.rotation.x = -Math.PI / 2;
        floor.position.set(0, -2.4, -8);
        scene.add(floor);

        // Glowing central golden arch halo at end of library aisle
        const archGeo = new THREE.TorusGeometry(3.8, 0.08, 12, 48, Math.PI);
        const archMesh = new THREE.Mesh(archGeo, goldTrimMat);
        archMesh.position.set(0, 1.6, -15.5);
        scene.add(archMesh);

        const shelfPlanks: THREE.Matrix4[] = [];
        const goldStrips: THREE.Matrix4[] = [];
        const bookTransforms: { matrix: THREE.Matrix4; color: THREE.Color }[] = [];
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

            // Subtle gold edge along shelf front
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
                const thickness = (isMobile ? 0.16 : 0.11) + rand() * 0.07;
                const height = 0.7 + rand() * 0.34;
                const depth = 0.42 + rand() * 0.1;
                const tilt = rand() > 0.9 ? (rand() - 0.5) * 0.16 : 0;
                const localX = cursor + thickness / 2;
                const localZ = 0.1 + (rand() - 0.5) * 0.05;

                const worldX = cx + Math.cos(rotY) * localX + Math.sin(rotY) * localZ;
                const worldZ = cz - Math.sin(rotY) * localX + Math.cos(rotY) * localZ;

                dummy.position.set(worldX, y + 0.04 + height / 2, worldZ);
                dummy.rotation.set(0, rotY, tilt);
                dummy.scale.set(thickness, height, depth);
                dummy.updateMatrix();

                const hex = JEWEL_BOOK_COLORS[Math.floor(rand() * JEWEL_BOOK_COLORS.length)];
                const color = new THREE.Color(hex);
                color.offsetHSL((rand() - 0.5) * 0.04, 0.05, (rand() - 0.5) * 0.08);

                bookTransforms.push({ matrix: dummy.matrix.clone(), color });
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
          roughness: 0.42,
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

        // Orbiting glowing open/hardcover books in mid-air
        const floatingBooks: {
          grp: THREE.Group;
          baseY: number;
          radius: number;
          speed: number;
          angle: number;
        }[] = [];
        const floatGeo = new THREE.BoxGeometry(0.62, 0.88, 0.12);
        const floatPageGeo = new THREE.BoxGeometry(0.56, 0.82, 0.09);
        const floatPageMat = new THREE.MeshStandardMaterial({
          color: 0xfbf0d9,
          emissive: 0x3b2608,
          emissiveIntensity: 0.25,
        });

        const floatConfigs = [
          { color: 0xd97706, y: 2.3, radius: 2.6, speed: 0.22, angle: 0.4 },
          { color: 0x2563eb, y: 1.7, radius: 2.9, speed: -0.18, angle: 2.1 },
          { color: 0xdc2626, y: 2.6, radius: 2.4, speed: 0.2, angle: 4.0 },
          { color: 0x059669, y: 1.9, radius: 3.1, speed: -0.15, angle: 5.2 },
        ];

        floatConfigs.forEach((cfg) => {
          const grp = new THREE.Group();
          const cov = new THREE.Mesh(
            floatGeo,
            new THREE.MeshStandardMaterial({
              color: cfg.color,
              roughness: 0.35,
              metalness: 0.3,
              emissive: cfg.color,
              emissiveIntensity: 0.16,
            })
          );
          const pages = new THREE.Mesh(floatPageGeo, floatPageMat);
          pages.position.x = 0.04;
          grp.add(cov, pages);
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

        // Sparkling golden dust motes
        const moteCount = isMobile ? 90 : 180;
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
          opacity: 0.78,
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

        const animate = () => {
          rafId = requestAnimationFrame(animate);
          if (document.hidden || pausedRef.current || !renderer) return;

          const t = clock.getElapsedTime();
          const driftX = prefersReducedMotion ? 0 : Math.sin(t * 0.22) * 0.28;
          const targetX = (prefersReducedMotion ? 0 : mouseX * 0.45) + driftX;
          const targetY = prefersReducedMotion ? 1.5 : 1.55 - mouseY * 0.25;
          const targetZ = prefersReducedMotion ? 7.6 : 8.2 - scrollRatio * 6.5;

          camera.position.x += (targetX - camera.position.x) * 0.04;
          camera.position.y += (targetY - camera.position.y) * 0.04;
          camera.position.z += (targetZ - camera.position.z) * 0.04;
          camera.lookAt(mouseX * 0.2, 1.4 - mouseY * 0.12, camera.position.z - 12);

          const targetExposure = dimmedRef.current ? 0.38 : 1.25;
          renderer.toneMappingExposure +=
            (targetExposure - renderer.toneMappingExposure) * 0.06;

          if (!prefersReducedMotion) {
            keyLantern.intensity = 25 + Math.sin(t * 2.2) * 1.5;
            fillLantern.intensity = 21 + Math.cos(t * 1.8) * 1.4;
            motes.rotation.y = t * 0.02;
            motes.position.y = Math.sin(t * 0.45) * 0.15;

            for (const fb of floatingBooks) {
              const a = fb.angle + t * fb.speed;
              fb.grp.position.x = Math.cos(a) * fb.radius;
              fb.grp.position.z = -3.8 + Math.sin(a) * 2.2;
              fb.grp.position.y = fb.baseY + Math.sin(t * 0.9 + fb.angle) * 0.22;
              fb.grp.rotation.y = a + Math.PI / 2;
              fb.grp.rotation.z = Math.sin(t * 0.6 + fb.angle) * 0.12;
            }
          }

          renderer.render(scene, camera);
        };

        animate();

        cleanupFns = [
          () => window.removeEventListener('pointermove', handlePointerMove),
          () => window.removeEventListener('scroll', handleScroll),
          () => window.removeEventListener('resize', handleResize),
          () => {
            unitBox.dispose();
            archGeo.dispose();
            floatGeo.dispose();
            floatPageGeo.dispose();
            floatPageMat.dispose();
            moteGeo.dispose();
            woodMat.dispose();
            goldTrimMat.dispose();
            floorMat.dispose();
            bookMat.dispose();
            moteMat.dispose();
            renderer?.dispose();
            if (renderer?.domElement.parentNode === container) {
              container.removeChild(renderer.domElement);
            }
          },
        ];
      } catch {
        // Fallback to CSS gradient backdrop
      }
    }, 35);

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
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none bg-[radial-gradient(ellipse_at_top,_#3d2010_0%,_#180d0b_52%,_#090605_100%)]"
    >
      <div ref={containerRef} className="w-full h-full" />
      <div
        className={`absolute inset-0 transition-opacity duration-700 ${
          dimmed
            ? 'bg-black/78 opacity-100'
            : 'bg-gradient-to-b from-[#0b0705]/20 via-transparent to-[#080504]/65 opacity-100'
        }`}
      />
    </div>
  );
}
