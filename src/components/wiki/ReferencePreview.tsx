import { createContext, useContext, useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";
import * as Tooltip from "@radix-ui/react-tooltip";
import TopicArt from "@/components/TopicArt";
import type { Entry } from "@/data/content";
import { isTopicRequest, readerSummary, resolveEntry } from "@/lib/entry-search";
import "./ReferencePreview.css";

const PreviewEntries = createContext<Entry[] | null>(null);

export function ReferencePreviews({ entries, children }: { entries: Entry[]; children: ReactNode }) {
  return <PreviewEntries.Provider value={entries}>
    <Tooltip.Provider delayDuration={300} skipDelayDuration={0}>{children}</Tooltip.Provider>
  </PreviewEntries.Provider>;
}

// Markdown links can include a query or fragment. Keep the original destination untouched.
function markdownEntry(entries: Entry[], to: string) {
  const slug = /^\/entry\/([^/?#]+)\/?(?:[?#]|$)/.exec(to)?.[1];
  if (!slug) return;
  try {
    return resolveEntry(entries, decodeURIComponent(slug));
  } catch {
    return;
  }
}

type Props = { to: string; entry?: Entry; className?: string; children: ReactNode };

export function ReferenceLink({ entry, to, className, children }: Props) {
  const entries = useContext(PreviewEntries);
  const lastTouch = useRef(0);
  const link = <Link to={to} className={className}>{children}</Link>;
  if (!entries) return link;
  const target = entry ?? markdownEntry(entries, to);
  if (!target || isTopicRequest(target)) return link;
  const summary = readerSummary(target.shortDescription.trim());
  if (!summary || summary.includes("קצרמר")) return link;

  return <Tooltip.Root>
    <Tooltip.Trigger asChild
      onPointerDown={event => { lastTouch.current = event.pointerType === "touch" ? Date.now() : 0; }}
      onFocus={event => {
        // Some touch browsers synthesize focus after pointerup. Leave the tap itself alone.
        if (Date.now() - lastTouch.current < 600) event.preventDefault();
      }}>
      {link}
    </Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Content dir="rtl" side="top" sideOffset={10} collisionPadding={{ top: 96, bottom: 14, left: 14, right: 14 }}
        className="reference-preview" aria-label={`${target.title}. ${summary}`}>
        <div aria-hidden="true">
          <div className="reference-preview-heading">
            <TopicArt entry={target} eager />
            <strong>{target.title}</strong>
          </div>
          <p>{summary}</p>
        </div>
      </Tooltip.Content>
    </Tooltip.Portal>
  </Tooltip.Root>;
}
