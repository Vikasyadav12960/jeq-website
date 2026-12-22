import {
  Component,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { CREW, type CrewId } from '../content';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { CrewFallback } from './CrewFallback';

const CrewScene = lazy(() => import('../three/CrewScene'));

interface CrewStageProps {
  activeId: CrewId;
  hoverId: CrewId | null;
  onSelect: (id: CrewId) => void;
  onHover: (id: CrewId | null) => void;
}

function detectWebGL() {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch {
    return false;
  }
}

class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    // A failed 3D chunk or lost context should never take the crew section down.
    console.warn('Team Zero 3D scene fell back to the static crew.', error);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/**
 * One stage, ten figures. The WebGL scene is only fetched and mounted once the
 * stage is near the viewport, and only when WebGL works and motion is welcome.
 * Everywhere else the static SVG crew takes its place with the same glow states.
 */
export function CrewStage({ activeId, hoverId, onSelect, onHover }: CrewStageProps) {
  const reducedMotion = usePrefersReducedMotion();
  const webgl = useMemo(detectWebGL, []);
  const [failed, setFailed] = useState(false);
  const [near, setNear] = useState(false);
  const [inView, setInView] = useState(true);
  const hostRef = useRef<HTMLDivElement>(null);
  const onFailure = useCallback(() => setFailed(true), []);

  // Mount the Canvas once the stage is within ~300px of the viewport and keep
  // it mounted (scene, selection and textures stay warm). While it is outside
  // that band the render loop is parked instead of drawing off-screen frames.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (typeof IntersectionObserver === 'undefined') {
      setNear(true);
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setNear(true);
            setInView(true);
          } else {
            setInView(false);
          }
        }
      },
      { rootMargin: '300px 0px' },
    );
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  const active = CREW.find((member) => member.id === activeId) ?? CREW[0];
  const canUse3D = webgl && !reducedMotion && !failed && near;

  const fallback = <CrewFallback activeId={activeId} hoverId={hoverId} />;

  return (
    <div
      ref={hostRef}
      className="crew-stage"
      data-render={inView ? 'on' : 'off'}
      style={{ '--crew-active': active.color, '--crew-active-soft': active.colorLight } as CSSProperties}
      role="img"
      aria-label="Ten glossy jelly friends of Team Zero in a row of five above a row of five. Pick one from the list below or tap a figure."
      onPointerLeave={() => {
        if (hoverId) onHover(null);
      }}
    >
      <span className="crew-stage-glow" aria-hidden="true" />
      <span className="crew-stage-dots" aria-hidden="true" />
      {canUse3D ? (
        <SceneBoundary fallback={fallback}>
          <Suspense fallback={fallback}>
            <CrewScene
              activeId={activeId}
              hoverId={hoverId}
              active={inView}
              onSelect={onSelect}
              onHover={onHover}
              onFailure={onFailure}
            />
          </Suspense>
        </SceneBoundary>
      ) : (
        fallback
      )}
    </div>
  );
}
