import type { Page } from "@playwright/test";

/** Records every request so a test can prove nothing left the device. */
export function watchRequests(page: Page) {
  const requests: { url: string; method: string; body: string | null }[] = [];
  page.on("request", (r) => requests.push({ url: r.url(), method: r.method(), body: r.postData() }));
  return {
    /** Requests to any origin other than the app itself. */
    offsite: (origin: string) => requests.filter((r) => !r.url.startsWith(origin) && !r.url.startsWith("data:") && !r.url.startsWith("blob:")),
    /** Requests whose URL or body contains any of these strings. */
    carrying: (needles: string[]) =>
      requests.filter((r) => needles.some((n) => r.url.includes(encodeURIComponent(n)) || r.url.includes(n) || (r.body ?? "").includes(n))),
  };
}
