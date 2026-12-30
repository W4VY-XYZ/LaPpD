// Client-side AES-256-GCM encryption/decryption for private receipts.
// Binary format: [4-byte magic "LPD1"][12-byte IV][AES-256-GCM ciphertext]

const MAGIC = new Uint8Array([0x4c, 0x50, 0x44, 0x31]); // "LPD1"
const IV_LENGTH = 12;

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function generateRoomKeyBase64(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return bytesToBase64(bytes);
}

async function importAesKey(keyBase64: string): Promise<CryptoKey> {
  const raw = base64ToBytes(keyBase64);
  const copy = new ArrayBuffer(raw.byteLength);
  new Uint8Array(copy).set(raw);
  return crypto.subtle.importKey("raw", copy, { name: "AES-GCM" }, false, [
    "encrypt",
    "decrypt",
  ]);
}

function hasMagicHeader(bytes: Uint8Array): boolean {
  if (bytes.length < MAGIC.length + IV_LENGTH + 16) return false;
  for (let i = 0; i < MAGIC.length; i++) {
    if (bytes[i] !== MAGIC[i]) return false;
  }
  return true;
}

export async function encryptReceiptFile(
  file: File,
  roomKeyBase64: string
): Promise<Blob> {
  const key = await importAesKey(roomKeyBase64);
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));

  // Prefix MIME type length + UTF-8 MIME type so we restore the exact image type on decrypt
  const mimeBytes = new TextEncoder().encode(file.type || "image/png");
  const fileBuffer = await file.arrayBuffer();
  const payload = new Uint8Array(2 + mimeBytes.length + fileBuffer.byteLength);
  payload[0] = (mimeBytes.length >> 8) & 0xff;
  payload[1] = mimeBytes.length & 0xff;
  payload.set(mimeBytes, 2);
  payload.set(new Uint8Array(fileBuffer), 2 + mimeBytes.length);

  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    payload
  );

  const cipherBytes = new Uint8Array(encrypted);
  const output = new Uint8Array(
    MAGIC.length + IV_LENGTH + cipherBytes.byteLength
  );
  output.set(MAGIC, 0);
  output.set(iv, MAGIC.length);
  output.set(cipherBytes, MAGIC.length + IV_LENGTH);

  return new Blob([output], { type: "application/octet-stream" });
}

export async function decryptReceiptBlob(
  encryptedBlob: Blob,
  roomKeyBase64?: string
): Promise<Blob> {
  const buffer = await encryptedBlob.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  // Backward compatibility: if blob was uploaded before encryption, return as-is
  if (!hasMagicHeader(bytes)) {
    return encryptedBlob;
  }

  if (!roomKeyBase64) {
    throw new Error("Missing room decryption key.");
  }

  const key = await importAesKey(roomKeyBase64);
  const iv = bytes.slice(MAGIC.length, MAGIC.length + IV_LENGTH);
  const ciphertext = bytes.slice(MAGIC.length + IV_LENGTH);

  const decryptedBuffer = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    ciphertext
  );

  const decrypted = new Uint8Array(decryptedBuffer);
  const mimeLen = (decrypted[0] << 8) | decrypted[1];
  const mimeBytes = decrypted.slice(2, 2 + mimeLen);
  const mimeType = new TextDecoder().decode(mimeBytes) || "image/png";
  const imageBytes = decrypted.slice(2 + mimeLen);

  return new Blob([imageBytes], { type: mimeType });
}
