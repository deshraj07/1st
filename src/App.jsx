import { useEffect, useMemo, useRef, useState } from "react";
import { FolderHeart, RotateCcw, Sparkles, X } from "lucide-react";
import { loadSerialPhotos } from "./data/galleryData";
import { loadStaticSong } from "./data/musicData";
import {
  cleanFileTitle,
  clearDeletedBuiltInIds,
  deleteCustomPhotoRecord,
  deleteCustomSongRecord,
  getAllCustomPhotos,
  getCustomSongRecord,
  getDeletedBuiltInIds,
  getPhotoEditsMap,
  saveCustomPhotoRecord,
  saveCustomSongRecord,
  saveDeletedBuiltInIds,
  savePhotoEditsMap,
} from "./utils/photoStorage";
import Navbar from "./components/Navbar";
import PullThreadShowcase from "./components/PullThreadShowcase";
import GalleryGrid from "./components/GalleryGrid";
import LightboxModal from "./components/LightboxModal";
import ManagePhotosModal from "./components/ManagePhotosModal";
import GiftSurpriseModal from "./components/GiftSurpriseModal";
import MovableRedGift from "./components/MovableRedGift";
import PhotoStudioPage from "./components/PhotoStudioPage";
import LovePuppyModal from "./components/LovePuppyModal";
import "./App.css";

const FAVORITES_STORAGE_KEY = "petal-pearl-favorites";
const THEME_STORAGE_KEY = "petal-pearl-theme";
const THEMES = ["pink", "royal-blue", "black"];
const THEME_META_COLORS = {
  pink: "#fdf2f6",
  "royal-blue": "#f3f6ff",
  black: "#0d0d12",
};

export default function App() {
  const builtInPhotos = useMemo(() => loadSerialPhotos(), []);
  const staticSong = useMemo(() => loadStaticSong(), []);
  const [customPhotos, setCustomPhotos] = useState([]);
  const [customSong, setCustomSong] = useState(null);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [deletedBuiltInIds, setDeletedBuiltInIds] = useState(() =>
    getDeletedBuiltInIds(),
  );
  const [photoEdits, setPhotoEdits] = useState(() => getPhotoEditsMap());

  const [currentIndex, setCurrentIndex] = useState(0);
  const [activeView, setActiveView] = useState("gallery");
  const [activeCategory, setActiveCategory] = useState("All");
  const [layoutMode, setLayoutMode] = useState("masonry");
  const [isSlideshowActive, setIsSlideshowActive] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [isManageOpen, setIsManageOpen] = useState(false);
  const [isGiftOpen, setIsGiftOpen] = useState(false);
  const [isPuppyOpen, setIsPuppyOpen] = useState(false);
  const [undoItem, setUndoItem] = useState(null);
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      return THEMES.includes(saved) ? saved : "pink";
    } catch {
      return "pink";
    }
  });

  const objectUrlMapRef = useRef(new Map());
  const songUrlRef = useRef(null);
  const audioRef = useRef(null);
  const userPausedMusicRef = useRef(false);
  const wasPlayingBeforeHideRef = useRef(false);
  const undoTimerRef = useRef(null);

  const [favorites, setFavorites] = useState(() => {
    try {
      const saved = localStorage.getItem(FAVORITES_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Load user-inserted photos from IndexedDB on startup
  useEffect(() => {
    let isMounted = true;
    const urlMap = objectUrlMapRef.current;

    getAllCustomPhotos().then((records) => {
      if (!isMounted) return;
      const hydrated = records.map((rec) => {
        const src = rec.blob
          ? URL.createObjectURL(rec.blob)
          : rec.dataUrl || "";
        if (src && rec.blob) {
          urlMap.set(rec.id, src);
        }
        return {
          ...rec,
          src,
          isCustom: true,
        };
      });
      setCustomPhotos(hydrated);
    });

    getCustomSongRecord().then((rec) => {
      if (!isMounted || !rec?.blob) return;
      const url = URL.createObjectURL(rec.blob);
      songUrlRef.current = url;
      setCustomSong({
        filename: rec.filename,
        title: rec.title,
        src: url,
        isCustom: true,
      });
    });

    return () => {
      isMounted = false;
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
      if (songUrlRef.current) {
        URL.revokeObjectURL(songUrlRef.current);
        songUrlRef.current = null;
      }
      urlMap.forEach((url) => URL.revokeObjectURL(url));
      urlMap.clear();
    };
  }, []);

  const currentSong = customSong || staticSong;

  // Attempt soft background playback & unlock cleanly on first user interaction if browser blocks autoplay
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentSong?.src) return;

    audio.volume = 0.45;

    const tryPlay = () => {
      if (userPausedMusicRef.current) return;
      audio.play().catch(() => {
        // Browser blocked autoplay until user interacts; handled by first-gesture listener below
      });
    };

    tryPlay();

    const unlockOnGesture = () => {
      if (!userPausedMusicRef.current && audio.paused) {
        audio.play().catch(() => {});
      }
    };

    window.addEventListener("pointerdown", unlockOnGesture, { once: true });
    window.addEventListener("keydown", unlockOnGesture, { once: true });

    return () => {
      window.removeEventListener("pointerdown", unlockOnGesture);
      window.removeEventListener("keydown", unlockOnGesture);
    };
  }, [currentSong?.src]);

  // Auto-pause background song when switching tabs or minimizing, and resume on return
  useEffect(() => {
    const handleVisibilityChange = () => {
      const audio = audioRef.current;
      if (!audio) return;

      if (document.hidden) {
        if (!audio.paused) {
          wasPlayingBeforeHideRef.current = true;
          audio.pause();
        }
      } else if (
        wasPlayingBeforeHideRef.current &&
        !userPausedMusicRef.current
      ) {
        wasPlayingBeforeHideRef.current = false;
        audio.play().catch(() => {});
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  // Show the cute "Do you love me or not?" puppy popup at a random interval (30s–60s) when idle
  useEffect(() => {
    const isAnyModalOpen =
      isPuppyOpen || isManageOpen || isGiftOpen || lightboxIndex !== null;

    if (isAnyModalOpen) return undefined;

    const randomDelayMs = 30000 + Math.floor(Math.random() * 30001);
    const timer = setTimeout(() => {
      if (!document.hidden) {
        setIsPuppyOpen(true);
      }
    }, randomDelayMs);

    return () => clearTimeout(timer);
  }, [isPuppyOpen, isManageOpen, isGiftOpen, lightboxIndex]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", THEME_META_COLORS[theme] || "#fdf2f6");
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // Ignore storage errors in private mode
    }
  }, [favorites]);

  // Combine visible built-in photos + user-added photos with clean serial numbering
  const photos = useMemo(() => {
    const visibleBuiltIns = builtInPhotos
      .filter((p) => !deletedBuiltInIds.includes(p.id))
      .map((p) => ({ ...p, isCustom: false }));

    const combined = [...visibleBuiltIns, ...customPhotos];
    return combined.map((photo, idx) => {
      const edits = photoEdits[photo.id];
      return {
        ...photo,
        ...(edits || {}),
        serial: String(idx + 1).padStart(2, "0"),
      };
    });
  }, [builtInPhotos, deletedBuiltInIds, customPhotos, photoEdits]);

  const safeCurrentIndex =
    photos.length === 0 ? 0 : Math.min(currentIndex, photos.length - 1);

  const safeLightboxIndex =
    lightboxIndex === null || photos.length === 0
      ? null
      : Math.min(lightboxIndex, photos.length - 1);

  // Auto-slide timer for the Pull-Thread Hero Showcase
  useEffect(() => {
    if (!isSlideshowActive || photos.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % photos.length);
    }, 3800);

    return () => clearInterval(interval);
  }, [isSlideshowActive, photos.length]);

  const categories = useMemo(() => {
    const uniqueCats = Array.from(new Set(photos.map((p) => p.category)));
    return ["All", ...uniqueCats, "Favorites"];
  }, [photos]);

  const activeFilterCategory = categories.includes(activeCategory)
    ? activeCategory
    : "All";

  const filteredPhotos = useMemo(() => {
    if (activeFilterCategory === "All") return photos;
    if (activeFilterCategory === "Favorites") {
      return photos.filter((p) => favorites.includes(p.id));
    }
    return photos.filter((p) => p.category === activeFilterCategory);
  }, [photos, activeFilterCategory, favorites]);

  const handleToggleFavorite = (photoId) => {
    setFavorites((prev) =>
      prev.includes(photoId)
        ? prev.filter((id) => id !== photoId)
        : [...prev, photoId],
    );
  };

  const handleInsertFiles = async (files, { category, customTitle }) => {
    const added = [];
    const baseTime = Date.now();

    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      const id = `custom-${baseTime}-${i}-${Math.random().toString(36).slice(2, 7)}`;
      const title =
        customTitle && files.length === 1
          ? customTitle
          : customTitle
            ? `${customTitle} ${i + 1}`
            : cleanFileTitle(file.name);

      const record = {
        id,
        filename: file.name,
        title,
        subtitle: "Added directly from your device",
        category: category || "Sweet Moments",
        createdAt: baseTime + i,
        blob: file,
      };

      await saveCustomPhotoRecord(record);
      const src = URL.createObjectURL(file);
      objectUrlMapRef.current.set(id, src);
      added.push({ ...record, src, isCustom: true });
    }

    setCustomPhotos((prev) => [...prev, ...added]);
    return added.length;
  };

  const clearPendingUndo = (prevUndo) => {
    if (prevUndo?.isCustom && prevUndo.src) {
      URL.revokeObjectURL(prevUndo.src);
      objectUrlMapRef.current.delete(prevUndo.id);
    }
  };

  const handleDeletePhoto = async (photo) => {
    if (!photo) return;

    if (undoTimerRef.current) {
      clearTimeout(undoTimerRef.current);
    }
    if (undoItem) {
      clearPendingUndo(undoItem);
    }

    if (photo.isCustom) {
      await deleteCustomPhotoRecord(photo.id);
      setCustomPhotos((prev) => prev.filter((p) => p.id !== photo.id));
    } else {
      setDeletedBuiltInIds((prev) => {
        const next = prev.includes(photo.id) ? prev : [...prev, photo.id];
        saveDeletedBuiltInIds(next);
        return next;
      });
    }

    setFavorites((prev) => prev.filter((id) => id !== photo.id));

    if (photos.length <= 1) {
      setLightboxIndex(null);
      setIsSlideshowActive(false);
    }

    setUndoItem(photo);
    undoTimerRef.current = setTimeout(() => {
      setUndoItem((curr) => {
        clearPendingUndo(curr);
        return null;
      });
    }, 5500);
  };

  const handleUndoDelete = async () => {
    if (!undoItem) return;
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);

    const item = undoItem;
    setUndoItem(null);

    if (item.isCustom) {
      const record = {
        id: item.id,
        filename: item.filename,
        title: item.title,
        subtitle: item.subtitle,
        category: item.category,
        createdAt: item.createdAt || Date.now(),
        blob: item.blob,
      };
      await saveCustomPhotoRecord(record);
      setCustomPhotos((prev) =>
        [...prev, item].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0)),
      );
    } else {
      setDeletedBuiltInIds((prev) => {
        const next = prev.filter((id) => id !== item.id);
        saveDeletedBuiltInIds(next);
        return next;
      });
    }
  };

  const handleRestoreBuiltIns = () => {
    clearDeletedBuiltInIds();
    setDeletedBuiltInIds([]);
  };

  const handleEditPhoto = (photoId, updatedFields) => {
    setPhotoEdits((prev) => {
      const next = {
        ...prev,
        [photoId]: {
          ...(prev[photoId] || {}),
          ...updatedFields,
        },
      };
      savePhotoEditsMap(next);
      return next;
    });
  };

  const handleSaveStudioPhoto = async (blob, { title, subtitle, category }) => {
    const baseTime = Date.now();
    const id = `studio-${baseTime}-${Math.random().toString(36).slice(2, 7)}`;
    const record = {
      id,
      filename: `${id}.jpg`,
      title: title || "Studio Keepsake",
      subtitle: subtitle || "Created in Photo Studio",
      category: category || "Sweet Moments",
      createdAt: baseTime,
      blob,
    };

    await saveCustomPhotoRecord(record);
    const src = URL.createObjectURL(blob);
    objectUrlMapRef.current.set(id, src);
    setCustomPhotos((prev) => [...prev, { ...record, src, isCustom: true }]);
  };

  const handleScrollTo = (target) => {
    const scrollTarget = target === "gallery-favorites" ? "gallery" : target;
    if (target === "gallery-favorites") {
      setActiveCategory("Favorites");
    }

    if (activeView !== "gallery") {
      setActiveView("gallery");
      setTimeout(() => {
        document
          .getElementById(scrollTarget)
          ?.scrollIntoView({ behavior: "smooth" });
      }, 60);
      return;
    }

    document
      .getElementById(scrollTarget)
      ?.scrollIntoView({ behavior: "smooth" });
  };

  const handleOpenLightboxFromShowcase = (idx) => {
    setIsSlideshowActive(false);
    setLightboxIndex(idx);
  };

  const handleOpenLightboxFromGallery = (photo) => {
    const idx = photos.findIndex((p) => p.id === photo.id);
    if (idx !== -1) {
      setIsSlideshowActive(false);
      setLightboxIndex(idx);
    }
  };

  const handleFeatureInShowcase = (photo) => {
    const idx = photos.findIndex((p) => p.id === photo.id);
    if (idx !== -1) {
      setCurrentIndex(idx);
      document
        .getElementById("showcase")
        ?.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleToggleMusic = () => {
    const audio = audioRef.current;
    if (!audio || !currentSong?.src) return;

    if (audio.paused) {
      userPausedMusicRef.current = false;
      audio.volume = 0.45;
      audio.play().catch(() => {});
    } else {
      userPausedMusicRef.current = true;
      audio.pause();
    }
  };

  const handleUploadSong = async (file) => {
    const record = await saveCustomSongRecord(file);
    if (songUrlRef.current) {
      URL.revokeObjectURL(songUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    songUrlRef.current = url;
    userPausedMusicRef.current = false;
    setCustomSong({
      filename: record.filename,
      title: record.title,
      src: url,
      isCustom: true,
    });
  };

  const handleResetSong = async () => {
    await deleteCustomSongRecord();
    if (songUrlRef.current) {
      URL.revokeObjectURL(songUrlRef.current);
      songUrlRef.current = null;
    }
    userPausedMusicRef.current = false;
    setCustomSong(null);
  };

  const handleCycleTheme = () => {
    setTheme((prev) => {
      const idx = THEMES.indexOf(prev);
      return THEMES[(idx + 1) % THEMES.length];
    });
  };

  return (
    <div className="app-shell">
      <div className="ambient-petal ambient-petal-1" aria-hidden="true" />
      <div className="ambient-petal ambient-petal-2" aria-hidden="true" />

      <audio
        ref={audioRef}
        src={currentSong?.src || undefined}
        loop
        preload="auto"
        onPlay={() => setIsMusicPlaying(true)}
        onPause={() => setIsMusicPlaying(false)}
      />

      <Navbar
        totalPhotos={photos.length}
        favoritesCount={favorites.length}
        isSlideshowActive={isSlideshowActive}
        onToggleSlideshow={() => setIsSlideshowActive((prev) => !prev)}
        onScrollTo={handleScrollTo}
        onOpenManage={() => setIsManageOpen(true)}
        isMusicPlaying={isMusicPlaying}
        hasMusic={Boolean(currentSong?.src)}
        songTitle={currentSong?.title || "Soft Rose Melody"}
        onToggleMusic={handleToggleMusic}
        activeView={activeView}
        isManageOpen={isManageOpen}
        onOpenStudio={() => {
          setActiveView("studio");
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        theme={theme}
        onCycleTheme={handleCycleTheme}
      />

      <main className="main-content">
        {activeView === "studio" ? (
          <PhotoStudioPage
            photos={photos}
            onSaveToGallery={handleSaveStudioPhoto}
            onBackToGallery={() => {
              setActiveView("gallery");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onOpenManage={() => setIsManageOpen(true)}
          />
        ) : (
          <>
            <PullThreadShowcase
              photos={photos}
              currentIndex={safeCurrentIndex}
              onChangeIndex={setCurrentIndex}
              favorites={favorites}
              onToggleFavorite={handleToggleFavorite}
              onOpenLightbox={handleOpenLightboxFromShowcase}
              isSlideshowActive={isSlideshowActive}
              onOpenManage={() => setIsManageOpen(true)}
            />

            <GalleryGrid
              photos={filteredPhotos}
              allPhotosCount={photos.length}
              categories={categories}
              activeCategory={activeFilterCategory}
              onSelectCategory={setActiveCategory}
              layoutMode={layoutMode}
              onChangeLayoutMode={setLayoutMode}
              favorites={favorites}
              onToggleFavorite={handleToggleFavorite}
              onOpenLightbox={handleOpenLightboxFromGallery}
              onFeatureInShowcase={handleFeatureInShowcase}
              onOpenManage={() => setIsManageOpen(true)}
              onDeletePhoto={handleDeletePhoto}
            />
          </>
        )}
      </main>

      <footer className="site-footer">
        <div className="footer-card">
          <div className="footer-icon">
            <FolderHeart size={20} />
          </div>
          <div className="footer-copy">
            <strong>
              Manage Photos Directly in the App — No Database Needed
            </strong>
            <p>
              Use <strong>Manage</strong> to insert or delete photos anytime
              (saved locally in your browser via IndexedDB), or place serial
              starter photos in <code>src/photos/</code> (<code>01.jpg</code>,{" "}
              <code>02.jpg</code>…).
            </p>
          </div>
        </div>
        <p className="footer-credit">
          <Sparkles size={13} aria-hidden="true" />
          <span>Petal &amp; Pearl · Static Soft-Pink Photo Gallery</span>
        </p>
      </footer>

      {safeLightboxIndex !== null && (
        <LightboxModal
          photos={photos}
          activeIndex={safeLightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onChangeIndex={setLightboxIndex}
          favorites={favorites}
          onToggleFavorite={handleToggleFavorite}
          onDeletePhoto={handleDeletePhoto}
        />
      )}

      <ManagePhotosModal
        isOpen={isManageOpen}
        photos={photos}
        deletedBuiltInCount={deletedBuiltInIds.length}
        onClose={() => setIsManageOpen(false)}
        onInsertFiles={handleInsertFiles}
        onDeletePhoto={handleDeletePhoto}
        onEditPhoto={handleEditPhoto}
        onRestoreBuiltIns={handleRestoreBuiltIns}
        currentSong={currentSong}
        isMusicPlaying={isMusicPlaying}
        onToggleMusic={handleToggleMusic}
        onUploadSong={handleUploadSong}
        onResetSong={handleResetSong}
      />

      {/* Movable Floating Red Gift Box Button */}
      <MovableRedGift onOpen={() => setIsGiftOpen(true)} />

      <GiftSurpriseModal
        isOpen={isGiftOpen}
        onClose={() => setIsGiftOpen(false)}
      />

      <LovePuppyModal
        isOpen={isPuppyOpen}
        onClose={() => setIsPuppyOpen(false)}
      />

      {undoItem && (
        <div className="undo-toast" role="status" aria-live="polite">
          <span>
            Removed <strong>{undoItem.title}</strong>
          </span>
          <button
            type="button"
            className="undo-toast-btn"
            onClick={handleUndoDelete}
          >
            <RotateCcw size={13} aria-hidden="true" />
            <span>Undo</span>
          </button>
          <button
            type="button"
            className="undo-toast-close"
            onClick={() => {
              if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
              clearPendingUndo(undoItem);
              setUndoItem(null);
            }}
            aria-label="Dismiss notification"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
