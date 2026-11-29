export function clampPanel(width: number, height: number, viewportWidth: number, viewportHeight: number) {
  const maxWidth = Math.max(1, viewportWidth - 24), maxHeight = Math.max(1, viewportHeight - 24);
  return { width: Math.max(Math.min(360, maxWidth), Math.min(width, maxWidth)), height: Math.max(Math.min(260, maxHeight), Math.min(height, maxHeight)) };
}