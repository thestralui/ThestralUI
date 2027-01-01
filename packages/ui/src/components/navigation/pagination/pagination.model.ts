import { pageRange } from '../page-indicator/page-indicator.model'

export function pageWindow(count: number, page: number, limit = 5) {
  const { total, index, start, visible } = pageRange(
    Number.isFinite(count) ? Math.min(Number.MAX_SAFE_INTEGER, count) : 0,
    page,
    limit
  )
  const pages: (number | 'before' | 'after')[] = []
  if (start > 0) pages.push(0)
  if (start > 1) pages.push(start === 2 ? 1 : 'before')
  for (let i = 0; i < visible; i++) pages.push(start + i)
  const end = start + visible
  if (end < total - 1) pages.push(end === total - 2 ? end : 'after')
  if (end < total) pages.push(total - 1)
  return { total, index, pages }
}
