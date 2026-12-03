export function resolveAssetUrl(
  assetPath: string,
  baseOverride?: string
): string {
  if (!assetPath) return assetPath;
  if (/^(https?:|data:|blob:)/.test(assetPath)) return assetPath;

  const envBase =
    typeof import.meta !== 'undefined'
      ? (import.meta as {env?: {BASE_URL?: string}}).env?.BASE_URL
      : undefined;
  const base =
    baseOverride ?? (typeof envBase === 'string' && envBase ? envBase : '/');
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = assetPath.replace(/^\.?\//, '');
  return `${normalizedBase}${cleanPath}`;
}
