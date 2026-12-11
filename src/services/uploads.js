const fs = require('node:fs');
const path = require('node:path');
const multer = require('multer');

const MAX_BYTES = 2 * 1024 * 1024;
const uploadDir = path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads'));

function ensureUploadDir() {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1 },
  fileFilter(req, file, callback) {
    if (!/^image\/(png|jpeg|webp)$/.test(file.mimetype)) return callback(new Error('Formato no admitido: usa PNG, JPG o WebP'));
    return callback(null, true);
  },
});

function imageExtension(buffer) {
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg';
  if (buffer.length >= 12 && buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP') return 'webp';
  return null;
}

function saveImage(buffer, id, kind) {
  const ext = imageExtension(buffer);
  if (!ext) throw new Error('El archivo no es una imagen PNG, JPG o WebP válida');
  ensureUploadDir();
  const name = `${id}-${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  fs.writeFileSync(path.join(uploadDir, name), buffer, { mode: 0o644 });
  return name;
}

function deleteLocalUpload(url, baseUrl) {
  if (!url || !baseUrl || !url.startsWith(`${baseUrl}/uploads/`)) return;
  const name = path.basename(new URL(url).pathname);
  if (!/^[A-Za-z0-9_.-]+$/.test(name)) return;
  try { fs.unlinkSync(path.join(uploadDir, name)); } catch { /* ya no existe */ }
}

module.exports = { upload, saveImage, deleteLocalUpload, uploadDir, MAX_BYTES };
