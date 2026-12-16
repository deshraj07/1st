import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Download,
  Eye,
  EyeOff,
  Gift,
  Heart,
  History,
  Lock,
  RotateCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';

const CLAIMED_GIFTS_STORAGE_KEY = 'petal-pearl-claimed-gifts';

const WHEEL_ITEMS = [
  {
    id: 'ice-cream',
    label: 'Rs 10 Ice Cream',
    shortLabel: '₹10 Ice Cream',
    type: 'treat',
    emoji: '🍦',
    color: '#ffe3ee',
    textColor: '#6d2343',
    note: 'You won a sweet Rs 10 Ice Cream treat! Pick your favorite flavor right now.',
  },
  {
    id: 'one-kiss',
    label: 'One Kiss',
    shortLabel: 'One Kiss',
    type: 'punishment',
    emoji: '😘',
    color: '#e6557b',
    textColor: '#ffffff',
    note: 'Cute Punishment Unlocked: One sweet kiss—no escaping this one!',
  },
  {
    id: 'chocolate',
    label: 'Rs 10 Chocolate',
    shortLabel: '₹10 Chocolate',
    type: 'treat',
    emoji: '🍫',
    color: '#ffd1e2',
    textColor: '#6d2343',
    note: 'Sweet win! Someone owes you a delicious Rs 10 Chocolate bar.',
  },
  {
    id: 'one-hug',
    label: 'One Hug',
    shortLabel: 'One Hug',
    type: 'punishment',
    emoji: '🤗',
    color: '#d93d68',
    textColor: '#ffffff',
    note: 'Cute Punishment Unlocked: One warm, tight hug—redeemable immediately!',
  },
  {
    id: 'chips',
    label: 'Rs 10 Chips',
    shortLabel: '₹10 Chips',
    type: 'treat',
    emoji: '🍟',
    color: '#ffe8f1',
    textColor: '#6d2343',
    note: 'Crunchy happiness! Claim your Rs 10 Chips packet anytime.',
  },
  {
    id: 'forehead-kiss',
    label: 'Forehead Kiss',
    shortLabel: 'Forehead Kiss',
    type: 'punishment',
    emoji: '💕',
    color: '#ef6b8f',
    textColor: '#ffffff',
    note: 'Cute Punishment Unlocked: A gentle forehead kiss full of love.',
  },
  {
    id: 'kurkure',
    label: 'Rs 10 Kurkure',
    shortLabel: '₹10 Kurkure',
    type: 'treat',
    emoji: '✨',
    color: '#fcd6e6',
    textColor: '#6d2343',
    note: 'Spicy & fun! You won a Rs 10 Kurkure treat—enjoy every bite!',
  },
  {
    id: 'pinky-promise',
    label: '2 Min Cuddle',
    shortLabel: '2 Min Cuddle',
    type: 'punishment',
    emoji: '🥰',
    color: '#c9335c',
    textColor: '#ffffff',
    note: 'Cute Punishment Unlocked: Two full minutes of cozy cuddles & smiles!',
  },
];

const SLICE_COUNT = WHEEL_ITEMS.length;
const SLICE_ANGLE = 360 / SLICE_COUNT;
const SECRET_PHRASE = 'i love you';

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function createSlicePath(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return [
    'M',
    cx,
    cy,
    'L',
    start.x.toFixed(2),
    start.y.toFixed(2),
    'A',
    r,
    r,
    0,
    largeArc,
    0,
    end.x.toFixed(2),
    end.y.toFixed(2),
    'Z',
  ].join(' ');
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawWrappedText(ctx, text, cx, startY, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let y = startY;
  for (let i = 0; i < words.length; i += 1) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, cx, y);
      line = words[i];
      y += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, cx, y);
  }
  return y;
}

function drawVectorHeart(ctx, cx, cy, size, fill, stroke = null) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  const s = size;
  ctx.moveTo(0, s * 0.35);
  ctx.bezierCurveTo(-s * 0.1, -s * 0.15, -s * 0.95, -s * 0.1, -s * 0.95, s * 0.42);
  ctx.bezierCurveTo(-s * 0.95, s * 0.88, -s * 0.25, s * 1.18, 0, s * 1.42);
  ctx.bezierCurveTo(s * 0.25, s * 1.18, s * 0.95, s * 0.88, s * 0.95, s * 0.42);
  ctx.bezierCurveTo(s * 0.95, -s * 0.1, s * 0.1, -s * 0.15, 0, s * 0.35);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.restore();
}

function drawSparkleStar(ctx, cx, cy, r, fill) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2;
    const ox = Math.cos(a) * r;
    const oy = Math.sin(a) * r;
    const ix = Math.cos(a + Math.PI / 4) * (r * 0.28);
    const iy = Math.sin(a + Math.PI / 4) * (r * 0.28);
    if (i === 0) ctx.moveTo(ox, oy);
    else ctx.lineTo(ox, oy);
    ctx.lineTo(ix, iy);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

function drawSakuraFlower(ctx, cx, cy, r) {
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 5; i += 1) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 5);
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.55, r * 0.34, r * 0.54, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#f9b2cd';
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
  ctx.fillStyle = '#ffe08a';
  ctx.fill();
  ctx.restore();
}

function drawPrizeArtwork(ctx, itemId, cx, cy) {
  ctx.save();
  if (itemId === 'ice-cream') {
    // Waffle cone + strawberry scoop + cherry
    ctx.beginPath();
    ctx.moveTo(cx - 32, cy - 4);
    ctx.lineTo(cx + 32, cy - 4);
    ctx.lineTo(cx, cy + 58);
    ctx.closePath();
    ctx.fillStyle = '#f0b878';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy - 16, 36, 0, Math.PI * 2);
    ctx.fillStyle = '#ff8bb3';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx - 12, cy - 28, 10, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 4, cy - 52, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#d9284f';
    ctx.fill();
  } else if (itemId === 'chocolate') {
    // Cute unwrapped chocolate bar with pink wrapper
    drawRoundedRect(ctx, cx - 34, cy - 46, 68, 92, 10);
    ctx.fillStyle = '#754132';
    ctx.fill();
    ctx.fillStyle = '#915543';
    for (let row = 0; row < 2; row += 1) {
      for (let col = 0; col < 2; col += 1) {
        drawRoundedRect(ctx, cx - 26 + col * 28, cy - 38 + row * 24, 24, 19, 4);
        ctx.fill();
      }
    }
    drawRoundedRect(ctx, cx - 36, cy + 4, 72, 44, 8);
    ctx.fillStyle = '#ee5d8c';
    ctx.fill();
  } else if (itemId === 'chips' || itemId === 'kurkure') {
    // Snack pouch + heart badge
    drawRoundedRect(ctx, cx - 36, cy - 46, 72, 92, 14);
    ctx.fillStyle = itemId === 'chips' ? '#ff7c98' : '#f45b69';
    ctx.fill();
    ctx.fillStyle = '#ffe588';
    ctx.beginPath();
    ctx.arc(cx, cy + 2, 22, 0, Math.PI * 2);
    ctx.fill();
    drawVectorHeart(ctx, cx, cy - 10, 14, '#d92854');
  } else if (itemId === 'one-kiss' || itemId === 'forehead-kiss') {
    // Twin overlapping glossy pink/crimson hearts + sparkles
    drawVectorHeart(ctx, cx - 18, cy - 30, 32, '#f06292', '#ffffff');
    drawVectorHeart(ctx, cx + 18, cy - 16, 26, '#d81b60', '#ffffff');
    drawSparkleStar(ctx, cx - 38, cy - 38, 12, '#ffd369');
    drawSparkleStar(ctx, cx + 38, cy + 30, 10, '#ffd369');
  } else {
    // One Hug / Cuddle — warm rosy heart with golden sparkle aura
    drawVectorHeart(ctx, cx, cy - 38, 44, '#e6497b', '#ffffff');
    drawVectorHeart(ctx, cx - 10, cy - 22, 18, '#ffb3cb');
    drawSparkleStar(ctx, cx + 38, cy - 34, 13, '#ffd369');
    drawSparkleStar(ctx, cx - 40, cy + 26, 11, '#ffd369');
  }
  ctx.restore();
}

function captureGiftScreenshot(item) {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 1120;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      resolve(false);
      return;
    }

    // Soft blush background gradient
    const bg = ctx.createLinearGradient(0, 0, 900, 1120);
    bg.addColorStop(0, '#fff5f8');
    bg.addColorStop(0.55, '#fde3ed');
    bg.addColorStop(1, '#fbd1e2');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 900, 1120);

    // Subtle glowing bokeh circles
    const glow1 = ctx.createRadialGradient(140, 160, 10, 140, 160, 220);
    glow1.addColorStop(0, 'rgba(244, 140, 178, 0.35)');
    glow1.addColorStop(1, 'rgba(244, 140, 178, 0)');
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, 900, 1120);

    const glow2 = ctx.createRadialGradient(760, 940, 10, 760, 940, 240);
    glow2.addColorStop(0, 'rgba(229, 91, 135, 0.28)');
    glow2.addColorStop(1, 'rgba(229, 91, 135, 0)');
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, 900, 1120);

    // Outer white card with soft shadow
    ctx.save();
    ctx.shadowColor = 'rgba(130, 32, 68, 0.22)';
    ctx.shadowBlur = 46;
    ctx.shadowOffsetY = 18;
    drawRoundedRect(ctx, 84, 94, 732, 932, 48);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();

    // Inner rose border
    drawRoundedRect(ctx, 104, 114, 692, 892, 36);
    ctx.strokeStyle = 'rgba(229, 127, 167, 0.42)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Top crimson & gold ribbon banner
    const ribbonGrad = ctx.createLinearGradient(250, 155, 650, 155);
    ribbonGrad.addColorStop(0, '#f03e62');
    ribbonGrad.addColorStop(1, '#c0173b');
    drawRoundedRect(ctx, 270, 162, 360, 52, 26);
    ctx.fillStyle = ribbonGrad;
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      item.type === 'punishment' ? 'CUTE PUNISHMENT UNLOCKED' : 'SWEET TREAT WON',
      450,
      188
    );

    // Vector corner decorations (100% crisp on iOS & Android)
    drawSparkleStar(ctx, 175, 222, 20, '#f4b942');
    drawSparkleStar(ctx, 205, 245, 11, '#f48fb1');
    drawVectorHeart(ctx, 720, 204, 18, '#f06292');
    drawVectorHeart(ctx, 742, 222, 11, '#f8bbd0');
    drawSakuraFlower(ctx, 182, 916, 22);
    drawSparkleStar(ctx, 722, 914, 18, '#e57fa7');
    drawVectorHeart(ctx, 694, 918, 11, '#f4acc7');

    // Medallion
    ctx.beginPath();
    ctx.arc(450, 355, 96, 0, Math.PI * 2);
    const medalGrad = ctx.createLinearGradient(354, 259, 546, 451);
    medalGrad.addColorStop(0, '#fff7fa');
    medalGrad.addColorStop(1, '#ffd4e4');
    ctx.fillStyle = medalGrad;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    // Crisp vector prize illustration inside medallion
    drawPrizeArtwork(ctx, item.id, 450, 355);

    // Winning prize title
    ctx.fillStyle = '#4a2335';
    ctx.font = '700 62px Georgia, serif';
    ctx.fillText(item.label, 450, 525);

    // Divider line
    ctx.strokeStyle = 'rgba(226, 152, 182, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(310, 575);
    ctx.lineTo(590, 575);
    ctx.stroke();

    // Description note
    ctx.fillStyle = '#7e4d63';
    ctx.font = '500 28px "Plus Jakarta Sans", sans-serif';
    drawWrappedText(ctx, item.note, 450, 642, 560, 42);

    // Voucher footer pill + vector heart
    drawRoundedRect(ctx, 175, 795, 550, 68, 34);
    ctx.fillStyle = '#fff0f6';
    ctx.fill();
    ctx.strokeStyle = 'rgba(229, 127, 167, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#b8295b';
    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Show this screenshot to claim your gift', 432, 830);
    drawVectorHeart(ctx, 668, 819, 13, '#e54d7e');

    // Timestamp & brand
    const claimedAt = new Date().toLocaleString([], {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    ctx.fillStyle = '#a67a8e';
    ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`Piguu & Hippi 🐷 · Claimed ${claimedAt}`, 450, 932);

    canvas.toBlob((blob) => {
      if (!blob) {
        resolve(false);
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `gift-claimed-${item.id}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      resolve(true);
    }, 'image/png');
  });
}

export default function GiftSurpriseModal({ isOpen, onClose }) {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [wonItem, setWonItem] = useState(null);
  const [isFlashing, setIsFlashing] = useState(false);
  const [savedShotMsg, setSavedShotMsg] = useState('');
  const [activeTab, setActiveTab] = useState('wheel');
  const [claimedGifts, setClaimedGifts] = useState(() => {
    try {
      const saved = localStorage.getItem(CLAIMED_GIFTS_STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const spinTimerRef = useRef(null);
  const claimTimerRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(
        CLAIMED_GIFTS_STORAGE_KEY,
        JSON.stringify(claimedGifts)
      );
    } catch {
      // Ignore storage errors
    }
  }, [claimedGifts]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !isSpinning) {
        if (claimTimerRef.current) clearTimeout(claimTimerRef.current);
        setIsUnlocked(false);
        setShowPassword(false);
        setPasswordInput('');
        setPasswordError('');
        setWonItem(null);
        setSavedShotMsg('');
        setIsFlashing(false);
        setActiveTab('wheel');
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, isSpinning, onClose]);

  useEffect(() => {
    return () => {
      if (spinTimerRef.current) clearTimeout(spinTimerRef.current);
      if (claimTimerRef.current) clearTimeout(claimTimerRef.current);
    };
  }, []);

  if (!isOpen) return null;

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    const normalized = passwordInput.trim().replace(/\s+/g, ' ').toLowerCase();
    if (normalized === SECRET_PHRASE) {
      setPasswordError('');
      setIsUnlocked(true);
    } else {
      setPasswordError('Almost! Type the 3 magic words ("I love you") 💕');
    }
  };

  const handleSpinWheel = () => {
    if (isSpinning) return;

    setWonItem(null);
    setIsSpinning(true);

    const winningIndex = Math.floor(Math.random() * SLICE_COUNT);
    // Keep jitter safely inside the slice so pointer lands cleanly inside the winning wedge
    const jitter = (Math.random() - 0.5) * (SLICE_ANGLE * 0.48);
    const sliceCenter = (winningIndex + 0.5) * SLICE_ANGLE;
    const targetMod = (360 - ((sliceCenter + jitter) % 360) + 360) % 360;
    const currentMod = ((rotation % 360) + 360) % 360;
    const delta = (targetMod - currentMod + 360) % 360;
    const extraSpins = 360 * 6;
    const nextRotation = rotation + extraSpins + delta;

    setRotation(nextRotation);

    if (spinTimerRef.current) clearTimeout(spinTimerRef.current);
    spinTimerRef.current = setTimeout(() => {
      setIsSpinning(false);
      setWonItem(WHEEL_ITEMS[winningIndex]);
      navigator.vibrate?.([15, 30, 20]);
    }, 4650);
  };

  const handleCloseModal = () => {
    if (isSpinning) return;
    if (claimTimerRef.current) clearTimeout(claimTimerRef.current);
    setIsUnlocked(false);
    setShowPassword(false);
    setPasswordInput('');
    setPasswordError('');
    setWonItem(null);
    setSavedShotMsg('');
    setIsFlashing(false);
    setActiveTab('wheel');
    onClose();
  };

  const handleClaimAndScreenshot = async () => {
    if (!wonItem) return;
    setIsFlashing(true);

    const claimRecord = {
      claimId: `claim-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      id: wonItem.id,
      label: wonItem.label,
      emoji: wonItem.emoji,
      type: wonItem.type,
      note: wonItem.note,
      claimedAt: new Date().toLocaleString([], {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
    };
    setClaimedGifts((prev) => [claimRecord, ...prev]);

    const saved = await captureGiftScreenshot(wonItem);
    setSavedShotMsg(saved ? 'Screenshot saved! 📸' : 'Gift claimed! 💕');
    navigator.vibrate?.(18);

    if (claimTimerRef.current) clearTimeout(claimTimerRef.current);
    claimTimerRef.current = setTimeout(() => {
      setIsFlashing(false);
      handleCloseModal();
    }, 1150);
  };

  return (
    <div
      className="gift-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Surprise gift box"
      onClick={handleCloseModal}
    >
      <div className="gift-modal" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="gift-close-btn"
          onClick={handleCloseModal}
          aria-label="Close surprise box"
          disabled={isSpinning}
        >
          <X size={18} />
        </button>

        {!isUnlocked ? (
          /* ================================================================
             STEP 1: PASSWORD GATE ("I love you", any case)
             ================================================================ */
          <div className="gift-lock-screen">
            <div className="gift-lock-emblem" aria-hidden="true">
              <Gift size={32} />
            </div>
            <span className="gift-eyebrow">
              <Lock size={12} aria-hidden="true" />
              Secret Red Gift Box
            </span>
            <h2 className="gift-title">Unlock Your Surprise</h2>
            <p className="gift-subtitle">
              Whisper the 3 magic words below to open your gift and spin the
              surprise wheel.
            </p>

            <form className="gift-password-form" onSubmit={handlePasswordSubmit}>
              <div className="gift-input-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={passwordInput}
                  onChange={(e) => {
                    setPasswordInput(e.target.value);
                    if (passwordError) setPasswordError('');
                  }}
                  placeholder="Enter magic words..."
                  autoFocus
                  aria-label="Gift box password"
                />
                <button
                  type="button"
                  className="gift-eye-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>

              {passwordError && (
                <p className="gift-error-msg" role="alert">
                  {passwordError}
                </p>
              )}

              <button type="submit" className="gift-unlock-btn">
                <Heart size={16} fill="currentColor" aria-hidden="true" />
                <span>Open My Gift</span>
              </button>
            </form>
          </div>
        ) : (
          /* ================================================================
             STEP 2: SPIN THE WHEEL
             ================================================================ */
          <div className="wheel-stage-screen">
            <div className="wheel-header">
              <span className="gift-eyebrow">
                <Sparkles size={12} aria-hidden="true" />
                Unlocked with Love
              </span>
              <h2 className="gift-title">
                {activeTab === 'wheel'
                  ? 'Spin for a Treat or Kiss!'
                  : 'Your Claimed Gifts'}
              </h2>
              <p className="gift-subtitle">
                {activeTab === 'wheel'
                  ? 'Every spin wins a sweet snack or a cute punishment.'
                  : 'Every treat & sweet punishment you unlocked so far.'}
              </p>

              <div className="gift-tabs" role="tablist" aria-label="Gift sections">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'wheel'}
                  className={`gift-tab-btn ${activeTab === 'wheel' ? 'is-active' : ''}`}
                  onClick={() => setActiveTab('wheel')}
                  disabled={isSpinning}
                >
                  <Sparkles size={13} aria-hidden="true" />
                  <span>Spin Wheel</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'history'}
                  className={`gift-tab-btn ${activeTab === 'history' ? 'is-active' : ''}`}
                  onClick={() => setActiveTab('history')}
                  disabled={isSpinning}
                >
                  <History size={13} aria-hidden="true" />
                  <span>Gifts Won ({claimedGifts.length})</span>
                </button>
              </div>
            </div>

            {activeTab === 'history' ? (
              <div className="gift-history-panel">
                {claimedGifts.length === 0 ? (
                  <div className="gift-history-empty">
                    <Gift size={26} strokeWidth={1.6} aria-hidden="true" />
                    <p>
                      No gifts claimed yet! Spin the wheel and click{' '}
                      <strong>Claim Gift</strong> to save your wins here.
                    </p>
                    <button
                      type="button"
                      className="gift-spin-cta"
                      onClick={() => setActiveTab('wheel')}
                    >
                      Go Spin the Wheel!
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="gift-history-list">
                      {claimedGifts.map((entry) => (
                        <div key={entry.claimId} className="gift-history-row">
                          <span className="gift-history-emoji" aria-hidden="true">
                            {entry.emoji}
                          </span>
                          <div className="gift-history-info">
                            <div className="gift-history-top">
                              <span
                                className={`gift-history-tag ${entry.type === 'punishment'
                                    ? 'is-punishment'
                                    : 'is-treat'
                                  }`}
                              >
                                {entry.type === 'punishment' ? 'Punishment' : 'Treat'}
                              </span>
                              <span className="gift-history-date">
                                {entry.claimedAt}
                              </span>
                            </div>
                            <strong>{entry.label}</strong>
                          </div>
                          <button
                            type="button"
                            className="gift-history-dl"
                            onClick={() => captureGiftScreenshot(entry)}
                            aria-label={`Download voucher for ${entry.label}`}
                            title="Save voucher screenshot"
                          >
                            <Download size={15} />
                          </button>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="gift-clear-btn"
                      onClick={() => setClaimedGifts([])}
                    >
                      <Trash2 size={13} aria-hidden="true" />
                      <span>Clear Gift History</span>
                    </button>
                  </>
                )}
              </div>
            ) : (
              <>
                <div className="wheel-wrapper">
                  {/* Top Pointer Pin */}
                  <div className="wheel-pointer" aria-hidden="true">
                    <span className="wheel-pointer-pin" />
                  </div>

                  {/* Rotating SVG Wheel */}
                  <div
                    className={`wheel-disc ${isSpinning ? 'is-spinning' : ''}`}
                    style={{ transform: `rotate(${rotation}deg)` }}
                  >
                    <svg viewBox="0 0 320 320" className="wheel-svg">
                      <circle
                        cx="160"
                        cy="160"
                        r="156"
                        fill="#fff5f8"
                        stroke="#d9385a"
                        strokeWidth="6"
                      />
                      {WHEEL_ITEMS.map((item, idx) => {
                        const startAngle = idx * SLICE_ANGLE;
                        const endAngle = (idx + 1) * SLICE_ANGLE;
                        const midAngle = startAngle + SLICE_ANGLE / 2;
                        const labelPos = polarToCartesian(160, 160, 102, midAngle);
                        const emojiPos = polarToCartesian(160, 160, 134, midAngle);

                        return (
                          <g key={item.id}>
                            <path
                              d={createSlicePath(160, 160, 151, startAngle, endAngle)}
                              fill={item.color}
                              stroke="#ffffff"
                              strokeWidth="2"
                            />
                            <text
                              x={emojiPos.x}
                              y={emojiPos.y}
                              textAnchor="middle"
                              dominantBaseline="central"
                              fontSize="16"
                              transform={`rotate(${midAngle}, ${emojiPos.x}, ${emojiPos.y})`}
                            >
                              {item.emoji}
                            </text>
                            <text
                              x={labelPos.x}
                              y={labelPos.y}
                              fill={item.textColor}
                              textAnchor="middle"
                              dominantBaseline="central"
                              fontSize="10.5"
                              fontWeight="700"
                              transform={`rotate(${midAngle - 90}, ${labelPos.x}, ${labelPos.y})`}
                            >
                              {item.shortLabel}
                            </text>
                          </g>
                        );
                      })}
                    </svg>

                    {/* Center Hub */}
                    <button
                      type="button"
                      className="wheel-center-btn"
                      onClick={handleSpinWheel}
                      disabled={isSpinning}
                      aria-label="Spin the wheel"
                    >
                      <Heart size={18} fill="currentColor" aria-hidden="true" />
                      <span>SPIN</span>
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  className="gift-spin-cta"
                  onClick={handleSpinWheel}
                  disabled={isSpinning}
                >
                  <RotateCw
                    size={17}
                    className={isSpinning ? 'spin-icon-active' : ''}
                    aria-hidden="true"
                  />
                  <span>{isSpinning ? 'Spinning...' : 'Spin the Wheel!'}</span>
                </button>
              </>
            )}

            {/* ============================================================
                STEP 3: WINNING POPUP CARD
                ============================================================ */}
            {wonItem && (
              <div
                className="win-popup-overlay"
                role="alertdialog"
                aria-label={`You won ${wonItem.label}`}
              >
                <div className={`win-popup-card ${isFlashing ? 'is-flashing' : ''}`}>
                  <div className="win-confetti" aria-hidden="true">
                    <span>✨</span>
                    <span>💕</span>
                    <span>🎉</span>
                    <span>🌸</span>
                  </div>

                  <span
                    className={`win-type-pill ${wonItem.type === 'punishment' ? 'is-punishment' : 'is-treat'
                      }`}
                  >
                    {wonItem.type === 'punishment'
                      ? 'Cute Punishment'
                      : 'Sweet Treat Won'}
                  </span>

                  <div className="win-emoji-circle" aria-hidden="true">
                    {wonItem.emoji}
                  </div>

                  <h3 className="win-prize-title">{wonItem.label}</h3>
                  <p className="win-prize-note">{wonItem.note}</p>

                  {savedShotMsg && (
                    <p className="win-shot-status" role="status">
                      {savedShotMsg}
                    </p>
                  )}

                  <div className="win-popup-actions">
                    <button
                      type="button"
                      className="win-spin-again-btn"
                      onClick={handleSpinWheel}
                      disabled={Boolean(savedShotMsg)}
                    >
                      <RotateCw size={15} aria-hidden="true" />
                      <span>Spin Again</span>
                    </button>
                    <button
                      type="button"
                      className="win-claim-btn"
                      onClick={handleClaimAndScreenshot}
                      disabled={Boolean(savedShotMsg)}
                    >
                      <Camera size={15} aria-hidden="true" />
                      <span>
                        {savedShotMsg ? 'Saved!' : 'Claim Gift'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
