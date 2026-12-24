import { fetchStatuspageProvider } from "./statuspage";

export function fetchCursorStatus() {
  return fetchStatuspageProvider(
    "cursor",
    "https://status.x.ai/api/compat/summary.json",
  );
}
