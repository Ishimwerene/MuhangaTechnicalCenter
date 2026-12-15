/**
 * Reusable client-side Pagination.
 *
 * Hook:
 *   const { page, setPage, pageCount, paginated } = usePagination(items, 25)
 *
 * Component:
 *   <Pagination page={page} pageCount={pageCount} onPage={setPage} total={items.length} pageSize={25} />
 */
import { useState, useEffect } from 'react'
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'
import clsx from 'clsx'

// ── Hook ───────────────────────────────────────────────────────
export function usePagination(items = [], pageSize = 25) {
  const [page, setPage] = useState(1)

  // Reset to page 1 whenever the items array length changes (search/filter)
  useEffect(() => { setPage(1) }, [items.length])

  const pageCount = Math.max(1, Math.ceil(items.length / pageSize))
  const safePage  = Math.min(page, pageCount)
  const start     = (safePage - 1) * pageSize
  const paginated = items.slice(start, start + pageSize)

  return { page: safePage, setPage, pageCount, paginated }
}

// ── Component ──────────────────────────────────────────────────
export default function Pagination({ page, pageCount, onPage, total, pageSize }) {
  if (!total || pageCount <= 1) return null

  const start = (page - 1) * pageSize + 1
  const end   = Math.min(page * pageSize, total)

  // Build visible page numbers: always show 1, last, current ±1
  const pageNums = [...new Set(
    [1, pageCount, page - 1, page, page + 1].filter(p => p >= 1 && p <= pageCount)
  )].sort((a, b) => a - b)

  // Insert '…' gaps
  const withGaps = []
  pageNums.forEach((p, i) => {
    if (i > 0 && p > pageNums[i - 1] + 1) withGaps.push('gap')
    withGaps.push(p)
  })

  return (
    <div className="flex items-center justify-between flex-wrap gap-3 px-1 py-2.5 border-t border-slate-100">
      {/* Range info */}
      <span className="text-xs text-slate-400">
        Showing{' '}
        <span className="font-semibold text-slate-600">{start}–{end}</span>
        {' '}of{' '}
        <span className="font-semibold text-slate-600">{total}</span>
      </span>

      {/* Page buttons */}
      <div className="flex items-center gap-1">
        <NavBtn onClick={() => onPage(1)}     disabled={page === 1}         title="First page"    ><ChevronsLeft  size={14} /></NavBtn>
        <NavBtn onClick={() => onPage(page-1)} disabled={page === 1}         title="Previous page" ><ChevronLeft   size={14} /></NavBtn>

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

        <NavBtn onClick={() => onPage(page+1)} disabled={page === pageCount} title="Next page"     ><ChevronRight  size={14} /></NavBtn>
        <NavBtn onClick={() => onPage(pageCount)} disabled={page === pageCount} title="Last page"  ><ChevronsRight size={14} /></NavBtn>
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
