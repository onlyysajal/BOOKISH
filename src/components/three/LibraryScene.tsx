'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface LibrarySceneProps {
  dimmed?: boolean;
  paused?: boolean;
  dayMode?: boolean;
  tintHex?: string;
}

/**
 * Refined ambient background for BHIKMANGA's editorial Normal Book section:
 * - Deep charcoal & midnight obsidian gradient with subtle champagne-gold ambient glow
 * - Ultra-lightweight Three.js architectural gold rings & soft sparse dust motes
 * - Zero distracting clutter, respects prefers-reduced-motion, and capped GPU load on mobile
 */
export default function LibraryScene({
  dimmed = false,
  paused = false,
  dayMode = false,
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

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReducedMotion) return;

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
          powerPreference: 'low-power',
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1 : 1.25));
        renderer.setSize(window.innerWidth, window.innerHeight);
        container.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(
          isMobile ? 55 : 46,
          window.innerWidth / window.innerHeight,
          0.1,
          50
        );
        camera.position.set(0, 0, 12);

        // Two architectural hairline rings floating softly in deep obsidian space
        const outerGeo = new THREE.TorusGeometry(6.8, 0.014, 8, 96);
        const outerMat = new THREE.MeshBasicMaterial({
          color: 0xd4af7a,
          transparent: true,
          opacity: 0.14,
        });
        const outerRing = new THREE.Mesh(outerGeo, outerMat);
        outerRing.position.set(3.2, 1.4, -8);
        outerRing.rotation.set(0.65, -0.35, 0.15);
        scene.add(outerRing);

        const innerGeo = new THREE.TorusGeometry(4.4, 0.011, 8, 72);
        const innerMat = new THREE.MeshBasicMaterial({
          color: 0x94a3b8,
          transparent: true,
          opacity: 0.1,
        });
        const innerRing = new THREE.Mesh(innerGeo, innerMat);
        innerRing.position.set(-4.2, -1.6, -10);
        innerRing.rotation.set(-0.45, 0.4, 0.25);
        scene.add(innerRing);

        // Minimal quiet ambient dust motes (very subtle depth without visual noise)
        const count = isMobile ? 42 : 88;
        const positions = new Float32Array(count * 3);
        let seed = 707;
        const rand = () => {
          seed = (seed * 16807) % 2147483647;
          return (seed - 1) / 2147483646;
        };
        for (let i = 0; i < count; i++) {
          positions[i * 3] = (rand() - 0.5) * 24;
          positions[i * 3 + 1] = (rand() - 0.5) * 14;
          positions[i * 3 + 2] = -14 + rand() * 14;
        }
        const moteGeo = new THREE.BufferGeometry();
        moteGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const moteMat = new THREE.PointsMaterial({
          color: 0xe6c896,
          size: isMobile ? 0.055 : 0.045,
          transparent: true,
          opacity: 0.28,
          depthWrite: false,
        });
        const motes = new THREE.Points(moteGeo, moteMat);
        scene.add(motes);

        let pointerX = 0;
        let pointerY = 0;
        let scrollY = 0;

        const onPointerMove = (e: PointerEvent) => {
          pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
          pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
        };
        const onScroll = () => {
          scrollY = window.scrollY;
        };
        const onResize = () => {
          if (!renderer) return;
          camera.aspect = window.innerWidth / window.innerHeight;
          camera.updateProjectionMatrix();
          renderer.setSize(window.innerWidth, window.innerHeight);
        };

        window.addEventListener('pointermove', onPointerMove, { passive: true });
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onResize);

        const clock = new THREE.Clock();
        const interval = isMobile ? 42 : 30;
        let lastTime = 0;

        const animate = (now: number) => {
          rafId = requestAnimationFrame(animate);
          if (document.hidden || pausedRef.current || !renderer) return;
          if (now - lastTime < interval) return;
          lastTime = now;

          const t = clock.getElapsedTime();
          const isDay = dayModeRef.current;
          const dimFactor = dimmedRef.current ? 0.3 : 1;

          outerMat.opacity = (isDay ? 0.08 : 0.14) * dimFactor;
          innerMat.opacity = (isDay ? 0.06 : 0.1) * dimFactor;
          moteMat.opacity = (isDay ? 0.12 : 0.26) * dimFactor;
          moteMat.color.setHex(isDay ? 0x9a6b2f : 0xe6c896);

          camera.position.x += (pointerX * 0.45 - camera.position.x) * 0.035;
          camera.position.y +=
            (-pointerY * 0.3 - Math.min(2.2, scrollY * 0.0012) - camera.position.y) *
            0.035;
          camera.lookAt(0, camera.position.y * 0.4, -6);

          outerRing.rotation.z = t * 0.05;
          outerRing.rotation.x = 0.65 + Math.sin(t * 0.14) * 0.06;
          innerRing.rotation.z = -t * 0.04;
          motes.rotation.y = t * 0.012;

          renderer.render(scene, camera);
        };

        rafId = requestAnimationFrame(animate);

        cleanupFns = [
          () => window.removeEventListener('pointermove', onPointerMove),
          () => window.removeEventListener('scroll', onScroll),
          () => window.removeEventListener('resize', onResize),
          () => {
            outerGeo.dispose();
            outerMat.dispose();
            innerGeo.dispose();
            innerMat.dispose();
            moteGeo.dispose();
            moteMat.dispose();
            renderer?.dispose();
            renderer?.forceContextLoss();
            if (renderer?.domElement.parentNode === container) {
              container.removeChild(renderer.domElement);
            }
          },
        ];
      } catch {
        // Soft CSS radial lighting remains active cleanly
      }
    }, 60);

    return () => {
      disposed = true;
      clearTimeout(bootTimer);
      cancelAnimationFrame(rafId);
      cleanupFns.forEach((fn) => fn());
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 -z-10 overflow-hidden pointer-events-none transition-colors duration-700 ${
        dayMode
          ? 'bg-gradient-to-b from-[#f8f5ef] via-[#f1ece3] to-[#e7dfd2]'
          : 'bg-[#06070b]'
      }`}
    >
      {/* Subtle architectural radial glow layers */}
      {!dayMode ? (
        <>
          <div className="absolute -top-40 left-1/2 h-[540px] w-[960px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(212,175,122,0.10)_0%,rgba(212,175,122,0.03)_42%,transparent_72%)]" />
          <div className="absolute -bottom-48 -right-24 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(56,78,128,0.13)_0%,transparent_70%)]" />
          <div className="absolute top-1/3 -left-32 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(176,132,72,0.07)_0%,transparent_70%)]" />
        </>
      ) : (
        <>
          <div className="absolute -top-32 left-1/2 h-[480px] w-[860px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(180,132,68,0.12)_0%,transparent_70%)]" />
          <div className="absolute bottom-0 right-0 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(148,163,184,0.16)_0%,transparent_70%)]" />
        </>
      )}

      <div ref={containerRef} className="w-full h-full" />

      {dimmed && (
        <div
          className={`absolute inset-0 transition-opacity duration-500 ${
            dayMode ? 'bg-[#f8f5ef]/70' : 'bg-[#040508]/80'
          }`}
        />
      )}
    </div>
  );
}
