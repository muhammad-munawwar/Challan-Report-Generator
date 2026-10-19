import React from 'react';

export default function InwardChallanBillReport({
  pageRows,
  pageIdx,
  totalPages,
  isPortrait,
  startIdx,
  stats,
  filterSupplier,
  supplierProfiles = {},
  todayStr,
  settings,
  EditableText,
  formatDateDisplay,
  formatNumber,
  filteredEntries
}) {
  const isFirstPage = pageIdx === 0;
  const isLastPage = pageIdx === totalPages - 1;

  const currentProfile = supplierProfiles[filterSupplier] || {};

  return (
    <>
      {/* ======================================================== */}
      {/* HEADER: Full Invoice Header on Page 1, Compact on Page 2+*/}
      {/* ======================================================== */}
      {isFirstPage ? (
        <div className="challan-bill-header">
          <div>
            <EditableText
              editKey="bill_supplierName"
              value={filterSupplier || settings?.companyName || 'IQRA DYES & CHEMICALS'}
              className="text-base font-extrabold uppercase text-slate-900"
              as="h2"
            />
            <EditableText
              editKey="bill_address"
              value={currentProfile.address || (filterSupplier ? 'Karachi, Pakistan' : 'SHOP NO# L-37 11 G NEAR USMAN PUBLIC SCHOOL 7 NO NEW KARACHI')}
              className="text-[9px] text-slate-600 font-medium"
              as="p"
            />
            <EditableText
              editKey="bill_contacts"
              value={currentProfile.phone ? `Contact No(s): ${currentProfile.phone}` : (filterSupplier ? '' : 'Contact No(s): 03452966794 / 021-36993159')}
              className="text-[9px] text-slate-600 font-medium"
              as="p"
            />
            <div className="mt-2 text-xs font-bold text-slate-900">
              Billing To: <EditableText editKey="bill_billingTo" value="MODERN SCREEN PRINT" className="underline" />
            </div>
          </div>
          <div className="text-right space-y-0.5">
            <div className="text-[10px] font-mono font-bold">
              Invoice No. : <EditableText editKey="bill_invoiceNo" value={pageRows[0]?.billNo || "CST0826-0043"} />
            </div>
            <div className="text-[10px] font-semibold text-slate-700">
              Invoice Date : <EditableText editKey="bill_invoiceDate" value={pageRows[pageRows.length - 1]?.date ? formatDateDisplay(pageRows[pageRows.length - 1].date) : todayStr.split(' ')[0]} />
            </div>
            <div className="text-[9px] font-mono text-slate-600 max-w-xs">
              Challan No. REF. : <EditableText editKey="bill_challanRef" value={pageRows.filter(e => e.challanRef).map(e => e.challanRef).slice(0, 10).join(', ') || 'C/23, C/24, C/27, C/28, C/29, C/30'} />
            </div>
          </div>
        </div>
      ) : (
        <div className="challan-continuation-header pb-1 mb-1 border-b border-slate-300">
          <div className="flex justify-between items-center text-[9px] font-semibold text-slate-700">
            <span>Invoice: {pageRows[0]?.billNo || "CST0826-0043"} (CONTD.)</span>
            <span className="font-bold uppercase tracking-wider text-slate-900">
              {filterSupplier || 'IQRA DYES & CHEMICALS'} - INWARD CHALLAN BILL
            </span>
            <span>Page No : Page {pageIdx + 1} of {totalPages}</span>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* BILL DATA TABLE                                          */}
      {/* ======================================================== */}
      <table className={`report-table ${isPortrait ? 'portrait-bill' : 'landscape-bill'}`}>
        <thead>
          <tr>
            <th style={{ width: '30px' }}>S.No</th>
            <th style={{ width: isPortrait ? '45px' : '55px' }}>Item ID</th>
            <th>Description</th>
            <th style={{ width: isPortrait ? '75px' : '90px' }}>Challan No(s).</th>
            <th style={{ width: isPortrait ? '65px' : '70px', textAlign: 'right' }}>Price Per KG</th>
            <th style={{ width: isPortrait ? '55px' : '65px', textAlign: 'center' }}>Drums / Balty</th>
            <th style={{ width: isPortrait ? '55px' : '65px', textAlign: 'center' }}>Total KGs</th>
            <th style={{ width: isPortrait ? '80px' : '85px', textAlign: 'right' }}>Net Amount</th>
          </tr>
        </thead>
        <tbody>
          {pageRows.map((entry, rIdx) => {
            const isPay = entry.isPayment;
            return (
              <React.Fragment key={entry.id || rIdx}>
                {/* Sub-header row grouping by date */}
                {(rIdx === 0 || pageRows[rIdx - 1]?.date !== entry.date) && (
                  <tr>
                    <td colSpan={8} className="challan-date-banner">
                      <EditableText editKey={`banner_${entry.date}`} value={`Challan Date : ${formatDateDisplay(entry.date)}`} />
                    </td>
                  </tr>
                )}
                <tr>
                  <td className="text-center font-mono">
                    <EditableText editKey={`${entry.id}_sno`} value={startIdx + rIdx + 1} />
                  </td>
                  <td className="text-center font-mono text-slate-600">
                    <EditableText editKey={`${entry.id}_itemId`} value={entry.itemId || String(rIdx + 10).padStart(4, '0')} />
                  </td>
                  <td className="font-semibold text-slate-900">
                    <EditableText editKey={`${entry.id}_productName`} value={entry.productName || (isPay ? 'Payment Cleared' : '-')} />
                  </td>
                  <td className="text-center font-mono">
                    <EditableText editKey={`${entry.id}_challanRef`} value={entry.challanRef || entry.billNo || '-'} />
                  </td>
                  <td className="text-right font-mono">
                    <EditableText editKey={`${entry.id}_rate`} value={isPay || !entry.rate ? '-' : formatNumber(entry.rate)} />
                  </td>
                  <td className="text-center font-mono">
                    <EditableText editKey={`${entry.id}_drumsBalty`} value={entry.drumsBalty || '0'} />
                  </td>
                  <td className="text-center font-mono font-bold">
                    <EditableText editKey={`${entry.id}_quantity`} value={isPay ? '-' : formatNumber(entry.quantity)} />
                  </td>
                  <td className="text-right font-mono font-bold text-slate-900">
                    <EditableText editKey={`${entry.id}_amount`} value={entry.inwardVal ? formatNumber(entry.inwardVal) : (isPay ? `(Rs. ${formatNumber(entry.paidVal)})` : '-')} />
                  </td>
                </tr>
              </React.Fragment>
            );
          })}
        </tbody>
        {isLastPage && (
          <tfoot>
            <tr className="tfoot-totals">
              <td colSpan={5} className="text-right font-bold pr-3">Total :</td>
              <td className="text-center font-mono font-bold">
                <EditableText
                  editKey="bill_totalDrums"
                  value={filteredEntries.reduce((acc, r) => acc + (parseInt(r.drumsBalty, 10) || 0), 0)}
                />
              </td>
              <td className="text-center font-mono font-bold">
                <EditableText
                  editKey="bill_totalKgs"
                  value={formatNumber(filteredEntries.reduce((acc, r) => acc + (parseFloat(r.quantity) || 0), 0))}
                />
              </td>
              <td className="text-right font-mono font-extrabold">
                <EditableText
                  editKey="bill_totalAmount"
                  value={`Rs. ${formatNumber(stats.totalPurchases)}`}
                />
              </td>
            </tr>
          </tfoot>
        )}
      </table>

      {/* ======================================================== */}
      {/* SIGNATURES (Last Page) & FOOTER (Every Page)             */}
      {/* ======================================================== */}
      <div className="report-bottom-section">
        {!isLastPage && (
          <div className="report-continuation-note">
            <EditableText editKey={`cont_note_${pageIdx}`} value={`* Continued on Page ${pageIdx + 2}...`} />
          </div>
        )}

        <div className="report-page-footer">
          <div>
            <EditableText editKey="footer_conf" value={`${settings?.companyName || 'M.P. TEXTILE INDUSTRY'} - CONFIDENTIAL PURCHASE RECORD`} />
          </div>
          <div>Page {pageIdx + 1} of {totalPages}</div>
        </div>
      </div>
    </>
  );
}
