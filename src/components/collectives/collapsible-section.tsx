import type { ReactNode } from "react";

/**
 * Spec 037: one of the two areas on /kollektive. Closed at first, opens and
 * closes with a click on the 44 px+ heading row; plain <details>, so it works
 * without JavaScript. The arrow turns only without "reduce motion".
 */
export function CollapsibleSection({
  id,
  title,
  summary,
  children,
}: {
  id: string;
  title: string;
  /** Short line under the title, visible while closed (e.g. the window). */
  summary?: ReactNode;
  children: ReactNode;
}) {
  return (
    <details id={id} className="group rounded-md border border-line-strong">
      <summary className="grid min-h-14 cursor-pointer list-none grid-cols-[auto_1fr] items-center gap-x-3 rounded-md bg-surface px-4 py-3 hover:bg-surface-2 group-open:rounded-b-none group-open:border-b group-open:border-line [&::-webkit-details-marker]:hidden">
        <svg
          aria-hidden
          viewBox="0 0 20 20"
          className="row-span-2 size-5 text-muted group-open:rotate-90 motion-safe:transition-transform"
        >
          <path d="M7 4l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <h2 className="text-lg font-semibold">{title}</h2>
        {summary ? <span className="col-start-2 text-sm text-muted">{summary}</span> : null}
      </summary>
      <div className="flex flex-col gap-4 p-3 desk:p-4">{children}</div>
    </details>
  );
}
