import React from 'react';

export default function VoucherRegisterReport({
  pageRows,
  pageIdx,
  totalPages,
  isPortrait,
  startIdx,
  stats,
  filterBank,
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
          <span className="title-tag">PAYMENT & RECEIPT VOUCHER REGISTER</span>

          <EditableText
            editKey="vouch_companyName"
            value={settings?.companyName || 'M.P. TEXTILE INDUSTRY'}
            as="h1"
          />
          <p className="company-subtitle">BANK & CASH TRANSACTION JOURNAL</p>

          <div className="report-sub-bar">
            <div className="text-left">
              <span className="text-[10px] uppercase font-bold text-slate-500">Filter Mode:</span>
              <div className="text-sm font-bold text-slate-900">
                <EditableText editKey="vouch_filterBank" value={filterBank !== 'all' ? `Bank: ${filterBank}` : 'All Banks & Cash'} />
              </div>
            </div>
            <div className="text-center">
              <span className="text-[10px] uppercase font-bold text-slate-500">Period:</span>
              <div className="text-xs font-semibold text-slate-800">
                <EditableText editKey="vouch_period" value={periodLabel} />
              </div>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-slate-500">Total Payments:</span>
              <div className="text-xs font-bold font-mono text-emerald-700">
                <EditableText editKey="vouch_totPaidTop" value={`Rs. ${formatNumber(stats.totalPaid)}`} />
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="voucher-continuation-header pb-1 mb-1 border-b border-slate-300">
          <div className="flex justify-between items-center text-[9px] font-semibold text-slate-700">
            <span>Generated: {todayStr}</span>
            <span className="font-bold uppercase tracking-wider text-slate-900">
              {settings?.companyName || 'M.P. TEXTILE INDUSTRY'} - VOUCHER REGISTER (CONTD.)
            </span>
            <span>Page No : Page {pageIdx + 1} of {totalPages}</span>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* VOUCHER DATA TABLE                                       */}
      {/* ======================================================== */}
      <table className={`report-table ${isPortrait ? 'portrait-voucher' : 'landscape-voucher'}`}>
        <thead>
          <tr>
            <th style={{ width: '36px' }}>#</th>
            <th style={{ width: isPortrait ? '70px' : '85px' }}>Voucher #</th>
            <th style={{ width: isPortrait ? '60px' : '70px' }}>Date</th>
            <th style={{ width: isPortrait ? '110px' : '130px' }}>Supplier / Party</th>
            <th style={{ width: isPortrait ? '65px' : '75px' }}>Payment Mode</th>
            <th style={{ width: isPortrait ? '75px' : '90px' }}>Bank</th>
            <th style={{ width: isPortrait ? '75px' : '85px' }}>Cheque / Ref #</th>
            <th style={{ width: isPortrait ? '65px' : '75px' }}>Clear Date</th>
            <th style={{ width: isPortrait ? '80px' : '90px', textAlign: 'right' }}>Amount Paid</th>
            <th>Narration / Remarks</th>
          </tr>
        </thead>
        <tbody>
          {pageRows.map((entry, rIdx) => (
            <tr key={entry.id || rIdx}>
              <td className="text-center font-mono">
                <EditableText editKey={`${entry.id}_v_no`} value={startIdx + rIdx + 1} />
              </td>
              <td className="text-center font-mono font-semibold">
                <EditableText editKey={`${entry.id}_v_vouch`} value={entry.voucherDisplay} />
              </td>
              <td className="text-center">
                <EditableText editKey={`${entry.id}_v_date`} value={formatDateDisplay(entry.date)} />
              </td>
              <td className="font-semibold text-slate-900">
                <EditableText editKey={`${entry.id}_v_supplier`} value={clampText(entry.supplierName, 26)} />
              </td>
              <td className="text-center font-semibold">
                <EditableText editKey={`${entry.id}_v_mode`} value={entry.paymentMode || 'Cash'} />
              </td>
              <td className="text-center font-mono font-bold text-slate-700">
                <EditableText editKey={`${entry.id}_v_bank`} value={entry.bankShortCode || entry.bankName || '-'} />
              </td>
              <td className="text-center font-mono">
                <EditableText editKey={`${entry.id}_v_cheque`} value={entry.chequeNo || entry.receiptNo || '-'} />
              </td>
              <td className="text-center">
                <EditableText editKey={`${entry.id}_v_clrdate`} value={entry.chequeDate ? formatDateDisplay(entry.chequeDate) : '-'} />
              </td>
              <td className="text-right font-mono font-bold text-emerald-700">
                <EditableText editKey={`${entry.id}_v_amount`} value={entry.paidVal ? `Rs. ${formatNumber(entry.paidVal)}` : '-'} />
              </td>
              <td>
                <EditableText editKey={`${entry.id}_v_remarks`} value={clampText(entry.narrationCol || entry.remarks, 38)} />
              </td>
            </tr>
          ))}
        </tbody>
        {isLastPage && (
          <tfoot>
            <tr className="tfoot-totals">
              <td colSpan={8} className="text-right font-bold pr-3">Total Paid Amount:</td>
              <td className="text-right font-mono font-black text-emerald-900">
                <EditableText editKey="vouch_totPaidFoot" value={`Rs. ${formatNumber(stats.totalPaid)}`} />
              </td>
              <td></td>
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
            <EditableText editKey="footer_conf" value={`${settings?.companyName || 'M.P. TEXTILE INDUSTRY'} - CONFIDENTIAL VOUCHER RECORD`} />
          </div>
          <div>Page {pageIdx + 1} of {totalPages}</div>
        </div>
      </div>
    </>
  );
}
