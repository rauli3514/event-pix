import type { RefObject } from 'react';
import { GESTURE_EMOJI, useHandGestures, type HandGesture } from '@/lib/handGestures';

export interface GestureAction {
  gesture: HandGesture;
  label: string;
  run: () => void;
}

/**
 * Modo gestos en una pantalla: muestra las señas disponibles ("Hacé la seña") y al
 * sostener una se llena su círculo y se hace la acción. Si el reconocedor no carga,
 * no muestra nada y la pantalla se sigue usando con el dedo.
 */
export default function GestureControl({ actions, videoRef, title = 'Hacé la seña', className = '', inline = false }: {
  actions: GestureAction[];
  /** Video de la cámara del kiosco, si está prendida en esta pantalla */
  videoRef?: RefObject<HTMLVideoElement | null>;
  title?: string;
  className?: string;
  /** En el flujo de la pantalla (no flotando encima) */
  inline?: boolean;
}) {
  const map: Partial<Record<HandGesture, () => void>> = {};
  for (const a of actions) map[a.gesture] = a.run;
  const { status, holding, progress } = useHandGestures(map, videoRef);
  if (status !== 'ready' || !actions.length) return null;

  const R = 46;
  const C = 2 * Math.PI * R;
  return (
    <div className={`pointer-events-none z-40 flex flex-col items-center gap-3 ${inline ? 'relative' : 'absolute inset-x-0'} ${className || (inline ? '' : 'top-[4vh]')}`}>
      <p className="rounded-full bg-black/55 px-5 py-1.5 text-[clamp(1rem,2.2vmin,1.5rem)] font-semibold text-white/90 backdrop-blur">
        {title}
      </p>
      <div className="flex items-start gap-[clamp(1rem,3vmin,2.5rem)]">
        {actions.map(a => {
          const active = holding === a.gesture;
          return (
            <div key={a.gesture} className="flex flex-col items-center gap-1.5">
              <div className={`relative h-[clamp(4.5rem,10vmin,7rem)] w-[clamp(4.5rem,10vmin,7rem)] transition-transform duration-150 ${active ? 'scale-110' : ''}`}>
                <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full -rotate-90">
                  <circle cx="50" cy="50" r={R} fill="rgba(0,0,0,0.55)" stroke="rgba(255,255,255,0.25)" strokeWidth="5" />
                  <circle cx="50" cy="50" r={R} fill="none" stroke="#fbbf24" strokeWidth="7" strokeLinecap="round"
                    strokeDasharray={C} strokeDashoffset={C * (1 - (active ? progress : 0))}
                    style={{ transition: 'stroke-dashoffset 0.2s linear' }} />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-[clamp(2.2rem,5vmin,3.6rem)] leading-none"
                  style={{ filter: active ? 'drop-shadow(0 0 14px rgba(251,191,36,0.9))' : undefined }}>
                  {GESTURE_EMOJI[a.gesture]}
                </span>
              </div>
              <span className={`rounded-full px-3 py-0.5 text-[clamp(0.9rem,2vmin,1.3rem)] font-bold uppercase tracking-wide ${active ? 'bg-amber-400 text-black' : 'bg-black/55 text-white'}`}>
                {a.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
