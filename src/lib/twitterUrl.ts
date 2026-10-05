const twitterUrlPattern = /^https:\/\/(x|twitter)\.com\/[A-Za-z0-9_]{1,15}(\/.*)?$/;

export const isValidTwitterUrl = (url: string): boolean =>
  twitterUrlPattern.test(url.trim());

export const normalizeTwitterUrl = (url: string): string =>
  url
    .replace(/^http:\/\//, "https://")
    .replace(/^https:\/\/twitter\.com\//, "https://x.com/");

export const extractTwitterHandle = (url: string): string | null => {
  const match = url.trim().match(/^https?:\/\/(x|twitter)\.com\/([A-Za-z0-9_]+)(\/.*)?$/);
  return match?.[2] ?? null;
};

export const twitterUrlFromHandle = (handle: string): string => {
  const trimmed = handle.trim().replace(/^@/, "");
  return trimmed ? `https://x.com/${trimmed}` : "";
};
