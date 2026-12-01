'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { playMangaThrowSound, speakDeepAnimeVoice } from '@/lib/page-sound';

interface MangaThrowAnimationProps {
  bookId: string;
  title: string;
  onComplete: () => void;
}

/**
 * Cursed Manga opening animation in Three.js:
 * - Gnarled cursed tree silhouettes & falling branches in foreground/background
 * - A shadowy cursed sorcerer figure hurls the manga volume toward the viewer
 * - The manga spins forward with glowing bluish-purple cursed aura, opens its cover,
 *   and zooms directly into the main manga page (~1.05s total).
 */
export function MangaThrowAnimation({
  bookId,
  title,
  onComplete,
}: MangaThrowAnimationProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    playMangaThrowSound();

    // Speak the manga name in deep anime voice if not already spoken at click time
    try {
      const lastSpokenRaw = sessionStorage.getItem('bookish_manga_voiced_at');
      const now = Date.now();
      const recentlySpoken = lastSpokenRaw && now - Number(lastSpokenRaw) < 2200;
      if (!recentlySpoken) {
        speakDeepAnimeVoice(title);
      }
    } catch {
      speakDeepAnimeVoice(title);
    }

    const container = containerRef.current;
    if (!container) {
      const fallback = setTimeout(onComplete, 900);
      return () => clearTimeout(fallback);
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#040109');
    scene.fog = new THREE.FogExp2('#090315', 0.055);

    const camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 60);
    camera.position.set(0, 0.3, 6.2);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      const fallback = setTimeout(onComplete, 900);
      return () => clearTimeout(fallback);
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight('#4c1d95', 1.4));
    const blueRim = new THREE.PointLight('#6366f1', 26, 22);
    blueRim.position.set(-3, 3, 4);
    scene.add(blueRim);

    const crimsonRim = new THREE.PointLight('#ef4444', 18, 22);
    crimsonRim.position.set(3, -1, 4);
    scene.add(crimsonRim);

    // Shadowy cursed figure in the deep distance throwing the manga
    const throwerGroup = new THREE.Group();
    const shadowMat = new THREE.MeshBasicMaterial({
      color: '#070310',
      transparent: true,
      opacity: 0.92,
    });
    const auraMat = new THREE.MeshBasicMaterial({
      color: '#7c3aed',
      transparent: true,
      opacity: 0.55,
      wireframe: true,
    });

    const torso = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.8, 7), shadowMat);
    torso.position.y = -0.3;
    throwerGroup.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 12), shadowMat);
    head.position.y = 1.35;
    throwerGroup.add(head);

    // Glowing cursed eyes on the dark silhouette
    const eyeMat = new THREE.MeshBasicMaterial({ color: '#60a5fa' });
    const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeMat);
    leftEye.position.set(-0.14, 1.38, 0.38);
    const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeMat);
    rightEye.position.set(0.14, 1.38, 0.38);
    throwerGroup.add(leftEye, rightEye);

    // Throwing arm + cursed aura sphere
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.7, 6), shadowMat);
    arm.position.set(0.85, 0.65, 0.6);
    arm.rotation.z = -0.9;
    arm.rotation.x = 0.7;
    throwerGroup.add(arm);

    const throwAura = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 1), auraMat);
    throwAura.position.y = 0.4;
    throwerGroup.add(throwAura);

    throwerGroup.position.set(0, -0.2, -10.5);
    scene.add(throwerGroup);

    // Cursed trees & falling branches rushing past the camera
    const branchGeom = new THREE.CylinderGeometry(0.035, 0.095, 2.2, 5);
    const branchMat = new THREE.MeshStandardMaterial({
      color: '#190b2e',
      emissive: '#3b0764',
      emissiveIntensity: 0.5,
    });

    interface FallingBranch {
      mesh: THREE.Mesh;
      vy: number;
      vx: number;
      vz: number;
      rx: number;
      rz: number;
    }

    const branches: FallingBranch[] = [];
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(branchGeom, branchMat);
      m.position.set(
        (Math.random() - 0.5) * 11,
        1.5 + Math.random() * 5,
        -9 + Math.random() * 12
      );
      m.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      scene.add(m);
      branches.push({
        mesh: m,
        vy: -3.2 - Math.random() * 2.8,
        vx: (Math.random() - 0.5) * 1.4,
        vz: 2.0 + Math.random() * 3.0,
        rx: (Math.random() - 0.5) * 5,
        rz: (Math.random() - 0.5) * 5,
      });
    }

    // 3D Manga Book being thrown toward the viewer & snapping open into main page
    const mangaGroup = new THREE.Group();

    const coverTex = new THREE.TextureLoader().load(`/api/cover/${encodeURIComponent(bookId)}`);
    coverTex.colorSpace = THREE.SRGBColorSpace;

    const frontCoverMat = new THREE.MeshStandardMaterial({
      map: coverTex,
      color: '#ffffff',
      roughness: 0.42,
      emissive: '#312e81',
      emissiveIntensity: 0.25,
    });
    const backCoverMat = new THREE.MeshStandardMaterial({
      color: '#11081f',
      roughness: 0.7,
    });
    const pageMat = new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      emissive: '#e0e7ff',
      emissiveIntensity: 0.22,
      roughness: 0.85,
    });

    const pageW = 1.65;
    const pageH = 2.35;

    const rightPage = new THREE.Mesh(new THREE.BoxGeometry(pageW, pageH, 0.08), pageMat);
    rightPage.position.set(pageW / 2, 0, -0.04);
    mangaGroup.add(rightPage);

    const coverPivot = new THREE.Group();
    const frontCover = new THREE.Mesh(
      new THREE.BoxGeometry(pageW, pageH, 0.05),
      [
        backCoverMat,
        backCoverMat,
        backCoverMat,
        backCoverMat,
        frontCoverMat,
        pageMat,
      ]
    );
    frontCover.position.set(pageW / 2, 0, 0.025);
    coverPivot.add(frontCover);
    mangaGroup.add(coverPivot);

    // Center the closed book around origin initially
    mangaGroup.position.set(-0.4, -0.1, -9.8);
    scene.add(mangaGroup);

    const startTime = performance.now();
    const totalDuration = 1080;
    let rafId = 0;

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / totalDuration, 1);

      // Update falling cursed branches
      for (const b of branches) {
        b.mesh.position.y += b.vy * 0.016;
        b.mesh.position.x += b.vx * 0.016;
        b.mesh.position.z += b.vz * 0.016;
        b.mesh.rotation.x += b.rx * 0.016;
        b.mesh.rotation.z += b.rz * 0.016;
      }

      throwAura.rotation.y += 0.08;
      throwAura.rotation.z -= 0.05;

      // Phase 1 (0 -> 0.58): Hurl manga forward spinning through the cursed domain
      // Phase 2 (0.58 -> 1.0): Snap cover open and zoom camera straight into the bright manga page
      const throwT = Math.min(t / 0.58, 1);
      const easeOutThrow = 1 - Math.pow(1 - throwT, 3);

      mangaGroup.position.z = -9.8 + easeOutThrow * 11.4; // ends at +1.6
      mangaGroup.position.y = Math.sin(throwT * Math.PI) * 1.15 - 0.1;
      mangaGroup.position.x = -0.75 * easeOutThrow;

      if (t < 0.58) {
        mangaGroup.rotation.y = (1 - easeOutThrow) * Math.PI * 3.4;
        mangaGroup.rotation.z = (1 - easeOutThrow) * 0.65;
        mangaGroup.rotation.x = Math.sin(throwT * Math.PI) * 0.35;
      } else {
        const openT = (t - 0.58) / 0.42;
        const easeOpen = 1 - Math.pow(1 - openT, 3);
        mangaGroup.rotation.set(0, 0, 0);
        // Swing front cover open to the left
        coverPivot.rotation.y = -easeOpen * Math.PI * 0.88;
        // Zoom straight into the right-hand main manga page
        camera.position.z = 6.2 - easeOpen * 4.55;
        camera.position.x = easeOpen * 0.08;
      }

      renderer.render(scene, camera);

      if (t < 1) {
        rafId = requestAnimationFrame(animate);
      } else {
        setFadingOut(true);
      }
    };

    rafId = requestAnimationFrame(animate);
    const doneTimer = setTimeout(() => {
      setFadingOut(true);
      setTimeout(onComplete, 180);
    }, totalDuration);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(doneTimer);
      coverTex.dispose();
      branchGeom.dispose();
      branchMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [bookId, title, onComplete]);

  return (
    <div
      className={`fixed inset-0 z-50 overflow-hidden bg-[#040109] transition-opacity duration-200 ${
        fadingOut ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div ref={containerRef} className="h-full w-full" />

      {/* Cursed vignette & manga title flash */}
      <div className="pointer-events-none fixed inset-x-0 bottom-10 flex flex-col items-center px-4 text-center">
        <span className="mb-1 rounded-full border border-indigo-400/40 bg-indigo-950/75 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.26em] text-indigo-200 shadow-[0_0_24px_rgba(99,102,241,0.55)]">
          Cursed Domain Unsealed
        </span>
        <p className="max-w-md truncate font-serif text-lg font-bold tracking-wide text-white drop-shadow-[0_2px_16px_rgba(139,92,246,0.8)]">
          {title}
        </p>
      </div>
    </div>
  );
}
