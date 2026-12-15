/**
 * Reusable client-side Pagination.
 *
 * Hook:
 *   const { page, setPage, pageCount, paginated } = usePagination(items, 25)
 *
 * Component:
 *   <Pagination page={page} pageCount={pageCount} onPage={setPage} total={items.length} pageSize={25} />
 */
import { useState, useEffect, useRef } from 'react'
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'
import clsx from 'clsx'

// ── Hook ───────────────────────────────────────────────────────
export function usePagination(items = [], pageSize = 25) {
  const [page, setPageRaw] = useState(1)
  // Track previous length to reset only on actual count change (not reference change)
  const prevLen = useRef(items.length)

  // Clamp page into valid range
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize))
  const safePage  = Math.min(Math.max(1, page), pageCount)

  // Reset to 1 only when the number of items actually changes (search/filter)
  useEffect(() => {
    if (items.length !== prevLen.current) {
      prevLen.current = items.length
      setPageRaw(1)
    }
  })

  const start     = (safePage - 1) * pageSize
  const paginated = items.slice(start, start + pageSize)

  const setPage = (p) => setPageRaw(Math.min(Math.max(1, p), pageCount))

  return { page: safePage, setPage, pageCount, paginated }
}

// ── Component ──────────────────────────────────────────────────
export default function Pagination({ page, pageCount, onPage, total, pageSize }) {
  if (pageCount <= 1) return null   // only 1 page — no nav needed

  const start = (page - 1) * pageSize + 1
  const end   = Math.min(page * pageSize, total)

  // Always show: 1, pageCount, page-1, page, page+1 — deduplicated & sorted
  const pageNums = [...new Set(
    [1, pageCount, page - 1, page, page + 1].filter(p => p >= 1 && p <= pageCount)
  )].sort((a, b) => a - b)

  // Insert '…' gaps between non-consecutive numbers
  const withGaps = []
  pageNums.forEach((p, i) => {
    if (i > 0 && p > pageNums[i - 1] + 1) withGaps.push('gap')
    withGaps.push(p)
  })

  return (
    <div className="flex items-center justify-between flex-wrap gap-3 px-2 py-2.5 border-t border-slate-100 bg-white">
      {/* Range info */}
      <span className="text-xs text-slate-400">
        Showing{' '}
        <span className="font-semibold text-slate-600">{start}–{end}</span>
        {' '}of{' '}
        <span className="font-semibold text-slate-600">{total}</span>
      </span>

      {/* Page buttons */}
      <div className="flex items-center gap-1">
        {/* First */}
        <NavBtn onClick={() => onPage(1)} disabled={page === 1} title="First page">
          <ChevronsLeft size={14} />
        </NavBtn>
        {/* Prev */}
        <NavBtn onClick={() => onPage(page - 1)} disabled={page === 1} title="Previous page">
          <ChevronLeft size={14} />
        </NavBtn>

        {/* Page numbers */}
        {withGaps.map((p, i) =>
          p === 'gap' ? (
            <span key={`g${i}`} className="px-1 text-slate-300 text-sm select-none">…</span>
          ) : (
            <button
              key={p}
              onClick={() => onPage(p)}
              className={clsx(
                'min-w-[32px] h-8 px-2 rounded-lg text-sm font-semibold transition-colors',
                p === page
                  ? 'bg-navy text-white shadow-sm'
                  : 'text-slate-500 hover:text-navy hover:bg-slate-100',
              )}
            >
              {p}
            </button>
          )
        )}

        {/* Next */}
        <NavBtn onClick={() => onPage(page + 1)} disabled={page === pageCount} title="Next page">
          <ChevronRight size={14} />
        </NavBtn>
        {/* Last */}
        <NavBtn onClick={() => onPage(pageCount)} disabled={page === pageCount} title="Last page">
          <ChevronsRight size={14} />
        </NavBtn>
      </div>
    </div>
  )
}

function NavBtn({ onClick, disabled, title, children }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className="p-1.5 rounded-lg text-slate-400 hover:text-navy hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
    >
      {children}
    </button>
  )
}
