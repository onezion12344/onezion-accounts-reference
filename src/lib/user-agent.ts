/**
 * Turns a user-agent string into a short, human-readable device label.
 * The raw UA is never stored; only this coarse label is persisted.
 */
export function describeUserAgent(
  userAgent: string | null | undefined,
): string {
  if (!userAgent) return "Unknown device";

  const ua = userAgent;

  let browser = "Unknown browser";
  if (/Edg\//.test(ua)) browser = "Edge";
  else if (/OPR\//.test(ua)) browser = "Opera";
  else if (/Firefox\//.test(ua)) browser = "Firefox";
  else if (/Chrome\//.test(ua)) browser = "Chrome";
  else if (/Chromium\//.test(ua)) browser = "Chromium";
  else if (/Safari\//.test(ua) && /Version\//.test(ua)) browser = "Safari";
  else if (/curl\//i.test(ua)) browser = "curl";

  let os = "Unknown OS";
  if (/iPhone|iPad|iPod/.test(ua)) os = "iOS";
  else if (/Android/.test(ua)) os = "Android";
  else if (/Windows NT/.test(ua)) os = "Windows";
  else if (/Mac OS X/.test(ua)) os = "macOS";
  else if (/CrOS/.test(ua)) os = "ChromeOS";
  else if (/Linux/.test(ua)) os = "Linux";

  if (browser === "Unknown browser" && os === "Unknown OS") {
    return "Unknown device";
  }
  if (browser === "Unknown browser") return os;
  if (os === "Unknown OS") return browser;
  return `${browser} on ${os}`;
}
