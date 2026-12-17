import { describe, it, expect } from 'vitest'
import { computeAnnualTax, computeMonthlyTaxDeduction } from '../payrollTax'
import type { TaxSlab } from '../../types'

function slab(min: number, max: number | null, rate: number, i = 0): TaxSlab {
  return { id: `slab-${i}`, organization_id: 'org-1', min_income: min, max_income: max, rate_percent: rate, sort_order: i, created_at: '2026-01-01T00:00:00Z' }
}

describe('computeAnnualTax', () => {
  it('returns 0 when no slabs are configured, regardless of income', () => {
    expect(computeAnnualTax(1_000_000, [], 0)).toBe(0)
  })

  it('returns 0 when income is fully absorbed by the standard deduction', () => {
    const slabs = [slab(0, null, 10)]
    expect(computeAnnualTax(40_000, slabs, 50_000)).toBe(0)
  })

  it('applies a single flat-rate slab to the whole taxable amount', () => {
    const slabs = [slab(0, null, 10)]
    expect(computeAnnualTax(100_000, slabs, 0)).toBe(10_000)
  })

  it('computes marginal tax across multiple slabs, not a flat rate on the top bracket', () => {
    // 0-100k @ 0%, 100k-500k @ 10%, 500k+ @ 20%
    const slabs = [slab(0, 100_000, 0, 0), slab(100_000, 500_000, 10, 1), slab(500_000, null, 20, 2)]
    // Taxable 700,000: 0 on first 100k, 10% of 400k = 40,000, 20% of 200k = 40,000 -> 80,000
    expect(computeAnnualTax(700_000, slabs, 0)).toBe(80_000)
  })

  it('subtracts the standard deduction before applying slabs', () => {
    const slabs = [slab(0, null, 10)]
    expect(computeAnnualTax(600_000, slabs, 100_000)).toBe(50_000)
  })

  it('never produces a negative tax amount for income below the deduction', () => {
    const slabs = [slab(0, null, 30)]
    expect(computeAnnualTax(10_000, slabs, 50_000)).toBe(0)
  })
})

describe('computeMonthlyTaxDeduction', () => {
  it('annualizes the monthly gross before computing tax, then divides back down', () => {
    const slabs = [slab(0, null, 12)]
    // Monthly 50,000 -> annual 600,000 -> tax 72,000 -> monthly 6,000
    expect(computeMonthlyTaxDeduction(50_000, slabs, 0)).toBe(6_000)
  })
})
