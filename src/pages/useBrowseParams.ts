import { useEffect, type MouseEvent } from "react";
import { useLocation, useNavigationType, useSearchParams } from "react-router-dom";

// The default route transition scrolls to the top. Restore the actual row on Back,
// including when loading an expanded page changed the height of the document.
const returnLinks = new Map<string, string>();

export function useBrowseReturn(busy = false) {
  const { key } = useLocation();
  const navigation = useNavigationType();
  useEffect(() => {
    if (busy || navigation !== "POP") return;
    const href = returnLinks.get(key);
    if (!href) return;
    const frame = requestAnimationFrame(() => {
      const target = Array.from(document.querySelectorAll<HTMLAnchorElement>(".browse a, .search-results a")).find(a => a.href === href);
      target?.focus({ preventScroll: true });
      target?.scrollIntoView?.({ block: "center" });
      returnLinks.delete(key);
    });
    return () => cancelAnimationFrame(frame);
  }, [key, navigation, busy]);

  return (event: MouseEvent<HTMLElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest("a") : null;
    if (!link || link.target || link.origin !== window.location.origin) return;
    if (returnLinks.size >= 20) returnLinks.delete(returnLinks.keys().next().value!);
    returnLinks.set(key, link.href);
  };
}

type Filters = Partial<Record<"q" | "letter" | "type" | "level" | "category", string>>;

/** Keep the current result set and the number of expanded pages in the URL. */
export function useBrowseParams(size: number) {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const requestedType = params.get("type");
  const type = requestedType === "stub" || requestedType === "full" ? requestedType : "";
  const page = Number(params.get("page"));
  const pages = Number.isSafeInteger(page) && page > 0 ? page : 1;
  const visible = params.get("page") === "all" ? Infinity : pages * size;

  function update(filters: Filters) {
    const next = new URLSearchParams(params);
    next.delete("page");
    for (const [key, value] of Object.entries(filters)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next, { replace: true });
  }

  function expand(value: string) {
    const next = new URLSearchParams(params);
    next.set("page", value);
    setParams(next, { replace: true });
  }

  return {
    params, query, type, visible, update,
    reset: () => update({ q: "", type: "", level: "", letter: "", category: "" }),
    more: () => expand(String(pages + 1)),
    showAll: () => expand("all"),
  };
}
