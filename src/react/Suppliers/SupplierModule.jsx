import React, { useState, useMemo } from 'react';
import {
  Truck,
  PlusCircle,
  FileText,
  DollarSign,
  Printer,
  Trash2,
  Pencil,
  Search,
  RotateCcw,
  ArrowLeft,
  FileSpreadsheet,
  FileDown,
  Calendar,
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  Receipt,
  AlertCircle
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Textarea } from '../ui/Textarea';
import { Label } from '../ui/Label';
import { Select } from '../ui/Select';
import { Badge } from '../ui/Badge';

export default function SupplierModule({
  suppliers = [],
  supplierEntries = [],
  settings = {},
  onSaveEntry,
  onDeleteEntry,
  onAddSupplier,
  onDeleteSupplier,
  onPreviewToggle
}) {
  const [subTab, setSubTab] = useState('list'); // 'list', 'new', 'directory', 'preview'
  const [editingEntry, setEditingEntry] = useState(null);
  const [formError, setFormError] = useState('');

  const changeSubTab = (newTab) => {
    setSubTab(newTab);
    if (onPreviewToggle) {
      onPreviewToggle(newTab === 'preview');
    }
  };

  // Form State
  const defaultForm = {
    id: '',
    entryType: 'inward', // 'inward' (Maal Aaya) or 'payment' (Paise Diye)
    supplierName: '',
    date: new Date().toISOString().split('T')[0],
    billNo: '',
    // Inward fields
    productName: '',
    quantity: '',
    unit: 'KG',
    customUnit: '',
    rate: '',
    totalAmount: '',
    // Payment fields
    paidAmount: '',
    paymentMode: 'Cash', // 'Cash', 'Bank Transfer', 'Cheque', 'Online'
    receiptNo: '',
    remarks: ''
  };

  const [formData, setFormData] = useState(defaultForm);

  // Filters State
  const [search, setSearch] = useState('');
  const [directorySearch, setDirectorySearch] = useState('');
  const [filterSupplier, setFilterSupplier] = useState('');
  const [filterType, setFilterType] = useState('all'); // 'all', 'inward', 'payment'
  const [datePreset, setDatePreset] = useState('all'); // 'all', 'single', 'today', 'yesterday', 'this-week', 'this-month', 'custom'
  const [singleDate, setSingleDate] = useState(new Date().toISOString().split('T')[0]);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // Start Edit entry
  const handleStartEdit = (entry) => {
    setEditingEntry(entry);
    const standardUnits = ['KG', 'Meters', 'Rolls', 'Bags', 'Cartons', 'Pcs', 'Liters'];
    const isStandard = standardUnits.includes(entry.unit);
    const isPayment = entry.entryType === 'payment' || (!entry.productName && (parseFloat(entry.paidAmount) || 0) > 0);

    setFormData({
      ...entry,
      entryType: isPayment ? 'payment' : 'inward',
      supplierName: entry.supplierName || '',
      date: entry.date || new Date().toISOString().split('T')[0],
      billNo: entry.billNo || '',
      productName: entry.productName || '',
      quantity: entry.quantity || '',
      rate: entry.rate || '',
      totalAmount: entry.totalAmount || '',
      paidAmount: entry.paidAmount || (isPayment ? entry.totalAmount : ''),
      paymentMode: entry.paymentMode || 'Cash',
      receiptNo: entry.receiptNo || entry.billNo || '',
      unit: isStandard ? (entry.unit || 'KG') : 'Custom',
      customUnit: isStandard ? '' : (entry.unit || ''),
      remarks: entry.remarks || ''
    });
    changeSubTab('new');
  };

  // Auto calculate Total Amount on Qty / Rate change
  const handleQtyRateChange = (field, val) => {
    const updated = { ...formData, [field]: val };
    const q = parseFloat(field === 'quantity' ? val : formData.quantity) || 0;
    const r = parseFloat(field === 'rate' ? val : formData.rate) || 0;
    if (q && r) {
      updated.totalAmount = (q * r).toFixed(0);
    }
    setFormData(updated);
  };

  const handleSubmitForm = (e) => {
    e.preventDefault();
    if (!formData.supplierName.trim()) {
      setFormError('Please enter or select Supplier / Company Name');
      return;
    }

    if (formData.entryType === 'inward') {
      if (!formData.productName.trim()) {
        setFormError('Please enter Product / Mal Description (e.g. Fabric, Ink, Paper)');
        return;
      }
      if (!formData.quantity) {
        setFormError('Please enter Quantity');
        return;
      }
    } else {
      // Payment validation
      if (!formData.paidAmount || parseFloat(formData.paidAmount) <= 0) {
        setFormError('Please enter valid Paid Amount');
        return;
      }
    }

    const finalUnit = formData.unit === 'Custom'
      ? (formData.customUnit.trim() || 'Unit')
      : formData.unit;

    let payload = {};

    if (formData.entryType === 'inward') {
      const q = parseFloat(formData.quantity) || 0;
      const r = parseFloat(formData.rate) || 0;
      const total = parseFloat(formData.totalAmount) || (q * r);

      payload = {
        ...formData,
        entryType: 'inward',
        quantity: q,
        rate: r,
        totalAmount: total,
        paidAmount: 0,
        unit: finalUnit
      };
    } else {
      // Payment Entry
      const paid = parseFloat(formData.paidAmount) || 0;
      payload = {
        ...formData,
        entryType: 'payment',
        productName: `Payment (${formData.paymentMode || 'Cash'})`,
        quantity: 0,
        rate: 0,
        totalAmount: 0,
        paidAmount: paid,
        unit: '',
        billNo: formData.receiptNo || formData.billNo || ''
      };
    }

    onSaveEntry(payload);
    setFormData(defaultForm);
    setEditingEntry(null);
    changeSubTab('list');
  };

  const formatNumber = (num) => {
    if (num === null || num === undefined || isNaN(num)) return '0';
    return Number(num).toLocaleString('en-US');
  };

  const formatDateDisplay = (dateStr) => {
    if (!dateStr) return '';
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    } catch (e) {}
    return dateStr;
  };

  const clampText = (str, maxChars = 80, fallback = '-') => {
    if (!str) return fallback;
    const trimmed = String(str).trim();
    if (!trimmed) return fallback;
    if (trimmed.length <= maxChars) return trimmed;
    return trimmed.substring(0, maxChars).trim() + '...';
  };

  // Date Range checking
  const isDateInRange = (dateStr) => {
    if (!dateStr) return false;
    if (datePreset === 'all') return true;

    if (datePreset === 'single') {
      return dateStr === singleDate;
    }

    const targetDate = new Date(dateStr + 'T00:00:00');
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (datePreset === 'today') return targetDate.getTime() === today.getTime();
    if (datePreset === 'yesterday') {
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      return targetDate.getTime() === yesterday.getTime();
    }
    if (datePreset === 'this-week') {
      const sevenDaysAgo = new Date(today);
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      return targetDate >= sevenDaysAgo && targetDate <= today;
    }
    if (datePreset === 'this-month') {
      return targetDate.getMonth() === today.getMonth() && targetDate.getFullYear() === today.getFullYear();
    }
    if (datePreset === 'custom') {
      if (fromDate) {
        const from = new Date(fromDate + 'T00:00:00');
        if (targetDate < from) return false;
      }
      if (toDate) {
        const to = new Date(toDate + 'T23:59:59');
        if (targetDate > to) return false;
      }
      return true;
    }
    return true;
  };

  // Normalized and filtered entries
  const { filteredEntries, stats, ledgerWithBalance } = useMemo(() => {
    // First, filter entries by Supplier, Type, Date, Search
    const list = supplierEntries.filter(entry => {
      const isPayment = entry.entryType === 'payment' || (!entry.productName && (parseFloat(entry.paidAmount) || 0) > 0);
      const eType = isPayment ? 'payment' : 'inward';

      if (filterType !== 'all' && filterType !== eType) return false;
      if (filterSupplier && entry.supplierName !== filterSupplier) return false;
      if (!isDateInRange(entry.date)) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const match =
          (entry.supplierName || '').toLowerCase().includes(q) ||
          (entry.productName || '').toLowerCase().includes(q) ||
          (entry.billNo || '').toLowerCase().includes(q) ||
          (entry.receiptNo || '').toLowerCase().includes(q) ||
          (entry.paymentMode || '').toLowerCase().includes(q) ||
          (entry.remarks || '').toLowerCase().includes(q);
        if (!match) return false;
      }

      return true;
    });

    // Chronological order for Ledger Balance calculations
    const sorted = [...list].sort((a, b) => new Date(a.date) - new Date(b.date));

    let running = 0;
    let totalPurchases = 0;
    let totalPaid = 0;

    const withBalance = sorted.map((e, idx) => {
      const isPayment = e.entryType === 'payment' || (!e.productName && (parseFloat(e.paidAmount) || 0) > 0);
      const inwardVal = isPayment ? 0 : (parseFloat(e.totalAmount) || 0);
      const paidVal = isPayment ? (parseFloat(e.paidAmount || e.totalAmount) || 0) : (parseFloat(e.paidAmount) || 0);

      totalPurchases += inwardVal;
      totalPaid += paidVal;
      running += (inwardVal - paidVal);

      return {
        ...e,
        isPayment,
        inwardVal,
        paidVal,
        runningBalance: running,
        originalIndex: idx
      };
    });

    return {
      filteredEntries: withBalance,
      ledgerWithBalance: withBalance,
      stats: {
        totalPurchases,
        totalPaid,
        totalBalance: totalPurchases - totalPaid
      }
    };
  }, [supplierEntries, search, filterSupplier, filterType, datePreset, singleDate, fromDate, toDate]);

  // Options
  const supplierOptions = [
    { value: '', label: 'All Suppliers / Companies' },
    ...suppliers.map(s => ({ value: s, label: s }))
  ];

  const typeOptions = [
    { value: 'all', label: 'All Transactions' },
    { value: 'inward', label: '📦 Inward (Purchases)' },
    { value: 'payment', label: '💵 Payments Made' }
  ];

  const datePresetOptions = [
    { value: 'all', label: 'All Dates' },
    { value: 'single', label: 'Specific Single Date' },
    { value: 'today', label: 'Today' },
    { value: 'yesterday', label: 'Yesterday' },
    { value: 'this-week', label: 'This Week' },
    { value: 'this-month', label: 'This Month' },
    { value: 'custom', label: 'Custom Date Range' }
  ];

  // Pagination for A4 landscape print preview (12 rows per page safely fits 1 page)
  const ROWS_PER_PAGE = 12;
  const pages = useMemo(() => {
    if (filteredEntries.length === 0) return [[]];
    const chunked = [];
    for (let i = 0; i < filteredEntries.length; i += ROWS_PER_PAGE) {
      chunked.push(filteredEntries.slice(i, i + ROWS_PER_PAGE));
    }
    return chunked;
  }, [filteredEntries]);

  // Print & Export handlers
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
    const safeTitle = filterSupplier
      ? `Supplier_${filterSupplier.replace(/[^a-zA-Z0-9_-]/g, '_')}_Khata_${new Date().toISOString().split('T')[0]}.pdf`
      : `Suppliers_Consolidated_Report_${new Date().toISOString().split('T')[0]}.pdf`;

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
    if (filteredEntries.length === 0) {
      alert('No records available to export.');
      return;
    }

    const rows = filteredEntries.map((e, idx) => ({
      'S.No': idx + 1,
      'Date': e.date || '',
      'Type': e.isPayment ? 'Payment' : 'Inward',
      'Supplier / Company': e.supplierName || '',
      'Product / Description': e.isPayment ? `Paid via ${e.paymentMode || 'Cash'}` : (e.productName || ''),
      'Bill / Ref #': e.billNo || e.receiptNo || '',
      'Quantity': e.isPayment ? '' : (e.quantity || ''),
      'Unit': e.isPayment ? '' : (e.unit || ''),
      'Rate (Rs.)': e.isPayment ? '' : (e.rate || ''),
      'Inward Amount (Rs.)': e.inwardVal || 0,
      'Paid Amount (Rs.)': e.paidVal || 0,
      'Balance (Rs.)': e.runningBalance !== undefined ? e.runningBalance : '',
      'Remarks': e.remarks || ''
    }));

    if (window.api && window.api.exportExcel) {
      const res = await window.api.exportExcel({
        title: filterSupplier ? `${filterSupplier}_Khata_Report` : 'Suppliers_Report',
        rows: rows
      });
      if (res.success) {
        alert('Excel file saved: ' + res.filePath);
      }
    }
  };

  // Render dedicated A4 Landscape Print Preview
  if (subTab === 'preview') {
    const todayStr = new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const periodLabel = datePreset === 'all'
      ? 'All Recorded Dates'
      : (datePreset === 'single'
          ? `Date: ${formatDateDisplay(singleDate)}`
          : (datePreset === 'custom' ? `${fromDate || 'Start'} to ${toDate || 'End'}` : datePreset));

    return (
      <div className="report-preview-wrapper">
        <div className="preview-toolbar no-print">
          <div className="flex items-center gap-3">
            <Button variant="secondary" size="sm" onClick={() => changeSubTab('list')}>
              <ArrowLeft size={15} />
              <span>Back to Entries</span>
            </Button>
            <div className="text-xs text-slate-600 pl-2 border-l border-slate-300">
              <strong>{filterSupplier ? `Khata: ${filterSupplier}` : 'Suppliers Roznamcha'}</strong> ({filteredEntries.length} records, {pages.length} {pages.length === 1 ? 'Page' : 'Pages'})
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
              <span>Print (Landscape)</span>
            </Button>
          </div>
        </div>

        <div className="pages-canvas">
          {pages.map((pageRows, pageIdx) => {
            const isLastPage = pageIdx === pages.length - 1;
            const startIdx = pageIdx * ROWS_PER_PAGE;

            return (
              <div key={pageIdx} className="a4-landscape-page">
                <div className="report-top-section">
                  <div className="report-header">
                    <span className="date-top">Generated: {todayStr}</span>
                    <span className="title-tag">
                      {filterSupplier ? 'SUPPLIER KHATA STATEMENT (LEDGER)' : 'SUPPLIERS DAILY INWARD & PAYMENT REPORT'}
                    </span>

                    <h1>{settings?.companyName || 'M.P. TEXTILE INDUSTRY'}</h1>
                    <p className="company-subtitle">{settings?.subtitle || 'SERVING THE TEXTILE INDUSTRY SINCE 1945'}</p>

                    <div className="report-sub-bar">
                      <div className="text-left">
                        <span className="text-[10px] uppercase font-bold text-slate-500">Account / Supplier:</span>
                        <div className="text-sm font-bold text-slate-900">
                          {filterSupplier ? filterSupplier.toUpperCase() : 'ALL SUPPLIERS / CONSOLIDATED REPORT'}
                        </div>
                      </div>
                      <div className="text-center">
                        <span className="text-[10px] uppercase font-bold text-slate-500">Filter Period:</span>
                        <div className="text-xs font-semibold text-slate-800">{periodLabel}</div>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] uppercase font-bold text-slate-500">Current Net Balance:</span>
                        <div className={`text-xs font-bold font-mono ${stats.totalBalance > 0 ? 'text-red-700' : 'text-slate-900'}`}>
                          Rs. {formatNumber(stats.totalBalance)}
                        </div>
                      </div>
                    </div>
                  </div>

                  <table className="report-table">
                    <thead>
                      <tr>
                        <th style={{ width: '32px' }}>#</th>
                        <th style={{ width: '70px' }}>Date</th>
                        <th style={{ width: '75px' }}>Type</th>
                        {!filterSupplier && <th style={{ width: '130px' }}>Supplier / Company</th>}
                        <th style={{ width: filterSupplier ? '160px' : '120px' }}>Product / Particulars</th>
                        <th style={{ width: '65px' }}>Bill / Ref #</th>
                        <th style={{ width: '75px' }}>Quantity</th>
                        <th style={{ width: '55px', textAlign: 'right' }}>Rate</th>
                        <th style={{ width: '85px', textAlign: 'right' }}>Inward Amount</th>
                        <th style={{ width: '85px', textAlign: 'right' }}>Paid Amount</th>
                        {filterSupplier && <th style={{ width: '85px', textAlign: 'right' }}>Balance</th>}
                        <th>Remarks</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pageRows.length === 0 ? (
                        <tr>
                          <td colSpan={filterSupplier ? 11 : 11} style={{ textAlign: 'center', padding: '30px', color: '#64748b' }}>
                            No entries found for selected criteria.
                          </td>
                        </tr>
                      ) : (
                        pageRows.map((entry, rIdx) => {
                          const isPay = entry.isPayment;
                          return (
                            <tr key={entry.id || rIdx}>
                              <td className="text-center font-mono">{startIdx + rIdx + 1}</td>
                              <td className="text-center whitespace-nowrap">{formatDateDisplay(entry.date)}</td>
                              <td className="text-center">
                                <span className={`text-[8px] font-bold uppercase px-1 py-0.5 rounded ${isPay ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'}`}>
                                  {isPay ? 'Payment' : 'Inward'}
                                </span>
                              </td>
                              {!filterSupplier && (
                                <td title={entry.supplierName}>
                                  <div className="report-cell-2lines font-bold">
                                    {clampText(entry.supplierName, 45)}
                                  </div>
                                </td>
                              )}
                              <td title={entry.isPayment ? `Paid via ${entry.paymentMode || 'Cash'}` : (entry.productName || '-')}>
                                <div className="report-cell-2lines">
                                  {entry.isPayment ? (
                                    <span className="text-slate-600 font-medium">Paid via {entry.paymentMode || 'Cash'}</span>
                                  ) : (
                                    clampText(entry.productName, 55)
                                  )}
                                </div>
                              </td>
                              <td className="text-center font-mono whitespace-nowrap">{entry.billNo || entry.receiptNo || '-'}</td>
                              <td className="font-semibold text-slate-800 text-center whitespace-nowrap">
                                {isPay ? '-' : `${formatNumber(entry.quantity)} ${entry.unit || ''}`}
                              </td>
                              <td className="text-right font-mono whitespace-nowrap">
                                {isPay || !entry.rate ? '-' : formatNumber(entry.rate)}
                              </td>
                              <td className="text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                                {entry.inwardVal ? `Rs. ${formatNumber(entry.inwardVal)}` : '-'}
                              </td>
                              <td className="text-right font-mono font-bold text-emerald-700 whitespace-nowrap">
                                {entry.paidVal ? `Rs. ${formatNumber(entry.paidVal)}` : '-'}
                              </td>
                              {filterSupplier && (
                                <td className={`text-right font-mono font-bold whitespace-nowrap ${entry.runningBalance > 0 ? 'text-red-700' : 'text-slate-900'}`}>
                                  Rs. {formatNumber(entry.runningBalance)}
                                </td>
                              )}
                              <td title={entry.remarks || ''}>
                                <div className="report-cell-2lines">
                                  {clampText(entry.remarks, 85, '')}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                    {isLastPage && (
                      <tfoot>
                        <tr className="tfoot-totals">
                          <td colSpan={filterSupplier ? 6 : 6} style={{ textAlign: 'right', fontWeight: 'bold' }}>
                            GRAND TOTALS:
                          </td>
                          <td colSpan={1}></td>
                          <td style={{ textAlign: 'right' }} className="font-bold font-mono">
                            Rs. {formatNumber(stats.totalPurchases)}
                          </td>
                          <td style={{ textAlign: 'right' }} className="font-bold font-mono text-emerald-700">
                            Rs. {formatNumber(stats.totalPaid)}
                          </td>
                          {filterSupplier && (
                            <td style={{ textAlign: 'right' }} className="font-bold font-mono text-red-700">
                              Rs. {formatNumber(stats.totalBalance)}
                            </td>
                          )}
                          <td></td>
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>

                <div className="report-bottom-section">
                  {isLastPage ? (
                    <div className="report-footer-section">
                      <div className="signatures-grid">
                        <div className="signature-box">
                          <div className="sig-line"></div>
                          <span>Prepared By</span>
                          <div className="sig-name">{settings?.defaultPreparedBy || 'Store Incharge'}</div>
                        </div>
                        <div className="signature-box">
                          <div className="sig-line"></div>
                          <span>Accounts / Verified</span>
                          <div className="sig-name">M.P. Textile Industry</div>
                        </div>
                        <div className="signature-box">
                          <div className="sig-line"></div>
                          <span>Authorized Signatory</span>
                          <div className="sig-name">Proprietor</div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="report-continuation-note">
                      * Continued on Page {pageIdx + 2}...
                    </div>
                  )}

                  <div className="report-page-footer">
                    <div>{settings?.companyName || 'M.P. TEXTILE INDUSTRY'} - SUPPLIER KHATA / ROZNAMCHA</div>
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

  return (
    <div className="space-y-4">
      {/* Top Header & Sub-Tabs Navigation */}
      <div className="flex flex-wrap items-center justify-between border-b border-border pb-3 gap-3">
        <div className="flex flex-wrap gap-2">
          <Button
            variant={subTab === 'list' ? 'default' : 'outline'}
            size="sm"
            onClick={() => changeSubTab('list')}
          >
            <FileText size={14} />
            <span>Roznamcha / All Transactions ({supplierEntries.length})</span>
          </Button>

          <Button
            variant={subTab === 'new' ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              setEditingEntry(null);
              setFormData(defaultForm);
              setFormError('');
              changeSubTab('new');
            }}
          >
            <PlusCircle size={14} />
            <span>{editingEntry ? 'Edit Entry' : 'Record New Entry (Inward / Payment)'}</span>
          </Button>

          <Button
            variant={subTab === 'directory' ? 'default' : 'outline'}
            size="sm"
            onClick={() => changeSubTab('directory')}
          >
            <Building2 size={14} />
            <span>Suppliers Directory & Khata Ledgers ({suppliers.length})</span>
          </Button>
        </div>

        {subTab === 'list' && (
          <Button
            variant="default"
            size="sm"
            onClick={() => changeSubTab('preview')}
            disabled={filteredEntries.length === 0}
          >
            <Printer size={14} />
            <span>Print Report (Landscape)</span>
          </Button>
        )}
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border border-border p-4 flex items-center justify-between shadow-xs">
          <div>
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              {filterSupplier ? `${filterSupplier} Entries` : 'Total Records'}
            </p>
            <p className="text-2xl font-bold text-foreground mt-1">{formatNumber(filteredEntries.length)}</p>
          </div>
          <div className="h-10 w-10 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-primary flex items-center justify-center">
            <Receipt size={20} />
          </div>
        </Card>

        <Card className="border border-border p-4 flex items-center justify-between shadow-xs">
          <div>
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Total Purchases (Inward)</p>
            <p className="text-2xl font-bold font-mono text-foreground mt-1">Rs. {formatNumber(stats.totalPurchases)}</p>
          </div>
          <div className="h-10 w-10 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600 flex items-center justify-center">
            <Truck size={20} />
          </div>
        </Card>

        <Card className="border border-border p-4 flex items-center justify-between shadow-xs">
          <div>
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Total Payments Given</p>
            <p className="text-2xl font-bold font-mono text-emerald-600 mt-1">Rs. {formatNumber(stats.totalPaid)}</p>
          </div>
          <div className="h-10 w-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center">
            <DollarSign size={20} />
          </div>
        </Card>

        <Card className="border border-border p-4 flex items-center justify-between shadow-xs">
          <div>
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              {filterSupplier ? 'Outstanding Khata Balance' : 'Net Balance Payable'}
            </p>
            <p className={`text-2xl font-bold font-mono mt-1 ${stats.totalBalance > 0 ? 'text-destructive' : 'text-foreground'}`}>
              Rs. {formatNumber(stats.totalBalance)}
            </p>
          </div>
          <div className="h-10 w-10 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600 flex items-center justify-center">
            <DollarSign size={20} />
          </div>
        </Card>
      </div>

      {/* VIEW 1: RECORD NEW ENTRY (MAAL INWARD VS PAYMENT DI) */}
      {subTab === 'new' && (
        <Card className="max-w-3xl mx-auto shadow-xs border border-border">
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle className="text-base font-bold text-foreground">
              {editingEntry ? 'Edit Supplier Transaction' : 'Record Supplier Transaction (Khata / Mal Entry)'}
            </CardTitle>
            <CardDescription>
              Select whether new goods (maal) arrived, or payment was paid to supplier
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-5">
            {formError && (
              <div className="mb-5 flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs font-semibold text-destructive animate-in fade-in">
                <AlertCircle size={15} />
                <span>{formError}</span>
              </div>
            )}

            {/* Entry Type Selector Tabs */}
            <div className="grid grid-cols-2 gap-3 mb-6 p-1 bg-muted rounded-lg">
              <button
                type="button"
                onClick={() => setFormData({ ...formData, entryType: 'inward' })}
                className={`py-2.5 px-4 rounded-md text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                  formData.entryType === 'inward'
                    ? 'bg-background text-primary shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <ArrowDownLeft size={16} className="text-blue-600" />
                <span>📦 Goods Inward (Purchase)</span>
              </button>

              <button
                type="button"
                onClick={() => setFormData({ ...formData, entryType: 'payment' })}
                className={`py-2.5 px-4 rounded-md text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                  formData.entryType === 'payment'
                    ? 'bg-background text-emerald-600 shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <ArrowUpRight size={16} className="text-emerald-600" />
                <span>💵 Payment to Supplier</span>
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="space-y-4">
              {/* Row 1: Supplier & Date */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <Label htmlFor="supplierName" required>Supplier / Company Name</Label>
                  <Input
                    id="supplierName"
                    list="suppliers-list"
                    placeholder="Enter or select supplier (e.g. Crown Inks, Pak Paper)"
                    value={formData.supplierName}
                    onChange={(e) => {
                      setFormData({ ...formData, supplierName: e.target.value });
                      if (formError) setFormError('');
                    }}
                    required
                  />
                  <datalist id="suppliers-list">
                    {suppliers.map((s, i) => (
                      <option key={i} value={s} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <Label htmlFor="date" required>
                    {formData.entryType === 'inward' ? 'Receiving Date' : 'Payment Date'}
                  </Label>
                  <Input
                    type="date"
                    id="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    required
                  />
                </div>
              </div>

              {/* DYNAMIC FIELDS: MAAL INWARD */}
              {formData.entryType === 'inward' && (
                <div className="space-y-4 pt-2">
                  {/* Product & Bill No */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-2">
                      <Label htmlFor="productName" required>Product / Mal Description</Label>
                      <Input
                        id="productName"
                        placeholder="e.g. Heat Transfer Paper, Plastisol Ink, Chemical"
                        value={formData.productName}
                        onChange={(e) => {
                          setFormData({ ...formData, productName: e.target.value });
                          if (formError) setFormError('');
                        }}
                        required
                      />
                    </div>

                    <div>
                      <Label htmlFor="billNo">Bill / Bilty / Challan #</Label>
                      <Input
                        id="billNo"
                        placeholder="e.g. INV-104 (Optional)"
                        value={formData.billNo}
                        onChange={(e) => setFormData({ ...formData, billNo: e.target.value })}
                      />
                    </div>
                  </div>

                  {/* Quantity, Unit, Rate, Total Amount */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <Label htmlFor="quantity" required>Quantity</Label>
                      <Input
                        type="number"
                        id="quantity"
                        min="0"
                        step="any"
                        placeholder="e.g. 50"
                        value={formData.quantity}
                        onChange={(e) => handleQtyRateChange('quantity', e.target.value)}
                        required
                      />
                    </div>

                    <div>
                      <Label htmlFor="unit">Unit</Label>
                      <Select
                        id="unit"
                        value={formData.unit}
                        onChange={(val) => setFormData({ ...formData, unit: val })}
                        options={['KG', 'Meters', 'Rolls', 'Bags', 'Cartons', 'Pcs', 'Liters', 'Custom']}
                        searchable={false}
                      />
                    </div>

                    <div>
                      <Label htmlFor="rate">Rate per Unit (Rs.)</Label>
                      <Input
                        type="number"
                        id="rate"
                        min="0"
                        step="any"
                        placeholder="e.g. 1200"
                        value={formData.rate}
                        onChange={(e) => handleQtyRateChange('rate', e.target.value)}
                      />
                    </div>

                    <div>
                      <Label htmlFor="totalAmount">Total Mal Amount (Rs.)</Label>
                      <Input
                        type="number"
                        id="totalAmount"
                        min="0"
                        step="any"
                        placeholder="e.g. 60000"
                        value={formData.totalAmount}
                        onChange={(e) => setFormData({ ...formData, totalAmount: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  {formData.unit === 'Custom' && (
                    <div className="p-3 bg-muted/40 border border-border rounded-lg animate-in fade-in">
                      <Label htmlFor="customUnit" required>Type Custom Unit Name</Label>
                      <Input
                        id="customUnit"
                        placeholder="e.g. Cones, Bundles, Sets, Sheets"
                        value={formData.customUnit}
                        onChange={(e) => setFormData({ ...formData, customUnit: e.target.value })}
                        required
                      />
                    </div>
                  )}
                </div>
              )}

              {/* DYNAMIC FIELDS: PAYMENT PAID */}
              {formData.entryType === 'payment' && (
                <div className="space-y-4 pt-2">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="paidAmount" required>Amount Paid (Rs.)</Label>
                      <Input
                        type="number"
                        id="paidAmount"
                        min="0"
                        step="any"
                        placeholder="e.g. 50000"
                        value={formData.paidAmount}
                        onChange={(e) => {
                          setFormData({ ...formData, paidAmount: e.target.value });
                          if (formError) setFormError('');
                        }}
                        className="font-mono font-bold text-emerald-700"
                        required
                      />
                    </div>

                    <div>
                      <Label htmlFor="paymentMode">Payment Mode</Label>
                      <Select
                        id="paymentMode"
                        value={formData.paymentMode}
                        onChange={(val) => setFormData({ ...formData, paymentMode: val })}
                        options={['Cash', 'Bank Transfer', 'Cheque', 'Online (EasyPaisa / JazzCash)']}
                        searchable={false}
                      />
                    </div>

                    <div>
                      <Label htmlFor="receiptNo">Receipt / Cheque / Ref #</Label>
                      <Input
                        id="receiptNo"
                        placeholder="e.g. Cheque # 9921 / Ref (Optional)"
                        value={formData.receiptNo}
                        onChange={(e) => setFormData({ ...formData, receiptNo: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Remarks */}
              <div>
                <Label htmlFor="remarks">Remarks / Description</Label>
                <Textarea
                  id="remarks"
                  rows={2}
                  placeholder={
                    formData.entryType === 'inward'
                      ? 'e.g. Goods received in good condition, bill verified'
                      : 'e.g. Paid via online transfer against bill #104'
                  }
                  value={formData.remarks}
                  onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                />
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3 pt-3 border-t border-border">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setFormData(defaultForm);
                    setEditingEntry(null);
                    changeSubTab('list');
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="default">
                  {editingEntry ? 'Update Transaction' : (formData.entryType === 'inward' ? 'Save Inward Entry' : 'Record Payment')}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* VIEW 2: ROZNAMCHA / TRANSACTIONS LIST */}
      {subTab === 'list' && (
        <div className="space-y-4">
          {/* Active Supplier Filter Banner */}
          {filterSupplier && (
            <div className="flex items-center justify-between p-3 bg-primary/10 border border-primary/20 rounded-lg text-xs">
              <div className="flex items-center gap-2">
                <Building2 size={16} className="text-primary" />
                <span className="text-muted-foreground">Showing Khata Ledger for:</span>
                <span className="font-bold text-foreground text-sm">{filterSupplier}</span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setFilterSupplier('')}
                  className="h-7 text-xs"
                >
                  Show All Suppliers
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => changeSubTab('preview')}
                  className="h-7 text-xs"
                >
                  <Printer size={13} />
                  <span>Print Supplier Khata</span>
                </Button>
              </div>
            </div>
          )}

          {/* Filter Bar Card */}
          <Card className="shadow-xs border border-border">
            <CardContent className="p-3.5 space-y-3">
              <div className="flex flex-wrap gap-2.5 items-center justify-between">
                {/* Search */}
                <div className="relative flex-1 min-w-[240px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={15} />
                  <input
                    type="text"
                    placeholder="Search Supplier, Product / Mal, Bill, Cheque #..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 text-xs rounded-md border border-input bg-background placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  />
                </div>

                {/* Filter Type */}
                <div className="w-48">
                  <Select
                    options={typeOptions}
                    value={filterType}
                    onChange={(val) => setFilterType(val)}
                    placeholder="All Types"
                  />
                </div>

                {/* Filter Supplier */}
                <div className="w-52">
                  <Select
                    options={supplierOptions}
                    value={filterSupplier}
                    onChange={(val) => setFilterSupplier(val)}
                    placeholder="All Suppliers"
                  />
                </div>

                {/* Date Presets */}
                <div className="w-44">
                  <Select
                    options={datePresetOptions}
                    value={datePreset}
                    onChange={(val) => setDatePreset(val)}
                    placeholder="Date Filter"
                  />
                </div>

                {/* Reset */}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearch('');
                    setFilterSupplier('');
                    setFilterType('all');
                    setDatePreset('all');
                    setFromDate('');
                    setToDate('');
                  }}
                  title="Reset Filters"
                >
                  <RotateCcw size={13} />
                  <span>Reset</span>
                </Button>
              </div>

              {/* Conditional Date Pickers */}
              {datePreset === 'single' && (
                <div className="flex items-center gap-3 pt-2 border-t border-border animate-in fade-in">
                  <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                    <Calendar size={14} className="text-primary" />
                    Select Specific Date:
                  </span>
                  <Input
                    type="date"
                    value={singleDate}
                    onChange={(e) => setSingleDate(e.target.value)}
                    className="w-48 h-8 text-xs font-semibold"
                  />
                  <span className="text-xs text-muted-foreground">
                    Filtering all transactions on {formatDateDisplay(singleDate)}
                  </span>
                </div>
              )}

              {datePreset === 'custom' && (
                <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-border animate-in fade-in">
                  <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                    <Calendar size={14} className="text-primary" />
                    From Date:
                  </span>
                  <Input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="w-44 h-8 text-xs"
                  />
                  <span className="text-xs font-semibold text-muted-foreground">To Date:</span>
                  <Input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="w-44 h-8 text-xs"
                  />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Table Card */}
          <Card className="shadow-xs border border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-border bg-muted/50 text-muted-foreground font-semibold">
                    <th className="py-2.5 px-3 w-10 text-center">#</th>
                    <th className="py-2.5 px-3 w-24">Date</th>
                    <th className="py-2.5 px-3 w-32 min-w-[120px] text-center">Type</th>
                    <th className="py-2.5 px-3 min-w-[160px]">Supplier / Company</th>
                    <th className="py-2.5 px-3 min-w-[180px]">Product / Particulars</th>
                    <th className="py-2.5 px-3 w-28">Bill / Ref #</th>
                    <th className="py-2.5 px-3 w-28">Qty & Unit</th>
                    <th className="py-2.5 px-3 w-24 text-right">Rate</th>
                    <th className="py-2.5 px-3 w-32 text-right">Inward Amount</th>
                    <th className="py-2.5 px-3 w-32 text-right">Paid Amount</th>
                    {filterSupplier && <th className="py-2.5 px-3 w-32 text-right">Balance</th>}
                    <th className="py-2.5 px-3 min-w-[130px]">Remarks</th>
                    <th className="py-2.5 px-3 w-24 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredEntries.length === 0 ? (
                    <tr>
                      <td colSpan={filterSupplier ? 13 : 12} className="py-12 text-center text-muted-foreground">
                        <Truck className="mx-auto h-8 w-8 text-muted-foreground/40 mb-2" />
                        No transactions found for the selected criteria. Click "Record New Entry" to add one.
                      </td>
                    </tr>
                  ) : (
                    filteredEntries.map((e, idx) => {
                      const isPay = e.isPayment;
                      return (
                        <tr key={e.id || idx} className="hover:bg-muted/30 transition-colors">
                          <td className="py-2.5 px-3 text-center text-muted-foreground font-mono">{idx + 1}</td>
                          <td className="py-2.5 px-3 whitespace-nowrap text-muted-foreground font-medium">
                            {formatDateDisplay(e.date)}
                          </td>
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            {isPay ? (
                              <Badge variant="outline" className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold whitespace-nowrap bg-emerald-50 text-emerald-700 border-emerald-200">
                                <ArrowUpRight size={13} />
                                <span>Payment</span>
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold whitespace-nowrap bg-blue-50 text-blue-700 border-blue-200">
                                <ArrowDownLeft size={13} />
                                <span>Inward</span>
                              </Badge>
                            )}
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-foreground">
                            {e.supplierName}
                          </td>
                          <td className="py-2.5 px-3 text-foreground">
                            {isPay ? (
                              <span className="text-muted-foreground font-medium">
                                Paid via <strong className="text-foreground">{e.paymentMode || 'Cash'}</strong>
                              </span>
                            ) : (
                              <span className="font-medium text-foreground">{e.productName}</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap font-mono text-foreground">
                            {e.billNo || e.receiptNo || '-'}
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-foreground">
                            {isPay ? '-' : `${formatNumber(e.quantity)} ${e.unit || ''}`}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-muted-foreground">
                            {isPay || !e.rate ? '-' : formatNumber(e.rate)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold text-foreground">
                            {e.inwardVal ? `Rs. ${formatNumber(e.inwardVal)}` : '-'}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-600">
                            {e.paidVal ? `Rs. ${formatNumber(e.paidVal)}` : '-'}
                          </td>
                          {filterSupplier && (
                            <td className={`py-2.5 px-3 text-right font-mono font-bold ${e.runningBalance > 0 ? 'text-destructive' : 'text-foreground'}`}>
                              Rs. {formatNumber(e.runningBalance)}
                            </td>
                          )}
                          <td className="py-2.5 px-3 text-muted-foreground text-[11px]" title={e.remarks || ''}>
                            {e.remarks || '-'}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <div className="inline-flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-muted-foreground hover:text-foreground"
                                onClick={() => handleStartEdit(e)}
                                title="Edit Entry"
                              >
                                <Pencil size={13} />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-muted-foreground hover:text-destructive"
                                onClick={() => onDeleteEntry(e)}
                                title="Delete Entry"
                              >
                                <Trash2 size={13} />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
                {filteredEntries.length > 0 && (
                  <tfoot>
                    <tr className="border-t-2 border-border bg-muted/60 font-bold">
                      <td colSpan={7} className="py-3 px-3 text-right text-xs uppercase tracking-wider text-foreground">
                        Grand Totals:
                      </td>
                      <td className="py-3 px-3"></td>
                      <td className="py-3 px-3 text-right font-mono text-xs font-bold text-foreground">
                        Rs. {formatNumber(stats.totalPurchases)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs text-emerald-600 font-bold">
                        Rs. {formatNumber(stats.totalPaid)}
                      </td>
                      {filterSupplier && (
                        <td className={`py-3 px-3 text-right font-mono text-xs font-bold ${stats.totalBalance > 0 ? 'text-destructive' : 'text-foreground'}`}>
                          Rs. {formatNumber(stats.totalBalance)}
                        </td>
                      )}
                      <td colSpan={2}></td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* VIEW 3: SUPPLIERS DIRECTORY & KHATA SUMMARY */}
      {subTab === 'directory' && (() => {
        const filteredDirectorySuppliers = suppliers.filter(sup => {
          if (!directorySearch.trim()) return true;
          return sup.toLowerCase().includes(directorySearch.toLowerCase().trim());
        });

        return (
          <div className="space-y-4">
            <Card className="shadow-xs border border-border overflow-hidden">
              <CardHeader className="pb-3 border-b border-border bg-muted/20">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-base font-bold text-foreground">
                      Suppliers Directory & Account Balances
                    </CardTitle>
                    <CardDescription>
                      Summary of all suppliers, total purchases, payments, and current payable khata balance ({filteredDirectorySuppliers.length})
                    </CardDescription>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div className="relative w-64">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
                      <input
                        type="text"
                        placeholder="Search supplier / company name..."
                        value={directorySearch}
                        onChange={(e) => setDirectorySearch(e.target.value)}
                        className="w-full pl-9 pr-3 py-1.5 text-xs rounded-md border border-input bg-background placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                      />
                    </div>

                    <Button
                      variant="default"
                      size="sm"
                      onClick={() => {
                        setEditingEntry(null);
                        setFormData(defaultForm);
                        changeSubTab('new');
                      }}
                    >
                      <PlusCircle size={14} />
                      <span>Record Transaction</span>
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-border bg-muted/50 text-muted-foreground font-semibold">
                      <th className="py-2.5 px-4 w-12 text-center">#</th>
                      <th className="py-2.5 px-4">Supplier / Company Name</th>
                      <th className="py-2.5 px-4 text-center">Total Entries</th>
                      <th className="py-2.5 px-4 text-right">Total Purchases (Inward)</th>
                      <th className="py-2.5 px-4 text-right">Total Paid</th>
                      <th className="py-2.5 px-4 text-right">Net Payable Balance</th>
                      <th className="py-2.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredDirectorySuppliers.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-muted-foreground">
                          <Truck className="mx-auto h-8 w-8 text-muted-foreground/40 mb-2" />
                          {directorySearch ? `No suppliers match "${directorySearch}".` : 'No suppliers registered yet.'}
                        </td>
                      </tr>
                    ) : (
                      filteredDirectorySuppliers.map((sup, idx) => {
                      const supEntries = supplierEntries.filter(e => e.supplierName === sup);
                      let totalVal = 0;
                      let totalPd = 0;

                      supEntries.forEach(e => {
                        const isPay = e.entryType === 'payment' || (!e.productName && (parseFloat(e.paidAmount) || 0) > 0);
                        if (isPay) {
                          totalPd += parseFloat(e.paidAmount || e.totalAmount) || 0;
                        } else {
                          totalVal += parseFloat(e.totalAmount) || 0;
                          totalPd += parseFloat(e.paidAmount) || 0;
                        }
                      });

                      const bal = totalVal - totalPd;

                      return (
                        <tr key={idx} className="hover:bg-muted/30 transition-colors">
                          <td className="py-2.5 px-4 text-center text-muted-foreground font-mono">{idx + 1}</td>
                          <td className="py-2.5 px-4">
                            <span className="font-bold text-foreground text-sm">{sup}</span>
                          </td>
                          <td className="py-2.5 px-4 text-center">
                            <Badge variant="secondary" className="font-semibold text-[11px]">
                              {supEntries.length} Transactions
                            </Badge>
                          </td>
                          <td className="py-2.5 px-4 font-mono font-bold text-foreground text-right">
                            Rs. {formatNumber(totalVal)}
                          </td>
                          <td className="py-2.5 px-4 font-mono font-medium text-emerald-600 text-right">
                            Rs. {formatNumber(totalPd)}
                          </td>
                          <td className="py-2.5 px-4 font-mono font-bold text-right">
                            <span className={bal > 0 ? 'text-destructive font-black' : 'text-foreground'}>
                              Rs. {formatNumber(bal)}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setFilterSupplier(sup);
                                  changeSubTab('list');
                                }}
                                className="h-8 text-xs gap-1"
                                title="View Ledger"
                              >
                                <FileText size={13} />
                                <span>Khata</span>
                              </Button>
                              <Button
                                variant="default"
                                size="sm"
                                onClick={() => {
                                  setFilterSupplier(sup);
                                  changeSubTab('preview');
                                }}
                                className="h-8 text-xs gap-1"
                                title="Print Statement"
                              >
                                <Printer size={13} />
                                <span>Print</span>
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                onClick={() => onDeleteSupplier(sup)}
                                title="Delete Supplier"
                              >
                                <Trash2 size={14} />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
        );
      })()}
    </div>
  );
}
