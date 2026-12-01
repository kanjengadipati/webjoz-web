export const PENDING_CV_PREFIX = "local-cv://";

export function isPendingCvUrl(url: string | undefined | null): boolean {
  return Boolean(url && url.trim().startsWith(PENDING_CV_PREFIX));
}

export function getPendingCvFilename(url: string | undefined | null): string {
  if (!isPendingCvUrl(url)) return "";
  return url!.trim().slice(PENDING_CV_PREFIX.length);
}
