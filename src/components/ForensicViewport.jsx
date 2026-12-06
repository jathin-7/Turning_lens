import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ScanEye, ZoomIn, Crosshair, MapPin, Check } from 'lucide-react';
import { computeEdgeFilterFromUrl } from '../utils/forensicCanvasRenderer';
import { isImageReady } from '../utils/imagePreloader';
import ResultGlyph from './ResultGlyph';
import soundEngine from '../utils/soundEngine';

export default function ForensicViewport({
  roundItem,
  roundNumber,
  edgeFilterActive,
  loupeZoom,
  isRevealMode,
  roundOutcome = null,
  activeBeaconIndex,
  onSelectBeacon,
  onImageReadyChange,
  devMode = false,
  onAddDevBeacon,
}) {
  const containerRef = useRef(null);
  const imgRef = useRef(null);
  const loupeRef = useRef(null);
  const coordRef = useRef(null);
  const rafRef = useRef(null);
  const pinTimerRef = useRef(null);
  const toastTimerRef = useRef(null);
  const latestPctRef = useRef({ xPct: 50, yPct: 50, visible: false });

  const [loupeVisible, setLoupeVisible] = useState(false);
  const [edgeUrl, setEdgeUrl] = useState(null);
  const [imageReady, setImageReady] = useState(() =>
    isImageReady(roundItem.imageUrl)
  );
  const [isCompactViewport, setIsCompactViewport] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 640
  );
  const [dims, setDims] = useState({ width: 1280, height: 760 });
  const [devPin, setDevPin] = useState(null);
  const [devToast, setDevToast] = useState(null);
  const [showOutcomeBurst, setShowOutcomeBurst] = useState(false);

  useEffect(() => {
    const preloaded = isImageReady(roundItem.imageUrl);
    setImageReady(preloaded);
    onImageReadyChange?.(preloaded);
    setEdgeUrl(null);
  }, [roundItem.imageUrl, onImageReadyChange]);

  useEffect(() => {
    const imgEl = imgRef.current;
    if (imgEl && imgEl.complete && imgEl.naturalWidth > 0 && !imageReady) {
      setImageReady(true);
      onImageReadyChange?.(true);
    }
  }, [roundItem.imageUrl, imageReady, onImageReadyChange]);

  useEffect(() => {
    if (!isRevealMode || (roundOutcome !== 'correct' && roundOutcome !== 'wrong')) {
      setShowOutcomeBurst(false);
      return undefined;
    }
    setShowOutcomeBurst(true);
    const timer = setTimeout(() => setShowOutcomeBurst(false), 1550);
    return () => clearTimeout(timer);
  }, [isRevealMode, roundOutcome, roundItem.id]);

  // Only compute Sobel Edge Filter when the user actually toggles Edge Lens ON
  useEffect(() => {
    if (!edgeFilterActive) return undefined;
    let cancelled = false;
    computeEdgeFilterFromUrl(roundItem.imageUrl).then((url) => {
      if (!cancelled && url) setEdgeUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [edgeFilterActive, roundItem.imageUrl]);

  useEffect(() => {
    const onResize = () => setIsCompactViewport(window.innerWidth < 640);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (pinTimerRef.current) clearTimeout(pinTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const activeSrc =
    edgeFilterActive && edgeUrl ? edgeUrl : roundItem.imageUrl;
  const usingCssContrastFallback = edgeFilterActive && !edgeUrl;

  const loupeSize = isCompactViewport ? 128 : 192;

  const syncLoupeDom = () => {
    rafRef.current = null;
    const { xPct, yPct, isTouch } = latestPctRef.current;
    const container = containerRef.current;
    const loupe = loupeRef.current;
    if (container && loupe) {
      const rect = container.getBoundingClientRect();
      const touchOffset = isTouch ? 42 : 0;
      const px = (xPct / 100) * rect.width - loupeSize / 2;
      const py = (yPct / 100) * rect.height - loupeSize / 2 - touchOffset;
      loupe.style.transform = `translate3d(${px}px, ${py}px, 0)`;
      loupe.style.backgroundPosition = `${xPct}% ${yPct}%`;
    }
    if (coordRef.current) {
      const pixelX = Math.round((xPct / 100) * dims.width);
      const pixelY = Math.round((yPct / 100) * dims.height);
      coordRef.current.textContent = `${String(pixelX).padStart(4, '0')} · ${String(
        pixelY
      ).padStart(4, '0')}`;
    }
  };

  const updatePointer = (clientX, clientY, pointerType = 'mouse') => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const relX = Math.max(0, Math.min(rect.width, clientX - rect.left));
    const relY = Math.max(0, Math.min(rect.height, clientY - rect.top));
    latestPctRef.current = {
      xPct: (relX / rect.width) * 100,
      yPct: (relY / rect.height) * 100,
      visible: true,
      isTouch: pointerType === 'touch',
    };
    if (!loupeVisible) setLoupeVisible(true);

    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(syncLoupeDom);
    }
  };

  const handlePointerLeave = () => {
    latestPctRef.current.visible = false;
    setLoupeVisible(false);
  };

  const handleDevPick = (e) => {
    if (!devMode) return;
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const relX = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const relY = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
    const x = Number(((relX / rect.width) * 100).toFixed(1));
    const y = Number(((relY / rect.height) * 100).toFixed(1));

    const snippet = `{ x: ${x.toFixed(1)}, y: ${y.toFixed(1)}, label: "Flaw" },`;

    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(snippet).catch(() => {});
    }

    if (onAddDevBeacon) {
      onAddDevBeacon({ x, y });
    }

    soundEngine.playBeaconPing();
    setDevPin({ x, y, key: Date.now() });
    setDevToast({ snippet, key: Date.now() });

    if (pinTimerRef.current) clearTimeout(pinTimerRef.current);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);

    pinTimerRef.current = setTimeout(() => setDevPin(null), 1800);
    toastTimerRef.current = setTimeout(() => setDevToast(null), 2600);
  };

  const isSynthetic = roundItem.isSynthetic;
  const showBeacons = isRevealMode || devMode;

  return (
    <div className="relative w-full">
      {/* Beveled VisionOS Spatial Image Frame */}
      <div
        ref={containerRef}
        onClick={handleDevPick}
        onPointerMove={(e) => updatePointer(e.clientX, e.clientY, e.pointerType)}
        onPointerDown={(e) => updatePointer(e.clientX, e.clientY, e.pointerType)}
        onPointerUp={(e) => {
          if (e.pointerType === 'touch') handlePointerLeave();
        }}
        onPointerCancel={handlePointerLeave}
        onPointerLeave={handlePointerLeave}
        className={`vision-glass relative aspect-[4/3] w-full select-none overflow-hidden rounded-[22px] touch-none transition-all duration-300 sm:aspect-[16/9.4] sm:rounded-[28px] ${
          isRevealMode
            ? isSynthetic
              ? 'ring-2 ring-rose-400/75 shadow-[0_24px_70px_rgba(244,63,94,0.3)]'
              : 'ring-2 ring-cyan-400/75 shadow-[0_24px_70px_rgba(14,165,233,0.3)]'
            : edgeFilterActive
              ? 'ring-2 ring-cyan-300/65 shadow-[0_24px_65px_rgba(14,165,233,0.25)]'
              : devMode
                ? 'ring-2 ring-amber-300/65'
                : ''
        } ${
          devMode
            ? 'cursor-crosshair'
            : loupeVisible && !isRevealMode
              ? 'cursor-none'
              : 'cursor-crosshair'
        }`}
      >
        <img
          key={roundItem.id}
          ref={imgRef}
          src={activeSrc}
          alt={roundItem.title}
          draggable={false}
          decoding="async"
          fetchPriority="high"
          onLoad={(e) => {
            if (!imageReady) {
              setImageReady(true);
              onImageReadyChange?.(true);
            }
            if (e.currentTarget.naturalWidth) {
              setDims({
                width: e.currentTarget.naturalWidth,
                height: e.currentTarget.naturalHeight,
              });
            }
          }}
          className={`h-full w-full object-cover transition-[filter,opacity] duration-200 ${
            imageReady ? 'opacity-100' : 'opacity-40'
          } ${
            usingCssContrastFallback
              ? 'contrast-175 brightness-115 saturate-150'
              : edgeFilterActive
                ? 'contrast-125 brightness-110'
                : ''
          }`}
        />

        {!imageReady && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[#0B0914]/45 backdrop-blur-xs">
            <div className="vision-pill inline-flex items-center gap-2.5 rounded-full px-4 py-2 font-mono text-xs font-semibold text-cyan-200">
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-cyan-300 border-t-transparent" />
              <span>Loading exhibit...</span>
            </div>
          </div>
        )}

        {/* Top-Left Spatial Pill Tags */}
        <div className="pointer-events-none absolute top-4 left-4 flex flex-wrap items-center gap-2">
          <span className="vision-pill rounded-full px-3 py-1 font-mono text-[11px] font-semibold text-white">
            ROUND {String(roundNumber || roundItem.id).padStart(2, '0')}
          </span>
          <span className="vision-pill hidden rounded-full px-3 py-1 text-[11px] text-white/85 sm:inline-flex">
            {roundItem.title}
          </span>
          {edgeFilterActive && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/60 bg-cyan-400/20 px-3 py-1 font-mono text-[11px] font-semibold text-cyan-200 backdrop-blur-xl">
              <ScanEye className="h-3.5 w-3.5" />
              HIGH-CONTRAST EDGE LENS
            </span>
          )}
        </div>

        {/* Top-Right Dev Mode Pill */}
        {devMode && (
          <div className="pointer-events-none absolute top-4 right-4 z-40 inline-flex items-center gap-2 rounded-full border border-amber-300/65 bg-amber-400/20 px-3.5 py-1.5 font-mono text-[11px] font-bold text-amber-200 shadow-[0_0_24px_rgba(245,158,11,0.35)] backdrop-blur-xl">
            <MapPin className="h-3.5 w-3.5 text-amber-300" />
            <span>DEV MODE: Click image to set {'{ x, y }'} beacon</span>
          </div>
        )}

        {/* Bottom-Right Coordinate Pill */}
        <div className="pointer-events-none vision-pill absolute right-4 bottom-4 hidden items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] text-white/85 sm:inline-flex">
          <Crosshair className="h-3 w-3 text-cyan-300" />
          <span ref={coordRef}>0640 · 0380</span>
        </div>

        {/* Temporary Glowing Dev Pin */}
        <AnimatePresence>
          {devPin && (
            <motion.div
              key={devPin.key}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.6, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 20 }}
              style={{ left: `${devPin.x}%`, top: `${devPin.y}%` }}
              className="pointer-events-none absolute z-40 -translate-x-1/2 -translate-y-1/2"
            >
              <div className="relative flex h-10 w-10 items-center justify-center">
                <span className="animate-beacon-ring absolute inset-0 rounded-full border-2 border-amber-300 shadow-[0_0_18px_rgba(245,158,11,0.85)]" />
                <span className="h-3.5 w-3.5 rounded-full border-2 border-white bg-amber-400 shadow-[0_0_14px_rgba(245,158,11,0.95)]" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Dev Copy Toast Notification */}
        <AnimatePresence>
          {devToast && (
            <motion.div
              key={devToast.key}
              initial={{ opacity: 0, y: 12, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.95 }}
              className="pointer-events-none vision-glass-modal absolute bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-full border border-emerald-300/50 px-4 py-2 font-mono text-xs font-semibold text-emerald-200 shadow-[0_12px_32px_rgba(0,0,0,0.65)]"
            >
              <Check className="h-3.5 w-3.5 text-emerald-300" />
              <span>Copied: {devToast.snippet}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Interactive 2.5x Glass Magnifying Loupe (GPU transform, zero-lag) */}
        <div
          ref={loupeRef}
          aria-hidden="true"
          className={`pointer-events-none absolute top-0 left-0 z-20 rounded-full border-2 border-cyan-200/95 ring-2 ring-black/65 shadow-[0_18px_50px_rgba(0,0,0,0.88),0_0_36px_rgba(14,165,233,0.72),inset_0_0_24px_rgba(255,255,255,0.32)] transition-opacity duration-150 ${
            loupeVisible && !devMode ? 'opacity-100' : 'opacity-0'
          } ${usingCssContrastFallback ? 'contrast-175 brightness-115 saturate-150' : ''}`}
          style={{
            width: `${loupeSize}px`,
            height: `${loupeSize}px`,
            backgroundImage: `url(${activeSrc})`,
            backgroundRepeat: 'no-repeat',
            backgroundSize: `${loupeZoom * 100}% ${loupeZoom * 100}%`,
            willChange: 'transform, background-position',
          }}
        >
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="h-px w-full bg-white/30" />
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="h-full w-px bg-white/30" />
          </div>
          <div className="absolute top-1/2 left-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-300" />

          <div className="vision-pill absolute -bottom-7 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold text-cyan-200">
            <ZoomIn className="h-3 w-3" />
            <span>{loupeZoom.toFixed(1)}x</span>
          </div>
        </div>

        {/* Center Animated Green Tick / Red X Outcome Stamp on Reveal */}
        <AnimatePresence>
          {showOutcomeBurst &&
            (roundOutcome === 'correct' || roundOutcome === 'wrong') && (
              <motion.div
                initial={{ opacity: 0, scale: 0.72 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9, y: -10 }}
                transition={{ type: 'spring', stiffness: 360, damping: 22 }}
                className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center"
              >
                <div
                  className={`vision-glass-modal flex flex-col items-center gap-2.5 rounded-[24px] border px-6 py-4 shadow-2xl sm:gap-3 sm:rounded-[32px] sm:px-9 sm:py-6 ${
                    roundOutcome === 'correct'
                      ? 'border-emerald-400/70 shadow-[0_0_60px_rgba(34,197,94,0.45)]'
                      : 'border-red-400/70 shadow-[0_0_60px_rgba(239,68,68,0.45)]'
                  }`}
                >
                  <ResultGlyph
                    isCorrect={roundOutcome === 'correct'}
                    size={isCompactViewport ? 'md' : 'lg'}
                  />
                  <span
                    className={`font-display text-xl font-bold tracking-[0.16em] sm:text-2xl sm:tracking-[0.18em] ${
                      roundOutcome === 'correct'
                        ? 'text-emerald-400'
                        : 'text-red-400'
                    }`}
                  >
                    {roundOutcome === 'correct' ? 'CORRECT!' : 'WRONG!'}
                  </span>
                </div>
              </motion.div>
            )}
        </AnimatePresence>

        {/* Reveal Mode or Dev Mode: Pulsing Glowing SVG Target Beacons */}
        {showBeacons && (
          <div className="pointer-events-none absolute inset-0 z-30">
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              {roundItem.beacons.map((b, idx) => {
                const color = isSynthetic ? '#F43F5E' : '#0EA5E9';
                const next = roundItem.beacons[idx + 1];
                return (
                  <g key={`${b.x}-${b.y}-${idx}`}>
                    {next && (
                      <line
                        x1={b.x}
                        y1={b.y}
                        x2={next.x}
                        y2={next.y}
                        stroke={color}
                        strokeWidth="0.26"
                        strokeDasharray="1.2 1.2"
                        strokeOpacity="0.65"
                      />
                    )}
                  </g>
                );
              })}
            </svg>

            {roundItem.beacons.map((beacon, index) => {
              const isSelected = activeBeaconIndex === index;
              const beaconColor = isSynthetic ? '#F43F5E' : '#0EA5E9';
              return (
                <motion.button
                  key={`${beacon.label}-${beacon.x}-${beacon.y}-${index}`}
                  type="button"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{
                    type: 'spring',
                    stiffness: 340,
                    damping: 20,
                    delay: index * 0.08,
                  }}
                  onClick={(e) => {
                    if (devMode) return;
                    e.stopPropagation();
                    soundEngine.playBeaconPing();
                    onSelectBeacon(index);
                  }}
                  onMouseEnter={() => {
                    if (devMode) return;
                    soundEngine.playHoverTick();
                    onSelectBeacon(index);
                  }}
                  style={{
                    left: `${beacon.x}%`,
                    top: `${beacon.y}%`,
                  }}
                  className={`${
                    devMode ? 'pointer-events-none' : 'pointer-events-auto'
                  } group absolute -translate-x-1/2 -translate-y-1/2 focus:outline-none`}
                  aria-label={`Inspect clue ${index + 1}: ${beacon.label}`}
                >
                  <div className="relative flex h-11 w-11 items-center justify-center sm:h-14 sm:w-14">
                    <span
                      className="animate-beacon-ring absolute inset-0 rounded-full border-2"
                      style={{
                        borderColor: beaconColor,
                        boxShadow: `0 0 18px ${beaconColor}`,
                      }}
                    />
                    <svg
                      viewBox="0 0 48 48"
                      className={`h-10 w-10 transition-transform duration-200 sm:h-12 sm:w-12 ${
                        isSelected ? 'scale-115' : 'group-hover:scale-110'
                      }`}
                    >
                      <circle
                        cx="24"
                        cy="24"
                        r="18"
                        fill={
                          isSynthetic
                            ? 'rgba(244,63,94,0.22)'
                            : 'rgba(14,165,233,0.22)'
                        }
                        stroke={beaconColor}
                        strokeWidth="2.2"
                        strokeDasharray="6 3"
                      />
                      <circle cx="24" cy="24" r="4.5" fill={beaconColor} />
                    </svg>

                    <div
                      className={`vision-pill absolute top-11 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-0.5 font-display text-[10px] font-bold tracking-wide transition-all sm:top-13 sm:px-3 sm:py-1 sm:text-[11px] ${
                        isSelected
                          ? isSynthetic
                            ? 'border-rose-400/75 text-rose-200'
                            : 'border-cyan-300/75 text-cyan-200'
                          : 'text-white'
                      }`}
                    >
                      #{index + 1} {beacon.label}
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
