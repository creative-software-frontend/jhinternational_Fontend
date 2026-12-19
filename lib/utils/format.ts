const bdtFormatter = new Intl.NumberFormat("en-IN")

export function formatBdt(value: number): string {
  return `${bdtFormatter.format(value)}৳`
}
