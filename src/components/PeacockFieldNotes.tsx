'use client';

import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { ArrowUpRight } from 'lucide-react';

const EYE_SPOT_ANGLES = [
  -76, -57, -38, -19, 0, 19, 38, 57, 76,
];

const INNER_ANGLES = [-60, -36, -12, 12, 36, 60];

const SWATCHES = [
  {
    name: 'Cobalt',
    hex: '#1F55A8',
    detail: '200nm lattice',
    text: '#F3F0E7',
  },
  {
    name: 'Emerald',
    hex: '#0E7A5F',
    detail: 'Barbule sheen',
    text: '#F3F0E7',
  },
  {
    name: 'Bronze',
    hex: '#B8862A',
    detail: 'Gold inflection',
    text: '#F3F0E7',
  },
];

export default function PeacockFieldNotes({
  onExploreLibrary,
}: {
  onExploreLibrary?: () => void;
}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [inView, setInView] = useState(false);
  const [fanOpen, setFanOpen] = useState(true);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      queueMicrotask(() => {
        setInView(true);
        setFanOpen(true);
      });
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.18 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const fanActive = inView && fanOpen;

  return (
    <section
      id="field-notes"
      ref={sectionRef}
      className={`field-section relative overflow-x-clip bg-[var(--paper)] px-4 pb-20 pt-20 text-[var(--ink)] sm:px-8 lg:px-12 ${
        inView ? 'in-view' : ''
      }`}
    >
      <div className="mx-auto max-w-[1360px]">
        {/* Two-column editorial header */}
        <div
          style={{ '--fd': 0 } as CSSProperties}
          className="field-reveal grid grid-cols-1 items-end gap-8 border-b border-[var(--line)] pb-12 min-[901px]:grid-cols-[1.25fr_0.85fr]"
        >
          <div>
            <p className="mb-4 flex items-center gap-3 font-mono text-[10.5px] uppercase tracking-[0.2em] text-[var(--ink-3)]">
              <span className="font-semibold text-[var(--gold)]">02</span>
              <span className="h-[1px] w-7 bg-[var(--line)]" />
              <span>FIELD NOTES — WHY A PEACOCK</span>
            </p>
            <h2
              className="font-serif font-normal tracking-[-0.02em] text-[var(--ink)]"
              style={{
                fontSize: 'clamp(40px, 5.2vw, 78px)',
                lineHeight: 0.96,
              }}
            >
              It lands, it settles, then opens in{' '}
              <em className="italic text-[var(--cobalt)]">full colour.</em>
            </h2>
          </div>

          <p className="max-w-[440px] text-[16px] leading-[1.68] text-[var(--ink-2)]">
            A peacock does not show everything at once. It arrives softly, claims a
            quiet silhouette in the mist, and only after settling unveils the entire
            architecture in a single, deliberate fan. Every book shelf and folio on
            BHIKMANGA follows the same calm discipline.
          </p>
        </div>

        {/* Bento Grid: 1.35fr 1fr 1fr desktop, 1 column <=900px */}
        <div className="mt-10 grid grid-cols-1 gap-4 min-[901px]:grid-cols-[1.35fr_1fr_1fr]">
          {/* NOTE 01 · ANATOMY — Dark card spanning 2 rows */}
          <article
            style={{ '--fd': 1 } as CSSProperties}
            className="field-reveal flex flex-col justify-between rounded-[22px] bg-[var(--panel)] p-6 text-[#F3F0E7] shadow-[0_24px_60px_rgba(16,32,31,0.18)] sm:p-8 min-[901px]:row-span-2"
          >
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#E2B85A]">
                  NOTE 01 · ANATOMY
                </span>
                <div className="inline-flex rounded-full border border-white/15 bg-[#172A28] p-0.5 font-mono text-[9.5px] uppercase tracking-[0.16em]">
                  <button
                    type="button"
                    onClick={() => setFanOpen(false)}
                    className={`rounded-full px-3 py-1 transition ${
                      !fanOpen
                        ? 'bg-[#F3F0E7] text-[#0F1D1C]'
                        : 'text-[#AEB7AD] hover:text-[#F3F0E7]'
                    }`}
                  >
                    REST
                  </button>
                  <button
                    type="button"
                    onClick={() => setFanOpen(true)}
                    className={`rounded-full px-3 py-1 transition ${
                      fanOpen
                        ? 'bg-[#B8862A] text-[#F3F0E7]'
                        : 'text-[#AEB7AD] hover:text-[#F3F0E7]'
                    }`}
                  >
                    DISPLAY
                  </button>
                </div>
              </div>

              <h3 className="mt-5 font-serif text-[32px] leading-[1.04] tracking-[-0.015em] text-[#F3F0E7] sm:text-[38px]">
                The tail isn&apos;t actually the tail
              </h3>
              <p className="mt-3.5 text-[14.5px] leading-[1.65] text-[#CBD3CB]">
                The radiant display train is built from elongated upper-tail coverts.
                The real, stiffer tail sits discreetly underneath to lift and brace
                more than a hundred feathered eyes aloft without trembling.
              </p>
            </div>

            {/* Interactive SVG Fan: stroke-dashoffset self-draw + REST / DISPLAY state */}
            <div className="mt-8 rounded-[18px] border border-white/10 bg-[#172A28]/70 p-4 sm:p-5">
              <svg
                viewBox="0 0 320 190"
                className="h-auto w-full"
                role="img"
                aria-label="Diagram of peacock upper-tail coverts opening from rest to display"
              >
                {/* Semicircle structural arc */}
                <path
                  d="M 28 164 A 132 132 0 0 1 292 164"
                  fill="none"
                  stroke="rgba(226,184,90,0.35)"
                  strokeWidth="1.2"
                  strokeDasharray="416"
                  strokeDashoffset={fanActive ? 0 : 416}
                  style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(.2,.7,.1,1)' }}
                />

                {/* Outer 9 feather quills + eye-spots */}
                {EYE_SPOT_ANGLES.map((deg, idx) => {
                  const activeAngle = fanActive ? deg : deg * 0.08;
                  const rad = ((activeAngle - 90) * Math.PI) / 180;
                  const cx = 160;
                  const cy = 166;
                  const len = fanActive ? 124 : 96;
                  const x2 = cx + Math.cos(rad) * len;
                  const y2 = cy + Math.sin(rad) * len;

                  return (
                    <g
                      key={deg}
                      style={{
                        transition: `all 900ms cubic-bezier(.2,.7,.1,1) ${idx * 45}ms`,
                      }}
                    >
                      <line
                        x1={cx}
                        y1={cy}
                        x2={x2}
                        y2={y2}
                        stroke="#0E7A5F"
                        strokeWidth="1.35"
                        strokeOpacity={fanActive ? 0.85 : 0.45}
                        strokeDasharray="130"
                        strokeDashoffset={inView ? 0 : 130}
                        style={{
                          transition: `all 900ms cubic-bezier(.2,.7,.1,1) ${idx * 45}ms`,
                        }}
                      />
                      <circle
                        cx={x2}
                        cy={y2}
                        r={fanActive ? 9 : 4}
                        fill="#B8862A"
                        fillOpacity={fanActive ? 0.92 : 0.45}
                        style={{
                          transition: `all 850ms cubic-bezier(.2,.7,.1,1) ${idx * 45}ms`,
                        }}
                      />
                      <circle
                        cx={x2}
                        cy={y2}
                        r={fanActive ? 5.6 : 2.3}
                        fill="#0E7A5F"
                        style={{
                          transition: `all 850ms cubic-bezier(.2,.7,.1,1) ${idx * 45}ms`,
                        }}
                      />
                      <circle
                        cx={x2}
                        cy={y2}
                        r={fanActive ? 2.7 : 1.1}
                        fill="#1F55A8"
                        style={{
                          transition: `all 850ms cubic-bezier(.2,.7,.1,1) ${idx * 45}ms`,
                        }}
                      />
                    </g>
                  );
                })}

                {/* Inner 6 coverts */}
                {INNER_ANGLES.map((deg, idx) => {
                  const activeAngle = fanActive ? deg : deg * 0.06;
                  const rad = ((activeAngle - 90) * Math.PI) / 180;
                  const cx = 160;
                  const cy = 166;
                  const len = fanActive ? 80 : 62;
                  const x2 = cx + Math.cos(rad) * len;
                  const y2 = cy + Math.sin(rad) * len;

                  return (
                    <g
                      key={`inner-${deg}`}
                      style={{
                        transition: `all 850ms cubic-bezier(.2,.7,.1,1) ${idx * 40}ms`,
                      }}
                    >
                      <line
                        x1={cx}
                        y1={cy}
                        x2={x2}
                        y2={y2}
                        stroke="#E2B85A"
                        strokeWidth="1"
                        strokeOpacity={fanActive ? 0.65 : 0.28}
                      />
                      <circle
                        cx={x2}
                        cy={y2}
                        r={fanActive ? 4.4 : 2.2}
                        fill="#1F55A8"
                        stroke="#E2B85A"
                        strokeWidth="1.2"
                      />
                    </g>
                  );
                })}

                {/* True structural tail brace underneath */}
                <path
                  d="M 140 168 L 160 144 L 180 168 Z"
                  fill="#0F1D1C"
                  stroke="#E2B85A"
                  strokeWidth="1.2"
                />
                <text
                  x="160"
                  y="183"
                  textAnchor="middle"
                  fill="#AEB7AD"
                  fontSize="8.5"
                  letterSpacing="2"
                  fontFamily="monospace"
                >
                  {fanActive ? 'UPPER-TAIL COVERTS · OPEN DISPLAY' : 'TRUE TAIL BRACE · REST POSITION'}
                </text>
              </svg>
            </div>
          </article>

          {/* NOTE 02 · COLOUR */}
          <article
            style={{ '--fd': 2 } as CSSProperties}
            className="field-reveal flex flex-col justify-between rounded-[22px] border border-[var(--line)] bg-white/45 p-6 backdrop-blur-sm sm:p-7"
          >
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--ink-3)]">
                NOTE 02 · COLOUR
              </span>
              <h3 className="mt-4 font-serif text-[28px] leading-[1.08] text-[var(--ink)]">
                That blue isn&apos;t pigment
              </h3>
              <p className="mt-3 text-[14.5px] leading-[1.6] text-[var(--ink-2)]">
                Structural colour alone: nanoscale crystal barbules interfere with
                daylight so cobalt, emerald, and bronze shift as the reader leans in.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-2">
              {SWATCHES.map((swatch) => (
                <div
                  key={swatch.name}
                  className="peacock-swatch rounded-[14px] px-3 py-3 transition-transform duration-300 hover:-translate-y-0.5"
                  style={{
                    backgroundColor: swatch.hex,
                    color: swatch.text,
                  }}
                >
                  <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] opacity-90">
                    {swatch.name}
                  </p>
                  <p className="mt-1 font-serif text-[13px] opacity-95">
                    {swatch.detail}
                  </p>
                </div>
              ))}
            </div>
          </article>

          {/* NOTE 03 · RENEWAL */}
          <article
            style={{ '--fd': 3 } as CSSProperties}
            className="field-reveal flex flex-col justify-between rounded-[22px] border border-[var(--line)] bg-white/45 p-6 backdrop-blur-sm sm:p-7"
          >
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--ink-3)]">
                NOTE 03 · RENEWAL
              </span>
              <h3 className="mt-4 font-serif text-[28px] leading-[1.08] text-[var(--ink)]">
                A new train every year
              </h3>
              <p className="mt-3 text-[14.5px] leading-[1.6] text-[var(--ink-2)]">
                After the monsoon courtship, the peacock sheds every ornate covert
                feather and regrows a fresher, fuller train the following spring.
              </p>
            </div>

            <div className="mt-6 rounded-[14px] border border-[var(--line)] bg-[var(--bg)]/60 px-3.5 py-2.5">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--emerald)]">
                → REFRESH THE SHOW, KEEP THE BIRD
              </p>
            </div>
          </article>

          {/* NOTE 04 · HOME — spans 2 columns on desktop */}
          <article
            style={{ '--fd': 4 } as CSSProperties}
            className="field-reveal flex flex-col items-start justify-between gap-6 rounded-[22px] border border-[var(--line)] bg-white/45 p-6 backdrop-blur-sm sm:flex-row sm:items-center sm:p-7 min-[901px]:col-span-2"
          >
            <div className="max-w-[440px]">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--ink-3)]">
                NOTE 04 · HOME
              </span>
              <h3 className="mt-3 font-serif text-[30px] leading-[1.06] text-[var(--ink)]">
                India&apos;s national bird
              </h3>
              <p className="mt-2.5 text-[14.5px] leading-[1.6] text-[var(--ink-2)]">
                <em className="font-serif text-[16px] italic text-[var(--ink)]">
                  Pavo cristatus
                </em>{' '}
                since 1963 — equally at home among dawn courtyard Banyans in Delhi NCR
                and quiet literary pages designed to breathe.
              </p>
            </div>

            {/* Concentric SVG Eye-spot rotating smoothly */}
            <div className="flex shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--bg)]/70 p-3">
              <svg
                viewBox="0 0 112 112"
                className="peacock-eyespot-spin h-24 w-24"
                aria-hidden="true"
              >
                <circle
                  cx="56"
                  cy="56"
                  r="48"
                  fill="none"
                  stroke="#B8862A"
                  strokeWidth="1.5"
                  strokeDasharray="6 4"
                />
                <ellipse
                  cx="56"
                  cy="56"
                  rx="36"
                  ry="40"
                  fill="none"
                  stroke="#0E7A5F"
                  strokeWidth="2"
                />
                <ellipse
                  cx="56"
                  cy="56"
                  rx="24"
                  ry="28"
                  fill="#0E7A5F"
                  fillOpacity="0.14"
                  stroke="#1F55A8"
                  strokeWidth="2"
                />
                <ellipse cx="56" cy="57" rx="13" ry="16" fill="#1F55A8" />
                <circle cx="60" cy="50" r="3.5" fill="#E2B85A" />
              </svg>
            </div>
          </article>
        </div>

        {/* Dark 4-Stat Band (2x2 on <=900px, 4 cols desktop) */}
        <div
          style={{ '--fd': 5 } as CSSProperties}
          className="field-reveal mt-5 grid grid-cols-2 overflow-hidden rounded-[26px] bg-[var(--panel)] text-[#F3F0E7] shadow-[0_24px_60px_rgba(16,32,31,0.16)] min-[901px]:grid-cols-4"
        >
          {/* Stat 1: TRAIN ~1.5 m + ruler to 80% */}
          <div className="border-b border-r border-[rgba(243,240,231,0.12)] p-6 min-[901px]:border-b-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#AEB7AD]">
              TRAIN
            </p>
            <p className="mt-2 font-serif text-[34px] leading-none text-[#F3F0E7] sm:text-[42px]">
              ~1.5 m
            </p>
            <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[#E2B85A]"
                style={{
                  width: inView ? '80%' : '0%',
                  transition: 'width 1.1s cubic-bezier(.2,.7,.1,1) 180ms',
                }}
              />
            </div>
          </div>

          {/* Stat 2: EYE-SPOTS 150+ + 6 dots pop in one by one */}
          <div className="border-b border-[rgba(243,240,231,0.12)] p-6 min-[901px]:border-b-0 min-[901px]:border-r">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#AEB7AD]">
              EYE-SPOTS
            </p>
            <p className="mt-2 font-serif text-[34px] leading-none text-[#F3F0E7] sm:text-[42px]">
              150+
            </p>
            <div className="mt-4 flex items-center gap-2">
              {[0, 1, 2, 3, 4, 5].map((dotIdx) => (
                <span
                  key={dotIdx}
                  className="h-2.5 w-2.5 rounded-full"
                  style={{
                    backgroundColor:
                      dotIdx % 3 === 0
                        ? '#E2B85A'
                        : dotIdx % 3 === 1
                          ? '#0E7A5F'
                          : '#1F55A8',
                    transform: inView ? 'scale(1)' : 'scale(0)',
                    opacity: inView ? 1 : 0,
                    transition: `transform 420ms cubic-bezier(.2,.7,.1,1) ${220 + dotIdx * 90}ms, opacity 420ms ease ${220 + dotIdx * 90}ms`,
                  }}
                />
              ))}
            </div>
          </div>

          {/* Stat 3: COLOUR Zero (blue pigment) + shimmering cobalt-emerald-gold bar */}
          <div className="border-r border-[rgba(243,240,231,0.12)] p-6">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#AEB7AD]">
              COLOUR
            </p>
            <p className="mt-2 font-serif text-[34px] leading-none text-[#F3F0E7] sm:text-[42px]">
              Zero{' '}
              <span className="font-sans text-[12px] font-normal text-[#AEB7AD]">
                (blue pigment)
              </span>
            </p>
            <div className="peacock-shimmer-bar mt-4 h-1.5 w-full rounded-full" />
          </div>

          {/* Stat 4: DISPLAY "One fan" italic gold + self-drawing arc */}
          <div className="p-6">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#AEB7AD]">
              DISPLAY
            </p>
            <div className="mt-2 flex items-end justify-between gap-2">
              <p className="font-serif text-[34px] italic leading-none text-[#E2B85A] sm:text-[42px]">
                One fan
              </p>
              <svg viewBox="0 0 64 36" className="h-8 w-14 shrink-0" aria-hidden="true">
                <path
                  d="M 6 32 A 26 26 0 0 1 58 32"
                  fill="none"
                  stroke="#E2B85A"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeDasharray="84"
                  strokeDashoffset={inView ? 0 : 84}
                  style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(.2,.7,.1,1) 300ms' }}
                />
              </svg>
            </div>
          </div>
        </div>

        {/* Closing Serif Line & CTA */}
        <div
          style={{ '--fd': 6 } as CSSProperties}
          className="field-reveal mt-12 flex flex-col items-start justify-between gap-6 border-t border-[var(--line)] pt-10 sm:flex-row sm:items-center"
        >
          <p className="font-serif text-[30px] leading-[1.1] text-[var(--ink)] sm:text-[38px]">
            Pick an edition. Open the folio.{' '}
            <em className="italic text-[var(--cobalt)]">Read in full colour.</em>
          </p>

          {onExploreLibrary ? (
            <button
              type="button"
              onClick={onExploreLibrary}
              className="inline-flex min-h-[48px] shrink-0 items-center gap-3 rounded-full bg-gradient-to-r from-[#B8862A] to-[#D4A74A] px-6 py-2.5 text-[14px] font-semibold text-[#F3F0E7] shadow-[0_14px_30px_rgba(184,134,42,0.28)] transition hover:brightness-105"
            >
              <span>Explore BHIKMANGA</span>
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#0F1D1C] text-[#E2B85A]">
                <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </button>
          ) : (
            <a
              href="#book-catalog"
              className="inline-flex min-h-[48px] shrink-0 items-center gap-3 rounded-full bg-gradient-to-r from-[#B8862A] to-[#D4A74A] px-6 py-2.5 text-[14px] font-semibold text-[#F3F0E7] shadow-[0_14px_30px_rgba(184,134,42,0.28)] transition hover:brightness-105"
            >
              <span>Explore BHIKMANGA</span>
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#0F1D1C] text-[#E2B85A]">
                <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
