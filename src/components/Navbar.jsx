import {
  Heart,
  ImagePlus,
  Images,
  Music,
  Palette,
  Pause,
  Play,
  Sparkles,
  VolumeX,
  Wand2,
} from 'lucide-react';

const THEME_LABELS = {
  pink: 'Pink',
  'royal-blue': 'Royal Blue',
  black: 'Black',
};

export default function Navbar({
  totalPhotos,
  favoritesCount,
  isSlideshowActive,
  onToggleSlideshow,
  onScrollTo,
  onOpenManage,
  isMusicPlaying,
  hasMusic,
  songTitle,
  onToggleMusic,
  activeView,
  isManageOpen,
  onOpenStudio,
  theme,
  onCycleTheme,
}) {
  const isGalleryActive = activeView === 'gallery' && !isManageOpen;
  const isStudioActive = activeView === 'studio' && !isManageOpen;
  const isManageActive = Boolean(isManageOpen);
  return (
    <header className="nav-wrapper">
      <nav className="nav-bar" aria-label="Primary navigation">
        <button
          type="button"
          className="nav-brand"
          onClick={() => onScrollTo('showcase')}
        >
          <span className="nav-brand-dot" aria-hidden="true">
            <Sparkles size={14} strokeWidth={2.2} />
          </span>
          <span className="nav-brand-text">
            Piguu <span className="nav-brand-amp">&amp;</span> Hippi 🐷
          </span>
        </button>

        <div className="nav-actions">
          <div className="nav-primary-group">
            <button
              type="button"
              className="nav-link hide-sm"
              onClick={() => onScrollTo('showcase')}
            >
              Showcase
            </button>
            <button
              type="button"
              className={`nav-link ${isGalleryActive ? 'is-active' : ''}`}
              onClick={() => onScrollTo('gallery')}
            >
              <Images size={15} aria-hidden="true" />
              <span>Gallery ({totalPhotos})</span>
            </button>

            <button
              type="button"
              className={`nav-studio-btn ${isStudioActive ? 'is-active' : ''}`}
              onClick={onOpenStudio}
              title="Open Photo Studio (Filters & Collage)"
            >
              <Wand2 size={14} aria-hidden="true" />
              <span>Studio</span>
            </button>

            <button
              type="button"
              className={`nav-add-btn ${isManageActive ? 'is-active' : ''}`}
              onClick={onOpenManage}
              title="Insert or delete photos and song"
            >
              <ImagePlus size={15} aria-hidden="true" />
              <span>Manage</span>
            </button>
          </div>

          <div className="nav-utility-group">
            <button
              type="button"
              className="nav-theme-btn"
              onClick={onCycleTheme}
              aria-label={`Switch theme (current: ${THEME_LABELS[theme] || 'Pink'})`}
              title={`Theme: ${THEME_LABELS[theme] || 'Pink'} — tap to switch (Pink / Royal Blue / Black)`}
            >
              <span className={`theme-swatch-dot is-${theme}`} aria-hidden="true" />
              <Palette size={13} aria-hidden="true" className="theme-palette-icon" />
              <span className="hide-xs">{THEME_LABELS[theme] || 'Pink'}</span>
            </button>

            {hasMusic && (
              <button
                type="button"
                className={`nav-music-btn ${isMusicPlaying ? 'is-playing' : ''}`}
                onClick={onToggleMusic}
                aria-label={
                  isMusicPlaying
                    ? `Pause background song: ${songTitle}`
                    : `Play background song: ${songTitle}`
                }
                title={
                  isMusicPlaying
                    ? `Playing: ${songTitle} (tap to pause)`
                    : `Play: ${songTitle}`
                }
              >
                {isMusicPlaying ? (
                  <>
                    <span className="music-bars" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </span>
                    <span className="hide-xs">Pause</span>
                  </>
                ) : (
                  <>
                    <Music size={14} aria-hidden="true" />
                    <span className="hide-xs">Song</span>
                  </>
                )}
              </button>
            )}

            {!hasMusic && (
              <button
                type="button"
                className="nav-music-btn"
                onClick={onOpenManage}
                title="Upload a background song"
              >
                <VolumeX size={14} aria-hidden="true" />
                <span className="hide-xs">No Song</span>
              </button>
            )}

            <button
              type="button"
              className={`nav-pill-btn ${isSlideshowActive ? 'is-active' : ''}`}
              onClick={onToggleSlideshow}
              title={isSlideshowActive ? 'Pause auto-slide' : 'Start auto-slide'}
            >
              {isSlideshowActive ? (
                <>
                  <Pause size={14} aria-hidden="true" />
                  <span className="hide-xs">Playing</span>
                </>
              ) : (
                <>
                  <Play size={14} aria-hidden="true" />
                  <span className="hide-xs">Slide</span>
                </>
              )}
            </button>

            {favoritesCount > 0 && (
              <button
                type="button"
                className="nav-fav-chip"
                onClick={() => onScrollTo('gallery-favorites')}
                title="Jump to favorite photos"
              >
                <Heart size={13} fill="currentColor" aria-hidden="true" />
                <span>{favoritesCount}</span>
              </button>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
}
