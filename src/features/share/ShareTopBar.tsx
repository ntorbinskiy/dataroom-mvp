/** Deliberately link-free: a visitor has nowhere else in the app to go. */
export function ShareTopBar({ children }: { children?: React.ReactNode }) {
  return (
    <header className="flex h-14 items-center justify-between border-b bg-card px-6">
      <div className="flex items-baseline gap-2.5">
        <span className="font-display text-lg font-semibold">Docket</span>
        <span className="rounded-sm border border-primary px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-primary">
          Read only
        </span>
      </div>
      <div className="flex items-center gap-3">{children}</div>
    </header>
  )
}
