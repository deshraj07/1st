import { useEffect, useRef, useState } from 'react';
import { ArrowDown, Expand, Heart, ImagePlus, Sparkles } from 'lucide-react';

const MAX_PULL_Y = 148;
const MAX_PULL_X = 56;
const TRIGGER_PULL_Y = 56;
const BASE_CORD_HEIGHT = 82;

export default function PullThreadShowcase({
  photos,
  currentIndex,
  onChangeIndex,
  favorites,
  onToggleFavorite,
  onOpenLightbox,
  isSlideshowActive,
  onOpenManage,
}) {
  const [ropeState, setRopeState] = useState({
    tipX: 0,
    tipY: 0,
    midX: 0,
    midY: 0,
  });
  const [isPulling, setIsPulling] = useState(false);
  const [nudgeMessage, setNudgeMessage] = useState('');
  const [burstId, setBurstId] = useState(0);
  const [outgoingPhoto, setOutgoingPhoto] = useState(null);
  const [slideKey, setSlideKey] = useState(0);

  const isPullingRef = useRef(false);
  const targetTipRef = useRef({ x: 0, y: 0 });
  const tipPosRef = useRef({ x: 0, y: 0 });
  const tipVelRef = useRef({ vx: 0, vy: 0 });
  const midPosRef = useRef({ x: 0, y: 0 });
  const midVelRef = useRef({ vx: 0, vy: 0 });
  const slackSignRef = useRef(1);

  const startPointerRef = useRef({ x: 0, y: 0 });
  const crossedThresholdRef = useRef(false);
  const rafRef = useRef(null);
  const exitTimerRef = useRef(null);
  const nudgeTimerRef = useRef(null);
  const prevIndexRef = useRef(currentIndex);

  const total = photos.length;
  const currentPhoto = photos[currentIndex];
  const nextIndex = total > 0 ? (currentIndex + 1) % total : 0;

  useEffect(() => {
    if (prevIndexRef.current !== currentIndex && photos[prevIndexRef.current]) {
      const prev = photos[prevIndexRef.current];
      prevIndexRef.current = currentIndex;
      setOutgoingPhoto(prev);
      setSlideKey((k) => k + 1);
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
      exitTimerRef.current = setTimeout(() => setOutgoingPhoto(null), 580);
    } else {
      prevIndexRef.current = currentIndex;
    }
  }, [currentIndex, photos]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
      if (nudgeTimerRef.current) clearTimeout(nudgeTimerRef.current);
    };
  }, []);

  const advanceByPull = () => {
    if (total <= 1) return;
    setBurstId((id) => id + 1);
    onChangeIndex(nextIndex);
  };

  const showPullNudge = (msg) => {
    setNudgeMessage(msg);
    if (nudgeTimerRef.current) clearTimeout(nudgeTimerRef.current);
    nudgeTimerRef.current = setTimeout(() => setNudgeMessage(''), 1600);
  };

  // Two-node flexible elastic rope simulation (runs during drag lag AND elastic rebound)
  const ensurePhysicsLoop = () => {
    if (rafRef.current) return;

    const tick = () => {
      const tip = tipPosRef.current;
      const tipVel = tipVelRef.current;
      const mid = midPosRef.current;
      const midVel = midVelRef.current;

      if (isPullingRef.current) {
        // While dragging: tip tracks pointer tightly, while mid-rope lags softly with whip inertia
        const targetTip = targetTipRef.current;
        tip.x += (targetTip.x - tip.x) * 0.58;
        tip.y += (targetTip.y - tip.y) * 0.58;
        tipVel.vx = (targetTip.x - tip.x) * 0.35;
        tipVel.vy = (targetTip.y - tip.y) * 0.35;
      } else {
        // Elastic snap-back spring on tip (low damping = lively elastic bounce)
        const tipStiffness = 0.165;
        const tipDamping = 0.855;
        tipVel.vx = (tipVel.vx - tipStiffness * tip.x) * tipDamping;
        tipVel.vy = (tipVel.vy - tipStiffness * tip.y) * tipDamping;
        tip.x += tipVel.vx;
        tip.y += tipVel.vy;
      }

      // Mid-rope node follows halfway down the rope with flexible lag + slack buckling when compressed (tip.y < 0)
      const slackBow =
        tip.y < -2 ? Math.min(28, (-tip.y - 2) * 0.85) * slackSignRef.current : 0;
      const desiredMidX = tip.x * 0.44 + slackBow;
      const desiredMidY = tip.y * 0.48;

      const midStiffness = 0.15;
      const midDamping = 0.78;
      midVel.vx = (midVel.vx + (desiredMidX - mid.x) * midStiffness) * midDamping;
      midVel.vy = (midVel.vy + (desiredMidY - mid.y) * midStiffness) * midDamping;
      mid.x += midVel.vx;
      mid.y += midVel.vy;

      setRopeState({
        tipX: tip.x,
        tipY: tip.y,
        midX: mid.x,
        midY: mid.y,
      });

      const isSettled =
        !isPullingRef.current &&
        Math.abs(tip.x) < 0.18 &&
        Math.abs(tip.y) < 0.18 &&
        Math.abs(tipVel.vx) < 0.18 &&
        Math.abs(tipVel.vy) < 0.18 &&
        Math.abs(mid.x) < 0.18 &&
        Math.abs(mid.y) < 0.18 &&
        Math.abs(midVel.vx) < 0.18 &&
        Math.abs(midVel.vy) < 0.18;

      if (isSettled) {
        tipPosRef.current = { x: 0, y: 0 };
        tipVelRef.current = { vx: 0, vy: 0 };
        midPosRef.current = { x: 0, y: 0 };
        midVelRef.current = { vx: 0, vy: 0 };
        setRopeState({ tipX: 0, tipY: 0, midX: 0, midY: 0 });
        rafRef.current = null;
      } else {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const handlePullStart = (e) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    startPointerRef.current = { x: e.clientX, y: e.clientY };
    targetTipRef.current = { x: tipPosRef.current.x, y: tipPosRef.current.y };
    crossedThresholdRef.current = false;
    isPullingRef.current = true;
    setIsPulling(true);
    setNudgeMessage('');
    ensurePhysicsLoop();
  };

  const handlePullMove = (e) => {
    if (!isPullingRef.current) return;

    const rawY = Math.max(0, e.clientY - startPointerRef.current.y);
    const rawX = e.clientX - startPointerRef.current.x;

    // Soft, stretchy elastic resistance
    const elasticY =
      rawY <= TRIGGER_PULL_Y
        ? rawY
        : TRIGGER_PULL_Y + (rawY - TRIGGER_PULL_Y) * 0.56;
    const clampedY = Math.min(MAX_PULL_Y, elasticY);
    const clampedX = Math.max(-MAX_PULL_X, Math.min(MAX_PULL_X, rawX * 0.72));

    if (Math.abs(clampedX) > 3) {
      slackSignRef.current = clampedX >= 0 ? 1 : -1;
    }

    if (clampedY >= TRIGGER_PULL_Y && !crossedThresholdRef.current) {
      crossedThresholdRef.current = true;
      navigator.vibrate?.(14);
    } else if (clampedY < TRIGGER_PULL_Y) {
      crossedThresholdRef.current = false;
    }

    targetTipRef.current = { x: clampedX, y: clampedY };
  };

  const handlePullEnd = () => {
    if (!isPullingRef.current) return;
    isPullingRef.current = false;
    setIsPulling(false);

    const finalY = Math.max(tipPosRef.current.y, targetTipRef.current.y);
    if (Math.abs(tipPosRef.current.x) < 2) {
      slackSignRef.current = Math.random() > 0.5 ? 1 : -1;
    }

    if (finalY >= TRIGGER_PULL_Y) {
      navigator.vibrate?.([10, 26, 16]);
      // Energetic upward + slight lateral snap velocity for juicy elastic bounce
      tipVelRef.current.vy = -12.5;
      tipVelRef.current.vx = -tipPosRef.current.x * 0.22;
      advanceByPull();
    } else {
      tipVelRef.current.vy = -4.2;
      showPullNudge('Pull down further ↓');
    }

    ensurePhysicsLoop();
  };

  if (!currentPhoto) {
    return (
      <section id="showcase" className="hero-section">
        <div className="hero-intro">
          <span className="hero-eyebrow">
            <Sparkles size={13} aria-hidden="true" />
            Made with Love, Just for You
          </span>
          <h1 className="hero-title">
            Every Smile of Yours, <em>My Favorite View</em>
          </h1>
          <p className="hero-subtitle">
            Every moment with you turns ordinary days into soft poetry. Insert
            your favorite photos below to begin your keepsake story.
          </p>
        </div>

        <div className="showcase-empty-card">
          <ImagePlus size={32} strokeWidth={1.6} aria-hidden="true" />
          <h2>No photos in your showcase yet</h2>
          <p>Tap below to insert photos from your phone or computer.</p>
          <button
            type="button"
            className="btn-soft-pink"
            onClick={onOpenManage}
          >
            Insert Your First Photo
          </button>
        </div>
      </section>
    );
  }

  const isFav = favorites.includes(currentPhoto.id);
  const clampedPositiveY = Math.max(0, ropeState.tipY);
  const pullProgress = Math.min(1, clampedPositiveY / TRIGGER_PULL_Y);
  const stretchRatio = Math.min(1, clampedPositiveY / MAX_PULL_Y);
  const isReadyToSnap = clampedPositiveY >= TRIGGER_PULL_Y;

  // Dynamic cubic Bezier rope curve using independent tip & mid-cord nodes
  const anchorX = 48;
  const cordEndY = Math.max(36, BASE_CORD_HEIGHT + ropeState.tipY);
  const tipSvgX = anchorX + ropeState.tipX;

  const ctrl1X = anchorX + ropeState.midX * 0.55;
  const ctrl1Y = Math.max(18, cordEndY * 0.34 + ropeState.midY * 0.25);
  const ctrl2X = anchorX + ropeState.midX * 1.25;
  const ctrl2Y = Math.max(28, cordEndY * 0.72 + ropeState.midY * 0.45);

  const cordPath = `M ${anchorX} 4 C ${ctrl1X.toFixed(1)} ${ctrl1Y.toFixed(
    1
  )}, ${ctrl2X.toFixed(1)} ${ctrl2Y.toFixed(1)}, ${tipSvgX.toFixed(
    1
  )} ${cordEndY.toFixed(1)}`;

  // Charm tilts naturally along the tangent at the end of the flexible rope
  const tangentAngleRad = Math.atan2(tipSvgX - ctrl2X, cordEndY - ctrl2Y);
  const charmRotation = Math.max(
    -26,
    Math.min(26, (-tangentAngleRad * 180) / Math.PI)
  );

  // Braided fiber stretch metrics
  const strandThickness = 3.9 - stretchRatio * 1.75;
  const dashOn = (4 + stretchRatio * 5.2).toFixed(1);
  const dashOff = (4.5 + stretchRatio * 4.5).toFixed(1);

  // Subtle mechanical coupling: frame reacts gently to cord tension
  const frameTiltDeg = pullProgress * 0.85 + (ropeState.tipX / MAX_PULL_X) * 0.35;
  const frameTugY = ropeState.tipY * 0.08;
  const photoTensionScale = 1 - pullProgress * 0.018;
  const photoTensionShiftX = -pullProgress * 8;

  return (
    <section id="showcase" className="hero-section">
      <div className="hero-intro">
        <span className="hero-eyebrow">
          <Sparkles size={13} aria-hidden="true" />
          Made with Love, Just for You
        </span>
        <h1 className="hero-title">
          Every Smile of Yours, <em>My Favorite View</em>
        </h1>
        <p className="hero-subtitle">
          In a world full of fleeting moments, yours is the glow that makes
          every day feel softer—pull the silk cord gently to unfold another
          memory that steals my heart.
        </p>
      </div>

      <div className="showcase-layout">
        <div className="stage-shell">
          <div className="frame-backdrop-card" aria-hidden="true" />

          {/* Photo Frame Card — subtly coupled to pull-thread tension */}
          <div
            className={`photo-frame-card ${burstId > 0 ? 'is-sparkled' : ''}`}
            style={{
              transform: `translateY(${frameTugY.toFixed(
                2
              )}px) rotate(${frameTiltDeg.toFixed(2)}deg)`,
              transition: isPulling
                ? 'box-shadow 0.25s ease'
                : 'transform 0.55s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.35s ease',
            }}
          >
            {/* Top Frame Header */}
            <div className="frame-top-bar">
              <span className="frame-serial-pill">
                Frame {String(currentIndex + 1).padStart(2, '0')} /{' '}
                {String(total).padStart(2, '0')}
              </span>
              <div className="frame-top-actions">
                {isSlideshowActive && (
                  <span className="live-auto-badge">Auto-slide</span>
                )}
                <button
                  type="button"
                  className={`icon-circle-btn ${isFav ? 'is-favorited' : ''}`}
                  onClick={() => onToggleFavorite(currentPhoto.id)}
                  aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
                >
                  <Heart size={16} fill={isFav ? 'currentColor' : 'none'} />
                </button>
                <button
                  type="button"
                  className="icon-circle-btn"
                  onClick={() => onOpenLightbox(currentIndex)}
                  aria-label="View photo fullscreen"
                >
                  <Expand size={16} />
                </button>
              </div>
            </div>

            {/* Realistic Dual-Layer Sliding Viewport */}
            <div
              className="slide-viewport"
              onClick={() => onOpenLightbox(currentIndex)}
            >
              {outgoingPhoto && (
                <div
                  key={`out-${slideKey}`}
                  className="slide-layer is-exiting"
                  aria-hidden="true"
                >
                  <img
                    src={outgoingPhoto.src}
                    alt=""
                    className="showcase-img"
                    draggable={false}
                  />
                  <div className="showcase-img-gloss" />
                </div>
              )}

              <div
                key={`in-${slideKey}-${currentPhoto.id}`}
                className={`slide-layer ${slideKey > 0 ? 'is-entering' : ''}`}
              >
                <div
                  className="slide-tension-wrapper"
                  style={{
                    transform: isPulling
                      ? `translateX(${photoTensionShiftX}px) scale(${photoTensionScale})`
                      : 'translateX(0) scale(1)',
                    transition: isPulling
                      ? 'none'
                      : 'transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1)',
                  }}
                >
                  <img
                    src={currentPhoto.src}
                    alt={currentPhoto.title}
                    className="showcase-img"
                    draggable={false}
                  />
                  <div className="showcase-img-gloss" aria-hidden="true" />
                </div>
              </div>
            </div>

            {/* Bottom Caption Strip */}
            <div className="frame-caption-bar">
              <div className="frame-caption-copy">
                <span className="frame-category-tag">{currentPhoto.category}</span>
                <h2 className="frame-photo-title">{currentPhoto.title}</h2>
                <p className="frame-photo-sub">{currentPhoto.subtitle}</p>
              </div>

              <div
                className="frame-dots"
                aria-label={`Photo ${currentIndex + 1} of ${total}`}
              >
                {photos.map((photo, idx) => (
                  <span
                    key={photo.id}
                    className={`frame-dot ${idx === currentIndex ? 'is-active' : ''}`}
                    aria-hidden="true"
                  />
                ))}
              </div>
            </div>
          </div>

          {/* ==============================================================
              FLEXIBLE ELASTIC PULL-ROPE MECHANISM
              2-node whip & slack-curve simulation + damped spring rebound
              ============================================================== */}
          <div className="pull-thread-anchor">
            {/* Rose-Gold Eyelet Knot + Tension Progress Ring */}
            <div
              className={`thread-knot ${isReadyToSnap ? 'is-ready' : ''}`}
              aria-hidden="true"
            >
              <svg className="knot-progress-ring" viewBox="0 0 32 32">
                <circle className="ring-track" cx="16" cy="16" r="13" />
                <circle
                  className="ring-fill"
                  cx="16"
                  cy="16"
                  r="13"
                  style={{
                    strokeDashoffset: `${81.68 * (1 - pullProgress)}`,
                  }}
                />
              </svg>
              <span className="thread-knot-pearl" />
            </div>

            {/* Sparkle / Petal Burst on Release */}
            {burstId > 0 && (
              <div key={burstId} className="pull-spark-burst" aria-hidden="true">
                <span />
                <span />
                <span />
                <span />
                <span />
                <span />
              </div>
            )}

            {/* Dynamic Cubic-Bezier Flexible Silk Rope */}
            <svg
              className="thread-svg-layer"
              width="96"
              height={Math.max(140, cordEndY + 24)}
              viewBox={`0 0 96 ${Math.max(140, cordEndY + 24)}`}
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="silkCordGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="var(--cord-c1)" />
                  <stop offset="52%" stopColor="var(--cord-c2)" />
                  <stop
                    offset="100%"
                    stopColor={isReadyToSnap ? 'var(--cord-ready)' : 'var(--cord-c3)'}
                  />
                </linearGradient>
              </defs>
              {/* Soft cord shadow */}
              <path
                d={cordPath}
                fill="none"
                stroke="rgba(164, 72, 110, 0.16)"
                strokeWidth={strandThickness + 1.6}
                strokeLinecap="round"
                transform="translate(2, 3)"
              />
              {/* Primary elastic braided rope */}
              <path
                d={cordPath}
                fill="none"
                stroke="url(#silkCordGrad)"
                strokeWidth={strandThickness}
                strokeLinecap="round"
              />
              {/* Stretchy weave highlight that elongates under pull tension */}
              <path
                d={cordPath}
                fill="none"
                stroke="rgba(255, 245, 250, 0.78)"
                strokeWidth={Math.max(0.8, strandThickness * 0.32)}
                strokeDasharray={`${dashOn} ${dashOff}`}
                strokeLinecap="round"
              />
            </svg>

            {/* Draggable Pull Charm / Tassel */}
            <button
              type="button"
              className={`thread-tip-btn ${isPulling ? 'is-pulling' : ''} ${
                isReadyToSnap ? 'is-ready' : ''
              } ${nudgeMessage ? 'is-nudged' : ''}`}
              style={{
                left: `${tipSvgX.toFixed(1)}px`,
                top: `${(cordEndY - 6).toFixed(1)}px`,
                transform: `translateX(-50%) rotate(${charmRotation.toFixed(
                  1
                )}deg) scale(${(1 + stretchRatio * 0.1).toFixed(3)})`,
              }}
              onPointerDown={handlePullStart}
              onPointerMove={handlePullMove}
              onPointerUp={handlePullEnd}
              onPointerCancel={handlePullEnd}
              aria-label="Pull elastic rope downward to slide to the next photo"
            >
              <span className="tip-ring-clasp" aria-hidden="true" />
              <span className="tip-pearl-bead" aria-hidden="true" />
              <span className="tip-tag-body">
                <ArrowDown
                  size={15}
                  className={`tip-arrow-icon ${isReadyToSnap ? 'is-ready' : ''}`}
                  aria-hidden="true"
                />
                <span className="tip-label">
                  {isReadyToSnap ? 'Release' : 'Pull'}
                </span>
              </span>
              <span className="tip-tassel-fringe" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
              </span>
            </button>

            <span
              className={`pull-helper-caption ${nudgeMessage ? 'is-nudge' : ''}`}
              style={{
                transform: `translate(${(ropeState.tipX * 0.45).toFixed(
                  1
                )}px, ${Math.max(-10, ropeState.tipY).toFixed(1)}px)`,
              }}
            >
              {nudgeMessage
                ? nudgeMessage
                : isReadyToSnap
                  ? 'Let go to slide ✨'
                  : 'Pull down for next'}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
