export const USAGE_EVENT = "sonora:usage-changed";

/** Tell any usage meter on the page to refresh. Call after a successful API request. */
export function emitUsageChanged() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(USAGE_EVENT));
}
