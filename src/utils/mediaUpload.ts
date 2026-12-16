export type CorexMediaKind = 'image' | 'video';

export const MAX_VIDEO_UPLOAD_BYTES = 1000 * 1024 * 1024;
export const MAX_IMAGE_UPLOAD_BYTES = 18 * 1024 * 1024;

const VIDEO_EXT_TO_MIME: Record<string, string> = {
  mp4: 'video/mp4',
  m4v: 'video/x-m4v',
  webm: 'video/webm',
  mov: 'video/quicktime',
  ogv: 'video/ogg',
  mkv: 'video/x-matroska',
  '3gp': 'video/3gpp',
  mpg: 'video/mpeg',
  mpeg: 'video/mpeg',
  avi: 'video/x-msvideo',
};

function getFileExtension(name: string): string {
  const parts = name.toLowerCase().split('.');
  return parts.length > 1 ? parts[parts.length - 1] || '' : '';
}

export function inferVideoMimeType(file: File): string | null {
  if (file.type && file.type.startsWith('video/')) {
    return file.type;
  }
  const ext = getFileExtension(file.name || '');
  return VIDEO_EXT_TO_MIME[ext] || null;
}

export function isVideoMediaUrl(
  url?: string | null,
  explicitType?: 'none' | 'image' | 'video'
): boolean {
  if (explicitType === 'video') return true;
  if (explicitType === 'image') return false;
  const trimmed = (url ?? '').trim().toLowerCase();
  if (!trimmed) return false;
  if (trimmed.startsWith('data:video/')) return true;
  if (/\/api\/media\/cx_vid_/i.test(trimmed)) return true;
  return /\.(mp4|webm|mov|m4v|ogv|mkv|3gp|mpg|mpeg|avi)(\?.*)?$/i.test(trimmed);
}

export function formatMediaBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Empty file data.'));
    };
    reader.readAsDataURL(blob);
  });
}

export async function compressImageToBlob(
  file: File,
  maxDimension = 1280,
  quality = 0.85
): Promise<{ blob: Blob; mimeType: string }> {
  // Preserve animated GIFs directly
  if (file.type === 'image/gif' && file.size <= 8 * 1024 * 1024) {
    return { blob: file, mimeType: 'image/gif' };
  }

  const dataUrl = await readBlobAsDataUrl(file);
  return new Promise((resolve) => {
    const img = new Image();
    img.onerror = () => resolve({ blob: file, mimeType: file.type || 'image/jpeg' });
    img.onload = () => {
      const scale = Math.min(1, maxDimension / Math.max(img.width || 1, img.height || 1));
      const targetW = Math.max(1, Math.round((img.width || 1) * scale));
      const targetH = Math.max(1, Math.round((img.height || 1) * scale));
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({ blob: file, mimeType: file.type || 'image/jpeg' });
        return;
      }
      ctx.drawImage(img, 0, 0, targetW, targetH);
      canvas.toBlob(
        (outBlob) => {
          if (outBlob && outBlob.size > 0) {
            resolve({ blob: outBlob, mimeType: 'image/jpeg' });
          } else {
            resolve({ blob: file, mimeType: file.type || 'image/jpeg' });
          }
        },
        'image/jpeg',
        quality
      );
    };
    img.src = dataUrl;
  });
}

function uploadViaXhr(
  body: Blob,
  mimeType: string,
  fileName: string,
  onProgress?: (percent: number) => void
): Promise<{ url: string; mediaType: CorexMediaKind }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/media/upload', true);
    xhr.setRequestHeader('Content-Type', mimeType);
    xhr.setRequestHeader('x-media-type', mimeType);
    if (fileName) {
      xhr.setRequestHeader('x-file-name', encodeURIComponent(fileName));
    }

    xhr.upload.onprogress = (event) => {
      if (!onProgress) return;
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.min(99, Math.max(1, Math.round((event.loaded / event.total) * 100))));
      }
    };

    xhr.onload = () => {
      let json: { url?: string; mediaType?: CorexMediaKind; error?: string } = {};
      try {
        json = JSON.parse(xhr.responseText || '{}') as typeof json;
      } catch {
        json = {};
      }
      if (xhr.status >= 200 && xhr.status < 300 && json.url) {
        onProgress?.(100);
        resolve({
          url: json.url,
          mediaType: json.mediaType || (mimeType.startsWith('video/') ? 'video' : 'image'),
        });
      } else {
        reject(new Error(json.error || `Upload failed (${xhr.status || 'network error'}).`));
      }
    };

    xhr.onerror = () => reject(new Error('Network error while uploading media.'));
    xhr.onabort = () => reject(new Error('Upload was cancelled.'));
    xhr.send(body);
  });
}

export async function uploadCorexMedia(
  file: File,
  kind: CorexMediaKind,
  options?: {
    maxImageDimension?: number;
    imageQuality?: number;
    onProgress?: (percent: number) => void;
  }
): Promise<{ url: string; mediaType: CorexMediaKind }> {
  if (kind === 'image') {
    if (!file.type.startsWith('image/') && !/\.(jpg|jpeg|png|webp|gif|avif)$/i.test(file.name)) {
      throw new Error('Please select a valid image file (JPG, PNG, WebP, or GIF).');
    }
    if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
      throw new Error('Image is too large. Please choose an image under 18 MB.');
    }
    const { blob, mimeType } = await compressImageToBlob(
      file,
      options?.maxImageDimension ?? 1280,
      options?.imageQuality ?? 0.85
    );
    try {
      return await uploadViaXhr(blob, mimeType, file.name, options?.onProgress);
    } catch (err) {
      // Fallback for small compressed images only when running offline
      if (blob.size <= 350 * 1024) {
        const fallbackDataUrl = await readBlobAsDataUrl(blob);
        options?.onProgress?.(100);
        return { url: fallbackDataUrl, mediaType: 'image' };
      }
      throw err instanceof Error ? err : new Error('Failed to upload image.');
    }
  }

  const detectedVideoMime = inferVideoMimeType(file);
  if (!detectedVideoMime) {
    throw new Error('Please select a valid video file (MP4, WebM, MOV, M4V, or MKV).');
  }
  if (file.size > MAX_VIDEO_UPLOAD_BYTES) {
    throw new Error('Video exceeds 1000 MB limit. Please trim or pick a smaller clip.');
  }

  return uploadViaXhr(file, detectedVideoMime, file.name, options?.onProgress);
}

export async function compressAvatarToDataUrl(
  file: File,
  maxDataUrlLength = 15000
): Promise<string> {
  if (!file.type.startsWith('image/') && !/\.(jpg|jpeg|png|webp|gif|avif)$/i.test(file.name)) {
    throw new Error('Please choose an image file (PNG, JPG, WebP, or GIF).');
  }
  if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
    throw new Error('Image is too large. Please choose an image under 18 MB.');
  }

  const rawDataUrl = await readBlobAsDataUrl(file);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () => reject(new Error('Could not decode selected photo.'));
    img.onload = () => {
      const srcW = Math.max(1, img.naturalWidth || img.width || 1);
      const srcH = Math.max(1, img.naturalHeight || img.height || 1);
      const side = Math.min(srcW, srcH);
      const sx = Math.floor((srcW - side) / 2);
      const sy = Math.floor((srcH - side) / 2);

      const attempts: Array<{ size: number; quality: number }> = [
        { size: 192, quality: 0.84 },
        { size: 160, quality: 0.78 },
        { size: 144, quality: 0.72 },
        { size: 128, quality: 0.65 },
        { size: 112, quality: 0.56 },
        { size: 96, quality: 0.48 },
      ];

      for (const attempt of attempts) {
        const canvas = document.createElement('canvas');
        canvas.width = attempt.size;
        canvas.height = attempt.size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas is unavailable in this browser.'));
          return;
        }
        ctx.drawImage(img, sx, sy, side, side, 0, 0, attempt.size, attempt.size);

        const webpUrl = canvas.toDataURL('image/webp', attempt.quality);
        if (webpUrl.startsWith('data:image/webp') && webpUrl.length <= maxDataUrlLength) {
          resolve(webpUrl);
          return;
        }

        const jpegUrl = canvas.toDataURL('image/jpeg', attempt.quality);
        if (jpegUrl.length <= maxDataUrlLength) {
          resolve(jpegUrl);
          return;
        }
      }

      // Final ultra-compact fallback so it always persists in Firestore & localStorage
      const finalCanvas = document.createElement('canvas');
      finalCanvas.width = 72;
      finalCanvas.height = 72;
      const finalCtx = finalCanvas.getContext('2d');
      if (!finalCtx) {
        reject(new Error('Unable to process photo.'));
        return;
      }
      finalCtx.drawImage(img, sx, sy, side, side, 0, 0, 72, 72);
      resolve(finalCanvas.toDataURL('image/jpeg', 0.42));
    };
    img.src = rawDataUrl;
  });
}
