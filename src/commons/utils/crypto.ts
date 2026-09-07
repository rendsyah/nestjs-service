import { createCipheriv, createDecipheriv, randomBytes, scrypt } from 'crypto';
import { promisify } from 'util';

const asyncScrypt = promisify(scrypt);

const KEY_LENGTH = 32; // 256 bits for AES-256
const IV_LENGTH = 12; // 96 bits recommended for GCM
const AUTH_TAG_LENGTH = 16;
const SALT_LENGTH = 16;

/**
 * Derive a 32-byte key from a secret string using scrypt
 */
const deriveKey = async (secret: string, salt: Buffer): Promise<Buffer> => {
  const derived = await asyncScrypt(secret, salt, KEY_LENGTH);
  return derived as Buffer;
};

/**
 * AES-256-GCM encrypt with key derivation
 */
export const encrypt = async (input: string, secret: string): Promise<string> => {
  const salt = randomBytes(SALT_LENGTH);
  const iv = randomBytes(IV_LENGTH);

  const key = await deriveKey(secret, salt);

  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(input, 'utf-8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return Buffer.concat([salt, iv, authTag, encrypted]).toString('base64url');
};

/**
 * AES-256-GCM decrypt with key derivation
 */
export const decrypt = async (encryptedInput: string, secret: string): Promise<string> => {
  try {
    const data = Buffer.from(encryptedInput, 'base64url');

    const salt = data.subarray(0, SALT_LENGTH);
    const iv = data.subarray(SALT_LENGTH, SALT_LENGTH + IV_LENGTH);
    const authTag = data.subarray(
      SALT_LENGTH + IV_LENGTH,
      SALT_LENGTH + IV_LENGTH + AUTH_TAG_LENGTH,
    );
    const encryptedText = data.subarray(SALT_LENGTH + IV_LENGTH + AUTH_TAG_LENGTH);

    const key = await deriveKey(secret, salt);

    const decipher = createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([decipher.update(encryptedText), decipher.final()]);

    return decrypted.toString('utf-8');
  } catch (error) {
    console.error('Decryption failed:', error);
    throw new Error('Decryption failed - invalid data or key');
  }
};
