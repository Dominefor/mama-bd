import {publicAudio, publicImages} from 'virtual:media-manifest';
import {resolveAssetUrl} from './assetUrl';

const imageSet = new Set(publicImages);
const audioSet = new Set(publicAudio);

export {resolveAssetUrl};

export interface CertificateAsset {
  url: string;
  kind: 'image' | 'pdf' | 'encrypted';
  filename: string;
}

export function hasPublicImage(path: string): boolean {
  const clean = path.replace(/^(\.?\/)?images\//, '');
  return imageSet.has(clean);
}

export function findCertificateAsset(): CertificateAsset | null {
  if (imageSet.has('certificate.enc')) {
    return {
      url: resolveAssetUrl('/images/certificate.enc'),
      kind: 'encrypted',
      filename: 'certificate.enc',
    };
  }
  for (const name of [
    'certificate.webp',
    'certificate.jpg',
    'certificate.jpeg',
    'certificate.png',
  ]) {
    if (imageSet.has(name)) {
      return {
        url: resolveAssetUrl(`/images/${name}`),
        kind: 'image',
        filename: name,
      };
    }
  }
  if (imageSet.has('certificate.pdf')) {
    return {
      url: resolveAssetUrl('/images/certificate.pdf'),
      kind: 'pdf',
      filename: 'certificate.pdf',
    };
  }
  return null;
}

export function findSafeCertificatePreview(): string | null {
  for (const name of [
    'certificate_preview.webp',
    'certificate_preview.jpg',
    'certificate_preview.jpeg',
    'certificate_preview.png',
  ]) {
    if (imageSet.has(name)) {
      return resolveAssetUrl(`/images/${name}`);
    }
  }
  return null;
}

export function findAvailableCertificate(): string | null {
  return findCertificateAsset()?.url ?? null;
}

export function hasPublicAudio(path: string): boolean {
  const clean = path.replace(/^(\.?\/)?audio\//, '');
  return audioSet.has(clean);
}
