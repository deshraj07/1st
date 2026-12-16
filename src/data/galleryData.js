/**
 * Automatic Serial Photo Loader
 * -----------------------------
 * Drop any photos into `src/photos/` named serially:
 *   01.jpg, 02.jpg, 03.png, 04.webp ...
 *
 * They are automatically discovered, sorted in serial order (01 -> 02 -> 03 ...),
 * and displayed in both the Pull-Thread Hero Slider and the Gallery Grid.
 *
 * You can optionally customize titles/categories below by matching the serial key.
 * Any new photo without a custom entry still works automatically!
 */

const photoModules = import.meta.glob(
  '../photos/*.{jpg,jpeg,png,webp,avif,gif,JPG,JPEG,PNG,WEBP,AVIF,GIF}',
  { eager: true, import: 'default' }
);

export const PHOTO_METADATA = {
  '01': {
    title: 'Sakura Daylight',
    subtitle: 'Floating petals in warm afternoon glow',
    category: 'Blossom',
    date: 'Spring Edit',
  },
  '02': {
    title: 'Strawberry Matcha Hour',
    subtitle: 'Sweet afternoon pause & silk ribbons',
    category: 'Sweet Moments',
    date: 'Cafe Notes',
  },
  '03': {
    title: 'Meadow Reverie',
    subtitle: 'Walking softly into golden hour',
    category: 'Golden Hour',
    date: 'Sunlit Film',
  },
  '04': {
    title: 'Peonies in Linen',
    subtitle: 'Morning light through sheer curtains',
    category: 'Blossom',
    date: 'Quiet Morning',
  },
  '05': {
    title: 'Cotton Candy Tide',
    subtitle: 'Pastel dusk melting into gentle waves',
    category: 'Dreamy Skies',
    date: 'Coastal Dusk',
  },
  '06': {
    title: 'Pearl & Rose Quartz',
    subtitle: 'Soft velvet reflections on the vanity',
    category: 'Sweet Moments',
    date: 'Details',
  },
  '07': {
    title: 'Balcony Morning',
    subtitle: 'Warm tea, roses & gentle breeze',
    category: 'Golden Hour',
    date: 'Parisian Mood',
  },
  '08': {
    title: 'Twilight Sparkle',
    subtitle: 'Warm glow beneath a blush twilight sky',
    category: 'Dreamy Skies',
    date: 'Evening Glow',
  },
};

function extractSerialKey(filePath) {
  const filename = filePath.split('/').pop() || '';
  const baseName = filename.replace(/\.[^.]+$/, '');
  const numericMatch = baseName.match(/\d+/);
  if (numericMatch) {
    return numericMatch[0].padStart(2, '0');
  }
  return baseName;
}

export function loadSerialPhotos() {
  const entries = Object.entries(photoModules).map(([path, src]) => {
    const filename = path.split('/').pop() || '';
    const serial = extractSerialKey(path);
    const meta = PHOTO_METADATA[serial] || {};

    return {
      id: serial,
      serial,
      filename,
      src,
      title: meta.title || `Memory ${serial}`,
      subtitle: meta.subtitle || 'Captured soft moment',
      category: meta.category || 'Sweet Moments',
      date: meta.date || `Frame #${serial}`,
    };
  });

  // Sort naturally by filename/serial (01, 02, 03, ..., 10, 11)
  entries.sort((a, b) =>
    a.filename.localeCompare(b.filename, undefined, {
      numeric: true,
      sensitivity: 'base',
    })
  );

  return entries;
}
