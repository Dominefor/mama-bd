const VAULT_MAGIC = new Uint8Array([0x4f, 0x50, 0x36, 0x32]); // "OP62"
const VAULT_VERSION = 1;
const SALT_LEN = 16;
const IV_LEN = 12;
const PBKDF2_ITERATIONS = 150_000;

export interface DecryptedCertificate {
  bytes: Uint8Array;
  mimeType: string;
  filename: string;
  kind: 'image' | 'pdf';
}

function getCryptoSubtle(): SubtleCrypto {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi?.subtle) {
    throw new Error('Web Crypto API недоступен в этом браузере');
  }
  return cryptoApi.subtle;
}

async function deriveAesKey(
  passphrase: string,
  salt: Uint8Array,
  usage: 'encrypt' | 'decrypt'
): Promise<CryptoKey> {
  const subtle = getCryptoSubtle();
  const normalized = passphrase.trim();
  if (!normalized) {
    throw new Error('Введите секретный код');
  }
  const enc = new TextEncoder();
  const baseKey = await subtle.importKey(
    'raw',
    enc.encode(normalized),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt.buffer.slice(salt.byteOffset, salt.byteOffset + salt.byteLength) as ArrayBuffer,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    {name: 'AES-GCM', length: 256},
    false,
    [usage]
  );
}

export async function encryptCertificateBytes(
  fileBytes: Uint8Array,
  mimeType: string,
  filename: string,
  passphrase: string
): Promise<Uint8Array> {
  const subtle = getCryptoSubtle();
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(SALT_LEN));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(IV_LEN));
  const key = await deriveAesKey(passphrase, salt, 'encrypt');

  const enc = new TextEncoder();
  const mimeBytes = enc.encode(mimeType || 'application/pdf').slice(0, 250);
  const nameBytes = enc.encode(filename || 'certificate.pdf').slice(0, 250);

  const payload = new Uint8Array(2 + mimeBytes.length + nameBytes.length + fileBytes.length);
  payload[0] = mimeBytes.length;
  payload.set(mimeBytes, 1);
  payload[1 + mimeBytes.length] = nameBytes.length;
  payload.set(nameBytes, 2 + mimeBytes.length);
  payload.set(fileBytes, 2 + mimeBytes.length + nameBytes.length);

  const cipherBuffer = await subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: iv.buffer.slice(iv.byteOffset, iv.byteOffset + iv.byteLength) as ArrayBuffer,
    },
    key,
    payload.buffer.slice(payload.byteOffset, payload.byteOffset + payload.byteLength) as ArrayBuffer
  );
  const cipherBytes = new Uint8Array(cipherBuffer);

  const out = new Uint8Array(
    VAULT_MAGIC.length + 1 + SALT_LEN + IV_LEN + cipherBytes.length
  );
  let offset = 0;
  out.set(VAULT_MAGIC, offset);
  offset += VAULT_MAGIC.length;
  out[offset] = VAULT_VERSION;
  offset += 1;
  out.set(salt, offset);
  offset += SALT_LEN;
  out.set(iv, offset);
  offset += IV_LEN;
  out.set(cipherBytes, offset);
  return out;
}

export async function decryptCertificateBytes(
  encryptedBytes: Uint8Array,
  passphrase: string
): Promise<DecryptedCertificate> {
  const minLen = VAULT_MAGIC.length + 1 + SALT_LEN + IV_LEN + 16;
  if (encryptedBytes.length < minLen) {
    throw new Error('Файл сертификата повреждён');
  }

  for (let i = 0; i < VAULT_MAGIC.length; i++) {
    if (encryptedBytes[i] !== VAULT_MAGIC[i]) {
      throw new Error('Неверный формат зашифрованного файла');
    }
  }
  const version = encryptedBytes[VAULT_MAGIC.length];
  if (version !== VAULT_VERSION) {
    throw new Error('Неподдерживаемая версия сейфа');
  }

  let offset = VAULT_MAGIC.length + 1;
  const salt = encryptedBytes.slice(offset, offset + SALT_LEN);
  offset += SALT_LEN;
  const iv = encryptedBytes.slice(offset, offset + IV_LEN);
  offset += IV_LEN;
  const cipherBytes = encryptedBytes.slice(offset);

  const subtle = getCryptoSubtle();
  const key = await deriveAesKey(passphrase, salt, 'decrypt');

  let plainBuffer: ArrayBuffer;
  try {
    plainBuffer = await subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: iv.buffer.slice(iv.byteOffset, iv.byteOffset + iv.byteLength) as ArrayBuffer,
      },
      key,
      cipherBytes.buffer.slice(
        cipherBytes.byteOffset,
        cipherBytes.byteOffset + cipherBytes.byteLength
      ) as ArrayBuffer
    );
  } catch {
    throw new Error('Код не подошёл');
  }

  const plain = new Uint8Array(plainBuffer);
  if (plain.length < 3) {
    throw new Error('Содержимое сертификата повреждено');
  }

  const dec = new TextDecoder();
  const mimeLen = plain[0];
  if (1 + mimeLen >= plain.length) {
    throw new Error('Содержимое сертификата повреждено');
  }
  const mimeType = dec.decode(plain.slice(1, 1 + mimeLen));
  const nameLen = plain[1 + mimeLen];
  const fileStart = 2 + mimeLen + nameLen;
  if (fileStart > plain.length) {
    throw new Error('Содержимое сертификата повреждено');
  }
  const filename = dec.decode(plain.slice(2 + mimeLen, fileStart));
  const bytes = plain.slice(fileStart);

  const kind: 'image' | 'pdf' =
    mimeType.toLowerCase().includes('pdf') ||
    filename.toLowerCase().endsWith('.pdf')
      ? 'pdf'
      : 'image';

  return {
    bytes,
    mimeType: mimeType || (kind === 'pdf' ? 'application/pdf' : 'image/jpeg'),
    filename: filename || (kind === 'pdf' ? 'certificate.pdf' : 'certificate.jpg'),
    kind,
  };
}
