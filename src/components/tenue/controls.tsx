import type { ReactNode } from "react"

export const primaryBtn =
  "inline-flex min-h-11 items-center justify-center bg-ink px-4 text-base text-sheet transition-opacity duration-150 ease-out hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"

export const quietBtn =
  "inline-flex min-h-11 items-center justify-center px-1 text-base text-ink underline decoration-line underline-offset-4"

export const fieldClass =
  "min-h-11 w-full min-w-0 border border-line bg-sheet px-3 text-base text-ink outline-none placeholder:text-faint"

export function Field({
  id,
  label,
  children,
}: {
  id: string
  label: string
  children: ReactNode
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block text-sm text-muted">
        {label}
      </label>
      {children}
    </div>
  )
}
