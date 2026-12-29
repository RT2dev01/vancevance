const MONTHS = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
]

export function shiftMonth(month: string, delta: number): string {
  const [year, monthIndex] = month.split("-").map(Number)
  const date = new Date(Date.UTC(year, monthIndex - 1 + delta, 1))
  const nextMonth = String(date.getUTCMonth() + 1).padStart(2, "0")
  return `${date.getUTCFullYear()}-${nextMonth}`
}

export function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

export function monthLabel(month: string): string {
  const [year, monthIndex] = month.split("-").map(Number)
  const name = MONTHS[monthIndex - 1] ?? month
  return `${name} ${year}`
}

/** Month name for a sentence: "novembre", or "novembre 2025" if the year differs. */
export function inMonth(month: string, relativeTo: string): string {
  const name = MONTHS[Number(month.slice(5, 7)) - 1] ?? month
  if (month.slice(0, 4) === relativeTo.slice(0, 4)) return name
  return `${name} ${month.slice(0, 4)}`
}

export function formatDay(iso: string): string {
  const [, month, day] = iso.split("-").map(Number)
  const name = MONTHS[month - 1] ?? iso
  return `${day} ${name}`
}

export function defaultDate(month: string): string {
  const today = new Date()
  const todayIso = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-")
  if (todayIso.startsWith(month)) return todayIso
  const [year, monthIndex] = month.split("-").map(Number)
  const last = new Date(year, monthIndex, 0).getDate()
  return `${month}-${String(last).padStart(2, "0")}`
}

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split("-").map(Number)
  const date = new Date(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
}
