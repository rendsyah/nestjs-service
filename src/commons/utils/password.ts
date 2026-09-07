import argon2 from '@node-rs/argon2';

/**
 * Hash password with Argon2
 */
export const hashPassword = async (input: string): Promise<string> => {
  return await argon2.hash(input);
};

/**
 * Verify password against hash
 */
export const verifyPassword = async (hash: string, input: string): Promise<boolean> => {
  return await argon2.verify(hash, input);
};
