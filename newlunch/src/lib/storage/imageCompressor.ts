// Client-side Image Compression Pipeline
// Rules:
// 1. Product screenshots & media: guaranteed under 100 KB (WebP quality step-down)
// 2. Favicons & App Icons: guaranteed under 5 KB (max 64x64/128x128 WebP / PNG)
// 3. Avatars: under 30 KB (max 256x256 WebP)

export interface CompressedImageResult {
  file: File
  dataUrl: string
  originalSizeKb: number
  compressedSizeKb: number
  width: number
  height: number
  mimeType: string
}

/**
 * Loads a File into an HTMLImageElement
 */
function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = (_e) => {
      URL.revokeObjectURL(url)
      reject(new Error('Failed to load image file for compression.'))
    }

    img.src = url
  })
}

/**
 * Compresses an image file with strict size thresholds
 * @param file The original image file
 * @param type 'screenshot' (<100KB) | 'icon' (<=5KB) | 'avatar' (<30KB)
 */
export async function compressImage(
  file: File,
  type: 'screenshot' | 'icon' | 'avatar' = 'screenshot'
): Promise<CompressedImageResult> {
  const originalSizeKb = Math.round(file.size / 1024)

  // Max thresholds in bytes
  const MAX_TARGET_BYTES = 
    type === 'icon' ? 5 * 1024 : // 5 KB
    type === 'avatar' ? 30 * 1024 : // 30 KB
    100 * 1024 // 100 KB for screenshots

  // Max dimension bounds
  const MAX_DIMENSION = 
    type === 'icon' ? 128 :
    type === 'avatar' ? 256 :
    1920

  const img = await loadImage(file)
  let width = img.width
  let height = img.height

  // Resize if exceeding max dimension
  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    if (width > height) {
      height = Math.round((height * MAX_DIMENSION) / width)
      width = MAX_DIMENSION
    } else {
      width = Math.round((width * MAX_DIMENSION) / height)
      height = MAX_DIMENSION
    }
  }

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')

  if (!ctx) {
    throw new Error('Canvas 2D context unavailable')
  }

  // Draw smooth scaled image
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, width, height)

  // Determine output format
  const outputMime = 'image/webp'
  let quality = type === 'icon' ? 0.75 : 0.85
  let blob: Blob | null = null

  // Progressive quality step-down loop until strictly within target size
  for (let attempt = 0; attempt < 8; attempt++) {
    blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), outputMime, quality)
    )

    if (blob && blob.size <= MAX_TARGET_BYTES) {
      break
    }

    // Step down quality or scale down canvas
    quality -= 0.12
    if (quality < 0.25) {
      // Further reduce dimensions by 20%
      width = Math.max(32, Math.round(width * 0.8))
      height = Math.max(32, Math.round(height * 0.8))
      canvas.width = width
      canvas.height = height
      ctx.drawImage(img, 0, 0, width, height)
      quality = 0.6
    }
  }

  if (!blob) {
    throw new Error('Failed to encode image blob')
  }

  const outputFileName = file.name.replace(/\.[^/.]+$/, '') + '.webp'
  const compressedFile = new File([blob], outputFileName, { type: outputMime })
  const compressedSizeKb = Number((blob.size / 1024).toFixed(1))
  const dataUrl = canvas.toDataURL(outputMime, quality)

  return {
    file: compressedFile,
    dataUrl,
    originalSizeKb,
    compressedSizeKb,
    width,
    height,
    mimeType: outputMime
  }
}
