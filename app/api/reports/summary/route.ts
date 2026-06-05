// app/api/reports/summary/route.ts — GET the Reports-screen data in one call:
//   - byCategory: YTD totals per category (with out-of-pool split out)
//   - monthlyTrend: last 12 months of sends (total + out-of-pool portion)
//   - oopAttribution: YTD out-of-pool per contributor ('Both' split 50/50)
//
// Amounts are returned as numeric strings — the client wraps them with toNum().
import {
  getYtdByCategory,
  getMonthlyTrend,
  getOutOfPoolAttribution,
} from '@/lib/queries'

export async function GET() {
  const [byCategory, monthlyTrend, oopAttribution] = await Promise.all([
    getYtdByCategory(),
    getMonthlyTrend(),
    getOutOfPoolAttribution(),
  ])

  return Response.json({ byCategory, monthlyTrend, oopAttribution })
}
