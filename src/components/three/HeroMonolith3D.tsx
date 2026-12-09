'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface HeroMonolith3DProps {
  coverUrl?: string;
  dayMode?: boolean;
}

/**
 * Interactive 3D hardcover volume pedestal for the BHIKMANGA Hero Spotlight.
 * Lightweight single-mesh WebGL accent with gentle pointer tilt and reduced-motion guard.
 */
export default function HeroMonolith3D({
  coverUrl,
  dayMode = false,
}: HeroMonolith3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let rafId = 0;

    try {
      const w = container.clientWidth || 180;
      const h = container.clientHeight || 220;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 20);
      camera.position.set(0, 0.1, 4.9);

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(w, h);
      container.appendChild(renderer.domElement);

      scene.add(new THREE.AmbientLight(0xf6efe2, dayMode ? 1.5 : 1.05));
      const key = new THREE.DirectionalLight(0xfde6ba, 1.8);
      key.position.set(3, 4, 5);
      scene.add(key);

      const rim = new THREE.PointLight(0xd4af7a, 4.5, 10);
      rim.position.set(-2.2, 1.5, 2.5);
      scene.add(rim);

      const bookGroup = new THREE.Group();

      const coverTex = coverUrl ? new THREE.TextureLoader().load(coverUrl) : null;
      if (coverTex) coverTex.colorSpace = THREE.SRGBColorSpace;

      const frontMat = new THREE.MeshStandardMaterial({
        map: coverTex || undefined,
        color: coverTex ? 0xffffff : 0x161b26,
        roughness: 0.36,
        metalness: 0.12,
      });
      const spineMat = new THREE.MeshStandardMaterial({
        color: 0xb08448,
        roughness: 0.32,
        metalness: 0.65,
      });
      const pagesMat = new THREE.MeshStandardMaterial({
        color: 0xf4ead5,
        roughness: 0.85,
      });
      const backMat = new THREE.MeshStandardMaterial({
        color: 0x0b0e17,
        roughness: 0.55,
      });

      const geo = new THREE.BoxGeometry(1.58, 2.26, 0.24);
      const bookMesh = new THREE.Mesh(geo, [
        pagesMat, // right edge
        spineMat, // left spine
        pagesMat, // top
        pagesMat, // bottom
        frontMat, // front cover
        backMat,  // back
      ]);
      bookGroup.add(bookMesh);

      // Subtle architectural gold halo ring behind the tome
      const haloGeo = new THREE.TorusGeometry(1.45, 0.014, 8, 64);
      const haloMat = new THREE.MeshBasicMaterial({
        color: 0xd4af7a,
        transparent: true,
        opacity: 0.32,
      });
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.position.z = -0.5;
      scene.add(halo);
      scene.add(bookGroup);

      let targetRx = 0.08;
      let targetRy = -0.32;

      const onPointerMove = (e: PointerEvent) => {
        const rect = container.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
        const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
        targetRy = -0.25 + nx * 0.65;
        targetRx = 0.06 - ny * 0.4;
      };
      const onPointerLeave = () => {
        targetRx = 0.08;
        targetRy = -0.32;
      };

      container.addEventListener('pointermove', onPointerMove, { passive: true });
      container.addEventListener('pointerleave', onPointerLeave, { passive: true });

      const clock = new THREE.Clock();
      const animate = () => {
        rafId = requestAnimationFrame(animate);
        if (document.hidden || !renderer) return;
        const t = clock.getElapsedTime();
        bookGroup.rotation.y += (targetRy + Math.sin(t * 0.8) * 0.08 - bookGroup.rotation.y) * 0.08;
        bookGroup.rotation.x += (targetRx - bookGroup.rotation.x) * 0.08;
        bookGroup.position.y = Math.sin(t * 1.4) * 0.06;
        halo.rotation.z = t * 0.25;
        renderer.render(scene, camera);
      };
      rafId = requestAnimationFrame(animate);

      return () => {
        cancelAnimationFrame(rafId);
        container.removeEventListener('pointermove', onPointerMove);
        container.removeEventListener('pointerleave', onPointerLeave);
        geo.dispose();
        haloGeo.dispose();
        coverTex?.dispose();
        frontMat.dispose();
        spineMat.dispose();
        pagesMat.dispose();
        backMat.dispose();
        haloMat.dispose();
        renderer?.dispose();
        renderer?.forceContextLoss();
        if (renderer?.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    } catch {
      return undefined;
    }
  }, [coverUrl, dayMode]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="h-[190px] w-[155px] sm:h-[220px] sm:w-[180px] cursor-grab active:cursor-grabbing"
    />
  );
}
