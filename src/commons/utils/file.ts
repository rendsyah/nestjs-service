import fs from 'fs';
import path from 'path';

/**
 * Get file path for a given filename
 */
export const getFilePath = (filename: string) => {
  const relativePath = filename.replace('/assets', '');
  const publicPath = path.join(process.cwd(), '..', 'public');
  const originPath = path.join(publicPath, 'tmp', path.basename(relativePath));
  const destPath = path.join(publicPath, path.dirname(relativePath));
  const filePath = path.join(publicPath, relativePath);

  if (!fs.existsSync(destPath)) {
    fs.mkdirSync(destPath, { recursive: true });
  }

  return {
    originPath,
    filePath,
  };
};

/**
 * Delete file from filesystem
 */
export const deleteFile = async (filePath: string): Promise<void> => {
  try {
    const fullPath = path.isAbsolute(filePath)
      ? filePath
      : path.join(process.cwd(), '..', 'public', filePath.replace('/assets', ''));

    if (fs.existsSync(fullPath)) {
      await fs.promises.unlink(fullPath);
    }
  } catch (error) {
    console.error(`Failed to delete file: ${filePath}`, error);
  }
};

/**
 * Validate file content by checking magic bytes
 */
export const validateFileContent = async (
  filePath: string,
  expectedMimetype: string,
): Promise<boolean> => {
  const magicBytesMap: Record<string, { bytes: number[]; offset?: number }> = {
    'image/jpeg': { bytes: [0xff, 0xd8, 0xff] },
    'image/png': { bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
    'image/webp': { bytes: [0x52, 0x49, 0x46, 0x46] },
    'image/gif': { bytes: [0x47, 0x49, 0x46, 0x38] },
    'application/pdf': { bytes: [0x25, 0x50, 0x44, 0x46] },
    'video/mp4': { bytes: [0x00, 0x00, 0x00], offset: 4 },
    'text/csv': { bytes: [] },
    'application/vnd.ms-excel': { bytes: [0xd0, 0xcf, 0x11, 0xe0] },
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': {
      bytes: [0x50, 0x4b, 0x03, 0x04],
    },
  };

  const magicConfig = magicBytesMap[expectedMimetype];

  if (!magicConfig || magicConfig.bytes.length === 0) {
    return true;
  }

  try {
    const offset = magicConfig.offset ?? 0;
    const filehandle = await fs.promises.open(filePath, 'r');
    try {
      const buffer = Buffer.alloc(magicConfig.bytes.length);
      await filehandle.read(buffer, 0, magicConfig.bytes.length, offset);
      const expectedBuffer = Buffer.from(magicConfig.bytes);
      return buffer.equals(expectedBuffer);
    } finally {
      await filehandle.close();
    }
  } catch (error) {
    console.error('Failed to validate file content:', error);
    return false;
  }
};
