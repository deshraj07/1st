import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  Frame,
  ImagePlus,
  Images,
  LayoutGrid,
  RotateCcw,
  Scissors,
  Shuffle,
  Sliders,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import {
  COLLAGE_COUNTS,
  COLLAGE_LAYOUTS,
  FRAME_THEMES,
  STUDIO_FILTERS,
  STUDIO_STICKERS,
  exportCanvasToBlob,
  loadImageElement,
  renderStudioCanvas,
} from '../utils/studioCanvas';

const CATEGORY_OPTIONS = [
  'Sweet Moments',
  'Blossom',
  'Golden Hour',
  'Dreamy Skies',
];

export default function PhotoStudioPage({
  photos,
  onSaveToGallery,
  onBackToGallery,
  onOpenManage,
}) {
  const [mode, setMode] = useState('collage'); // 'single' | 'collage'
  const [controlTab, setControlTab] = useState('photos'); // 'photos' | 'filters' | 'frame'

  const [photoCount, setPhotoCount] = useState(3);
  const [collageLayoutId, setCollageLayoutId] = useState('trio-editorial');
  const [singlePhotoId, setSinglePhotoId] = useState(() => photos[0]?.id || null);
  const [collageSlots, setCollageSlots] = useState(() =>
    [0, 1, 2].map((i) => photos[i]?.id || null)
  );
  const [activeSlotIdx, setActiveSlotIdx] = useState(0);

  const [filterId, setFilterId] = useState('rose-glow');
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [warmth, setWarmth] = useState(6);
  const [frameThemeId, setFrameThemeId] = useState('blush-white');
  const [padding, setPadding] = useState(24);
  const [cornerRadius, setCornerRadius] = useState(18);
  const [caption, setCaption] = useState('');
  const [sticker, setSticker] = useState('💕');

  const [saveTitle, setSaveTitle] = useState('');
  const [saveCategory, setSaveCategory] = useState('Sweet Moments');
  const [isSaving, setIsSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');

  const canvasRef = useRef(null);
  const loadedImagesCacheRef = useRef(new Map());

  const photosById = useMemo(
    () => new Map(photos.map((p) => [p.id, p])),
    [photos]
  );

  // Layouts matching the chosen number of collage photos (2..6)
  const layoutsForCount = useMemo(
    () => COLLAGE_LAYOUTS.filter((l) => l.slots === photoCount),
    [photoCount]
  );

  const activeLayout = useMemo(() => {
    const match = layoutsForCount.find((l) => l.id === collageLayoutId);
    return match || layoutsForCount[0] || COLLAGE_LAYOUTS[0];
  }, [layoutsForCount, collageLayoutId]);

  const resolvedSinglePhoto = useMemo(() => {
    if (photos.length === 0) return null;
    return photosById.get(singlePhotoId) || photos[0];
  }, [photos, photosById, singlePhotoId]);

  // Fixed-length array of slots (each item is a photo object or null if cut/empty)
  const resolvedCollageSlots = useMemo(() => {
    const list = [];
    for (let i = 0; i < photoCount; i += 1) {
      const id = collageSlots[i];
      list.push(id ? photosById.get(id) || null : null);
    }
    return list;
  }, [photoCount, collageSlots, photosById]);

  const missingSlotsCount =
    mode === 'collage'
      ? resolvedCollageSlots.filter((item) => item === null).length
      : resolvedSinglePhoto
        ? 0
        : 1;

  const activeSlotSafeIdx = Math.min(activeSlotIdx, photoCount - 1);

  // Render live preview canvas
  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas || photos.length === 0) return undefined;

    const targetPhotos =
      mode === 'single' ? [resolvedSinglePhoto] : resolvedCollageSlots;

    const loadAll = async () => {
      const cache = loadedImagesCacheRef.current;
      const imgs = await Promise.all(
        targetPhotos.map(async (photo) => {
          if (!photo) return null;
          if (cache.has(photo.src)) return cache.get(photo.src);
          const img = await loadImageElement(photo.src);
          cache.set(photo.src, img);
          return img;
        })
      );
      if (cancelled) return;

      await renderStudioCanvas(canvas, {
        mode,
        images: imgs,
        filterId,
        brightness,
        contrast,
        warmth,
        frameThemeId,
        padding,
        cornerRadius,
        caption,
        sticker,
        collageLayoutId: activeLayout.id,
      });
    };

    loadAll().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [
    mode,
    photos.length,
    resolvedSinglePhoto,
    resolvedCollageSlots,
    filterId,
    brightness,
    contrast,
    warmth,
    frameThemeId,
    padding,
    cornerRadius,
    caption,
    sticker,
    activeLayout.id,
  ]);

  const handleChangePhotoCount = (nextCount) => {
    setSavedNotice('');
    setPhotoCount(nextCount);
    const matchingLayout = COLLAGE_LAYOUTS.find((l) => l.slots === nextCount);
    if (matchingLayout) {
      setCollageLayoutId(matchingLayout.id);
    }
    setCollageSlots((prev) => {
      const next = prev.slice(0, nextCount);
      while (next.length < nextCount) {
        next.push(null);
      }
      return next;
    });
    if (activeSlotIdx >= nextCount) {
      setActiveSlotIdx(nextCount - 1);
    }
  };

  const handlePickGalleryPhoto = (photoId) => {
    setSavedNotice('');
    if (mode === 'single') {
      setSinglePhotoId(photoId);
      return;
    }

    setCollageSlots((prev) => {
      const next = [];
      for (let i = 0; i < photoCount; i += 1) {
        next.push(prev[i] || null);
      }

      // Fill the currently targeted slot if it's empty, otherwise fill first empty slot, otherwise replace targeted slot
      let targetIdx = activeSlotSafeIdx;
      if (next[targetIdx] !== null) {
        const firstEmpty = next.findIndex((id) => id === null);
        if (firstEmpty !== -1) {
          targetIdx = firstEmpty;
        }
      }

      next[targetIdx] = photoId;

      // Advance active target cleanly to the next empty slot (or next slot)
      const nextEmpty = next.findIndex((id, idx) => id === null && idx !== targetIdx);
      if (nextEmpty !== -1) {
        setActiveSlotIdx(nextEmpty);
      } else {
        setActiveSlotIdx((targetIdx + 1) % photoCount);
      }

      return next;
    });
  };

  const handleCutSlot = (slotIdx) => {
    setSavedNotice('');
    setCollageSlots((prev) => {
      const next = [];
      for (let i = 0; i < photoCount; i += 1) {
        next.push(i === slotIdx ? null : prev[i] || null);
      }
      return next;
    });
    setActiveSlotIdx(slotIdx);
  };

  const handleClearAllSlots = () => {
    setSavedNotice('');
    setCollageSlots(Array(photoCount).fill(null));
    setActiveSlotIdx(0);
  };

  const handleShuffleCollage = () => {
    if (photos.length === 0) return;
    setSavedNotice('');
    const pool = [...photos].sort(() => Math.random() - 0.5);
    const next = [];
    for (let i = 0; i < photoCount; i += 1) {
      next.push(pool[i % pool.length].id);
    }
    setCollageSlots(next);
  };

  const handleResetAdjustments = () => {
    setFilterId('original');
    setBrightness(100);
    setContrast(100);
    setWarmth(0);
    setPadding(24);
    setCornerRadius(18);
    setSticker('');
    setCaption('');
  };

  const handleSaveToGallery = async () => {
    const canvas = canvasRef.current;
    if (!canvas || isSaving || missingSlotsCount > 0) return;
    setIsSaving(true);
    setSavedNotice('');

    try {
      const blob = await exportCanvasToBlob(canvas);
      const defaultTitle =
        saveTitle.trim() ||
        caption.trim() ||
        (mode === 'collage'
          ? `${photoCount}-Photo Rose Collage`
          : 'Filtered Keepsake');

      await onSaveToGallery(blob, {
        title: defaultTitle,
        subtitle:
          mode === 'collage'
            ? `${photoCount}-photo collage created in Studio`
            : 'Edited in Photo Studio',
        category: saveCategory,
      });
      setSaveTitle('');
      setSavedNotice('Saved to your Gallery! 💕');
    } catch {
      setSavedNotice('Could not save image. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDownloadCreation = async () => {
    const canvas = canvasRef.current;
    if (!canvas || missingSlotsCount > 0) return;
    try {
      const blob = await exportCanvasToBlob(canvas);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download =
        mode === 'collage'
          ? `petal-collage-${photoCount}.jpg`
          : 'petal-edited-photo.jpg';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1200);
    } catch {
      // Ignore export error
    }
  };

  if (photos.length === 0) {
    return (
      <section className="studio-section">
        <div className="studio-empty-box">
          <Wand2 size={32} strokeWidth={1.6} aria-hidden="true" />
          <h1>Photo Studio</h1>
          <p>
            Insert at least one photo first so you can apply soft pink filters
            or build a cute collage.
          </p>
          <div className="studio-empty-actions">
            <button type="button" className="btn-soft-pink" onClick={onOpenManage}>
              <ImagePlus size={16} />
              <span>Insert Photos</span>
            </button>
            <button
              type="button"
              className="studio-back-pill"
              onClick={onBackToGallery}
            >
              <ArrowLeft size={15} />
              <span>Back to Gallery</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="studio-section">
      {/* Top Studio Header */}
      <div className="studio-top-bar">
        <button
          type="button"
          className="studio-back-pill"
          onClick={onBackToGallery}
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back to Gallery</span>
        </button>

        <div className="studio-mode-switch" role="tablist" aria-label="Studio mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'collage'}
            className={`studio-mode-btn ${mode === 'collage' ? 'is-active' : ''}`}
            onClick={() => {
              setMode('collage');
              setSavedNotice('');
            }}
          >
            <LayoutGrid size={15} aria-hidden="true" />
            <span>Collage Maker</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'single'}
            className={`studio-mode-btn ${mode === 'single' ? 'is-active' : ''}`}
            onClick={() => {
              setMode('single');
              setSavedNotice('');
            }}
          >
            <Wand2 size={15} aria-hidden="true" />
            <span>Filter Photo</span>
          </button>
        </div>
      </div>

      <div className="studio-intro">
        <span className="section-eyebrow">
          <Sparkles size={13} aria-hidden="true" />
          Creative Keepsake Studio
        </span>
        <h1 className="studio-heading">
          {mode === 'collage'
            ? 'Build Your Own Dreamy Collage'
            : 'Glow Up Any Photo in Seconds'}
        </h1>
        <p className="studio-sub">
          {mode === 'collage'
            ? 'Choose how many photos you want, tap to fill slots or cut any photo out, add filters, and save right into your gallery.'
            : 'Pick any photo, add a soft pink glow, Polaroid frame & caption, and save it as a new photo.'}
        </p>
      </div>

      <div className="studio-workspace">
        {/* Left: Live Canvas Preview & Save Bar */}
        <div className="studio-preview-col">
          <div className="studio-canvas-card">
            <canvas
              ref={canvasRef}
              className="studio-preview-canvas"
              aria-label="Edited photo preview"
            />
          </div>

          <div className="studio-save-box">
            <div className="studio-save-inputs">
              <input
                type="text"
                value={saveTitle}
                onChange={(e) => setSaveTitle(e.target.value)}
                placeholder={
                  mode === 'collage'
                    ? 'Name this collage (e.g. Our Best Day)'
                    : 'Name this edited photo'
                }
                maxLength={50}
                aria-label="New photo title"
              />
              <select
                value={saveCategory}
                onChange={(e) => setSaveCategory(e.target.value)}
                aria-label="Category for new photo"
              >
                {CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="studio-save-actions">
              <button
                type="button"
                className="studio-save-primary"
                onClick={handleSaveToGallery}
                disabled={isSaving || missingSlotsCount > 0}
              >
                <Check size={16} aria-hidden="true" />
                <span>
                  {isSaving
                    ? 'Saving...'
                    : missingSlotsCount > 0
                      ? `Pick ${missingSlotsCount} more photo${
                          missingSlotsCount === 1 ? '' : 's'
                        } to save`
                      : 'Save as New Gallery Photo'}
                </span>
              </button>
              <button
                type="button"
                className="studio-download-btn"
                onClick={handleDownloadCreation}
                disabled={missingSlotsCount > 0}
                title="Download image to device"
                aria-label="Download edited image"
              >
                <Download size={16} />
              </button>
            </div>

            {savedNotice && (
              <div className="studio-saved-banner" role="status">
                <span>{savedNotice}</span>
                <button type="button" onClick={onBackToGallery}>
                  View in Gallery →
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: Clean Tabbed Controls Panel */}
        <div className="studio-controls-col">
          {/* Quick Editor Step Tabs */}
          <div className="studio-step-tabs" role="tablist" aria-label="Editor tools">
            <button
              type="button"
              role="tab"
              aria-selected={controlTab === 'photos'}
              className={`studio-step-tab ${controlTab === 'photos' ? 'is-active' : ''}`}
              onClick={() => setControlTab('photos')}
            >
              <Images size={14} aria-hidden="true" />
              <span>Photos</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={controlTab === 'filters'}
              className={`studio-step-tab ${controlTab === 'filters' ? 'is-active' : ''}`}
              onClick={() => setControlTab('filters')}
            >
              <Sliders size={14} aria-hidden="true" />
              <span>Filters</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={controlTab === 'frame'}
              className={`studio-step-tab ${controlTab === 'frame' ? 'is-active' : ''}`}
              onClick={() => setControlTab('frame')}
            >
              <Frame size={14} aria-hidden="true" />
              <span>Frame &amp; Text</span>
            </button>
          </div>

          {/* TAB 1: PHOTOS & COLLAGE SLOTS */}
          {controlTab === 'photos' && (
            <>
              {mode === 'collage' && (
                <div className="studio-panel-card">
                  <div className="studio-panel-head">
                    <h3>How Many Photos in Collage?</h3>
                    <div className="studio-head-actions">
                      <button
                        type="button"
                        className="studio-mini-action"
                        onClick={handleShuffleCollage}
                        title="Auto-fill with random photos"
                      >
                        <Shuffle size={12} />
                        <span>Auto-Fill</span>
                      </button>
                      <button
                        type="button"
                        className="studio-mini-action is-cut"
                        onClick={handleClearAllSlots}
                        title="Clear all collage slots"
                      >
                        <Scissors size={12} />
                        <span>Clear</span>
                      </button>
                    </div>
                  </div>

                  {/* Count Selector: 2, 3, 4, 5, 6 Photos */}
                  <div className="studio-count-row" role="group" aria-label="Number of photos in collage">
                    {COLLAGE_COUNTS.map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        className={`studio-count-pill ${
                          photoCount === cnt ? 'is-active' : ''
                        }`}
                        onClick={() => handleChangePhotoCount(cnt)}
                      >
                        {cnt} Photos
                      </button>
                    ))}
                  </div>

                  {/* Matching Layout Options for Selected Count */}
                  {layoutsForCount.length > 1 && (
                    <div className="studio-sub-group">
                      <span className="studio-sub-label">Layout Style</span>
                      <div className="studio-pill-row">
                        {layoutsForCount.map((layout) => (
                          <button
                            key={layout.id}
                            type="button"
                            className={`studio-chip-btn ${
                              activeLayout.id === layout.id ? 'is-active' : ''
                            }`}
                            onClick={() => setCollageLayoutId(layout.id)}
                          >
                            {layout.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Selected Collage Slots with Cut (X) Button */}
                  <div className="studio-sub-group">
                    <span className="studio-sub-label">
                      Selected Slots — tap a slot to replace or <strong>×</strong>{' '}
                      to cut
                    </span>
                    <div className="studio-slots-grid">
                      {resolvedCollageSlots.map((slotPhoto, idx) => {
                        const isTarget = activeSlotSafeIdx === idx;
                        return (
                          <div
                            key={`slot-${idx}`}
                            className={`studio-slot-item ${
                              isTarget ? 'is-target' : ''
                            } ${slotPhoto ? 'is-filled' : 'is-empty'}`}
                          >
                            <button
                              type="button"
                              className="studio-slot-select"
                              onClick={() => setActiveSlotIdx(idx)}
                              aria-label={
                                slotPhoto
                                  ? `Slot ${idx + 1}: ${slotPhoto.title}`
                                  : `Empty slot ${idx + 1}`
                              }
                            >
                              {slotPhoto ? (
                                <img src={slotPhoto.src} alt={slotPhoto.title} />
                              ) : (
                                <span className="studio-slot-empty-label">
                                  +{idx + 1}
                                </span>
                              )}
                              <span className="studio-slot-num">#{idx + 1}</span>
                            </button>

                            {slotPhoto && (
                              <button
                                type="button"
                                className="studio-slot-cut"
                                onClick={() => handleCutSlot(idx)}
                                aria-label={`Remove photo from slot ${idx + 1}`}
                                title="Cut / remove from collage"
                              >
                                <X size={12} strokeWidth={2.8} />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Gallery Picker */}
              <div className="studio-panel-card">
                <div className="studio-panel-head">
                  <h3>
                    {mode === 'single'
                      ? 'Pick a Photo to Edit'
                      : `Tap Gallery Photo → Slot #${activeSlotSafeIdx + 1}`}
                  </h3>
                </div>

                <div className="studio-photo-picker">
                  {photos.map((photo) => {
                    const isSelected =
                      mode === 'single'
                        ? resolvedSinglePhoto?.id === photo.id
                        : resolvedCollageSlots.some((s) => s?.id === photo.id);
                    const countInCollage =
                      mode === 'collage'
                        ? resolvedCollageSlots.filter((s) => s?.id === photo.id)
                            .length
                        : 0;

                    return (
                      <button
                        key={photo.id}
                        type="button"
                        className={`studio-pick-thumb ${
                          isSelected ? 'is-selected' : ''
                        }`}
                        onClick={() => handlePickGalleryPhoto(photo.id)}
                        aria-label={`Use ${photo.title}`}
                      >
                        <img src={photo.src} alt={photo.title} />
                        {isSelected && (
                          <span className="studio-pick-badge">
                            {mode === 'single'
                              ? '✓'
                              : countInCollage > 1
                                ? `×${countInCollage}`
                                : '✓'}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* TAB 2: FILTERS & GLOW */}
          {controlTab === 'filters' && (
            <div className="studio-panel-card">
              <div className="studio-panel-head">
                <h3>
                  <Sliders size={14} aria-hidden="true" />
                  <span>Aesthetic Filters</span>
                </h3>
                <button
                  type="button"
                  className="studio-mini-action"
                  onClick={handleResetAdjustments}
                >
                  <RotateCcw size={12} />
                  <span>Reset</span>
                </button>
              </div>

              <div className="studio-filter-grid">
                {STUDIO_FILTERS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className={`studio-filter-card ${
                      filterId === preset.id ? 'is-active' : ''
                    }`}
                    onClick={() => setFilterId(preset.id)}
                  >
                    <span
                      className="studio-filter-swatch"
                      style={{ background: preset.swatch }}
                    />
                    <span>{preset.name}</span>
                  </button>
                ))}
              </div>

              <div className="studio-sliders">
                <label className="studio-slider-row">
                  <span>Brightness ({brightness}%)</span>
                  <input
                    type="range"
                    min="80"
                    max="125"
                    value={brightness}
                    onChange={(e) => setBrightness(Number(e.target.value))}
                  />
                </label>
                <label className="studio-slider-row">
                  <span>Contrast ({contrast}%)</span>
                  <input
                    type="range"
                    min="80"
                    max="125"
                    value={contrast}
                    onChange={(e) => setContrast(Number(e.target.value))}
                  />
                </label>
                <label className="studio-slider-row">
                  <span>Warmth ({warmth > 0 ? `+${warmth}` : warmth})</span>
                  <input
                    type="range"
                    min="-25"
                    max="35"
                    value={warmth}
                    onChange={(e) => setWarmth(Number(e.target.value))}
                  />
                </label>
              </div>
            </div>
          )}

          {/* TAB 3: FRAME, CAPTION & STICKER */}
          {controlTab === 'frame' && (
            <div className="studio-panel-card">
              <div className="studio-panel-head">
                <h3>Frame Color, Caption &amp; Sticker</h3>
              </div>

              <div className="studio-pill-row">
                {FRAME_THEMES.map((theme) => (
                  <button
                    key={theme.id}
                    type="button"
                    className={`studio-theme-btn ${
                      frameThemeId === theme.id ? 'is-active' : ''
                    }`}
                    onClick={() => setFrameThemeId(theme.id)}
                  >
                    <span
                      className="studio-theme-swatch"
                      style={{ background: theme.bg }}
                    />
                    <span>{theme.name}</span>
                  </button>
                ))}
              </div>

              <div className="studio-sliders">
                <label className="studio-slider-row">
                  <span>Border Size ({padding}px)</span>
                  <input
                    type="range"
                    min="0"
                    max="48"
                    value={padding}
                    onChange={(e) => setPadding(Number(e.target.value))}
                  />
                </label>
                <label className="studio-slider-row">
                  <span>Rounded Corners ({cornerRadius}px)</span>
                  <input
                    type="range"
                    min="0"
                    max="36"
                    value={cornerRadius}
                    onChange={(e) => setCornerRadius(Number(e.target.value))}
                  />
                </label>
              </div>

              <div className="studio-caption-sticker-row">
                <input
                  type="text"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Optional Polaroid caption..."
                  maxLength={42}
                  aria-label="Frame caption text"
                />
                <div
                  className="studio-sticker-row"
                  role="group"
                  aria-label="Corner sticker"
                >
                  {STUDIO_STICKERS.map((stk) => (
                    <button
                      key={stk || 'none'}
                      type="button"
                      className={`studio-sticker-btn ${
                        sticker === stk ? 'is-active' : ''
                      }`}
                      onClick={() => setSticker(stk)}
                      title={stk ? `Add ${stk} sticker` : 'No sticker'}
                    >
                      {stk || 'Off'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
