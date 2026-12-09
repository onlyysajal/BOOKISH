'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import * as THREE from 'three';
import { Mic, MicOff, Send, Sparkles, X } from 'lucide-react';
import { BOOKS, type Book } from '@/lib/books';
import { getBookSeoProfile } from '@/lib/book-seo';

interface ChatMessage {
  role: 'assistant' | 'user';
  text: string;
  books?: Book[];
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

export type VoiceReaderAction =
  | 'next_page'
  | 'prev_page'
  | 'zoom_in'
  | 'zoom_out'
  | 'fullscreen'
  | 'tts_toggle';

function dispatchReaderAction(action: VoiceReaderAction, transcript: string) {
  window.dispatchEvent(
    new CustomEvent('bookish:voice-command', {
      detail: { action, transcript },
    })
  );
}

/**
 * Mini Three.js Holographic AI Core Orb inside the bottom-left corner button.
 */
function ThreeAiOrb({ active }: { active: boolean }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(active);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let rafId = 0;

    try {
      const size = 54;
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 20);
      camera.position.z = 3.2;

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(size, size);
      container.appendChild(renderer.domElement);

      const coreGeo = new THREE.IcosahedronGeometry(0.75, 1);
      const coreMat = new THREE.MeshBasicMaterial({
        color: '#22d3ee',
        wireframe: true,
        transparent: true,
        opacity: 0.9,
      });
      const core = new THREE.Mesh(coreGeo, coreMat);
      scene.add(core);

      const innerGeo = new THREE.SphereGeometry(0.42, 16, 16);
      const innerMat = new THREE.MeshBasicMaterial({
        color: '#818cf8',
        transparent: true,
        opacity: 0.78,
      });
      const inner = new THREE.Mesh(innerGeo, innerMat);
      scene.add(inner);

      const ringGeo = new THREE.TorusGeometry(1.05, 0.045, 8, 36);
      const ringMat = new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.75,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = 1.1;
      scene.add(ring);

      const animate = (now: number) => {
        const t = now * 0.001;
        const speed = activeRef.current ? 2.8 : 1.0;
        coreMat.color.set(activeRef.current ? '#34d399' : '#22d3ee');
        innerMat.color.set(activeRef.current ? '#10b981' : '#818cf8');

        core.rotation.y = t * 1.1 * speed;
        core.rotation.x = t * 0.7 * speed;
        ring.rotation.z = t * 1.6 * speed;
        const scale = activeRef.current ? 1 + Math.sin(t * 8) * 0.08 : 1;
        core.scale.setScalar(scale);

        renderer?.render(scene, camera);
        rafId = requestAnimationFrame(animate);
      };
      rafId = requestAnimationFrame(animate);

      return () => {
        cancelAnimationFrame(rafId);
        coreGeo.dispose();
        coreMat.dispose();
        innerGeo.dispose();
        innerMat.dispose();
        ringGeo.dispose();
        ringMat.dispose();
        renderer?.dispose();
        renderer?.forceContextLoss();
        if (renderer && renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    } catch {
      return undefined;
    }
  }, []);

  return <div ref={mountRef} className="h-[54px] w-[54px]" />;
}

/**
 * Bottom-left Three.js + Next.js AI Reading Assistant with continuous Voice Commands.
 */
export function AiVoiceAssistant() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: 'Hi! I am BHIKMANGA AI. Say "turn the page", "next", or "aage" while reading, or ask me to open any book or switch to Manga Section.',
    },
  ]);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const shouldKeepListeningRef = useRef(false);
  const lastPageTurnAtRef = useRef(0);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setVoiceFeedback(msg);
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = setTimeout(() => setVoiceFeedback(null), 2600);
  }, []);

  const handleCommandText = useCallback(
    (rawText: string, fromVoice = false) => {
      const text = rawText.trim();
      if (!text) return;
      const lower = text.toLowerCase();

      // 1. Page turn commands ("turn the page", "next", "aage" / Devanagari "आगे")
      const isNext =
        /\b(turn\s*(the\s*)?page|next(\s*page)?|aage|age|agay|forward)\b/i.test(lower) ||
        text.includes('आगे');
      if (isNext) {
        const now = Date.now();
        if (now - lastPageTurnAtRef.current < 850) return;
        lastPageTurnAtRef.current = now;
        dispatchReaderAction('next_page', text);
        showToast('Turning to next page →');
        if (!fromVoice) {
          setMessages((m) => [
            ...m,
            { role: 'user', text },
            { role: 'assistant', text: 'Turned to the next page.' },
          ]);
        }
        return;
      }

      const isPrev =
        /\b(prev(ious)?(\s*page)?|go\s*back|back\s*page|peeche|piche)\b/i.test(lower) ||
        text.includes('पीछे');
      if (isPrev) {
        const now = Date.now();
        if (now - lastPageTurnAtRef.current < 850) return;
        lastPageTurnAtRef.current = now;
        dispatchReaderAction('prev_page', text);
        showToast('← Previous page');
        if (!fromVoice) {
          setMessages((m) => [
            ...m,
            { role: 'user', text },
            { role: 'assistant', text: 'Turned back to the previous page.' },
          ]);
        }
        return;
      }

      if (/\b(zoom\s*in|bigger)\b/i.test(lower)) {
        dispatchReaderAction('zoom_in', text);
        showToast('Zooming in');
        return;
      }
      if (/\b(zoom\s*out|smaller)\b/i.test(lower)) {
        dispatchReaderAction('zoom_out', text);
        showToast('Zooming out');
        return;
      }
      if (/\b(full\s*screen|fullscreen|focus\s*mode)\b/i.test(lower)) {
        dispatchReaderAction('fullscreen', text);
        showToast('Toggling full screen');
        return;
      }
      if (/\b(read\s*aloud|speak|listen)\b/i.test(lower)) {
        dispatchReaderAction('tts_toggle', text);
        showToast('Toggling read aloud');
        return;
      }

      // 2. Realm switching voice commands
      const currentPath =
        typeof window !== 'undefined' ? window.location.pathname : '/';
      if (/\b(manga(\s*section)?|jujutsu|jjk|anime)\b/i.test(lower) && !currentPath.startsWith('/books/')) {
        showToast('Opening Manga Section...');
        if (!fromVoice) {
          setMessages((m) => [
            ...m,
            { role: 'user', text },
            { role: 'assistant', text: 'Entering the Cursed Manga Section...' },
          ]);
        }
        router.push('/manga');
        return;
      }

      if (/\b(normal\s*books?|home|library)\b/i.test(lower) && currentPath !== '/') {
        try {
          sessionStorage.setItem('bookish_skip_cyber_intro', '1');
        } catch {}
        showToast('Opening Normal Books...');
        router.push('/');
        return;
      }

      // 3. Search / recommend / open specific book
      if (!fromVoice || /\b(open|find|search|recommend|book|about|summary)\b/i.test(lower)) {
        const cleanedQuery = lower
          .replace(/\b(open|find|search|read|show|me|please|about|the|book|recommend|books|for)\b/gi, ' ')
          .replace(/\s+/g, ' ')
          .trim();

        const tokens = cleanedQuery.split(' ').filter((t) => t.length >= 2);
        const matches =
          tokens.length > 0
            ? BOOKS.filter((b) => {
                const hay = `${b.title} ${b.category} ${b.language}`.toLowerCase();
                return tokens.some((tok) => hay.includes(tok));
              }).slice(0, 4)
            : BOOKS.slice(0, 3);

        if (lower.startsWith('open ') && matches.length > 0) {
          showToast(`Opening ${matches[0].title}`);
          router.push(`/books/${matches[0].slug}`);
        }

        const reply =
          matches.length > 0
            ? `Here are top matching books — ${getBookSeoProfile(matches[0]).shortAnswer}`
            : 'I could not find an exact match. Try searching keywords like Gita, Stock Market, Habit, or Jujutsu Kaisen.';

        setMessages((m) => [
          ...m.slice(-8),
          { role: 'user', text },
          { role: 'assistant', text: reply, books: matches },
        ]);
        if (!open) setOpen(true);
      }
    },
    [open, router, showToast]
  );

  const stopListening = useCallback(() => {
    shouldKeepListeningRef.current = false;
    setListening(false);
    try {
      recognitionRef.current?.stop();
    } catch {}
  }, []);

  const startListening = useCallback(() => {
    if (typeof window === 'undefined') return;
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SR = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SR) {
      setOpen(true);
      showToast('Voice mic unsupported on this browser — type below!');
      return;
    }

    try {
      const rec = new SR();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-IN'; // Understands English + "aage" / Hindi-English commands well!

      rec.onresult = (event) => {
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i];
          const transcript = res[0]?.transcript?.trim();
          if (!transcript) continue;
          // React rapidly even on interim results for crisp page turn commands
          const isTurnCmd =
            /\b(turn\s*(the\s*)?page|next|aage|age|agay|previous|prev|back|peeche|piche)\b/i.test(
              transcript
            ) ||
            transcript.includes('आगे') ||
            transcript.includes('पीछे');
          if (isTurnCmd || res.isFinal) {
            handleCommandText(transcript, true);
          }
        }
      };

      rec.onerror = (ev) => {
        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
          shouldKeepListeningRef.current = false;
          setListening(false);
          showToast('Microphone permission denied');
        }
      };

      rec.onend = () => {
        if (shouldKeepListeningRef.current) {
          try {
            rec.start();
          } catch {
            setListening(false);
            shouldKeepListeningRef.current = false;
          }
        } else {
          setListening(false);
        }
      };

      recognitionRef.current = rec;
      shouldKeepListeningRef.current = true;
      setListening(true);
      rec.start();
      showToast('Listening: say "turn the page", "next", or "aage"');
    } catch {
      setListening(false);
      showToast('Unable to start microphone');
    }
  }, [handleCommandText, showToast]);

  useEffect(() => {
    return () => {
      shouldKeepListeningRef.current = false;
      try {
        recognitionRef.current?.stop();
      } catch {}
    };
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    const msg = input.trim();
    setInput('');
    handleCommandText(msg, false);
  };

  return (
    <div className="fixed bottom-3 left-3 sm:bottom-4 sm:left-4 z-[65] flex flex-col items-start gap-2.5">
      {/* Assistant Drawer */}
      {open && (
        <div className="w-[min(calc(100vw-1.5rem),340px)] rounded-2xl border border-[#d4af7a]/35 bg-[#090c14]/96 p-3.5 text-slate-100 shadow-[0_12px_48px_rgba(0,0,0,0.65)] backdrop-blur-xl">
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#d4af7a]" />
              <div>
                <p className="font-serif text-sm font-bold text-[#f8f3ea]">
                  BHIKMANGA AI Assistant
                </p>
                <p className="text-[10px] text-[#d4af7a]/80">
                  Voice &amp; 3D Reading Companion
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close AI Assistant"
              className="rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-2.5 max-h-56 space-y-2.5 overflow-y-auto pr-1 text-xs">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`rounded-xl px-3 py-2 ${
                  m.role === 'user'
                    ? 'ml-6 bg-cyan-500/20 text-cyan-50 border border-cyan-400/30'
                    : 'mr-4 bg-white/5 text-slate-200 border border-white/10'
                }`}
              >
                <p className="leading-relaxed">{m.text}</p>
                {m.books && m.books.length > 0 && (
                  <div className="mt-2 flex flex-col gap-1">
                    {m.books.map((b) => (
                      <Link
                        key={b.id}
                        href={`/books/${b.slug}`}
                        onClick={() => setOpen(false)}
                        className="truncate rounded-lg border border-cyan-400/25 bg-cyan-950/50 px-2.5 py-1 text-[11px] font-semibold text-cyan-200 hover:bg-cyan-500/25"
                      >
                        Read: {b.title} →
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Voice command quick hint chips */}
          <div className="mt-2.5 flex flex-wrap gap-1">
            {['Turn the page', 'Next', 'Aage', 'Manga section'].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => handleCommandText(chip, false)}
                className="rounded-full border border-cyan-400/25 bg-cyan-950/40 px-2 py-0.5 text-[10px] text-cyan-200 hover:bg-cyan-500/25"
              >
                “{chip}”
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="mt-2.5 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => (listening ? stopListening() : startListening())}
              title={listening ? 'Stop voice commands' : 'Start voice commands'}
              className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition ${
                listening
                  ? 'border-emerald-400 bg-emerald-500 text-slate-950 animate-pulse'
                  : 'border-cyan-400/35 bg-cyan-950/60 text-cyan-200 hover:bg-cyan-800/60'
              }`}
            >
              {listening ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask or say 'aage', 'next'..."
              className="w-full rounded-full border border-cyan-400/25 bg-black/50 px-3 py-1.5 text-xs text-white placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Send command"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cyan-400 text-slate-950 hover:bg-cyan-300"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Three.js AI Orb + Live Mic Pill */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          title="Open BHIKMANGA 3D AI Assistant"
          aria-label="Open BHIKMANGA AI Assistant"
          className={`group relative flex h-[48px] w-[48px] sm:h-[54px] sm:w-[54px] items-center justify-center overflow-hidden rounded-full border bg-[#080b13]/92 shadow-[0_6px_28px_rgba(0,0,0,0.6)] backdrop-blur-md transition hover:scale-105 ${
            listening ? 'border-emerald-400 ring-2 ring-emerald-400/40' : 'border-[#d4af7a]/45'
          }`}
        >
          <ThreeAiOrb active={listening} />
        </button>

        <button
          type="button"
          onClick={() => (listening ? stopListening() : startListening())}
          title={listening ? 'Voice commands active — click to pause' : 'Enable voice page-turn commands'}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold shadow-lg backdrop-blur-md transition ${
            listening
              ? 'border-emerald-300/80 bg-emerald-500 text-slate-950 animate-pulse'
              : 'border-cyan-400/35 bg-[#060b16]/85 text-cyan-100 hover:border-cyan-300'
          }`}
        >
          {listening ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5 text-cyan-300" />}
          <span>{listening ? 'Mic On' : 'Voice'}</span>
        </button>

        {voiceFeedback && (
          <div className="hidden sm:block rounded-full border border-cyan-300/40 bg-[#060b16]/90 px-3 py-1 text-[11px] font-medium text-cyan-200 shadow-lg">
            {voiceFeedback}
          </div>
        )}
      </div>
    </div>
  );
}
