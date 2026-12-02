'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface CyberIntroOverlayProps {
  onComplete: () => void;
}

type IntroPhase = 'timer' | 'logo-small' | 'logo-expand' | 'done';

/**
 * Three.js + Next.js Cyber Theme Loading Timer Intro:
 * 1. Neon Three.js cyber grid & holographic rings count 000 -> 100%
 * 2. When timer completes, BOOKISH logo appears small in the middle
 * 3. Logo expands smoothly to cover the whole screen, then reveals the library
 */
export function CyberIntroOverlay({ onComplete }: CyberIntroOverlayProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onCompleteRef = useRef(onComplete);
  const [phase, setPhase] = useState<IntroPhase>('timer');
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    try {
      if (sessionStorage.getItem('bookish_skip_cyber_intro') === '1') {
        sessionStorage.removeItem('bookish_skip_cyber_intro');
        onCompleteRef.current();
        return;
      }
    } catch {
      // ignore storage access issues
    }

    let cancelled = false;
    const startMs = performance.now();
    const timerDuration = 1050;

    // Smooth cyber counter 0 -> 100
    let countRaf = 0;
    const stepTimer = (now: number) => {
      if (cancelled) return;
      const p = Math.min(1, (now - startMs) / timerDuration);
      setPercent(Math.round(p * 100));
      if (p < 1) {
        countRaf = requestAnimationFrame(stepTimer);
      } else {
        setPhase('logo-small');
        setTimeout(() => {
          if (!cancelled) setPhase('logo-expand');
        }, 210);
        setTimeout(() => {
          if (!cancelled) {
            setPhase('done');
            onCompleteRef.current();
          }
        }, 780);
      }
    };
    countRaf = requestAnimationFrame(stepTimer);

    // Three.js Cyber Grid & Neon HUD Rings
    const container = containerRef.current;
    let renderer: THREE.WebGLRenderer | null = null;
    let sceneRaf = 0;
    const disposables: Array<{ dispose: () => void }> = [];

    if (container) {
      try {
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        const scene = new THREE.Scene();
        scene.background = new THREE.Color('#020617');
        scene.fog = new THREE.FogExp2('#020617', 0.055);

        const camera = new THREE.PerspectiveCamera(58, w / h, 0.1, 80);
        camera.position.set(0, 2.2, 10.5);
        camera.lookAt(0, 0.2, 0);

        renderer = new THREE.WebGLRenderer({
          antialias: w >= 768,
          alpha: false,
          powerPreference: 'high-performance',
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setSize(w, h);
        container.appendChild(renderer.domElement);

        // Neon Cyber Horizon Grid
        const grid = new THREE.GridHelper(36, 36, 0x22d3ee, 0x3b82f6);
        grid.position.y = -2.2;
        if (Array.isArray(grid.material)) {
          grid.material.forEach((m) => {
            m.transparent = true;
            m.opacity = 0.36;
          });
        } else {
          grid.material.transparent = true;
          grid.material.opacity = 0.36;
        }
        scene.add(grid);

        // Rotating Cyber Torus HUD Rings
        const outerGeo = new THREE.TorusGeometry(3.1, 0.035, 8, 64);
        const outerMat = new THREE.MeshBasicMaterial({
          color: '#22d3ee',
          transparent: true,
          opacity: 0.72,
        });
        const outerRing = new THREE.Mesh(outerGeo, outerMat);
        scene.add(outerRing);

        const innerGeo = new THREE.TorusGeometry(2.2, 0.03, 8, 48);
        const innerMat = new THREE.MeshBasicMaterial({
          color: '#a855f7',
          transparent: true,
          opacity: 0.65,
        });
        const innerRing = new THREE.Mesh(innerGeo, innerMat);
        scene.add(innerRing);

        const coreGeo = new THREE.IcosahedronGeometry(1.15, 1);
        const coreMat = new THREE.MeshBasicMaterial({
          color: '#38bdf8',
          wireframe: true,
          transparent: true,
          opacity: 0.45,
        });
        const coreMesh = new THREE.Mesh(coreGeo, coreMat);
        scene.add(coreMesh);

        // Cyber data particles
        const count = 120;
        const pts = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
          pts[i * 3] = (Math.random() - 0.5) * 22;
          pts[i * 3 + 1] = (Math.random() - 0.5) * 12;
          pts[i * 3 + 2] = -12 + Math.random() * 18;
        }
        const ptGeo = new THREE.BufferGeometry();
        ptGeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
        const ptMat = new THREE.PointsMaterial({
          color: '#38bdf8',
          size: 0.1,
          transparent: true,
          opacity: 0.85,
        });
        const particles = new THREE.Points(ptGeo, ptMat);
        scene.add(particles);

        disposables.push(outerGeo, outerMat, innerGeo, innerMat, coreGeo, coreMat, ptGeo, ptMat);

        const handleResize = () => {
          if (!container || !renderer) return;
          const nw = container.clientWidth || window.innerWidth;
          const nh = container.clientHeight || window.innerHeight;
          camera.aspect = nw / nh;
          camera.updateProjectionMatrix();
          renderer.setSize(nw, nh);
        };
        window.addEventListener('resize', handleResize);

        const renderLoop = (now: number) => {
          if (cancelled || !renderer) return;
          const t = now * 0.001;
          outerRing.rotation.z = t * 0.9;
          outerRing.rotation.x = Math.sin(t * 1.1) * 0.28;
          innerRing.rotation.z = -t * 1.3;
          innerRing.rotation.y = Math.cos(t * 0.9) * 0.35;
          coreMesh.rotation.y = t * 1.4;
          coreMesh.rotation.x = t * 0.7;
          grid.position.z = (t * 2.5) % 1;
          particles.rotation.y = t * 0.08;

          renderer.render(scene, camera);
          sceneRaf = requestAnimationFrame(renderLoop);
        };
        sceneRaf = requestAnimationFrame(renderLoop);

        return () => {
          cancelled = true;
          cancelAnimationFrame(countRaf);
          cancelAnimationFrame(sceneRaf);
          window.removeEventListener('resize', handleResize);
          for (const d of disposables) d.dispose();
          renderer?.dispose();
          renderer?.forceContextLoss();
          if (renderer && renderer.domElement.parentNode === container) {
            container.removeChild(renderer.domElement);
          }
        };
      } catch {
        // Fallback smoothly without WebGL
      }
    }

    return () => {
      cancelled = true;
      cancelAnimationFrame(countRaf);
      cancelAnimationFrame(sceneRaf);
    };
  }, []);

  if (phase === 'done') return null;

  return (
    <div
      aria-live="polite"
      className={`fixed inset-0 z-[90] flex items-center justify-center overflow-hidden bg-[#020617] text-cyan-100 transition-opacity duration-300 ${
        phase === 'logo-expand' ? 'pointer-events-none' : ''
      }`}
    >
      {/* Three.js Cyber Background */}
      <div ref={containerRef} className="pointer-events-none absolute inset-0" />

      {/* Subtle cyber scanline tint */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(34,211,238,0.12)_0%,rgba(2,6,23,0.72)_72%)]" />

      {/* Cyber Skip button */}
      {phase === 'timer' && (
        <button
          type="button"
          onClick={() => {
            setPhase('done');
            onCompleteRef.current();
          }}
          className="fixed top-5 right-5 z-20 rounded-full border border-cyan-400/40 bg-slate-950/80 px-3.5 py-1.5 text-[11px] font-bold tracking-widest text-cyan-300 uppercase hover:border-cyan-300 hover:bg-cyan-950/70 transition"
        >
          Skip →
        </button>
      )}

      {/* Phase 1: Cyber Loading Timer */}
      {phase === 'timer' && (
        <div className="relative z-10 flex flex-col items-center px-4 text-center">
          <span className="rounded-full border border-cyan-400/45 bg-cyan-950/60 px-3.5 py-1 font-mono text-[10px] font-bold tracking-[0.32em] text-cyan-300 uppercase shadow-[0_0_24px_rgba(34,211,238,0.35)]">
            Cyber Protocol • Initializing
          </span>
          <div className="mt-4 font-mono text-6xl font-black tabular-nums tracking-tight text-white drop-shadow-[0_0_24px_rgba(34,211,238,0.85)] sm:text-7xl">
            {String(percent).padStart(3, '0')}
            <span className="text-2xl text-cyan-400 sm:text-3xl">%</span>
          </div>
          <div className="mt-4 h-1.5 w-60 overflow-hidden rounded-full border border-cyan-400/35 bg-slate-950/90 sm:w-72">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-500 shadow-[0_0_16px_rgba(34,211,238,0.9)] transition-[width] duration-75"
              style={{ width: `${percent}%` }}
            />
          </div>
          <p className="mt-3 font-mono text-[11px] tracking-[0.24em] text-cyan-200/75 uppercase">
            Syncing BOOKISH 3D Sanctuary
          </p>
        </div>
      )}

      {/* Phase 2 & 3: Small centered logo -> expands to cover the whole screen */}
      {(phase === 'logo-small' || phase === 'logo-expand') && (
        <div className="relative z-20 flex items-center justify-center">
          <div
            className={`relative flex items-center justify-center overflow-hidden rounded-3xl border-2 border-cyan-300/70 shadow-[0_0_50px_rgba(34,211,238,0.8)] transition-all duration-500 ease-out ${
              phase === 'logo-small'
                ? 'h-20 w-20 scale-100 opacity-100'
                : 'h-28 w-28 scale-[22] opacity-0'
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.jpg?v=3"
              alt="BOOKISH Logo"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      )}
    </div>
  );
}
