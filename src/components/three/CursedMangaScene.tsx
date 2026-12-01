'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface CursedMangaSceneProps {
  paused?: boolean;
}

/**
 * Full-screen Three.js dark cursed anime domain background for /manga:
 * - Gnarled dark cursed trees framing both edges of the domain
 * - Falling twisted cursed branches drifting downward through mist
 * - Glowing bluish-purple and crimson cursed energy embers
 * - Pulsing dark domain eclipse halo in the upper sky
 */
export function CursedMangaScene({ paused = false }: CursedMangaSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(paused);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const isMobile = width < 768;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#05020b');
    scene.fog = new THREE.FogExp2('#090316', 0.048);

    const camera = new THREE.PerspectiveCamera(56, width / height, 0.1, 90);
    camera.position.set(0, 1.4, 14);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isMobile,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    const disposables: Array<{ dispose: () => void }> = [];

    const ambient = new THREE.AmbientLight('#20103a', 1.15);
    scene.add(ambient);

    const cursedBlueLight = new THREE.PointLight('#6d5cff', 28, 34, 1.5);
    cursedBlueLight.position.set(-5, 4.5, 4);
    scene.add(cursedBlueLight);

    const cursedVioletLight = new THREE.PointLight('#a855f7', 24, 34, 1.5);
    cursedVioletLight.position.set(5.5, 3.5, 3);
    scene.add(cursedVioletLight);

    const crimsonUnderLight = new THREE.PointLight('#ef4444', 18, 28, 1.6);
    crimsonUnderLight.position.set(0, -3.5, 5);
    scene.add(crimsonUnderLight);

    // Pulsing cursed domain eclipse / halo in the background
    const domainGroup = new THREE.Group();
    domainGroup.position.set(0, 2.8, -14);

    const eclipseGeo = new THREE.CircleGeometry(4.2, 40);
    const eclipseMat = new THREE.MeshBasicMaterial({ color: '#030107' });
    disposables.push(eclipseGeo, eclipseMat);
    domainGroup.add(new THREE.Mesh(eclipseGeo, eclipseMat));

    const innerRingGeo = new THREE.RingGeometry(4.22, 4.55, 48);
    const innerRingMat = new THREE.MeshBasicMaterial({
      color: '#6366f1',
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    });
    disposables.push(innerRingGeo, innerRingMat);
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    domainGroup.add(innerRing);

    const outerRingGeo = new THREE.RingGeometry(4.9, 5.1, 48);
    const outerRingMat = new THREE.MeshBasicMaterial({
      color: '#a855f7',
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
    });
    disposables.push(outerRingGeo, outerRingMat);
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
    domainGroup.add(outerRing);

    const runeRingGeo = new THREE.TorusGeometry(5.65, 0.05, 8, 40);
    const runeRingMat = new THREE.MeshBasicMaterial({
      color: '#dc2626',
      transparent: true,
      opacity: 0.28,
      wireframe: true,
    });
    disposables.push(runeRingGeo, runeRingMat);
    const runeRing = new THREE.Mesh(runeRingGeo, runeRingMat);
    domainGroup.add(runeRing);

    scene.add(domainGroup);

    // Dark gnarled cursed trees along left and right edges (shared unit geometries)
    const barkMat = new THREE.MeshStandardMaterial({
      color: '#0e0717',
      roughness: 0.92,
      metalness: 0.08,
    });
    const trunkUnitGeo = new THREE.CylinderGeometry(0.18, 0.45, 13, 7);
    const limbUnitGeo = new THREE.CylinderGeometry(0.04, 0.14, 5.4, 6);
    disposables.push(barkMat, trunkUnitGeo, limbUnitGeo);

    const treePositions: Array<{ x: number; z: number; scale: number; lean: number }> = [
      { x: -10.5, z: -2, scale: 1.25, lean: 0.14 },
      { x: -8.2, z: -6.5, scale: 1.05, lean: 0.22 },
      { x: -12.4, z: -9.5, scale: 1.45, lean: 0.1 },
      { x: 10.5, z: -2.2, scale: 1.2, lean: -0.15 },
      { x: 8.4, z: -6.8, scale: 1.0, lean: -0.22 },
      { x: 12.2, z: -10, scale: 1.4, lean: -0.1 },
    ];

    const trees: THREE.Group[] = [];
    for (const cfg of treePositions) {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(trunkUnitGeo, barkMat);
      trunk.scale.setScalar(cfg.scale);
      trunk.position.y = 1.5;
      trunk.rotation.z = cfg.lean;
      tree.add(trunk);

      for (let b = 0; b < 4; b++) {
        const limb = new THREE.Mesh(limbUnitGeo, barkMat);
        limb.scale.setScalar(cfg.scale);
        const dir = b % 2 === 0 ? 1 : -1;
        limb.position.set(dir * 1.4 * cfg.scale, 2.2 + b * 1.35, (b - 1.5) * 0.35);
        limb.rotation.z = dir * (0.65 + b * 0.12);
        limb.rotation.y = b * 0.5;
        tree.add(limb);
      }

      tree.position.set(cfg.x, -4.5, cfg.z);
      scene.add(tree);
      trees.push(tree);
    }

    // Falling cursed tree branches tumbling from the sky
    const fallingBranchCount = isMobile ? 16 : 28;
    const branchGeom = new THREE.CylinderGeometry(0.03, 0.085, 1.55, 5);
    const branchMat = new THREE.MeshStandardMaterial({
      color: '#1b102c',
      emissive: '#31145c',
      emissiveIntensity: 0.55,
      roughness: 0.85,
    });
    disposables.push(branchGeom, branchMat);

    interface FallingBranch {
      mesh: THREE.Mesh;
      speedY: number;
      driftX: number;
      spinX: number;
      spinZ: number;
    }

    const fallingBranches: FallingBranch[] = [];
    for (let i = 0; i < fallingBranchCount; i++) {
      const mesh = new THREE.Mesh(branchGeom, branchMat);
      const scale = 0.65 + (i % 5) * 0.22;
      mesh.scale.setScalar(scale);
      mesh.position.set(
        (Math.random() - 0.5) * 24,
        -8 + Math.random() * 20,
        -10 + Math.random() * 14
      );
      mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      scene.add(mesh);
      fallingBranches.push({
        mesh,
        speedY: 1.0 + Math.random() * 1.4,
        driftX: (Math.random() - 0.5) * 0.45,
        spinX: (Math.random() - 0.5) * 1.3,
        spinZ: (Math.random() - 0.5) * 1.5,
      });
    }

    // Floating / rising cursed energy embers (bluish-purple + crimson)
    const emberCount = isMobile ? 110 : 200;
    const emberPositions = new Float32Array(emberCount * 3);
    const emberColors = new Float32Array(emberCount * 3);
    const palette = [
      new THREE.Color('#6366f1'),
      new THREE.Color('#8b5cf6'),
      new THREE.Color('#38bdf8'),
      new THREE.Color('#ef4444'),
    ];

    for (let i = 0; i < emberCount; i++) {
      emberPositions[i * 3] = (Math.random() - 0.5) * 26;
      emberPositions[i * 3 + 1] = (Math.random() - 0.5) * 18;
      emberPositions[i * 3 + 2] = -12 + Math.random() * 18;
      const c = palette[i % palette.length];
      emberColors[i * 3] = c.r;
      emberColors[i * 3 + 1] = c.g;
      emberColors[i * 3 + 2] = c.b;
    }

    const emberGeometry = new THREE.BufferGeometry();
    emberGeometry.setAttribute('position', new THREE.BufferAttribute(emberPositions, 3));
    emberGeometry.setAttribute('color', new THREE.BufferAttribute(emberColors, 3));

    const emberMaterial = new THREE.PointsMaterial({
      size: 0.14,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    disposables.push(emberGeometry, emberMaterial);
    const embers = new THREE.Points(emberGeometry, emberMaterial);
    scene.add(embers);

    let pointerX = 0;
    let pointerY = 0;
    const handlePointerMove = (e: PointerEvent) => {
      pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    let prevTime = performance.now();
    let lastFrameTime = 0;
    const minFrameMs = isMobile ? 1000 / 30 : 1000 / 45;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      if (pausedRef.current) return;
      if (now - lastFrameTime < minFrameMs) return;
      lastFrameTime = now;

      const dt = Math.min((now - prevTime) / 1000, 0.08);
      prevTime = now;
      const elapsed = now * 0.001;

      const pulse = 1 + Math.sin(elapsed * 1.9) * 0.04;
      innerRing.scale.setScalar(pulse);
      outerRing.rotation.z = elapsed * 0.14;
      runeRing.rotation.z = -elapsed * 0.25;
      runeRing.rotation.x = Math.sin(elapsed * 0.6) * 0.15;

      cursedBlueLight.intensity = 26 + Math.sin(elapsed * 2.4) * 6;
      cursedVioletLight.intensity = 22 + Math.cos(elapsed * 2.1) * 5;

      trees.forEach((tree, idx) => {
        tree.rotation.z = Math.sin(elapsed * 0.7 + idx) * 0.025;
      });

      for (const b of fallingBranches) {
        b.mesh.position.y -= b.speedY * dt;
        b.mesh.position.x += (b.driftX + Math.sin(elapsed + b.mesh.position.y) * 0.25) * dt;
        b.mesh.rotation.x += b.spinX * dt;
        b.mesh.rotation.z += b.spinZ * dt;
        if (b.mesh.position.y < -9.5) {
          b.mesh.position.y = 10.5 + Math.random() * 3;
          b.mesh.position.x = (Math.random() - 0.5) * 24;
        }
      }

      const posAttr = emberGeometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < emberCount; i++) {
        let y = posAttr.getY(i) + (0.65 + (i % 4) * 0.22) * dt;
        let x = posAttr.getX(i) + Math.sin(elapsed * 1.2 + i) * 0.18 * dt;
        if (y > 9.5) {
          y = -9.5;
          x = (Math.random() - 0.5) * 26;
        }
        posAttr.setXY(i, x, y);
      }
      posAttr.needsUpdate = true;

      camera.position.x += (pointerX * 0.75 - camera.position.x) * 0.04;
      camera.position.y += (1.4 - pointerY * 0.45 - camera.position.y) * 0.04;
      camera.lookAt(0, 1.2, -6);

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      for (const d of disposables) d.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#05020b]"
    />
  );
}
