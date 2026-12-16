import { useEffect, useRef, useState } from 'react';
import { Heart, X } from 'lucide-react';

const CRY_MESSAGES = [
  'Do you love me or not?',
  'Wait… why No? Look at my little tears! 🥺',
  'Now I am crying even more… please say Yes! 😭💧',
  'Catch me if you can, or just say Yes and make puppy happy! 💖🐾',
];

const SWEET_CLOSE_WARNINGS = [
  'Oops! You can’t close this until you tell puppy Yes 💕',
  'Nice try! Only clicking “Yes” dries these puppy tears 🥺💖',
  'Puppy won’t let you leave without a sweet Yes! 🐾✨',
];

function pickRandomScreenPosition(btnWidth, btnHeight, yesRect, prevPos) {
  const padX = 16;
  const padY = 24;
  const maxX = Math.max(padX, window.innerWidth - btnWidth - padX);
  const maxY = Math.max(padY, window.innerHeight - btnHeight - padY);

  for (let attempt = 0; attempt < 15; attempt += 1) {
    const x = Math.round(padX + Math.random() * (maxX - padX));
    const y = Math.round(padY + Math.random() * (maxY - padY));

    const farFromPrev =
      !prevPos || Math.hypot(x - prevPos.x, y - prevPos.y) > 85;
    const overlapsYes =
      yesRect &&
      x < yesRect.right + 12 &&
      x + btnWidth > yesRect.left - 12 &&
      y < yesRect.bottom + 12 &&
      y + btnHeight > yesRect.top - 12;

    if (farFromPrev && !overlapsYes) {
      return { x, y };
    }
  }

  return {
    x: Math.round(padX + Math.random() * (maxX - padX)),
    y: Math.round(padY + Math.random() * (maxY - padY)),
  };
}

export default function LovePuppyModal({ isOpen, onClose }) {
  const [mood, setMood] = useState('neutral'); // 'neutral' | 'worried' | 'crying' | 'smiling' | 'ecstatic'
  const [noCount, setNoCount] = useState(0);
  const [noPos, setNoPos] = useState(null);
  const [closeWarning, setCloseWarning] = useState('');
  const [shakeCount, setShakeCount] = useState(0);

  const yesBtnRef = useRef(null);
  const noBtnRef = useRef(null);
  const closeTimerRef = useRef(null);
  const warnTimerRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (mood === 'ecstatic') {
          if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
          setMood('neutral');
          setNoCount(0);
          setNoPos(null);
          setCloseWarning('');
          onClose();
        } else {
          setShakeCount((s) => s + 1);
          setCloseWarning(SWEET_CLOSE_WARNINGS[0]);
          setMood((prev) => (prev === 'crying' ? 'crying' : 'worried'));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, mood, onClose]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
      if (warnTimerRef.current) clearTimeout(warnTimerRef.current);
    };
  }, []);

  if (!isOpen) return null;

  const finalizeClose = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    if (warnTimerRef.current) clearTimeout(warnTimerRef.current);
    setMood('neutral');
    setNoCount(0);
    setNoPos(null);
    setCloseWarning('');
    onClose();
  };

  const handleTryClose = () => {
    if (mood === 'ecstatic') {
      finalizeClose();
      return;
    }

    const nextShake = shakeCount + 1;
    setShakeCount(nextShake);
    setCloseWarning(
      SWEET_CLOSE_WARNINGS[(nextShake - 1) % SWEET_CLOSE_WARNINGS.length]
    );
    setMood(noCount > 0 ? 'crying' : 'worried');
    navigator.vibrate?.([14, 18, 14]);

    if (warnTimerRef.current) clearTimeout(warnTimerRef.current);
    warnTimerRef.current = setTimeout(() => {
      setCloseWarning('');
    }, 2600);
  };

  // Detect pointer moving toward Yes or No inside the popup card
  const handleCardPointerMove = (e) => {
    if (mood === 'ecstatic') return;

    const yesRect = yesBtnRef.current?.getBoundingClientRect();
    if (!yesRect) return;

    const yesCx = yesRect.left + yesRect.width / 2;
    const yesCy = yesRect.top + yesRect.height / 2;
    const distYes = Math.hypot(e.clientX - yesCx, e.clientY - yesCy);

    // When No button has jumped outside the card, react to pointer near Yes
    if (noPos !== null || !noBtnRef.current) {
      setMood(distYes < 170 ? 'smiling' : noCount > 0 ? 'crying' : 'neutral');
      return;
    }

    const noRect = noBtnRef.current.getBoundingClientRect();
    const noCx = noRect.left + noRect.width / 2;
    const noCy = noRect.top + noRect.height / 2;
    const distNo = Math.hypot(e.clientX - noCx, e.clientY - noCy);

    const nearButtons = Math.min(distYes, distNo) < 170;
    if (!nearButtons) {
      setMood(noCount > 0 ? 'crying' : 'neutral');
      return;
    }

    if (distYes + 14 < distNo) {
      setMood('smiling');
    } else if (distNo + 14 < distYes) {
      setMood(noCount > 0 ? 'crying' : 'worried');
    }
  };

  const handleNoClick = (e) => {
    e.stopPropagation();
    const btnRect = noBtnRef.current?.getBoundingClientRect();
    const yesRect = yesBtnRef.current?.getBoundingClientRect();
    const nextPos = pickRandomScreenPosition(
      btnRect?.width || 124,
      btnRect?.height || 46,
      yesRect,
      noPos
    );

    setNoCount((c) => c + 1);
    setNoPos(nextPos);
    setMood('crying');
    setCloseWarning('');
    navigator.vibrate?.([12, 24, 12]);
  };

  const handleYesClick = () => {
    setCloseWarning('');
    setNoPos(null);
    setMood('ecstatic');
    navigator.vibrate?.([16, 26, 22]);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      finalizeClose();
    }, 2000);
  };

  const isNoFloating = noPos !== null && mood !== 'ecstatic';
  const yesBoostScale = noCount > 0 ? 1.05 : 1;

  const isSad = mood === 'worried' || mood === 'crying';
  const isHappy = mood === 'smiling' || mood === 'ecstatic';

  const messageText =
    mood === 'ecstatic'
      ? 'Yay!! Puppy is SO happy & loves you forever! 💖'
      : mood === 'smiling'
        ? 'Ooh! Are you going to click Yes? *tail wags fast* ✨'
        : mood === 'worried'
          ? 'Nooo… please don’t click No! My eyes are getting watery… 🥺'
          : CRY_MESSAGES[Math.min(noCount, CRY_MESSAGES.length - 1)];

  return (
    <div
      className="puppy-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Cute puppy question"
      onClick={handleTryClose}
    >
      <div
        key={`puppy-card-${shakeCount}`}
        className={`puppy-modal mood-${mood} ${shakeCount > 0 ? 'is-shaking' : ''
          }`}
        onClick={(e) => e.stopPropagation()}
        onPointerMove={handleCardPointerMove}
      >
        <button
          type="button"
          className="puppy-close-btn"
          onClick={handleTryClose}
          aria-label="Close popup"
        >
          <X size={17} />
        </button>

        <span className="puppy-eyebrow">
          <Heart size={12} fill="currentColor" aria-hidden="true" />
          Quick Little Question
        </span>

        <h2 className="puppy-question-title">Do you love me or not?</h2>
        <p className="puppy-mood-line">{messageText}</p>

        {/* ==============================================================
            CUTE EXPRESSIVE ANIMATED PUPPY SVG
            ============================================================== */}
        <div
          className={`puppy-stage mood-${mood} ${noCount > 1 && mood === 'crying' ? 'is-sobbing-hard' : ''
            }`}
          aria-hidden="true"
        >
          {/* Floating Celebration Hearts when Happy */}
          {isHappy && (
            <div className="puppy-hearts-float">
              <span>💖</span>
              <span>💕</span>
              <span>✨</span>
              {mood === 'ecstatic' && <span>🐾</span>}
            </div>
          )}

          <svg viewBox="0 0 220 195" className="puppy-svg">
            {/* Soft blush shadow or tear puddle underneath */}
            <ellipse
              cx="110"
              cy="178"
              rx={mood === 'ecstatic' ? 44 : 56}
              ry="10"
              fill={
                mood === 'crying'
                  ? 'rgba(108, 198, 255, 0.36)'
                  : 'rgba(182, 86, 124, 0.18)'
              }
            />
            {mood === 'crying' && (
              <ellipse
                className="tear-puddle"
                cx="110"
                cy="177"
                rx={noCount > 1 ? 48 : 34}
                ry="6"
                fill="rgba(122, 206, 255, 0.55)"
              />
            )}

            {/* Wagging Tail */}
            <path
              className="puppy-tail"
              d="M 150 144 Q 186 120 178 92"
              fill="none"
              stroke="#d99a6c"
              strokeWidth="12"
              strokeLinecap="round"
            />

            {/* Puppy Body */}
            <ellipse cx="110" cy="146" rx="44" ry="30" fill="#f3c59f" />
            <ellipse cx="110" cy="150" rx="26" ry="20" fill="#fff4eb" />

            {/* Pink Collar + Gold Heart Tag */}
            <path
              d="M 76 126 Q 110 136 144 126"
              fill="none"
              stroke="#e5628d"
              strokeWidth="8"
              strokeLinecap="round"
            />
            <circle
              cx="110"
              cy="135"
              r="6.5"
              fill="#ffd97d"
              stroke="#c95b87"
              strokeWidth="1.6"
            />

            {/* Front Paws (resting, raised cheering, or lifted near cheeks when sobbing hard) */}
            <g className="puppy-paws-group">
              <ellipse cx="86" cy="168" rx="13" ry="8" fill="#ffe8d6" />
              <ellipse cx="134" cy="168" rx="13" ry="8" fill="#ffe8d6" />
              <circle cx="82" cy="169" r="2" fill="#f0b695" />
              <circle cx="87" cy="170" r="2" fill="#f0b695" />
              <circle cx="133" cy="170" r="2" fill="#f0b695" />
              <circle cx="138" cy="169" r="2" fill="#f0b695" />
            </g>

            {/* Expressive Head Group (tilts & reacts per mood) */}
            <g className="puppy-head-group">
              {/* Left & Right Floppy Ears */}
              <g className="puppy-ear-left">
                <ellipse
                  cx="59"
                  cy="86"
                  rx="18"
                  ry="33"
                  transform="rotate(18 59 86)"
                  fill="#c98355"
                />
                <ellipse
                  cx="61"
                  cy="90"
                  rx="10"
                  ry="20"
                  transform="rotate(18 61 90)"
                  fill="#e4a982"
                />
              </g>
              <g className="puppy-ear-right">
                <ellipse
                  cx="161"
                  cy="86"
                  rx="18"
                  ry="33"
                  transform="rotate(-18 161 86)"
                  fill="#c98355"
                />
                <ellipse
                  cx="159"
                  cy="90"
                  rx="10"
                  ry="20"
                  transform="rotate(-18 159 90)"
                  fill="#e4a982"
                />
              </g>

              {/* Head Base */}
              <ellipse cx="110" cy="84" rx="50" ry="44" fill="#f6cca9" />
              {/* Soft Forehead Tuft */}
              <path
                d="M 102 42 Q 110 34 116 42 Q 122 36 124 44"
                fill="#f6cca9"
                stroke="#d99a6c"
                strokeWidth="2"
                strokeLinecap="round"
              />
              {/* Cute Cream Muzzle / Face Patch */}
              <ellipse cx="110" cy="96" rx="34" ry="26" fill="#fff6ef" />

              {/* Rosy Cheeks */}
              <ellipse
                cx="74"
                cy="96"
                rx={isHappy ? 11 : 9}
                ry={isHappy ? 6.5 : 5.5}
                fill={isHappy ? '#ff76a4' : '#f7a4be'}
                opacity={isSad ? 0.42 : 0.9}
              />
              <ellipse
                cx="146"
                cy="96"
                rx={isHappy ? 11 : 9}
                ry={isHappy ? 6.5 : 5.5}
                fill={isHappy ? '#ff76a4' : '#f7a4be'}
                opacity={isSad ? 0.42 : 0.9}
              />

              {/* Eyebrows */}
              {isSad ? (
                <>
                  <path
                    d="M 74 63 Q 84 60 95 54"
                    fill="none"
                    stroke="#6b3e2e"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 146 63 Q 136 60 125 54"
                    fill="none"
                    stroke="#6b3e2e"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                </>
              ) : isHappy ? (
                <>
                  <path
                    d="M 76 58 Q 86 52 96 57"
                    fill="none"
                    stroke="#7a4836"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 124 57 Q 134 52 144 58"
                    fill="none"
                    stroke="#7a4836"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                </>
              ) : null}

              {/* Eyes */}
              {mood === 'ecstatic' ? (
                /* Super Happy Curved Arches */
                <>
                  <path
                    d="M 76 78 Q 86 64 96 78"
                    fill="none"
                    stroke="#422219"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 124 78 Q 134 64 144 78"
                    fill="none"
                    stroke="#422219"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                  />
                </>
              ) : mood === 'crying' && noCount > 1 ? (
                /* Tightly scrunched sobbing eyes (> <) on repeated No */
                <>
                  <path
                    d="M 77 69 L 93 76 L 77 83"
                    fill="none"
                    stroke="#422219"
                    strokeWidth="3.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M 143 69 L 127 76 L 143 83"
                    fill="none"
                    stroke="#422219"
                    strokeWidth="3.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </>
              ) : (
                /* Glossy Blinking Puppy Eyes */
                <g className="puppy-eyes-group">
                  <circle cx="86" cy="76" r={isSad ? 10 : 8.8} fill="#381b14" />
                  <circle cx="134" cy="76" r={isSad ? 10 : 8.8} fill="#381b14" />
                  <circle cx="82.5" cy="72.5" r={isSad ? 3.8 : 3.2} fill="#ffffff" />
                  <circle cx="130.5" cy="72.5" r={isSad ? 3.8 : 3.2} fill="#ffffff" />
                  <circle cx="90" cy="80" r="1.7" fill="#ffffff" opacity="0.9" />
                  <circle cx="138" cy="80" r="1.7" fill="#ffffff" opacity="0.9" />
                  {isHappy && (
                    <>
                      <path
                        d="M 86 68 L 87.5 71.5 L 91 73 L 87.5 74.5 L 86 78 L 84.5 74.5 L 81 73 L 84.5 71.5 Z"
                        fill="#fff8c9"
                      />
                      <path
                        d="M 134 68 L 135.5 71.5 L 139 73 L 135.5 74.5 L 134 78 L 132.5 74.5 L 129 73 L 132.5 71.5 Z"
                        fill="#fff8c9"
                      />
                    </>
                  )}
                </g>
              )}

              {/* Watery Shimmer & Falling Tear Streams when Worried / Crying */}
              {isSad && (
                <g className="puppy-tears">
                  <ellipse
                    cx="86"
                    cy="85"
                    rx="7"
                    ry="3.4"
                    fill="#95ddff"
                    opacity="0.9"
                  />
                  <ellipse
                    cx="134"
                    cy="85"
                    rx="7"
                    ry="3.4"
                    fill="#95ddff"
                    opacity="0.9"
                  />
                  {mood === 'crying' && (
                    <>
                      <path
                        d="M 80 85 Q 76 104 78 122"
                        fill="none"
                        stroke="#79d2ff"
                        strokeWidth="5"
                        strokeLinecap="round"
                        opacity="0.72"
                      />
                      <path
                        d="M 140 85 Q 144 104 142 122"
                        fill="none"
                        stroke="#79d2ff"
                        strokeWidth="5"
                        strokeLinecap="round"
                        opacity="0.72"
                      />
                    </>
                  )}
                  <path
                    className="tear-drop tear-1"
                    d="M 80 86 Q 74 96 80 102 Q 86 96 80 86 Z"
                    fill="#67c8ff"
                  />
                  <path
                    className="tear-drop tear-2"
                    d="M 140 86 Q 134 96 140 102 Q 146 96 140 86 Z"
                    fill="#67c8ff"
                  />
                  {mood === 'crying' && (
                    <>
                      <path
                        className="tear-drop tear-3"
                        d="M 75 98 Q 69 110 75 117 Q 81 110 75 98 Z"
                        fill="#45b6ff"
                      />
                      <path
                        className="tear-drop tear-4"
                        d="M 145 98 Q 139 110 145 117 Q 151 110 145 98 Z"
                        fill="#45b6ff"
                      />
                    </>
                  )}
                </g>
              )}

              {/* Cute Little Nose */}
              <ellipse cx="110" cy="91" rx="7.8" ry="5.6" fill="#4a2335" />
              <ellipse
                cx="108"
                cy="89.5"
                rx="2.4"
                ry="1.3"
                fill="#ffffff"
                opacity="0.6"
              />

              {/* Mouth Expressions */}
              {isSad ? (
                mood === 'crying' ? (
                  /* Quivering crying open mouth */
                  <g className="puppy-mouth-quiver">
                    <ellipse
                      cx="110"
                      cy="107"
                      rx={noCount > 1 ? 10 : 8.5}
                      ry={noCount > 1 ? 8 : 6}
                      fill="#9e3252"
                    />
                    <ellipse cx="110" cy="110" rx="5" ry="2.8" fill="#ff89aa" />
                  </g>
                ) : (
                  /* Quivering worried frown */
                  <path
                    className="puppy-mouth-quiver"
                    d="M 99 107 Q 110 98 121 107"
                    fill="none"
                    stroke="#5b3126"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                )
              ) : (
                /* Happy Smile + Panting Pink Tongue */
                <g>
                  <path
                    d="M 96 100 Q 103 108 110 100 Q 117 108 124 100"
                    fill="none"
                    stroke="#5b3126"
                    strokeWidth="2.9"
                    strokeLinecap="round"
                  />
                  {isHappy && (
                    <path
                      className="puppy-tongue"
                      d="M 103 103 Q 110 120 117 103 Z"
                      fill="#ff7aa6"
                      stroke="#d95380"
                      strokeWidth="1.2"
                    />
                  )}
                </g>
              )}
            </g>
          </svg>
        </div>

        {closeWarning && (
          <p className="puppy-close-warning" role="alert">
            {closeWarning}
          </p>
        )}

        {/* YES / NO Choice Buttons */}
        {mood !== 'ecstatic' ? (
          <div className={`puppy-actions ${isNoFloating ? 'is-no-gone' : ''}`}>
            <button
              ref={yesBtnRef}
              type="button"
              className={`puppy-yes-btn ${mood === 'smiling' ? 'is-highlighted' : ''
                }`}
              style={{ transform: `scale(${yesBoostScale})` }}
              onPointerEnter={() => setMood('smiling')}
              onPointerDown={() => setMood('smiling')}
              onClick={handleYesClick}
            >
              <Heart size={16} fill="currentColor" aria-hidden="true" />
              <span>Yes, I Do!</span>
            </button>

            {!isNoFloating && (
              <button
                ref={noBtnRef}
                type="button"
                className={`puppy-no-btn ${isSad ? 'is-highlighted' : ''}`}
                onPointerEnter={() =>
                  setMood(noCount > 0 ? 'crying' : 'worried')
                }
                onPointerDown={() =>
                  setMood(noCount > 0 ? 'crying' : 'worried')
                }
                onClick={handleNoClick}
              >
                <span>No 🥺</span>
              </button>
            )}
          </div>
        ) : (
          <button
            type="button"
            className="puppy-yes-btn is-highlighted"
            onClick={finalizeClose}
          >
            <Heart size={16} fill="currentColor" aria-hidden="true" />
            <span>Aww, Love You Too!</span>
          </button>
        )}
      </div>

      {/* Floating No Button jumping to random positions anywhere on the screen */}
      {isNoFloating && (
        <button
          ref={noBtnRef}
          type="button"
          className={`puppy-no-btn is-floating ${isSad ? 'is-highlighted' : ''}`}
          style={{
            left: `${noPos.x}px`,
            top: `${noPos.y}px`,
          }}
          onPointerEnter={() => setMood('crying')}
          onPointerDown={(e) => {
            e.stopPropagation();
            setMood('crying');
          }}
          onClick={handleNoClick}
        >
          <span>
            {noCount === 1
              ? 'Still No? 😢'
              : noCount === 2
                ? 'Really No? 🥺'
                : 'Catch Me! 💔'}
          </span>
        </button>
      )}
    </div>
  );
}
