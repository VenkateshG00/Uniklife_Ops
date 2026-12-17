import type { TaxSlab } from '../types'

/**
 * Marginal slab-based income tax, computed purely from whatever slabs and
 * standard deduction an org has configured — this module asserts no tax
 * law of its own. Tax rules change yearly and by jurisdiction, so no
 * default slabs are shipped or assumed here; an unconfigured org (empty
 * `slabs`) owes nothing, by design, rather than falling back to a
 * guessed/stale rate.
 *
 * `slabs` must be sorted ascending by `min_income` — PayrollTab always
 * passes them pre-sorted by `sort_order`, which org admins are expected to
 * keep ascending when they configure them.
 */
export function computeAnnualTax(annualGross: number, slabs: TaxSlab[], standardDeduction: number): number {
  const taxable = Math.max(0, annualGross - standardDeduction)
  if (taxable === 0 || slabs.length === 0) return 0

  let tax = 0
  for (const slab of slabs) {
    if (taxable <= slab.min_income) continue
    const bracketTop = slab.max_income ?? Infinity
    const amountInBracket = Math.min(taxable, bracketTop) - slab.min_income
    if (amountInBracket > 0) tax += amountInBracket * (slab.rate_percent / 100)
  }
  return Math.round(tax * 100) / 100
}

/** Payroll runs operate on monthly basic_pay; tax slabs are annual figures
 * (the normal convention), so a run converts monthly -> annual -> tax ->
 * back to a monthly deduction. */
export function computeMonthlyTaxDeduction(monthlyGross: number, slabs: TaxSlab[], standardDeduction: number): number {
  const annualTax = computeAnnualTax(monthlyGross * 12, slabs, standardDeduction)
  return Math.round((annualTax / 12) * 100) / 100
}
