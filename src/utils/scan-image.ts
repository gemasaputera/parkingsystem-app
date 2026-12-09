/**
 * Camera-preview crop mapping.
 *
 * The preview is rendered with "cover": the captured photo may have a different
 * aspect ratio than the camera area, so the visible region is a centered crop of
 * the photo. Map the guide rectangle from preview coordinates back to the photo
 * before cropping for OCR.
 */

export type Rect = { x: number; y: number; width: number; height: number };

export type Size = { width: number; height: number };

export function mapGuideRectToPhoto({
  guide,
  preview,
  photo,
}: {
  guide: Rect;
  preview: Size;
  photo: Size;
}): Rect | null {
  if (
    !guide ||
    guide.width < 8 ||
    guide.height < 8 ||
    preview.width <= 0 ||
    preview.height <= 0 ||
    photo.width <= 0 ||
    photo.height <= 0
  ) {
    return null;
  }

  const scale = Math.max(preview.width / photo.width, preview.height / photo.height);
  const displayedWidth = photo.width * scale;
  const displayedHeight = photo.height * scale;
  const offsetX = (displayedWidth - preview.width) / 2;
  const offsetY = (displayedHeight - preview.height) / 2;

  const left = Math.max(0, Math.round((guide.x + offsetX) / scale));
  const top = Math.max(0, Math.round((guide.y + offsetY) / scale));
  const right = Math.min(photo.width, Math.round((guide.x + guide.width + offsetX) / scale));
  const bottom = Math.min(photo.height, Math.round((guide.y + guide.height + offsetY) / scale));

  const width = right - left;
  const height = bottom - top;
  if (width < 8 || height < 8) return null;

  return { x: left, y: top, width, height };
}
