import { getCurrentUserIdToken } from './firebase';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const COMPRESS_THRESHOLD_BYTES = 400 * 1024;
const MAX_DIMENSION_PX = 1600;
const COMPRESS_QUALITY = 0.82;
const UPLOAD_TIMEOUT_MS = 45_000;

export type UploadFolder = 'gallery' | 'kits' | 'review-thumbnails';

export interface UploadedImageResult {
  url: string;
  publicId: string;
  /** Stored in Firestore storagePath/thumbnailStoragePath with prefix for reference */
  storagePath: string;
}

export interface UploadOptions {
  /** Optional status callback while preparing/uploading the image */
  onStatus?: (message: string) => void;
}

function getCloudinaryConfig(): { cloudName: string; uploadPreset: string } {
  const cloudName = (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '').trim();
  const uploadPreset = (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || '').trim();
  return { cloudName, uploadPreset };
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read the selected image file.'));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality?: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

/**
 * Compresses large JPEG, PNG, or WebP images client-side before uploading to Cloudinary.
 * Falls back safely to the original file if canvas compression is larger or unsupported.
 */
async function compressImageIfNeeded(file: File): Promise<File> {
  if (typeof document === 'undefined' || file.size <= COMPRESS_THRESHOLD_BYTES) {
    return file;
  }

  try {
    const img = await loadImageElement(file);
    const { naturalWidth, naturalHeight } = img;
    if (!naturalWidth || !naturalHeight) return file;

    const needsResize =
      naturalWidth > MAX_DIMENSION_PX || naturalHeight > MAX_DIMENSION_PX;
    const scale = needsResize
      ? Math.min(MAX_DIMENSION_PX / naturalWidth, MAX_DIMENSION_PX / naturalHeight)
      : 1;
    const targetWidth = Math.max(1, Math.round(naturalWidth * scale));
    const targetHeight = Math.max(1, Math.round(naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const targetType =
      file.type === 'image/png' && file.size > 600 * 1024 ? 'image/webp' : file.type;
    const quality = targetType === 'image/png' ? undefined : COMPRESS_QUALITY;

    const blob = await canvasToBlob(canvas, targetType, quality);
    if (!blob || blob.size <= 0 || blob.size >= file.size) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';
    const ext =
      targetType === 'image/webp'
        ? 'webp'
        : targetType === 'image/png'
        ? 'png'
        : 'jpg';
    return new File([blob], `${baseName}.${ext}`, { type: targetType });
  } catch {
    return file;
  }
}

function formatCloudinaryUploadError(status: number, rawMessage: string): string {
  const msg = rawMessage.trim();
  if (/upload preset.*must be whitelisted|unsigned/i.test(msg)) {
    return 'Cloudinary upload preset must be set to "Unsigned" in Cloudinary Settings → Upload → Upload presets.';
  }
  if (/upload preset not found|invalid upload preset/i.test(msg)) {
    return 'Cloudinary upload preset was not found. Double-check VITE_CLOUDINARY_UPLOAD_PRESET (exact spelling, no extra spaces).';
  }
  if (/cloud_name|invalid cloud|unknown cloud/i.test(msg)) {
    return 'Cloudinary cloud name is invalid. Double-check VITE_CLOUDINARY_CLOUD_NAME (exact spelling, no extra spaces).';
  }
  if (status === 413 || /file size too large|too large/i.test(msg)) {
    return 'File too large. Image must be smaller than 5 MB.';
  }
  if (/invalid image|unsupported|format/i.test(msg)) {
    return 'Unsupported or invalid image file. Please upload a JPEG, PNG, or WebP image.';
  }
  if (status === 401 || status === 403) {
    return 'Cloudinary rejected the upload. Make sure your upload preset signing mode is set to "Unsigned".';
  }
  if (status === 420 || status === 429) {
    return 'Cloudinary rate limit reached. Please wait a minute and try again.';
  }
  return msg
    ? `Cloudinary upload failed: ${msg}`
    : `Cloudinary upload failed (HTTP ${status}). Please try again.`;
}

/**
 * Uploads an image directly from the browser to Cloudinary using an unsigned upload preset.
 * Requires VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET.
 * Never uses or stores a Cloudinary API key or secret.
 */
export async function uploadImageToCloudinary(
  file: File,
  folder: UploadFolder,
  options: UploadOptions = {}
): Promise<UploadedImageResult> {
  const { onStatus } = options;

  if (!ALLOWED_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_TYPES)[number])) {
    throw new Error('Unsupported file type. Please upload a JPEG, PNG, or WebP image.');
  }
  if (file.size <= 0) {
    throw new Error('The selected image file is empty.');
  }
  if (file.size >= MAX_IMAGE_BYTES) {
    throw new Error('File too large. Image must be smaller than 5 MB.');
  }

  const { cloudName, uploadPreset } = getCloudinaryConfig();
  if (!cloudName || !uploadPreset) {
    const missing: string[] = [];
    if (!cloudName) missing.push('VITE_CLOUDINARY_CLOUD_NAME');
    if (!uploadPreset) missing.push('VITE_CLOUDINARY_UPLOAD_PRESET');
    throw new Error(
      `Cloudinary upload is not configured yet. Add ${missing.join(' and ')} in your environment settings and restart/redeploy.`
    );
  }

  // Confirm the user is still signed in before uploading
  const idToken = await getCurrentUserIdToken();
  if (!idToken) {
    throw new Error('Please sign in with the admin account before uploading images.');
  }

  const fileToUpload = await compressImageIfNeeded(file);
  if (fileToUpload.size >= MAX_IMAGE_BYTES) {
    throw new Error('File too large. Image must be smaller than 5 MB.');
  }

  onStatus?.('Uploading image...');

  const formData = new FormData();
  formData.append('file', fileToUpload);
  formData.append('upload_preset', uploadPreset);
  formData.append('folder', `topper-shiksha/${folder}`);

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Image upload timed out. Please check your internet connection and try again.');
    }
    throw new Error(
      'Could not reach Cloudinary. Please check your internet connection and VITE_CLOUDINARY_CLOUD_NAME.'
    );
  } finally {
    clearTimeout(timer);
  }

  let data: {
    secure_url?: unknown;
    public_id?: unknown;
    error?: { message?: unknown };
  } = {};
  try {
    data = (await response.json()) as typeof data;
  } catch {
    data = {};
  }

  if (!response.ok) {
    const rawMessage =
      typeof data?.error?.message === 'string' ? data.error.message : '';
    throw new Error(formatCloudinaryUploadError(response.status, rawMessage));
  }

  const url = typeof data.secure_url === 'string' ? data.secure_url.trim() : '';
  const publicId = typeof data.public_id === 'string' ? data.public_id.trim() : '';
  const storagePath = publicId ? `cloudinary:${publicId}`.slice(0, 300) : '';

  if (!url.startsWith('https://') || url.length > 1000) {
    throw new Error('Cloudinary did not return a valid HTTPS image URL.');
  }

  return { url, publicId, storagePath };
}

export const REVIEW_VIDEO_MAX_BYTES = 50 * 1024 * 1024;
const ALLOWED_VIDEO_MIME_TYPES = new Set(['video/mp4', 'video/webm']);
const ALLOWED_VIDEO_EXT_REGEX = /\.(mp4|webm)$/i;

export function isManagedReviewVideoUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname.toLowerCase() === 'res.cloudinary.com' &&
      parsed.pathname.includes('/video/upload/') &&
      parsed.pathname.includes('/topper-shiksha/review-videos/')
    );
  } catch {
    return false;
  }
}

export function validateReviewVideoFile(file: File): string | null {
  const mime = (file.type || '').toLowerCase();
  const hasAllowedExt = ALLOWED_VIDEO_EXT_REGEX.test(file.name || '');
  if (!ALLOWED_VIDEO_MIME_TYPES.has(mime) || !hasAllowedExt) {
    return 'Unsupported file type. Please choose an MP4 or WebM video file.';
  }
  if (file.size <= 0) {
    return 'The selected video file is empty.';
  }
  if (file.size > REVIEW_VIDEO_MAX_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    return `File is too large (${mb} MB). Maximum allowed size is 50 MB.`;
  }
  return null;
}

export async function uploadReviewVideoFileAdmin(
  file: File,
  onProgress?: (percent: number) => void
): Promise<{ url: string }> {
  const validationError = validateReviewVideoFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const idToken = await getCurrentUserIdToken();
  if (!idToken) {
    throw new Error('Please sign in with the admin account before uploading videos.');
  }

  const formData = new FormData();
  formData.append('video', file);

  return new Promise<{ url: string }>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/admin/review-videos/upload', true);
    xhr.setRequestHeader('Authorization', `Bearer ${idToken}`);
    xhr.timeout = 5 * 60 * 1000;

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        const percent = Math.min(99, Math.round((event.loaded / event.total) * 100));
        onProgress?.(percent);
      }
    };

    xhr.onload = () => {
      let data: { url?: unknown; error?: unknown } = {};
      try {
        data = JSON.parse(xhr.responseText || '{}') as typeof data;
      } catch {
        data = {};
      }

      if (xhr.status < 200 || xhr.status >= 300) {
        const message =
          typeof data.error === 'string' && data.error.trim()
            ? data.error.trim()
            : `Video upload failed (HTTP ${xhr.status}).`;
        reject(new Error(message));
        return;
      }

      const url = typeof data.url === 'string' ? data.url.trim() : '';
      if (!url.startsWith('https://')) {
        reject(new Error('Upload finished, but no valid HTTPS video URL was returned.'));
        return;
      }

      onProgress?.(100);
      resolve({ url });
    };

    xhr.onerror = () => {
      reject(new Error('Network error while uploading the video. Please try again.'));
    };

    xhr.ontimeout = () => {
      reject(new Error('Video upload timed out. Please try a smaller file or better connection.'));
    };

    xhr.send(formData);
  });
}

export async function deleteReviewVideoFileAdmin(videoUrl: string): Promise<void> {
  if (!isManagedReviewVideoUrl(videoUrl)) return;

  const idToken = await getCurrentUserIdToken();
  if (!idToken) {
    throw new Error('Admin sign-in is required to delete the uploaded video file.');
  }

  const res = await fetch('/api/admin/review-videos/file', {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ videoUrl }),
  });

  if (!res.ok) {
    let data: { error?: unknown } = {};
    try {
      data = (await res.json()) as typeof data;
    } catch {
      data = {};
    }
    const msg =
      typeof data.error === 'string' && data.error.trim()
        ? data.error.trim()
        : `Failed to delete video file from storage (HTTP ${res.status}).`;
    throw new Error(msg);
  }
}

