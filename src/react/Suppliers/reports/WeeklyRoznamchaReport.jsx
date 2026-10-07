import React from 'react';

export default function WeeklyRoznamchaReport({
  pageRows,
  pageIdx,
  totalPages,
  isPortrait,
  startIdx,
  stats,
  filterSupplier,
  periodLabel,
  todayStr,
  settings,
  EditableText,
  formatDateDisplay,
  formatNumber,
  clampText
}) {
  const isFirstPage = pageIdx === 0;
  const isLastPage = pageIdx === totalPages - 1;

  return (
    <>
      {/* ======================================================== */}
      {/* HEADER: Full on Page 1, Compact on Page 2+               */}
      {/* ======================================================== */}
      {isFirstPage ? (
        <div className="report-header">
          <span className="date-top">Generated: {todayStr}</span>
          <span className="title-tag">SUPPLIERS ROZNAMCHA / PURCHASE & PAYMENT REGISTER</span>

          <EditableText
            editKey="roz_companyName"
            value={settings?.companyName || 'M.P. TEXTILE INDUSTRY'}
            as="h1"
          />
          <EditableText
            editKey="roz_subtitle"
            value={settings?.subtitle || 'SERVING THE TEXTILE INDUSTRY SINCE 1945'}
            as="p"
            className="company-subtitle"
          />

          <div className="report-sub-bar">
            <div className="text-left">
              <span className="text-[10px] uppercase font-bold text-slate-500">Account:</span>
              <div className="text-sm font-bold text-slate-900">
                <EditableText editKey="roz_account" value={filterSupplier || 'ALL SUPPLIERS CONSOLIDATED'} />
              </div>
            </div>
            <div className="text-center">
              <span className="text-[10px] uppercase font-bold text-slate-500">Period:</span>
              <div className="text-xs font-semibold text-slate-800">
                <EditableText editKey="roz_period" value={periodLabel} />
              </div>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-slate-500">Total Net Balance:</span>
              <div className="text-xs font-bold font-mono text-slate-900">
                <EditableText editKey="roz_netBalance" value={`Rs. ${formatNumber(stats.netBalance)} DR`} />
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="roznamcha-continuation-header pb-1 mb-1 border-b border-slate-300">
          <div className="flex justify-between items-center text-[9px] font-semibold text-slate-700">
            <span>Generated: {todayStr}</span>
            <span className="font-bold uppercase tracking-wider text-slate-900">
              {settings?.companyName || 'M.P. TEXTILE INDUSTRY'} - ROZNAMCHA (CONTD.)
            </span>
            <span>Page No : Page {pageIdx + 1} of {totalPages}</span>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* ROZNAMCHA DATA TABLE                                     */}
      {/* ======================================================== */}
      <table className={`report-table ${isPortrait ? 'portrait-roznamcha' : 'landscape-roznamcha'}`}>
        <thead>
          <tr>
            <th style={{ width: '32px' }}>#</th>
            <th style={{ width: isPortrait ? '55px' : '70px' }}>Date</th>
            <th style={{ width: isPortrait ? '55px' : '70px' }}>Type</th>
            <th style={{ width: isPortrait ? '110px' : '130px' }}>Supplier / Company</th>
            <th>Particulars / Product / Mode</th>
            <th style={{ width: isPortrait ? '70px' : '85px' }}>Ref / Bill #</th>
            <th style={{ width: isPortrait ? '50px' : '65px' }}>Qty</th>
            <th style={{ width: isPortrait ? '50px' : '55px', textAlign: 'right' }}>Rate</th>
            <th style={{ width: isPortrait ? '75px' : '85px', textAlign: 'right' }}>Inward (Rs.)</th>
            <th style={{ width: isPortrait ? '75px' : '85px', textAlign: 'right' }}>Paid (Rs.)</th>
            <th style={{ width: isPortrait ? '80px' : '90px', textAlign: 'right' }}>Balance</th>
          </tr>
        </thead>
        <tbody>
          {pageRows.map((entry, rIdx) => (
            <tr key={entry.id || rIdx}>
              <td className="text-center font-mono">
                <EditableText editKey={`${entry.id}_roz_no`} value={startIdx + rIdx + 1} />
              </td>
              <td className="text-center">
                <EditableText editKey={`${entry.id}_roz_date`} value={formatDateDisplay(entry.date)} />
              </td>
              <td className="text-center">
                <span className={`text-[8px] font-bold uppercase px-1 py-0.5 rounded ${entry.isPayment ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'}`}>
                  <EditableText editKey={`${entry.id}_roz_type`} value={entry.isPayment ? 'Payment' : 'Inward'} />
                </span>
              </td>
              <td className="font-semibold text-slate-900">
                <EditableText editKey={`${entry.id}_roz_supplier`} value={clampText(entry.supplierName, 26)} />
              </td>
              <td>
                <EditableText editKey={`${entry.id}_roz_product`} value={clampText(entry.productName || entry.narrationCol, 38)} />
              </td>
              <td className="text-center font-mono">
                <EditableText editKey={`${entry.id}_roz_voucher`} value={entry.voucherDisplay} />
              </td>
              <td className="text-center">
                <EditableText editKey={`${entry.id}_roz_qty`} value={entry.isPayment ? '-' : `${entry.quantity} ${entry.unit || ''}`} />
              </td>
              <td className="text-right font-mono">
                <EditableText editKey={`${entry.id}_roz_rate`} value={entry.isPayment || !entry.rate ? '-' : formatNumber(entry.rate)} />
              </td>
              <td className="text-right font-mono font-bold">
                <EditableText editKey={`${entry.id}_roz_inward`} value={entry.inwardVal ? formatNumber(entry.inwardVal) : '-'} />
              </td>
              <td className="text-right font-mono font-bold text-emerald-700">
                <EditableText editKey={`${entry.id}_roz_paid`} value={entry.paidVal ? formatNumber(entry.paidVal) : '-'} />
              </td>
              <td className="text-right font-mono font-bold text-slate-900">
                <EditableText editKey={`${entry.id}_roz_bal`} value={formatNumber(entry.runningBalance)} />
              </td>
            </tr>
          ))}
        </tbody>
        {isLastPage && (
          <tfoot>
            <tr className="tfoot-totals">
              <td colSpan={8} className="text-right font-bold pr-3">Grand Totals:</td>
              <td className="text-right font-mono font-extrabold">
                <EditableText editKey="roz_totPurchases" value={formatNumber(stats.totalPurchases)} />
              </td>
              <td className="text-right font-mono font-extrabold text-emerald-800">
                <EditableText editKey="roz_totPaid" value={formatNumber(stats.totalPaid)} />
              </td>
              <td className="text-right font-mono font-extrabold text-slate-900">
                <EditableText editKey="roz_totNet" value={`${formatNumber(stats.netBalance)} DR`} />
              </td>
            </tr>
          </tfoot>
        )}
      </table>

      {/* ======================================================== */}
      {/* FOOTER (Every Page) & CONTINUATION (Non-last Pages)      */}
      {/* ======================================================== */}
      <div className="report-bottom-section">
        {!isLastPage && (
          <div className="report-continuation-note">
            <EditableText editKey={`cont_note_${pageIdx}`} value={`* Continued on Page ${pageIdx + 2}...`} />
          </div>
        )}

        <div className="report-page-footer">
          <div>
            <EditableText editKey="footer_conf" value={`${settings?.companyName || 'M.P. TEXTILE INDUSTRY'} - CONFIDENTIAL ROZNAMCHA`} />
          </div>
          <div>Page {pageIdx + 1} of {totalPages}</div>
        </div>
      </div>
    </>
  );
}
