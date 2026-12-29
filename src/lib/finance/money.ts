function groupThousands(whole: number): string {
  return String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, "'")
}

export function formatCents(cents: number, opts?: { sign?: boolean }): string {
  const abs = Math.abs(cents)
  const whole = Math.floor(abs / 100)
  const frac = String(abs % 100).padStart(2, "0")
  const body = `${groupThousands(whole)},${frac}`
  if (opts?.sign) {
    if (cents > 0) return `+ ${body} CHF`
    if (cents < 0) return `− ${body} CHF`
    return `${body} CHF`
  }
  return `${cents < 0 ? "− " : ""}${body} CHF`
}

export function formatPercent(ratio: number): string {
  return `${Math.round(ratio * 100)} %`
}

/** Floor to a step in cents. Default step is 10 CHF. */
export function floorToStep(cents: number, step = 1000): number {
  if (cents <= 0) return 0
  return Math.floor(cents / step) * step
}

export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",")
}

export function parseCents(raw: string): number | null {
  const cleaned = raw
    .trim()
    .replace(/[\s\u00a0\u202f]/g, "")
    .replace(/['’]/g, "")
  if (!cleaned) return null

  let normalized = cleaned
  const hasComma = cleaned.includes(",")
  const hasDot = cleaned.includes(".")

  if (hasComma && hasDot) {
    const decAt = Math.max(cleaned.lastIndexOf(","), cleaned.lastIndexOf("."))
    const intPart = cleaned.slice(0, decAt).replace(/[.,]/g, "")
    const frac = cleaned.slice(decAt + 1)
    if (!/^\d+$/.test(intPart) || !/^\d{1,2}$/.test(frac)) return null
    normalized = `${intPart}.${frac}`
  } else if (hasComma || hasDot) {
    const sep = hasComma ? "," : "."
    const parts = cleaned.split(sep)
    if (parts.some((part) => !/^\d+$/.test(part))) return null
    if (parts.length === 2 && parts[1].length <= 2) {
      normalized = `${parts[0]}.${parts[1]}`
    } else if (parts.every((part, index) => index === 0 || part.length === 3)) {
      normalized = parts.join("")
    } else return null
  } else if (!/^\d+$/.test(cleaned)) {
    return null
  }

  const value = Number(normalized)
  if (!Number.isFinite(value) || value <= 0 || value > 1_000_000) return null
  const cents = Math.round(value * 100)
  return cents > 0 ? cents : null
}
