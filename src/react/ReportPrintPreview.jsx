import React, { useMemo } from 'react';
import { ArrowLeft, Printer, FileDown, FileSpreadsheet } from 'lucide-react';
import { Button } from './ui/Button';

export default function ReportPrintPreview({
  filteredChallans,
  selectedCustomer,
  datePreset,
  fromDate,
  toDate,
  processFilter,
  settings,
  onBack
}) {
  const formatDateDisplay = (dateStr) => {
    if (!dateStr) return '';
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    } catch (e) {}
    return dateStr;
  };

  const formatNumber = (num) => {
    if (num === null || num === undefined || isNaN(num)) return '0';
    return Number(num).toLocaleString('en-US');
  };

  const clampText = (str, maxChars = 80, fallback = '-') => {
    if (!str) return fallback;
    const trimmed = String(str).trim();
    if (!trimmed) return fallback;
    if (trimmed.length <= maxChars) return trimmed;
    return trimmed.substring(0, maxChars).trim() + '...';
  };

  // Grand totals
  const { totalQty, totalAmount } = useMemo(() => {
    let q = 0;
    let a = 0;
    filteredChallans.forEach(c => {
      q += (parseInt(c.totalQuantity, 10) || 0);
      a += (parseFloat(c.amount) || 0);
    });
    return { totalQty: q, totalAmount: a };
  }, [filteredChallans]);

  // Pagination calculation matching A4 Landscape dimensions
  // Standard A4 landscape is 297mm x 210mm.
  // 12 rows with header, table header, grand totals, and signatures fit safely on 1 single page without any overflow.
  const ROWS_PER_PAGE = 12;
  const pages = useMemo(() => {
    if (filteredChallans.length === 0) return [[]];
    const chunked = [];
    for (let i = 0; i < filteredChallans.length; i += ROWS_PER_PAGE) {
      chunked.push(filteredChallans.slice(i, i + ROWS_PER_PAGE));
    }
    return chunked;
  }, [filteredChallans]);

  const todayStr = useMemo(() => {
    const d = new Date();
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return `${day}/${month}/${year} ${time}`;
  }, []);

  const periodLabel = useMemo(() => {
    if (datePreset === 'all') return 'All Recorded Dates';
    if (datePreset === 'today') return 'Today';
    if (datePreset === 'yesterday') return 'Yesterday';
    if (datePreset === 'this-week') return 'This Week';
    if (datePreset === 'this-month') return 'This Month';
    if (datePreset === 'custom') {
      const f = fromDate ? formatDateDisplay(fromDate) : 'Start';
      const t = toDate ? formatDateDisplay(toDate) : 'Present';
      return `${f} to ${t}`;
    }
    return 'All Dates';
  }, [datePreset, fromDate, toDate]);

  const handlePrint = () => {
    document.body.classList.remove('printing-slip');
    document.body.classList.add('exporting-pdf');
    if (window.api && window.api.printPage) {
      window.api.printPage({ landscape: true, pageSize: 'A4' });
    } else {
      window.print();
    }
    setTimeout(() => {
      document.body.classList.remove('exporting-pdf');
    }, 1500);
  };

  const handleSavePDF = async () => {
    document.body.classList.remove('printing-slip');
    document.body.classList.add('exporting-pdf');
    const safeTitle = selectedCustomer
      ? `${selectedCustomer.replace(/[^a-zA-Z0-9_-]/g, '_')}_Report_${new Date().toISOString().split('T')[0]}.pdf`
      : `Challan_Report_${new Date().toISOString().split('T')[0]}.pdf`;

    try {
      if (window.api && window.api.exportPDF) {
        const res = await window.api.exportPDF({ landscape: true, fileName: safeTitle });
        if (res.success) {
          alert('PDF document saved successfully: ' + res.filePath);
        } else if (res.error) {
          alert('PDF export error: ' + res.error);
        }
      } else {
        window.print();
      }
    } finally {
      document.body.classList.remove('exporting-pdf');
    }
  };

  const handleExportExcel = async () => {
    if (filteredChallans.length === 0) {
      alert('No records available to export.');
      return;
    }

    const rows = filteredChallans.map((c, idx) => ({
      'S.No': idx + 1,
      'Date': c.date || '',
      'Serial No': c.serialNo || '',
      'Challan No': c.challanNo || '',
      'Customer / Party': c.customer || '',
      'Item': c.item || '',
      'Style #': c.styleNo || '',
      'Design': c.design || '',
      'Printing Type': c.processType === 'Other / Sticker / Return' && c.otherProcess ? `Other (${c.otherProcess})` : (c.processType || ''),
      'Quantity & Breakdown': c.quantityDetails || '',
      'Total Quantity': c.totalQuantity || 0,
      'Unit': c.quantityUnit || 'Pcs',
      'Amount (Rs.)': c.amount || 0,
      'Remarks': c.remarks || '',
      'Prepared By': c.preparedBy || '',
      'Vehicle No': c.vehicleNo || '',
      'Received By': c.receivedBy || ''
    }));

    if (window.api && window.api.exportExcel) {
      const res = await window.api.exportExcel({
        title: selectedCustomer ? `${selectedCustomer}_Report` : 'Challan_Consolidated_Report',
        rows: rows
      });
      if (res.success) {
        alert('Excel file saved: ' + res.filePath);
      } else if (res.error) {
        alert('Excel export error: ' + res.error);
      }
    }
  };

  return (
    <div className="report-preview-wrapper">
      {/* Sticky Action Toolbar on Screen (hidden during print) */}
      <div className="preview-toolbar no-print">
        <div className="flex items-center gap-3">
          <Button variant="secondary" size="sm" onClick={onBack}>
            <ArrowLeft size={15} />
            <span>Back to Filters</span>
          </Button>
          <div className="text-xs text-slate-600 pl-2 border-l border-slate-300">
            <strong>Previewing:</strong> {selectedCustomer || 'Consolidated Statement'} ({filteredChallans.length} records, {pages.length} {pages.length === 1 ? 'Page' : 'Pages'})
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleExportExcel}>
            <FileSpreadsheet size={15} />
            <span>Export Excel</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={handleSavePDF}>
            <FileDown size={15} />
            <span>Save as PDF</span>
          </Button>
          <Button variant="default" size="sm" onClick={handlePrint}>
            <Printer size={15} />
            <span>Print Report (Landscape)</span>
          </Button>
        </div>
      </div>

      {/* Pages Container */}
      <div className="pages-canvas">
        {pages.map((pageRows, pageIdx) => {
          const isFirstPage = pageIdx === 0;
          const isLastPage = pageIdx === pages.length - 1;
          const startIdx = pageIdx * ROWS_PER_PAGE;

          return (
            <div key={pageIdx} className="a4-landscape-page">
              <div className="report-top-section">
                {/* Header Box */}
                <div className="report-header">
                  <span className="date-top">Generated: {todayStr}</span>
                  <span className="title-tag">
                    {selectedCustomer ? 'CUSTOMER STATEMENT' : 'CONSOLIDATED REPORT'}
                  </span>

                  <h1>{settings?.companyName || 'M.P. TEXTILE INDUSTRY'}</h1>
                  <p className="company-subtitle">{settings?.subtitle || 'SERVING THE TEXTILE INDUSTRY SINCE 1945'}</p>

                  {/* Party & Filter Details Sub-header */}
                  <div className="report-sub-bar">
                    <div className="text-left">
                      <span className="text-[10px] uppercase font-bold text-slate-500">Customer / Account:</span>
                      <div className="text-sm font-bold text-slate-900">
                        {selectedCustomer ? selectedCustomer.toUpperCase() : 'ALL PARTIES / CONSOLIDATED'}
                      </div>
                    </div>
                    <div className="text-center">
                      <span className="text-[10px] uppercase font-bold text-slate-500">Date Range:</span>
                      <div className="text-xs font-semibold text-slate-800">{periodLabel}</div>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] uppercase font-bold text-slate-500">Report Status:</span>
                      <div className="text-xs font-semibold text-slate-800">
                        Total: {filteredChallans.length} Slips | Page {pageIdx + 1} of {pages.length}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Data Table */}
                <table className="report-table">
                  <thead>
                    <tr>
                      <th style={{ width: '32px' }}>#</th>
                      <th style={{ width: '70px' }}>Date</th>
                      <th style={{ width: '55px' }}>Serial #</th>
                      <th style={{ width: '60px' }}>Challan #</th>
                      <th style={{ width: '125px' }}>Customer</th>
                      <th style={{ width: '95px' }}>Item</th>
                      <th style={{ width: '65px' }}>Style #</th>
                      <th style={{ width: '115px' }}>Design</th>
                      <th style={{ width: '105px' }}>Process</th>
                      <th style={{ width: '135px' }}>Quantity & Breakdown</th>
                      <th style={{ width: '75px', textAlign: 'right' }}>Amount</th>
                      <th>Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageRows.length === 0 ? (
                      <tr>
                        <td colSpan={12} style={{ textAlign: 'center', padding: '30px', color: '#64748b' }}>
                          No records match the selected filter criteria.
                        </td>
                      </tr>
                    ) : (
                      pageRows.map((c, rowIdx) => {
                        const processText = c.processType === 'Other / Sticker / Return' && c.otherProcess
                          ? `Other (${c.otherProcess})`
                          : (c.processType || '-');

                        const breakdownText = c.quantityDetails
                          ? `Total: ${formatNumber(c.totalQuantity)} ${c.quantityUnit || 'Pcs'} (${c.quantityDetails})`
                          : `Total: ${formatNumber(c.totalQuantity)} ${c.quantityUnit || 'Pcs'}`;

                        return (
                          <tr key={c.id || rowIdx}>
                            <td className="text-center font-mono whitespace-nowrap">{startIdx + rowIdx + 1}</td>
                            <td className="text-center whitespace-nowrap">{formatDateDisplay(c.date)}</td>
                            <td className="text-center font-mono font-bold whitespace-nowrap">{c.serialNo || '-'}</td>
                            <td className="text-center whitespace-nowrap">{c.challanNo || '-'}</td>
                            <td title={c.customer}>
                              <div className="report-cell-2lines font-bold">
                                {clampText(c.customer, 50)}
                              </div>
                            </td>
                            <td title={c.item}>
                              <div className="report-cell-2lines">
                                {clampText(c.item, 45)}
                              </div>
                            </td>
                            <td className="font-mono text-center whitespace-nowrap">{c.styleNo || '-'}</td>
                            <td title={c.design}>
                              <div className="report-cell-2lines font-bold">
                                {clampText(c.design, 65)}
                              </div>
                            </td>
                            <td title={processText}>
                              <div className="report-cell-2lines">
                                {clampText(processText, 45)}
                              </div>
                            </td>
                            <td className="col-breakdown font-semibold" title={breakdownText}>
                              <div className="report-cell-2lines">
                                {clampText(breakdownText, 65)}
                              </div>
                            </td>
                            <td className="text-right font-mono font-bold whitespace-nowrap">
                              {c.amount ? `Rs. ${formatNumber(c.amount)}` : '-'}
                            </td>
                            <td title={c.remarks || ''}>
                              <div className="report-cell-2lines">
                                {clampText(c.remarks, 85, '')}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>

                  {/* Grand totals on last page */}
                  {isLastPage && (
                    <tfoot>
                      <tr className="tfoot-totals">
                        <td colSpan={9} style={{ textAlign: 'right', fontWeight: 'bold' }}>
                          GRAND TOTALS:
                        </td>
                        <td className="font-bold">
                          Total Qty: {formatNumber(totalQty)}
                        </td>
                        <td style={{ textAlign: 'right' }} className="font-bold font-mono">
                          {totalAmount ? `Rs. ${formatNumber(totalAmount)}` : 'Rs. 0'}
                        </td>
                        <td></td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>

              {/* Bottom Section: Signatures & Page Number Footer pinned cleanly at bottom */}
              <div className="report-bottom-section">
                {isLastPage ? (
                  <div className="report-footer-section">
                    <div className="signatures-grid">
                      <div className="signature-box">
                        <div className="sig-line"></div>
                        <span>Prepared By</span>
                        <div className="sig-name">{settings?.defaultPreparedBy || 'Muhammad Munawwar'}</div>
                      </div>
                      <div className="signature-box">
                        <div className="sig-line"></div>
                        <span>Checked By</span>
                        <div className="sig-name">Accounts / Stock</div>
                      </div>
                      <div className="signature-box">
                        <div className="sig-line"></div>
                        <span>Authorized Signatory</span>
                        <div className="sig-name">M.P. Textile Industry</div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="report-continuation-note">
                    * Continued on Page {pageIdx + 2}...
                  </div>
                )}

                <div className="report-page-footer">
                  <div>{settings?.companyName || 'M.P. TEXTILE INDUSTRY'} - CONFIDENTIAL REPORT</div>
                  <div>Page {pageIdx + 1} of {pages.length}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
