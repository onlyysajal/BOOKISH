'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { playBookOpenSound } from '@/lib/page-sound';

interface BookOpenAnimationProps {
  bookId: string;
  title: string;
  spineColor: string;
  onComplete: () => void;
}

function createTitleTexture(title: string, spineColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 720);
    grad.addColorStop(0, spineColor);
    grad.addColorStop(1, '#120c08');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 720);

    ctx.strokeStyle = 'rgba(212, 175, 55, 0.55)';
    ctx.lineWidth = 6;
    ctx.strokeRect(26, 26, 460, 668);

    ctx.fillStyle = '#e8c97a';
    ctx.font = '600 18px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('BHIKMANGA ARCHIVE', 256, 95);

    ctx.fillStyle = '#f8ebd2';
    ctx.font = 'bold 30px Georgia, serif';
    const words = title.split(' ');
    const lines: string[] = [];
    let current = '';
    for (const word of words) {
      if ((current + ' ' + word).trim().length > 20 && current) {
        lines.push(current.trim());
        current = word;
        if (lines.length >= 5) break;
      } else {
        current = (current + ' ' + word).trim();
      }
    }
    if (current && lines.length < 6) lines.push(current.trim());
    lines.forEach((line, i) => {
      ctx.fillText(line, 256, 270 + i * 44);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function BookOpenAnimation({
  bookId,
  title,
  spineColor,
  onComplete,
}: BookOpenAnimationProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    playBookOpenSound();

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (prefersReducedMotion) {
      const timer = setTimeout(() => {
        if (!completedRef.current) {
          completedRef.current = true;
          onCompleteRef.current();
        }
      }, 220);
      return () => clearTimeout(timer);
    }

    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      onComplete();
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 40);
    camera.position.set(0, 0.3, 6.2);

    scene.add(new THREE.AmbientLight(0xffe7c2, 0.85));
    const keyLight = new THREE.DirectionalLight(0xffdca8, 2.2);
    keyLight.position.set(2.5, 4, 5);
    scene.add(keyLight);

    const warmGlow = new THREE.PointLight(0xffb55a, 8, 12);
    warmGlow.position.set(0, 0.5, 2.5);
    scene.add(warmGlow);

    // Book dimensions
    const bookW = 2.05;
    const bookH = 2.85;
    const coverThick = 0.06;
    const pagesThick = 0.24;

    const bookGroup = new THREE.Group();
    bookGroup.rotation.x = 0.18;
    bookGroup.rotation.y = -0.35;
    scene.add(bookGroup);

    const leatherMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(spineColor),
      roughness: 0.48,
      metalness: 0.16,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.3,
      metalness: 0.78,
    });
    const paperMat = new THREE.MeshStandardMaterial({
      color: 0xf6ecd8,
      roughness: 0.86,
      metalness: 0.02,
    });

    // Back cover
    const backCover = new THREE.Mesh(
      new THREE.BoxGeometry(bookW, bookH, coverThick),
      leatherMat
    );
    backCover.position.set(0, 0, -pagesThick / 2 - coverThick / 2);
    bookGroup.add(backCover);

    // Spine along left edge (-bookW / 2)
    const spine = new THREE.Mesh(
      new THREE.BoxGeometry(coverThick * 1.4, bookH, pagesThick + coverThick * 2),
      leatherMat
    );
    spine.position.set(-bookW / 2 - coverThick * 0.4, 0, 0);
    bookGroup.add(spine);

    // Gold spine ribs
    for (const ry of [-0.9, -0.3, 0.3, 0.9]) {
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(coverThick * 1.5, 0.04, pagesThick + coverThick * 2.05),
        goldMat
      );
      band.position.set(-bookW / 2 - coverThick * 0.4, ry, 0);
      bookGroup.add(band);
    }

    // Inner parchment page block
    const pagesBlock = new THREE.Mesh(
      new THREE.BoxGeometry(bookW - 0.08, bookH - 0.1, pagesThick),
      paperMat
    );
    pagesBlock.position.set(0.02, 0, 0);
    bookGroup.add(pagesBlock);

    // Front cover pivot at the spine (-bookW / 2)
    const coverPivot = new THREE.Group();
    coverPivot.position.set(-bookW / 2, 0, pagesThick / 2 + coverThick / 2);
    bookGroup.add(coverPivot);

    const fallbackTex = createTitleTexture(title, spineColor);
    const frontFaceMat = new THREE.MeshStandardMaterial({
      map: fallbackTex,
      roughness: 0.38,
      metalness: 0.12,
    });

    // Load actual book cover image fast from CDN onto front cover
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    let loadedCoverTex: THREE.Texture | null = null;
    loader.load(
      `https://lh3.googleusercontent.com/d/${encodeURIComponent(bookId)}=w400`,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        loadedCoverTex = tex;
        frontFaceMat.map = tex;
        frontFaceMat.needsUpdate = true;
      },
      undefined,
      () => {
        // Keep fallback procedural canvas cover texture
      }
    );

    const frontCoverMats = [
      leatherMat, // right
      leatherMat, // left
      leatherMat, // top
      leatherMat, // bottom
      frontFaceMat, // front
      paperMat, // inside front cover
    ];
    const frontCover = new THREE.Mesh(
      new THREE.BoxGeometry(bookW, bookH, coverThick),
      frontCoverMats
    );
    frontCover.position.set(bookW / 2, 0, 0);
    coverPivot.add(frontCover);

    // Fanning parchment leaves inside
    const leafPivots: THREE.Group[] = [];
    const leafGeo = new THREE.BoxGeometry(bookW - 0.12, bookH - 0.14, 0.012);
    for (let i = 0; i < 4; i++) {
      const lp = new THREE.Group();
      lp.position.set(-bookW / 2 + 0.02, 0, pagesThick / 2 - i * 0.015);
      const leaf = new THREE.Mesh(leafGeo, paperMat);
      leaf.position.set((bookW - 0.12) / 2, 0, 0);
      lp.add(leaf);
      bookGroup.add(lp);
      leafPivots.push(lp);
    }

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const startTime = performance.now();
    const duration = 620; // ultra-snappy opening ms
    let rafId = 0;

    const easeInOutCubic = (x: number) =>
      x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const p = Math.min(1, elapsed / duration);
      const eased = easeInOutCubic(p);

      // Center & tilt book slightly towards viewer
      bookGroup.rotation.y = -0.35 + eased * 0.35;
      bookGroup.rotation.x = 0.18 - eased * 0.16;

      // Open the front cover smoothly from 0 to -160 deg
      const coverPhase = Math.min(1, p / 0.78);
      coverPivot.rotation.y = -easeInOutCubic(coverPhase) * (Math.PI * 0.88);

      // Fan the inner parchment leaves slightly behind the cover
      leafPivots.forEach((lp, idx) => {
        const delay = 0.14 + idx * 0.09;
        const leafPhase = Math.max(0, Math.min(1, (p - delay) / 0.65));
        lp.rotation.y = -easeInOutCubic(leafPhase) * (Math.PI * (0.8 - idx * 0.12));
      });

      // Zoom camera gracefully into the glowing pages at the end
      const zoomPhase = Math.max(0, (p - 0.35) / 0.65);
      camera.position.z = 6.2 - easeInOutCubic(zoomPhase) * 3.1;
      camera.position.x = easeInOutCubic(zoomPhase) * 0.25;

      renderer.render(scene, camera);

      if (p < 1) {
        rafId = requestAnimationFrame(animate);
      } else if (!completedRef.current) {
        completedRef.current = true;
        onCompleteRef.current();
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      fallbackTex.dispose();
      loadedCoverTex?.dispose();
      leafGeo.dispose();
      leatherMat.dispose();
      goldMat.dispose();
      paperMat.dispose();
      frontFaceMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [bookId, title, spineColor]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#090604]/92 backdrop-blur-md">
      <div ref={mountRef} className="w-full h-full" />
      <div className="pointer-events-none absolute bottom-10 left-0 right-0 flex flex-col items-center gap-2 px-4 text-center">
        <p className="text-xs uppercase tracking-[0.28em] text-amber-300/80">
          Opening Book
        </p>
        <h2 className="max-w-xl font-serif text-xl sm:text-2xl text-amber-50 drop-shadow">
          {title}
        </h2>
      </div>
      <button
        type="button"
        onClick={() => {
          if (!completedRef.current) {
            completedRef.current = true;
            onComplete();
          }
        }}
        className="absolute top-5 right-5 rounded-full border border-amber-300/30 bg-black/50 px-4 py-1.5 text-xs font-medium text-amber-100 hover:bg-amber-950/60 transition"
      >
        Skip Animation
      </button>
    </div>
  );
}
