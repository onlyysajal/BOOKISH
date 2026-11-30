'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface LibrarySceneProps {
  dimmed?: boolean;
  paused?: boolean;
}

const BOOK_COLORS = [
  0x7c2d12, // burnt umber
  0x1e3a5f, // midnight navy
  0x14532d, // emerald cloth
  0x581c87, // royal plum
  0x7f1d1d, // oxblood leather
  0x92400e, // antique amber
  0x312e81, // deep indigo
  0x27272a, // charcoal
  0x0f4c5c, // teal
  0x6b2f1a, // saddle brown
  0x854d0e, // ochre gold
];

export default function LibraryScene({
  dimmed = false,
  paused = false,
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

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: window.innerWidth >= 768,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    const isMobile = window.innerWidth < 768;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.2 : 1.6));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0b0806, 0.056);

    const camera = new THREE.PerspectiveCamera(
      isMobile ? 58 : 50,
      window.innerWidth / window.innerHeight,
      0.1,
      55
    );
    camera.position.set(0, 1.55, 8.2);

    const ambientLight = new THREE.AmbientLight(0xffdfb0, 0.48);
    scene.add(ambientLight);

    const warmLantern1 = new THREE.PointLight(0xffb454, 18, 22, 1.6);
    warmLantern1.position.set(-2.5, 4.2, 4.5);
    scene.add(warmLantern1);

    const warmLantern2 = new THREE.PointLight(0xff9b3d, 16, 22, 1.6);
    warmLantern2.position.set(2.5, 3.6, -2.5);
    scene.add(warmLantern2);

    const warmLantern3 = new THREE.PointLight(0xffcc7a, 14, 24, 1.6);
    warmLantern3.position.set(0, 5.2, -9.0);
    scene.add(warmLantern3);

    const rimLight = new THREE.DirectionalLight(0xffe0a3, 0.55);
    rimLight.position.set(0, 8, 6);
    scene.add(rimLight);

    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x2b170c,
      roughness: 0.78,
      metalness: 0.08,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x1b0e07,
      roughness: 0.82,
      metalness: 0.1,
    });
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x150c07,
      roughness: 0.65,
      metalness: 0.12,
    });

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 44), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -2.4, -8);
    scene.add(floor);

    const shelfPlanks: THREE.Matrix4[] = [];
    const bookTransforms: { matrix: THREE.Matrix4; color: THREE.Color }[] = [];
    const dummy = new THREE.Object3D();

    let seed = 1337;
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
      const shelfHeight = 1.18;
      const startY = -1.9;

      const back = new THREE.Mesh(
        new THREE.BoxGeometry(width, tiers * shelfHeight + 0.4, 0.12),
        trimMat
      );
      back.position.set(cx, startY + (tiers * shelfHeight) / 2, cz);
      back.rotation.y = rotY;
      scene.add(back);

      const sideOffset = width / 2 - 0.08;
      for (const side of [-1, 1]) {
        const pillar = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, tiers * shelfHeight + 0.5, 0.68),
          trimMat
        );
        const dx = Math.cos(rotY) * side * sideOffset;
        const dz = -Math.sin(rotY) * side * sideOffset;
        pillar.position.set(cx + dx, startY + (tiers * shelfHeight) / 2, cz + dz);
        pillar.rotation.y = rotY;
        scene.add(pillar);
      }

      for (let t = 0; t <= tiers; t++) {
        const y = startY + t * shelfHeight;
        dummy.position.set(cx, y, cz);
        dummy.rotation.set(0, rotY, 0);
        dummy.scale.set(width, 0.08, 0.64);
        dummy.updateMatrix();
        shelfPlanks.push(dummy.matrix.clone());

        if (t < tiers) {
          let cursor = -width / 2 + 0.24;
          const endCursor = width / 2 - 0.24;
          while (cursor < endCursor) {
            const thickness = (isMobile ? 0.11 : 0.085) + rand() * 0.075;
            const height = 0.68 + rand() * 0.34;
            const depth = 0.4 + rand() * 0.12;
            const tilt = rand() > 0.92 ? (rand() - 0.5) * 0.18 : 0;
            const localX = cursor + thickness / 2;
            const localZ = 0.12 + (rand() - 0.5) * 0.05;

            const worldX = cx + Math.cos(rotY) * localX + Math.sin(rotY) * localZ;
            const worldZ = cz - Math.sin(rotY) * localX + Math.cos(rotY) * localZ;

            dummy.position.set(worldX, y + 0.04 + height / 2, worldZ);
            dummy.rotation.set(0, rotY, tilt);
            dummy.scale.set(thickness, height, depth);
            dummy.updateMatrix();

            const baseHex = BOOK_COLORS[Math.floor(rand() * BOOK_COLORS.length)];
            const color = new THREE.Color(baseHex);
            color.offsetHSL((rand() - 0.5) * 0.03, 0, (rand() - 0.5) * 0.06);

            bookTransforms.push({ matrix: dummy.matrix.clone(), color });
            cursor += thickness + 0.018 + rand() * 0.025;
          }
        }
      }
    };

    const aisleZ = isMobile ? [5.2, 0.4, -4.4, -9.2] : [5.2, 0.4, -4.4, -9.2, -14.0];
    const tiers = isMobile ? 5 : 6;
    for (const z of aisleZ) {
      addShelfUnit(-5.2, z, Math.PI / 2, 4.4, tiers);
      addShelfUnit(5.2, z, -Math.PI / 2, 4.4, tiers);
    }

    addShelfUnit(-2.4, -17.2, 0, 4.6, tiers);
    addShelfUnit(2.4, -17.2, 0, 4.6, tiers);

    const plankGeo = new THREE.BoxGeometry(1, 1, 1);
    const plankInst = new THREE.InstancedMesh(plankGeo, woodMat, shelfPlanks.length);
    shelfPlanks.forEach((m, i) => plankInst.setMatrixAt(i, m));
    plankInst.instanceMatrix.needsUpdate = true;
    scene.add(plankInst);

    const bookGeo = new THREE.BoxGeometry(1, 1, 1);
    const bookMat = new THREE.MeshStandardMaterial({
      roughness: 0.62,
      metalness: 0.14,
    });
    const bookInst = new THREE.InstancedMesh(bookGeo, bookMat, bookTransforms.length);
    bookTransforms.forEach((b, i) => {
      bookInst.setMatrixAt(i, b.matrix);
      bookInst.setColorAt(i, b.color);
    });
    bookInst.instanceMatrix.needsUpdate = true;
    if (bookInst.instanceColor) bookInst.instanceColor.needsUpdate = true;
    scene.add(bookInst);

    // Subtle floating glowing hero books drifting gracefully in the library air
    const floatingBooks: {
      mesh: THREE.Group;
      baseY: number;
      speed: number;
      phase: number;
    }[] = [];
    const floatingSpecs = [
      { x: -2.4, y: 2.3, z: 1.5, color: 0x8b2e16 },
      { x: 2.5, y: 1.8, z: -1.8, color: 0x1e3a5f },
      { x: -1.9, y: 2.7, z: -6.0, color: 0x581c87 },
      { x: 2.1, y: 2.4, z: -9.5, color: 0x14532d },
    ];
    const floatCoverGeo = new THREE.BoxGeometry(0.55, 0.78, 0.1);
    const floatPageGeo = new THREE.BoxGeometry(0.5, 0.72, 0.08);
    const floatPageMat = new THREE.MeshStandardMaterial({ color: 0xf4e8d0, roughness: 0.85 });

    floatingSpecs.forEach((spec, idx) => {
      const grp = new THREE.Group();
      const covMat = new THREE.MeshStandardMaterial({
        color: spec.color,
        roughness: 0.45,
        metalness: 0.2,
      });
      const cover = new THREE.Mesh(floatCoverGeo, covMat);
      const pages = new THREE.Mesh(floatPageGeo, floatPageMat);
      pages.position.x = 0.03;
      grp.add(cover, pages);
      grp.position.set(spec.x, spec.y, spec.z);
      grp.rotation.set(0.15, idx * 0.7, 0.08);
      scene.add(grp);
      floatingBooks.push({
        mesh: grp,
        baseY: spec.y,
        speed: 0.55 + idx * 0.12,
        phase: idx * 1.4,
      });
    });

    // Floating warm dust motes
    const moteCount = isMobile ? 110 : 200;
    const motePositions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePositions[i * 3] = (rand() - 0.5) * 11;
      motePositions[i * 3 + 1] = rand() * 6.5 - 1.2;
      motePositions[i * 3 + 2] = rand() * 24 - 16;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
    const moteMat = new THREE.PointsMaterial({
      color: 0xf7d08a,
      size: 0.045,
      transparent: true,
      opacity: 0.55,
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
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize);
    handleScroll();

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (document.hidden || pausedRef.current) return;

      const t = clock.getElapsedTime();

      const driftX = prefersReducedMotion ? 0 : Math.sin(t * 0.16) * 0.22;
      const targetX = (prefersReducedMotion ? 0 : mouseX * 0.45) + driftX;
      const targetY = prefersReducedMotion ? 1.5 : 1.5 - mouseY * 0.28;
      const targetZ = prefersReducedMotion ? 7.5 : 8.2 - scrollRatio * 7.5;

      camera.position.x += (targetX - camera.position.x) * 0.04;
      camera.position.y += (targetY - camera.position.y) * 0.04;
      camera.position.z += (targetZ - camera.position.z) * 0.04;
      camera.lookAt(mouseX * 0.22, 1.35 - mouseY * 0.14, camera.position.z - 12);

      const targetExposure = dimmedRef.current ? 0.34 : 1.05;
      renderer.toneMappingExposure +=
        (targetExposure - renderer.toneMappingExposure) * 0.06;

      if (!prefersReducedMotion) {
        warmLantern1.intensity = 17 + Math.sin(t * 2.1) * 1.1;
        warmLantern2.intensity = 15.5 + Math.cos(t * 1.7) * 1.0;
        motes.rotation.y = t * 0.015;
        motes.position.y = Math.sin(t * 0.4) * 0.12;

        for (const fb of floatingBooks) {
          fb.mesh.position.y = fb.baseY + Math.sin(t * fb.speed + fb.phase) * 0.18;
          fb.mesh.rotation.y += 0.003;
        }
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      plankGeo.dispose();
      bookGeo.dispose();
      floatCoverGeo.dispose();
      floatPageGeo.dispose();
      floatPageMat.dispose();
      moteGeo.dispose();
      woodMat.dispose();
      trimMat.dispose();
      floorMat.dispose();
      bookMat.dispose();
      moteMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none bg-[radial-gradient(ellipse_at_top,_#2a180d_0%,_#120b07_55%,_#070504_100%)]"
    >
      <div ref={containerRef} className="w-full h-full" />
      <div
        className={`absolute inset-0 transition-opacity duration-700 ${
          dimmed
            ? 'bg-black/80 opacity-100'
            : 'bg-gradient-to-b from-black/45 via-black/30 to-black/75 opacity-100'
        }`}
      />
    </div>
  );
}
