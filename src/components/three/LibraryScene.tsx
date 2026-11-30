'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface LibrarySceneProps {
  dimmed?: boolean;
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

export default function LibraryScene({ dimmed = false }: LibrarySceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const dimmedRef = useRef(dimmed);

  useEffect(() => {
    dimmedRef.current = dimmed;
  }, [dimmed]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0b0806, 0.055);

    const camera = new THREE.PerspectiveCamera(
      52,
      window.innerWidth / window.innerHeight,
      0.1,
      60
    );
    camera.position.set(0, 1.6, 8.5);

    // Warm grand library lighting
    const ambientLight = new THREE.AmbientLight(0xffdfb0, 0.45);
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

    // Wood materials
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
      color: 0x160d08,
      roughness: 0.65,
      metalness: 0.12,
    });

    // Library floor & ceiling beams
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 44), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -2.4, -8);
    scene.add(floor);

    // Collect shelf plank matrices & book transforms
    const shelfPlanks: THREE.Matrix4[] = [];
    const bookTransforms: { matrix: THREE.Matrix4; color: THREE.Color }[] = [];
    const dummy = new THREE.Object3D();

    // Deterministic PRNG for consistent library architecture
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

      // Backboard
      const back = new THREE.Mesh(
        new THREE.BoxGeometry(width, tiers * shelfHeight + 0.4, 0.12),
        trimMat
      );
      back.position.set(cx, startY + (tiers * shelfHeight) / 2, cz);
      back.rotation.y = rotY;
      scene.add(back);

      // Left & right pillars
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
          // Populate books along this shelf tier
          let cursor = -width / 2 + 0.24;
          const endCursor = width / 2 - 0.24;
          while (cursor < endCursor) {
            const thickness = 0.085 + rand() * 0.075;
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

            bookTransforms.push({
              matrix: dummy.matrix.clone(),
              color,
            });

            cursor += thickness + 0.015 + rand() * 0.025;
          }
        }
      }
    };

    // Left & right towering library aisle bookcases
    const aisleZ = [5.2, 0.4, -4.4, -9.2, -14.0];
    for (const z of aisleZ) {
      addShelfUnit(-5.2, z, Math.PI / 2, 4.4, 6);
      addShelfUnit(5.2, z, -Math.PI / 2, 4.4, 6);
    }

    // Grand rear focal bookcase
    addShelfUnit(-2.4, -17.2, 0, 4.6, 6);
    addShelfUnit(2.4, -17.2, 0, 4.6, 6);

    // Instanced shelf planks
    const plankGeo = new THREE.BoxGeometry(1, 1, 1);
    const plankInst = new THREE.InstancedMesh(
      plankGeo,
      woodMat,
      shelfPlanks.length
    );
    shelfPlanks.forEach((m, i) => plankInst.setMatrixAt(i, m));
    plankInst.instanceMatrix.needsUpdate = true;
    scene.add(plankInst);

    // Instanced library books
    const bookGeo = new THREE.BoxGeometry(1, 1, 1);
    const bookMat = new THREE.MeshStandardMaterial({
      roughness: 0.62,
      metalness: 0.14,
    });
    const bookInst = new THREE.InstancedMesh(
      bookGeo,
      bookMat,
      bookTransforms.length
    );
    bookTransforms.forEach((b, i) => {
      bookInst.setMatrixAt(i, b.matrix);
      bookInst.setColorAt(i, b.color);
    });
    bookInst.instanceMatrix.needsUpdate = true;
    if (bookInst.instanceColor) bookInst.instanceColor.needsUpdate = true;
    scene.add(bookInst);

    // Floating warm dust motes
    const moteCount = 220;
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
      const t = clock.getElapsedTime();

      const targetX = prefersReducedMotion ? 0 : mouseX * 0.55;
      const targetY = prefersReducedMotion ? 1.5 : 1.5 - mouseY * 0.3;
      const targetZ = prefersReducedMotion ? 7.5 : 8.2 - scrollRatio * 8.0;

      camera.position.x += (targetX - camera.position.x) * 0.04;
      camera.position.y += (targetY - camera.position.y) * 0.04;
      camera.position.z += (targetZ - camera.position.z) * 0.04;
      camera.lookAt(mouseX * 0.25, 1.35 - mouseY * 0.15, camera.position.z - 12);

      // Subtle warm candle flicker
      const targetExposure = dimmedRef.current ? 0.38 : 1.05;
      renderer.toneMappingExposure +=
        (targetExposure - renderer.toneMappingExposure) * 0.06;

      if (!prefersReducedMotion) {
        warmLantern1.intensity = 17 + Math.sin(t * 2.1) * 1.2;
        warmLantern2.intensity = 15.5 + Math.cos(t * 1.7) * 1.1;
        motes.rotation.y = t * 0.015;
        motes.position.y = Math.sin(t * 0.4) * 0.12;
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
            ? 'bg-black/75 opacity-100'
            : 'bg-gradient-to-b from-black/40 via-black/30 to-black/70 opacity-100'
        }`}
      />
    </div>
  );
}
