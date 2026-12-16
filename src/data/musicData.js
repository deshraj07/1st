/**
 * Automatic Background Song Loader
 * --------------------------------
 * Drop any audio file (.mp3, .wav, .ogg, .m4a, .aac, .flac) into `src/music/`.
 * The first song (sorted naturally by filename) is automatically loaded as the
 * default background music.
 */

const musicModules = import.meta.glob(
  '../music/*.{mp3,wav,ogg,m4a,aac,flac,MP3,WAV,OGG,M4A,AAC,FLAC}',
  { eager: true, import: 'default' }
);

export function loadStaticSong() {
  const entries = Object.entries(musicModules).map(([path, src]) => {
    const filename = path.split('/').pop() || '01.wav';
    const baseName = filename.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
    return {
      filename,
      title: baseName === '01' ? 'Soft Rose Melody' : baseName || 'Background Melody',
      src,
      isCustom: false,
    };
  });

  entries.sort((a, b) =>
    a.filename.localeCompare(b.filename, undefined, {
      numeric: true,
      sensitivity: 'base',
    })
  );

  return entries[0] || null;
}
