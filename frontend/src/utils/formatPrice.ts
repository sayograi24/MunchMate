// 
const formatter = new Intl.NumberFormat('en-NP', { maximumFractionDigits: 2 })

export function formatNpr(amount: number): string {
  return `NPR ${formatter.format(amount)}`
}
const startingPriceFormatter = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })

export function formatStartingNpr(amount: number): string {
  return "NPR " + startingPriceFormatter.format(amount) + '+'
}
