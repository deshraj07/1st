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
    title: 'Blush Beside Bell Blooms',
    subtitle: 'Pastel tones next to cascading white garden blossoms',
    category: 'Blossom',
    date: 'Sunlit Garden',
  },
  '02': {
    title: 'Shivalay Mandir Blessing',
    subtitle: 'Marigold garlands, carved wood, and serene devotion',
    category: 'Sweet Moments',
    date: 'Temple Courtyard',
  },
  '03': {
    title: 'Shimla Ridge Stroll',
    subtitle: 'Plaid scarf warmth outside historic Christ Church',
    category: 'Golden Hour',
    date: 'Shimla Ridge',
  },
  '04': {
    title: 'Ancient Stone Sanctuary',
    subtitle: 'Timeless grace framed by carved temple stone',
    category: 'Sweet Moments',
    date: 'Heritage Visit',
  },
  '05': {
    title: 'Beneath Wispy Blue Skies',
    subtitle: 'Checkered layers and high-altitude calm on the deck',
    category: 'Dreamy Skies',
    date: 'Skyline Terrace',
  },
  '06': {
    title: 'Royal Blue in the Courtyard',
    subtitle: 'Silver embroidery shimmering beside garden blooms',
    category: 'Blossom',
    date: 'Garden Portrait',
  },
  '07': {
    title: 'Afternoon at Christ Church',
    subtitle: 'Soft golden light across the yellow spires of Shimla',
    category: 'Dreamy Skies',
    date: 'Christ Church',
  },
  '08': {
    title: 'Snow-Capped Peace',
    subtitle: 'Soft golden light with snowy peaks on the horizon',
    category: 'Golden Hour',
    date: 'Winter Sun',
  },
  '09': {
    title: 'Emerald Hills Backdrop',
    subtitle: 'Royal blue grace overlooking green mountain slopes',
    category: 'Dreamy Skies',
    date: 'Valley Breeze',
  },
  '10': {
    title: 'Sunlit Balcony Glow',
    subtitle: 'Quiet warmth against distant valley peaks',
    category: 'Golden Hour',
    date: 'Terrace Light',
  },
  '11': {
    title: 'Ridge Sunset Silhouette',
    subtitle: 'Warm evening light washing over the mountain range',
    category: 'Golden Hour',
    date: 'Evening Ridge',
  },
  '12': {
    title: 'Trumpet Flower Corner',
    subtitle: 'Soft afternoon glow in a quiet floral corner',
    category: 'Blossom',
    date: 'Floral Afternoon',
  },
  '13': {
    title: 'Sacred Stone Steps',
    subtitle: 'Peaceful temple courtyard framed in festive blooms',
    category: 'Sweet Moments',
    date: 'Sacred Morning',
  },
};

function extractSerialKey(filePath) {
  const filename = filePath.split('/').pop() || '';
  const baseName = filename.replace(/\.[^.]+$/, '');
  if (/^\d+$/.test(baseName)) {
    return baseName.padStart(2, '0');
  }
  return baseName;
}

export function loadSerialPhotos() {
  const sortedModules = Object.entries(photoModules).sort(([pathA], [pathB]) => {
    const nameA = pathA.split('/').pop() || '';
    const nameB = pathB.split('/').pop() || '';
    return nameA.localeCompare(nameB, undefined, {
      numeric: true,
      sensitivity: 'base',
    });
  });

  const seenIds = new Set();

  return sortedModules.map(([path, src], index) => {
    const filename = path.split('/').pop() || '';
    const key = extractSerialKey(path);
    const serial = /^\d+$/.test(key) ? key : String(index + 1).padStart(2, '0');
    const uniqueId = seenIds.has(key) ? `${key}-${index + 1}` : key;
    seenIds.add(uniqueId);

    const meta = PHOTO_METADATA[key] || PHOTO_METADATA[serial] || {};

    return {
      id: uniqueId,
      serial,
      filename,
      src,
      title: meta.title || `Memory ${serial}`,
      subtitle: meta.subtitle || 'Captured soft moment',
      category: meta.category || 'Sweet Moments',
      date: meta.date || `Frame #${serial}`,
    };
  });
}
