import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ImagePlus,
  Music,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';

const CATEGORY_OPTIONS = [
  'Sweet Moments',
  'Blossom',
  'Golden Hour',
  'Dreamy Skies',
];

export default function ManagePhotosModal({
  isOpen,
  photos,
  deletedBuiltInCount,
  onClose,
  onInsertFiles,
  onDeletePhoto,
  onEditPhoto,
  onRestoreBuiltIns,
  currentSong,
  isMusicPlaying,
  onToggleMusic,
  onUploadSong,
  onResetSong,
}) {
  const [selectedCategory, setSelectedCategory] = useState('Sweet Moments');
  const [customTitle, setCustomTitle] = useState('');
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [statusNote, setStatusNote] = useState('');
  const [songStatusNote, setSongStatusNote] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({
    title: '',
    subtitle: '',
    category: 'Sweet Moments',
  });
  const fileInputRef = useRef(null);
  const songInputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const processFiles = async (fileList) => {
    const imageFiles = Array.from(fileList || []).filter((file) =>
      file.type.startsWith('image/')
    );
    if (imageFiles.length === 0) {
      setStatusNote('Please select image files (.jpg, .png, .webp, etc.).');
      return;
    }

    setIsSaving(true);
    setStatusNote('');
    try {
      const addedCount = await onInsertFiles(imageFiles, {
        category: selectedCategory,
        customTitle: customTitle.trim(),
      });
      setCustomTitle('');
      setStatusNote(
        `Added ${addedCount} photo${addedCount === 1 ? '' : 's'} to your gallery!`
      );
    } catch {
      setStatusNote('Could not save one or more photos. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleFileChange = (e) => {
    processFiles(e.target.files);
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDraggingOver(false);
    processFiles(e.dataTransfer?.files);
  };

  const handleSongFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('audio/') && !/\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(file.name)) {
      setSongStatusNote('Please select an audio file (.mp3, .wav, .m4a, etc.).');
      return;
    }
    try {
      await onUploadSong(file);
      setSongStatusNote(`Now playing "${file.name}" 🎵`);
    } catch {
      setSongStatusNote('Could not save that audio file. Please try another.');
    }
  };

  const startEditing = (photo) => {
    setEditingId(photo.id);
    setEditDraft({
      title: photo.title || '',
      subtitle: photo.subtitle || '',
      category: photo.category || 'Sweet Moments',
    });
  };

  const cancelEditing = () => {
    setEditingId(null);
  };

  const saveEditing = (photoId) => {
    onEditPhoto(photoId, {
      title: editDraft.title.trim() || 'Captured Moment',
      subtitle: editDraft.subtitle.trim() || 'Captured soft moment',
      category: editDraft.category || 'Sweet Moments',
    });
    setEditingId(null);
  };

  return (
    <div
      className="manage-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Manage gallery photos"
      onClick={onClose}
    >
      <div className="manage-modal" onClick={(e) => e.stopPropagation()}>
        <div className="manage-header">
          <div>
            <span className="section-eyebrow">
              <Sparkles size={12} aria-hidden="true" />
              Gallery Studio
            </span>
            <h2 className="manage-title">Insert &amp; Manage Photos</h2>
          </div>
          <button
            type="button"
            className="icon-circle-btn"
            onClick={onClose}
            aria-label="Close photo manager"
          >
            <X size={18} />
          </button>
        </div>

        {/* Upload / Insert Zone */}
        <div
          className={`upload-dropzone ${isDraggingOver ? 'is-drag-over' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingOver(true);
          }}
          onDragLeave={() => setIsDraggingOver(false)}
          onDrop={handleDrop}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="sr-only-input"
            onChange={handleFileChange}
          />

          <div className="upload-options-row">
            <label className="upload-field">
              <span>Optional Title</span>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="e.g. Sunset Walk (or auto-named)"
                maxLength={50}
              />
            </label>
            <label className="upload-field">
              <span>Mood / Category</span>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                {CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <button
            type="button"
            className="upload-trigger-area"
            onClick={() => fileInputRef.current?.click()}
            disabled={isSaving}
          >
            <span className="upload-cloud-icon">
              <UploadCloud size={24} />
            </span>
            <strong>
              {isSaving
                ? 'Adding photos...'
                : 'Tap to choose photos or drag & drop here'}
            </strong>
            <span>Supports multiple photos from phone or computer</span>
          </button>

          {statusNote && <p className="upload-status-note">{statusNote}</p>}
        </div>

        {/* Background Song Manager */}
        <div className="manage-song-card">
          <input
            ref={songInputRef}
            type="file"
            accept="audio/*,.mp3,.wav,.m4a,.ogg"
            className="sr-only-input"
            onChange={handleSongFileChange}
          />
          <div className="manage-song-info">
            <span className="manage-song-icon" aria-hidden="true">
              <Music size={17} />
            </span>
            <div className="manage-song-text">
              <strong>{currentSong?.title || 'No song loaded'}</strong>
              <span>
                {currentSong?.isCustom
                  ? 'Custom uploaded song'
                  : 'Default folder song (src/music/)'}
              </span>
            </div>
          </div>
          <div className="manage-song-actions">
            {currentSong && (
              <button
                type="button"
                className="song-mini-btn"
                onClick={onToggleMusic}
                aria-label={isMusicPlaying ? 'Pause song' : 'Play song'}
              >
                {isMusicPlaying ? <Pause size={14} /> : <Play size={14} />}
                <span>{isMusicPlaying ? 'Pause' : 'Play'}</span>
              </button>
            )}
            <button
              type="button"
              className="song-mini-btn is-upload"
              onClick={() => songInputRef.current?.click()}
            >
              Upload Song
            </button>
            {currentSong?.isCustom && (
              <button
                type="button"
                className="song-mini-btn"
                onClick={onResetSong}
                title="Switch back to default song"
              >
                <RotateCcw size={13} />
              </button>
            )}
          </div>
          {songStatusNote && <p className="song-status-note">{songStatusNote}</p>}
        </div>

        {/* Current Photos List */}
        <div className="manage-list-header">
          <h3>
            All Gallery Photos <span>({photos.length})</span>
          </h3>
          {deletedBuiltInCount > 0 && (
            <button
              type="button"
              className="restore-btn"
              onClick={onRestoreBuiltIns}
            >
              <RotateCcw size={13} />
              <span>Restore {deletedBuiltInCount} starter photo(s)</span>
            </button>
          )}
        </div>

        <div className="manage-photo-list">
          {photos.length === 0 ? (
            <div className="manage-empty-note">
              <ImagePlus size={24} />
              <p>Your gallery is empty. Insert photos above to get started!</p>
            </div>
          ) : (
            photos.map((photo) => {
              const isEditing = editingId === photo.id;
              return (
                <div key={photo.id} className="manage-photo-row">
                  <img
                    src={photo.src}
                    alt={photo.title}
                    className="manage-row-thumb"
                  />

                  {isEditing ? (
                    <div className="manage-edit-form">
                      <input
                        type="text"
                        value={editDraft.title}
                        onChange={(e) =>
                          setEditDraft((prev) => ({
                            ...prev,
                            title: e.target.value,
                          }))
                        }
                        placeholder="Photo title"
                        maxLength={60}
                        aria-label="Edit photo title"
                      />
                      <input
                        type="text"
                        value={editDraft.subtitle}
                        onChange={(e) =>
                          setEditDraft((prev) => ({
                            ...prev,
                            subtitle: e.target.value,
                          }))
                        }
                        placeholder="Short caption / note"
                        maxLength={90}
                        aria-label="Edit photo caption"
                      />
                      <div className="manage-edit-bottom">
                        <select
                          value={editDraft.category}
                          onChange={(e) =>
                            setEditDraft((prev) => ({
                              ...prev,
                              category: e.target.value,
                            }))
                          }
                          aria-label="Edit photo category"
                        >
                          {CATEGORY_OPTIONS.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="manage-save-btn"
                          onClick={() => saveEditing(photo.id)}
                          aria-label="Save photo changes"
                        >
                          <Check size={14} />
                          <span>Save</span>
                        </button>
                        <button
                          type="button"
                          className="manage-cancel-btn"
                          onClick={cancelEditing}
                          aria-label="Cancel editing"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="manage-row-info">
                        <div className="manage-row-top">
                          <span className="manage-serial">#{photo.serial}</span>
                          <span
                            className={`manage-origin-tag ${
                              photo.isCustom ? 'is-uploaded' : ''
                            }`}
                          >
                            {photo.isCustom ? 'Added' : 'Starter'}
                          </span>
                        </div>
                        <strong>{photo.title}</strong>
                        <span>{photo.category}</span>
                      </div>
                      <div className="manage-row-actions">
                        <button
                          type="button"
                          className="manage-edit-btn"
                          onClick={() => startEditing(photo)}
                          aria-label={`Edit ${photo.title}`}
                          title="Edit title & caption"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="manage-delete-btn"
                          onClick={() => onDeletePhoto(photo)}
                          aria-label={`Delete ${photo.title}`}
                          title="Delete photo"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>

        <p className="manage-storage-hint">
          Changes are saved directly in this browser&apos;s local storage
          (IndexedDB) — no backend or database required.
        </p>
      </div>
    </div>
  );
}
