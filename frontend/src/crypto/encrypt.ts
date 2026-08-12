// ══════════════════════════════════════
// CLIENT-SIDE ENCRYPTION
// Uses WebCrypto API — runs in browser only
// Server NEVER sees the encryption key
// ══════════════════════════════════════

// Convert string to ArrayBuffer
const str2ab = (str: string): ArrayBuffer => {
  const encoder = new TextEncoder();
  return encoder.encode(str);
};

// Convert ArrayBuffer to base64 string
const ab2base64 = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary);
};

// Convert base64 string to ArrayBuffer
const base642ab = (base64: string): ArrayBuffer => {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
};

// ══════════════════════════════════════
// DERIVE KEY FROM MASTER PASSWORD
// Uses PBKDF2 — slow by design (harder to brute force)
// ══════════════════════════════════════
export const deriveKey = async (
  masterPassword: string,
  salt: string
): Promise<CryptoKey> => {
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    str2ab(masterPassword),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: str2ab(salt),
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
};

// ══════════════════════════════════════
// ENCRYPT DATA
// Returns base64 encoded ciphertext
// ══════════════════════════════════════
export const encryptData = async (
  data: string,
  masterPassword: string,
  userEmail: string
): Promise<string> => {
  try {
    // Derive key from master password
    const key = await deriveKey(masterPassword, userEmail);

    // Generate random IV (initialization vector)
    const iv = window.crypto.getRandomValues(new Uint8Array(12));

    // Encrypt
    const encrypted = await window.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      str2ab(data)
    );

    // Combine IV + ciphertext and encode as base64
    const combined = new Uint8Array(iv.byteLength + encrypted.byteLength);
    combined.set(iv, 0);
    combined.set(new Uint8Array(encrypted), iv.byteLength);

    return ab2base64(combined.buffer);
  } catch (error) {
    throw new Error('Encryption failed');
  }
};

// ══════════════════════════════════════
// DECRYPT DATA
// Takes base64 ciphertext, returns original string
// ══════════════════════════════════════
export const decryptData = async (
  encryptedBase64: string,
  masterPassword: string,
  userEmail: string
): Promise<string> => {
  try {
    // Derive same key from master password
    const key = await deriveKey(masterPassword, userEmail);

    // Decode base64
    const combined = new Uint8Array(base642ab(encryptedBase64));

    // Extract IV (first 12 bytes) and ciphertext (rest)
    const iv = combined.slice(0, 12);
    const ciphertext = combined.slice(12);

    // Decrypt
    const decrypted = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      ciphertext
    );

    return new TextDecoder().decode(decrypted);
  } catch (error) {
    throw new Error('Decryption failed — wrong master password?');
  }
};

// ══════════════════════════════════════
// ENCRYPT FILE
// Takes File object, returns base64 encrypted blob
// ══════════════════════════════════════
export const encryptFile = async (
  file: File,
  masterPassword: string,
  userEmail: string
): Promise<{ encryptedBlob: string; metadata: object }> => {
  const arrayBuffer = await file.arrayBuffer();
  const base64 = ab2base64(arrayBuffer);

  const fileData = JSON.stringify({
    name: file.name,
    type: file.type,
    size: file.size,
    data: base64,
  });

  const encryptedBlob = await encryptData(fileData, masterPassword, userEmail);

  return {
    encryptedBlob,
    metadata: {
      file_name: file.name,
      file_type: file.type,
      file_size: file.size,
    },
  };
};

// ══════════════════════════════════════
// ENCRYPT OBJECT (passwords, keys, etc)
// ══════════════════════════════════════
export const encryptObject = async (
  obj: object,
  masterPassword: string,
  userEmail: string
): Promise<string> => {
  return encryptData(JSON.stringify(obj), masterPassword, userEmail);
};

// ══════════════════════════════════════
// DECRYPT OBJECT
// ══════════════════════════════════════
export const decryptObject = async (
  encryptedBase64: string,
  masterPassword: string,
  userEmail: string
): Promise<object> => {
  const decrypted = await decryptData(encryptedBase64, masterPassword, userEmail);
  return JSON.parse(decrypted);
};