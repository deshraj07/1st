import {
  Expand,
  Grid3X3,
  Heart,
  ImagePlus,
  LayoutGrid,
  Sparkles,
  Trash2,
} from 'lucide-react';

export default function GalleryGrid({
  photos,
  allPhotosCount,
  categories,
  activeCategory,
  onSelectCategory,
  layoutMode,
  onChangeLayoutMode,
  favorites,
  onToggleFavorite,
  onOpenLightbox,
  onFeatureInShowcase,
  onOpenManage,
  onDeletePhoto,
}) {
  return (
    <section id="gallery" className="gallery-section">
      <div className="gallery-header">
        <div>
          <span className="section-eyebrow">
            <Sparkles size={13} aria-hidden="true" />
            Little Love Notes in Frames
          </span>
          <h2 className="section-title">Moments That Make Hearts Glow</h2>
          <p className="section-subtitle">
            Every photograph here is a quiet reminder of how effortlessly you
            bring warmth, grace, and magic into the world.
          </p>
        </div>

        <div className="gallery-header-controls">
          <button
            type="button"
            className="btn-insert-inline"
            onClick={onOpenManage}
          >
            <ImagePlus size={16} aria-hidden="true" />
            <span>Insert / Delete</span>
          </button>

          <div className="layout-toggle" role="group" aria-label="Gallery layout">
            <button
              type="button"
              className={`layout-btn ${layoutMode === 'masonry' ? 'is-active' : ''}`}
              onClick={() => onChangeLayoutMode('masonry')}
              aria-label="Editorial staggered layout"
              title="Editorial Masonry"
            >
              <LayoutGrid size={16} />
              <span>Editorial</span>
            </button>
            <button
              type="button"
              className={`layout-btn ${layoutMode === 'square' ? 'is-active' : ''}`}
              onClick={() => onChangeLayoutMode('square')}
              aria-label="Clean square grid"
              title="Square Grid"
            >
              <Grid3X3 size={16} />
              <span>Grid</span>
            </button>
          </div>
        </div>
      </div>

      {/* Category & Favorites Filter Bar */}
      <div className="filter-bar" role="tablist" aria-label="Filter photos by mood">
        {categories.map((cat) => {
          const isFavTab = cat === 'Favorites';
          const isActive = activeCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`filter-pill ${isActive ? 'is-active' : ''}`}
              onClick={() => onSelectCategory(cat)}
            >
              {isFavTab && (
                <Heart
                  size={13}
                  fill={isActive ? 'currentColor' : 'none'}
                  aria-hidden="true"
                />
              )}
              <span>{cat}</span>
              {cat === 'All' && (
                <span className="filter-count">{allPhotosCount}</span>
              )}
              {isFavTab && (
                <span className="filter-count">{favorites.length}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Empty State */}
      {photos.length === 0 ? (
        <div className="gallery-empty">
          {activeCategory === 'Favorites' ? (
            <>
              <Heart size={28} strokeWidth={1.6} aria-hidden="true" />
              <h3>No favorite photos yet</h3>
              <p>
                Tap the heart on any photo in the showcase or gallery to keep
                your favorites here.
              </p>
              <button
                type="button"
                className="btn-soft-pink"
                onClick={() => onSelectCategory('All')}
              >
                Show all photos
              </button>
            </>
          ) : (
            <>
              <ImagePlus size={28} strokeWidth={1.6} aria-hidden="true" />
              <h3>No photos in this view</h3>
              <p>Insert new photos directly from your device anytime.</p>
              <button
                type="button"
                className="btn-soft-pink"
                onClick={onOpenManage}
              >
                Insert Photos
              </button>
            </>
          )}
        </div>
      ) : (
        <div
          className={`gallery-grid ${
            layoutMode === 'masonry' ? 'is-masonry' : 'is-square'
          }`}
        >
          {photos.map((photo) => {
            const isFav = favorites.includes(photo.id);
            return (
              <article key={photo.id} className="gallery-card">
                <div
                  className="gallery-card-media"
                  onClick={() => onOpenLightbox(photo)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenLightbox(photo);
                    }
                  }}
                  aria-label={`Open ${photo.title}`}
                >
                  <img
                    src={photo.src}
                    alt={photo.title}
                    loading="lazy"
                    decoding="async"
                  />

                  <div className="gallery-card-overlay">
                    <div className="overlay-top">
                      <span className="card-serial-badge">#{photo.serial}</span>
                      <div className="overlay-top-actions">
                        <button
                          type="button"
                          className={`card-heart-btn ${isFav ? 'is-favorited' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleFavorite(photo.id);
                          }}
                          aria-label={
                            isFav
                              ? 'Remove from favorites'
                              : 'Save to favorites'
                          }
                        >
                          <Heart
                            size={15}
                            fill={isFav ? 'currentColor' : 'none'}
                          />
                        </button>
                        <button
                          type="button"
                          className="card-delete-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeletePhoto(photo);
                          }}
                          aria-label={`Delete ${photo.title}`}
                          title="Delete photo"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    <div className="overlay-bottom">
                      <span className="overlay-cat">{photo.category}</span>
                      <h3 className="overlay-title">{photo.title}</h3>
                      <div className="overlay-actions">
                        <button
                          type="button"
                          className="overlay-chip-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            onFeatureInShowcase(photo);
                          }}
                        >
                          Feature on Pull-Stage
                        </button>
                        <span className="overlay-expand-icon" aria-hidden="true">
                          <Expand size={14} />
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
