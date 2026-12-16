import { Heart, ImagePlus, Images, Pause, Play, Sparkles } from 'lucide-react';

export default function Navbar({
  totalPhotos,
  favoritesCount,
  isSlideshowActive,
  onToggleSlideshow,
  onScrollTo,
  onOpenManage,
}) {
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
            Petal <span className="nav-brand-amp">&amp;</span> Pearl
          </span>
        </button>

        <div className="nav-actions">
          <button
            type="button"
            className="nav-link hide-sm"
            onClick={() => onScrollTo('showcase')}
          >
            Showcase
          </button>
          <button
            type="button"
            className="nav-link"
            onClick={() => onScrollTo('gallery')}
          >
            <Images size={15} aria-hidden="true" />
            <span>Gallery ({totalPhotos})</span>
          </button>

          <button
            type="button"
            className="nav-add-btn"
            onClick={onOpenManage}
            title="Insert or delete photos"
          >
            <ImagePlus size={15} aria-hidden="true" />
            <span>Manage</span>
          </button>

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
                <span className="hide-xs">Slideshow</span>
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
      </nav>
    </header>
  );
}
