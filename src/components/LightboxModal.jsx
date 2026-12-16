import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  Pause,
  Play,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

export default function LightboxModal({
  photos,
  activeIndex,
  onClose,
  onChangeIndex,
  favorites,
  onToggleFavorite,
  onDeletePhoto,
}) {
  const [zoomedIndex, setZoomedIndex] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const touchStartXRef = useRef(null);

  const total = photos.length;
  const current = photos[activeIndex];
  const isZoomed = zoomedIndex === activeIndex;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onChangeIndex((activeIndex + 1) % total);
      if (e.key === 'ArrowLeft')
        onChangeIndex((activeIndex - 1 + total) % total);
      if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeIndex, total, onClose, onChangeIndex]);

  useEffect(() => {
    if (!isPlaying || total <= 1) return;
    const timer = setInterval(() => {
      onChangeIndex((activeIndex + 1) % total);
    }, 3200);
    return () => clearInterval(timer);
  }, [isPlaying, activeIndex, total, onChangeIndex]);

  if (!current) return null;

  const isFav = favorites.includes(current.id);

  const handleTouchStart = (e) => {
    touchStartXRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (touchStartXRef.current === null || isZoomed) return;
    const dx = e.changedTouches[0].clientX - touchStartXRef.current;
    if (dx < -45) onChangeIndex((activeIndex + 1) % total);
    if (dx > 45) onChangeIndex((activeIndex - 1 + total) % total);
    touchStartXRef.current = null;
  };

  return (
    <div
      className="lightbox-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Photo viewer: ${current.title}`}
      onClick={onClose}
    >
      <div
        className="lightbox-shell"
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Top Control Bar */}
        <div className="lightbox-top">
          <div className="lightbox-meta">
            <span className="lightbox-serial">
              #{current.serial} · {activeIndex + 1} of {total}
            </span>
            <h3 className="lightbox-title">{current.title}</h3>
          </div>

          <div className="lightbox-actions">
            <button
              type="button"
              className={`lb-btn ${isPlaying ? 'is-active' : ''}`}
              onClick={() => setIsPlaying((prev) => !prev)}
              aria-label={isPlaying ? 'Pause slideshow' : 'Play slideshow'}
            >
              {isPlaying ? <Pause size={17} /> : <Play size={17} />}
            </button>

            <button
              type="button"
              className={`lb-btn ${isZoomed ? 'is-active' : ''}`}
              onClick={() =>
                setZoomedIndex((prev) =>
                  prev === activeIndex ? null : activeIndex
                )
              }
              aria-label={isZoomed ? 'Zoom out' : 'Zoom in'}
            >
              {isZoomed ? <ZoomOut size={17} /> : <ZoomIn size={17} />}
            </button>

            <button
              type="button"
              className={`lb-btn ${isFav ? 'is-favorited' : ''}`}
              onClick={() => onToggleFavorite(current.id)}
              aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
            >
              <Heart size={17} fill={isFav ? 'currentColor' : 'none'} />
            </button>

            <button
              type="button"
              className="lb-btn lb-delete"
              onClick={() => onDeletePhoto(current)}
              aria-label={`Delete ${current.title}`}
              title="Delete photo"
            >
              <Trash2 size={17} />
            </button>

            <button
              type="button"
              className="lb-btn lb-close"
              onClick={onClose}
              aria-label="Close photo viewer"
            >
              <X size={19} />
            </button>
          </div>
        </div>

        {/* Center Image Stage */}
        <div className="lightbox-stage">
          {total > 1 && (
            <button
              type="button"
              className="lb-nav lb-nav-prev"
              onClick={() => onChangeIndex((activeIndex - 1 + total) % total)}
              aria-label="Previous photo"
            >
              <ChevronLeft size={24} />
            </button>
          )}

          <div
            className={`lightbox-img-wrap ${isZoomed ? 'is-zoomed' : ''}`}
            onClick={() =>
              setZoomedIndex((prev) =>
                prev === activeIndex ? null : activeIndex
              )
            }
          >
            <img src={current.src} alt={current.title} />
          </div>

          {total > 1 && (
            <button
              type="button"
              className="lb-nav lb-nav-next"
              onClick={() => onChangeIndex((activeIndex + 1) % total)}
              aria-label="Next photo"
            >
              <ChevronRight size={24} />
            </button>
          )}
        </div>

        {/* Bottom Caption + Thumbnail Strip */}
        <div className="lightbox-footer">
          <p className="lightbox-subtitle">
            {current.subtitle} · <span>{current.category}</span>
          </p>
          <div className="lightbox-thumbs" role="list">
            {photos.map((photo, idx) => (
              <button
                key={photo.id}
                type="button"
                className={`lb-thumb ${idx === activeIndex ? 'is-active' : ''}`}
                onClick={() => onChangeIndex(idx)}
                aria-label={`View ${photo.title}`}
              >
                <img src={photo.src} alt="" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
