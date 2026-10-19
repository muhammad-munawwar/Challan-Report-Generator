import React from 'react';

export default function SupplierLedgerReport({
  pageRows,
  pageIdx,
  totalPages,
  isPortrait,
  startIdx,
  stats,
  filterSupplier,
  periodStartDate,
  toDate,
  todayStr,
  settings,
  EditableText,
  formatDateDisplay,
  formatNumber
}) {
  const isFirstPage = pageIdx === 0;
  const isLastPage = pageIdx === totalPages - 1;
  const tableModeClass = isPortrait ? 'portrait-ledger' : 'landscape-ledger';

  return (
    <>
      {/* ======================================================== */}
      {/* PAGE HEADER: Full on Page 1, Compact Continuation on 2+ */}
      {/* ======================================================== */}
      {isFirstPage ? (
        <div className="ledger-header">
          <span className="meta-top-left">
            Print Date & Time : <EditableText editKey="ledger_printTime" value={todayStr} />
          </span>
          <span className="meta-top-right">Page No : Page 1 of {totalPages}</span>

          <EditableText
            editKey="ledger_companyTitle"
            value={settings?.companyName || 'M.P. TEXTILE INDUSTRY'}
            as="h1"
          />
          <div className="ledger-subtitle">
            <EditableText
              editKey="ledger_periodTitle"
              value={`Ledger From ${periodStartDate ? formatDateDisplay(periodStartDate) : '01/01/2025'} To ${toDate ? formatDateDisplay(toDate) : formatDateDisplay(new Date().toISOString().split('T')[0])}`}
            />
          </div>

          <div className="ledger-account-bar">
            <div className="text-left">
              <span className="text-[9px] uppercase font-bold text-slate-600">Account / Supplier:</span>
              <div className="text-xs font-bold text-slate-900 tracking-tight">
                <EditableText
                  editKey="ledger_accountName"
                  value={filterSupplier ? `300200100002 - ${filterSupplier.toUpperCase()}` : '300200100002 - ALL REGISTERED SUPPLIERS'}
                />
              </div>
            </div>
            <div className="text-right">
              <span className="text-[9px] uppercase font-bold text-slate-600">Net Balance:</span>
              <div className="text-xs font-bold font-mono text-slate-900">
                <EditableText
                  editKey="ledger_netBalTop"
                  value={`Rs. ${formatNumber(Math.abs(stats.netBalance))} ${stats.netBalance >= 0 ? 'DR' : 'CR'}`}
                />
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="ledger-continuation-header">
          <div className="flex justify-between items-center text-[9px] font-semibold text-slate-700 pb-1 border-b border-slate-300">
            <span>Print Date & Time : {todayStr}</span>
            <span className="font-bold uppercase tracking-wider text-slate-900">
              {settings?.companyName || 'M.P. TEXTILE INDUSTRY'} - LEDGER (CONTD.)
            </span>
            <span>Page No : Page {pageIdx + 1} of {totalPages}</span>
          </div>
          <div className="flex justify-between items-center py-1 px-1 bg-slate-50 border-b border-slate-400 text-[10px] font-bold text-slate-800">
            <span>Supplier: {filterSupplier ? `300200100002 - ${filterSupplier.toUpperCase()}` : '300200100002 - ALL REGISTERED SUPPLIERS'}</span>
            <span className="font-mono text-slate-900">Current Balance: Rs. {formatNumber(Math.abs(stats.netBalance))} {stats.netBalance >= 0 ? 'DR' : 'CR'}</span>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* LEDGER DATA TABLE (100% Responsive, Zero Cut-off)         */}
      {/* ======================================================== */}
      <table className={`ledger-table ${tableModeClass}`}>
        <thead>
          <tr>
            <th className="col-posting">Posting #</th>
            <th className="col-voucher">Voucher #</th>
            <th className="col-date">Voucher Date</th>
            <th className="col-type">Voucher Type</th>
            <th className="col-details">Details</th>
            <th className="col-debit text-right">Debit</th>
            <th className="col-credit text-right">Credit</th>
            <th className="col-balance text-right">Balance</th>
          </tr>
        </thead>
        <tbody>
          {/* Opening Balance Row on Page 1 Only */}
          {isFirstPage && (
            <tr className="ledger-opening-row">
              <td colSpan={4} className="text-center italic font-semibold">
                <EditableText
                  editKey="ledger_obLabel"
                  value={`Opening Balance on ${periodStartDate ? formatDateDisplay(periodStartDate) : '01/01/2025'}`}
                />
              </td>
              <td className="col-details text-center font-mono">-</td>
              <td className="col-debit text-right font-mono font-bold">
                <EditableText
                  editKey="ledger_obDebit"
                  value={stats.openingBalance >= 0 ? formatNumber(stats.openingBalance) : '0.00'}
                />
              </td>
              <td className="col-credit text-right font-mono font-bold">
                <EditableText
                  editKey="ledger_obCredit"
                  value={stats.openingBalance < 0 ? formatNumber(Math.abs(stats.openingBalance)) : '0.00'}
                />
              </td>
              <td className="col-balance text-right font-mono font-bold text-slate-900">
                <EditableText
                  editKey="ledger_obBalance"
                  value={`${formatNumber(Math.abs(stats.openingBalance))} ${stats.openingBalance >= 0 ? 'DR' : 'CR'}`}
                />
              </td>
            </tr>
          )}

          {pageRows.length === 0 ? (
            <tr>
              <td colSpan={8} style={{ textAlign: 'center', padding: '30px', color: '#64748b' }}>
                No transactions recorded for the selected supplier/period.
              </td>
            </tr>
          ) : (
            pageRows.map((entry, rIdx) => {
              const isDebit = !entry.isPayment;
              return (
                <tr key={entry.id || rIdx}>
                  <td className="col-posting text-center font-mono">
                    <EditableText editKey={`${entry.id}_postingNo`} value={entry.postingNo || startIdx + rIdx + 1} />
                  </td>
                  <td className="col-voucher text-center font-mono font-semibold">
                    <EditableText editKey={`${entry.id}_voucherDisplay`} value={entry.voucherDisplay} />
                  </td>
                  <td className="col-date text-center font-mono text-[8px]">
                    <EditableText editKey={`${entry.id}_date`} value={formatDateDisplay(entry.date)} />
                  </td>
                  <td className="col-type text-center">
                    <span className={`text-[7.5px] font-bold uppercase px-1 py-0.5 rounded ${entry.isPayment ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'}`}>
                      <EditableText editKey={`${entry.id}_type`} value={entry.isPayment ? 'Credit Note' : 'Debit Note'} />
                    </span>
                  </td>
                  <td className="col-details text-left">
                    <div className="ledger-details-cell" title={entry.detailsCol}>
                      <EditableText editKey={`${entry.id}_details`} value={entry.detailsCol} />
                    </div>
                  </td>
                  <td className="col-debit text-right font-mono font-bold">
                    <EditableText editKey={`${entry.id}_debit`} value={isDebit ? formatNumber(entry.inwardVal) : '0.00'} />
                  </td>
                  <td className="col-credit text-right font-mono font-bold">
                    <EditableText editKey={`${entry.id}_credit`} value={!isDebit ? formatNumber(entry.paidVal) : '0.00'} />
                  </td>
                  <td className="col-balance text-right font-mono font-bold text-slate-900">
                    <EditableText editKey={`${entry.id}_balance`} value={`${formatNumber(Math.abs(entry.runningBalance))} ${entry.runningBalance >= 0 ? 'DR' : 'CR'}`} />
                  </td>
                </tr>
              );
            })
          )}
        </tbody>

        {/* Final Totals & Grand Totals on Last Page */}
        {isLastPage && (
          <tfoot>
            <tr className="ledger-total-row">
              <td colSpan={4} className="text-right font-bold uppercase pr-3">Total</td>
              <td className="col-details text-center font-semibold text-slate-600">-</td>
              <td className="col-debit text-right font-mono font-bold">
                <EditableText editKey="ledger_totalPurchases" value={formatNumber(stats.totalPurchases)} />
              </td>
              <td className="col-credit text-right font-mono font-bold">
                <EditableText editKey="ledger_totalPaid" value={formatNumber(stats.totalPaid)} />
              </td>
              <td className="col-balance text-right font-mono font-bold">
                <EditableText editKey="ledger_totalNetBalance" value={`${formatNumber(Math.abs(stats.netBalance))} ${stats.netBalance >= 0 ? 'DR' : 'CR'}`} />
              </td>
            </tr>
            <tr className="ledger-grand-total-row">
              <td colSpan={4} className="text-right font-black uppercase pr-3">Grand Total</td>
              <td className="col-details text-center font-bold text-slate-700">-</td>
              <td className="col-debit text-right font-mono font-black">
                <EditableText editKey="ledger_gtPurchases" value={formatNumber(stats.totalPurchases)} />
              </td>
              <td className="col-credit text-right font-mono font-black">
                <EditableText editKey="ledger_gtPaid" value={formatNumber(stats.totalPaid)} />
              </td>
              <td className="col-balance text-right font-mono font-black">
                <EditableText editKey="ledger_gtNetBalance" value={`${formatNumber(Math.abs(stats.netBalance))} ${stats.netBalance >= 0 ? 'DR' : 'CR'}`} />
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
            <EditableText editKey="footer_conf" value={`${settings?.companyName || 'M.P. TEXTILE INDUSTRY'} - CONFIDENTIAL SUPPLIER RECORD`} />
          </div>
          <div>Page {pageIdx + 1} of {totalPages}</div>
        </div>
      </div>
    </>
  );
}
