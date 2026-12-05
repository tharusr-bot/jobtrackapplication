export const PROFILE_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_PROFILE_PHOTO_BYTES = 5 * 1024 * 1024;

export function validateProfilePhoto(file: File) {
  if (!PROFILE_PHOTO_TYPES.includes(file.type as (typeof PROFILE_PHOTO_TYPES)[number])) {
    throw new Error('Choose a JPG, JPEG, PNG, or WebP image.');
  }
  if (file.size > MAX_PROFILE_PHOTO_BYTES) throw new Error('Choose an image smaller than 5 MB.');
}

export async function prepareProfilePhoto(file: File): Promise<Blob> {
  validateProfilePhoto(file);
  const bitmap = await createImageBitmap(file);
  try {
    const maxSide = 512;
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Your browser could not process this image.');
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', 0.84));
    if (!blob) throw new Error('Your browser could not compress this image.');
    return blob;
  } finally {
    bitmap.close();
  }
}
