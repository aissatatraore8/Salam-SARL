import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';

const STORAGE_ROOT = path.join(process.cwd(), 'storage', 'uploads');
const MAX_FILE_SIZE_BYTES = 8 * 1024 * 1024; // 8 MB

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const EXT_BY_MIME: Record<string, string> = {
  'application/pdf': '.pdf',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

export async function savePrivateFile(
  dossierReference: string,
  file: File
): Promise<{
  fileName: string;
  storedPath: string;
  mimeType: string;
  fileSize: number;
}> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error('Format de fichier non autorisé (PDF, JPG, PNG ou WebP uniquement).');
  }

  if (file.size <= 0 || file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('La taille du fichier doit être inférieure à 8 Mo.');
  }

  const safeFolder = dossierReference.replace(/[^A-Za-z0-9_-]/g, '_');
  const targetDir = path.join(STORAGE_ROOT, safeFolder);
  await fs.mkdir(targetDir, { recursive: true });

  const ext = EXT_BY_MIME[file.type] || path.extname(file.name) || '.bin';
  const uniqueName = `${crypto.randomUUID()}${ext}`;
  const relativePath = path.join(safeFolder, uniqueName);
  const fullPath = path.join(STORAGE_ROOT, relativePath);

  const arrayBuffer = await file.arrayBuffer();
  await fs.writeFile(fullPath, Buffer.from(arrayBuffer));

  return {
    fileName: file.name.slice(0, 200),
    storedPath: relativePath,
    mimeType: file.type,
    fileSize: file.size,
  };
}

export async function readPrivateFile(storedPath: string): Promise<Buffer> {
  const resolved = path.resolve(STORAGE_ROOT, storedPath);
  if (!resolved.startsWith(path.resolve(STORAGE_ROOT))) {
    throw new Error('Chemin de fichier invalide.');
  }
  return fs.readFile(resolved);
}

export async function deletePrivateFile(storedPath: string): Promise<void> {
  try {
    const resolved = path.resolve(STORAGE_ROOT, storedPath);
    if (resolved.startsWith(path.resolve(STORAGE_ROOT))) {
      await fs.unlink(resolved);
    }
  } catch {
    // Ignore missing files on disk
  }
}
