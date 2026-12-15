export const MAX_ALBUM_PHOTOS = 6;

export function selectAlbumFiles(fileList) {
  const valid = Array.from(fileList || []).filter((file) => ['image/jpeg', 'image/png', 'image/webp'].includes(file.type) && file.size <= 5 * 1024 * 1024);
  return {
    files: valid.slice(0, MAX_ALBUM_PHOTOS),
    notice: valid.length > MAX_ALBUM_PHOTOS ? 'Máximo 6 fotos en el álbum; se usarán las 6 primeras.' : '',
  };
}
