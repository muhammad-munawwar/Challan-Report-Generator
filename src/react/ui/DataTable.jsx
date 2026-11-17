import React, { useState, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Inbox
} from 'lucide-react';
import { Button } from './Button';
import { cn } from '../lib/utils';

/**
 * DataTable Component
 * 
 * Props:
 * - columns: Array of column definitions:
 *     {
 *       key: string,
 *       header: ReactNode | string,
 *       render: (row, index, globalIndex) => ReactNode,
 *       minWidth?: string, // e.g. '120px'
 *       width?: string,    // e.g. '80px'
 *       maxWidth?: string,
 *       align?: 'left' | 'center' | 'right',
 *       sticky?: 'left' | 'right', // Freeze column on scroll
 *       stickyOffset?: string,     // e.g. '0px', '48px' (left/right offset)
 *       className?: string,
 *       headerClassName?: string,
 *       sortable?: boolean,
 *       onClickHeader?: () => void
 *     }
 * - data: Array of row items
 * - rowKey: (row, index) => string | number
 * - onRowClick?: (row, index) => void
 * - getRowClassName?: (row, index) => string
 * - emptyState?: ReactNode
 * - emptyMessage?: string
 * - pagination?: boolean (default true)
 * - defaultPageSize?: number | 'all' (default 25)
 * - pageSizeOptions?: Array<number | 'all'>
 * - showTotal?: boolean (default true)
 * - actionsSticky?: boolean (auto-pin last column to right if true)
 * - serialSticky?: boolean (auto-pin first column to left if true)
 * - maxHeight?: string (e.g. 'calc(100vh - 350px)')
 */
export function DataTable({
  columns = [],
  data = [],
  rowKey,
  onRowClick,
  getRowClassName,
  emptyState,
  emptyMessage = 'No records found.',
  pagination = true,
  defaultPageSize = 25,
  pageSizeOptions = [10, 25, 50, 100, 'all'],
  showTotal = true,
  className = '',
  tableClassName = '',
  maxHeight
}) {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);

  // Total records
  const totalRecords = data.length;

  // Process Pagination
  const { paginatedData, totalPages, startIndex, endIndex } = useMemo(() => {
    if (!pagination || pageSize === 'all' || pageSize <= 0) {
      return {
        paginatedData: data,
        totalPages: 1,
        startIndex: 0,
        endIndex: totalRecords
      };
    }

    const pages = Math.ceil(totalRecords / pageSize) || 1;
    const safePage = Math.min(Math.max(1, currentPage), pages);
    const start = (safePage - 1) * pageSize;
    const end = Math.min(start + pageSize, totalRecords);

    return {
      paginatedData: data.slice(start, end),
      totalPages: pages,
      startIndex: start,
      endIndex: end
    };
  }, [data, pagination, pageSize, currentPage, totalRecords]);

  // Handle page change safely
  const handlePageChange = (newPage) => {
    const safePage = Math.min(Math.max(1, newPage), totalPages);
    setCurrentPage(safePage);
  };

  const handlePageSizeChange = (e) => {
    const val = e.target.value === 'all' ? 'all' : parseInt(e.target.value, 10);
    setPageSize(val);
    setCurrentPage(1);
  };

  return (
    <div className={cn('w-full flex flex-col', className)}>
      {/* Table Scrollable Container */}
      <div
        className={cn('w-full overflow-x-auto border-b border-border', maxHeight && 'overflow-y-auto')}
        style={maxHeight ? { maxHeight } : undefined}
      >
        <table className={cn('w-full text-left border-collapse text-xs', tableClassName)}>
          <thead className="sticky top-0 z-20">
            <tr className="border-b border-border bg-muted/80 text-muted-foreground font-semibold text-[11px] backdrop-blur-xs">
              {columns.map((col, cIdx) => {
                const isStickyLeft = col.sticky === 'left';
                const isStickyRight = col.sticky === 'right';

                const alignClass =
                  col.align === 'center'
                    ? 'text-center'
                    : col.align === 'right'
                    ? 'text-right'
                    : 'text-left';

                const stickyStyle = isStickyLeft
                  ? {
                      position: 'sticky',
                      left: col.stickyOffset || 0,
                      zIndex: 22
                    }
                  : isStickyRight
                  ? {
                      position: 'sticky',
                      right: col.stickyOffset || 0,
                      zIndex: 22
                    }
                  : undefined;

                return (
                  <th
                    key={col.key || cIdx}
                    onClick={col.onClickHeader}
                    style={{
                      minWidth: col.minWidth,
                      width: col.width,
                      maxWidth: col.maxWidth,
                      ...stickyStyle
                    }}
                    className={cn(
                      'py-2.5 px-3 whitespace-nowrap transition-colors bg-muted/95',
                      alignClass,
                      isStickyLeft && 'border-r border-border/80 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.06)]',
                      isStickyRight && 'border-l border-border/80 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.06)]',
                      col.sortable && 'cursor-pointer hover:text-foreground select-none',
                      col.headerClassName
                    )}
                  >
                    {col.header}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-card">
            {paginatedData.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="py-12 text-center text-muted-foreground">
                  {emptyState || (
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Inbox className="h-8 w-8 text-muted-foreground/40" />
                      <p className="text-xs">{emptyMessage}</p>
                    </div>
                  )}
                </td>
              </tr>
            ) : (
              paginatedData.map((row, rowIdx) => {
                const globalIdx = startIndex + rowIdx;
                const rKey = rowKey ? rowKey(row, globalIdx) : row.id || globalIdx;
                const customRowClass = getRowClassName ? getRowClassName(row, globalIdx) : '';

                return (
                  <tr
                    key={rKey}
                    onClick={() => onRowClick?.(row, globalIdx)}
                    className={cn(
                      'hover:bg-muted/40 transition-colors group',
                      onRowClick && 'cursor-pointer',
                      customRowClass
                    )}
                  >
                    {columns.map((col, cIdx) => {
                      const isStickyLeft = col.sticky === 'left';
                      const isStickyRight = col.sticky === 'right';

                      const alignClass =
                        col.align === 'center'
                          ? 'text-center'
                          : col.align === 'right'
                          ? 'text-right'
                          : 'text-left';

                      const stickyStyle = isStickyLeft
                        ? {
                            position: 'sticky',
                            left: col.stickyOffset || 0,
                            zIndex: 10
                          }
                        : isStickyRight
                        ? {
                            position: 'sticky',
                            right: col.stickyOffset || 0,
                            zIndex: 10
                          }
                        : undefined;

                      return (
                        <td
                          key={col.key || cIdx}
                          style={{
                            minWidth: col.minWidth,
                            width: col.width,
                            maxWidth: col.maxWidth,
                            ...stickyStyle
                          }}
                          className={cn(
                            'py-2.5 px-3',
                            alignClass,
                            isStickyLeft &&
                              'bg-card group-hover:bg-muted/50 border-r border-border/80 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.06)]',
                            isStickyRight &&
                              'bg-card group-hover:bg-muted/50 border-l border-border/80 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.06)]',
                            col.className
                          )}
                        >
                          {col.render
                            ? col.render(row, rowIdx, globalIdx)
                            : row[col.key] ?? '-'}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {pagination && totalRecords > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 bg-card border-t border-border text-xs text-muted-foreground select-none">
          {/* Left: Total counts & records range */}
          <div className="flex items-center gap-3">
            {showTotal && (
              <span>
                Showing{' '}
                <span className="font-semibold text-foreground font-mono">
                  {totalRecords === 0 ? 0 : startIndex + 1}
                </span>{' '}
                to{' '}
                <span className="font-semibold text-foreground font-mono">
                  {endIndex}
                </span>{' '}
                of{' '}
                <span className="font-semibold text-foreground font-mono">
                  {totalRecords}
                </span>{' '}
                records
              </span>
            )}

            {/* Page Size Selector */}
            <div className="flex items-center gap-1.5 pl-2 border-l border-border">
              <span className="text-[11px]">Rows per page:</span>
              <select
                value={pageSize}
                onChange={handlePageSizeChange}
                className="h-7 text-xs px-2 rounded-md border border-input bg-background text-foreground font-semibold cursor-pointer outline-none focus:ring-1 focus:ring-ring"
              >
                {pageSizeOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt === 'all' ? 'All' : opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Right: Page Navigation Buttons */}
          {pageSize !== 'all' && totalPages > 1 && (
            <div className="flex items-center gap-1">
              <span className="mr-2 text-[11px]">
                Page{' '}
                <span className="font-semibold text-foreground font-mono">
                  {currentPage}
                </span>{' '}
                of{' '}
                <span className="font-semibold text-foreground font-mono">
                  {totalPages}
                </span>
              </span>

              {/* First Page */}
              <Button
                variant="outline"
                size="icon"
                disabled={currentPage <= 1}
                onClick={() => handlePageChange(1)}
                className="h-7 w-7 text-muted-foreground hover:text-foreground"
                title="First Page"
              >
                <ChevronsLeft size={14} />
              </Button>

              {/* Previous Page */}
              <Button
                variant="outline"
                size="icon"
                disabled={currentPage <= 1}
                onClick={() => handlePageChange(currentPage - 1)}
                className="h-7 w-7 text-muted-foreground hover:text-foreground"
                title="Previous Page"
              >
                <ChevronLeft size={14} />
              </Button>

              {/* Page Number Pills (compact window) */}
              <div className="hidden sm:flex items-center gap-1 mx-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p) => {
                    if (totalPages <= 7) return true;
                    if (p === 1 || p === totalPages) return true;
                    return Math.abs(p - currentPage) <= 1;
                  })
                  .map((p, idx, arr) => {
                    const prev = arr[idx - 1];
                    const showEllipsis = prev && p - prev > 1;

                    return (
                      <React.Fragment key={p}>
                        {showEllipsis && (
                          <span className="px-1 text-muted-foreground">...</span>
                        )}
                        <button
                          type="button"
                          onClick={() => handlePageChange(p)}
                          className={cn(
                            'h-7 min-w-[28px] px-2 rounded-md text-xs font-mono font-semibold transition-colors cursor-pointer',
                            p === currentPage
                              ? 'bg-primary text-primary-foreground font-bold shadow-xs'
                              : 'hover:bg-muted text-muted-foreground hover:text-foreground'
                          )}
                        >
                          {p}
                        </button>
                      </React.Fragment>
                    );
                  })}
              </div>

              {/* Next Page */}
              <Button
                variant="outline"
                size="icon"
                disabled={currentPage >= totalPages}
                onClick={() => handlePageChange(currentPage + 1)}
                className="h-7 w-7 text-muted-foreground hover:text-foreground"
                title="Next Page"
              >
                <ChevronRight size={14} />
              </Button>

              {/* Last Page */}
              <Button
                variant="outline"
                size="icon"
                disabled={currentPage >= totalPages}
                onClick={() => handlePageChange(totalPages)}
                className="h-7 w-7 text-muted-foreground hover:text-foreground"
                title="Last Page"
              >
                <ChevronsRight size={14} />
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
