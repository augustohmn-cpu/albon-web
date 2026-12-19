/** Longest side sent to the server: enough to read the sheet, small enough to upload fast. */
const MAX_SIDE = 2000
const JPEG_QUALITY = 0.85

/**
 * Shrinks a camera photo and converts it to JPEG before upload. Phones take 4000px+
 * photos of several MB; the model reads the sheet just as well at 2000px. The browser's
 * decoder also handles formats the server does not accept (e.g. HEIC on iPhones).
 */
export async function preparePhoto(file: File): Promise<Blob> {
  let bitmap: ImageBitmap
  try {
    // from-image: respects the EXIF rotation of phone photos
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new Error('Não consegui abrir esta imagem. Use uma foto JPG ou PNG.')
  }

  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const width = Math.round(bitmap.width * scale)
  const height = Math.round(bitmap.height * scale)

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Seu navegador não conseguiu preparar a foto.')
  context.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY),
  )
  if (!blob) throw new Error('Seu navegador não conseguiu preparar a foto.')
  return blob
}
