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
  FileDown
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input, Textarea } from '../ui/Input';
import { Label } from '../ui/Label';
import { Select } from '../ui/Select';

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
  const [subTab, setSubTab] = useState('list'); // 'list', 'new', 'directory', 'reports', 'preview'
  const [editingEntry, setEditingEntry] = useState(null);

  const changeSubTab = (newTab) => {
    setSubTab(newTab);
    if (onPreviewToggle) {
      onPreviewToggle(newTab === 'preview');
    }
  };

  // Form State
  const defaultForm = {
    id: '',
    supplierName: '',
    productName: '',
    quantity: '',
    unit: 'KG',
    customUnit: '',
    rate: '',
    totalAmount: '',
    date: new Date().toISOString().split('T')[0],
    billNo: '',
    paidAmount: '',
    paymentDate: '',
    remarks: ''
  };

  const [formData, setFormData] = useState(defaultForm);

  // Filter state for entries list & reports
  const [search, setSearch] = useState('');
  const [filterSupplier, setFilterSupplier] = useState('');
  const [datePreset, setDatePreset] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // Handle Edit entry
  const handleStartEdit = (entry) => {
    setEditingEntry(entry);
    const standardUnits = ['KG', 'Meters', 'Rolls', 'Bags', 'Cartons', 'Pcs', 'Liters'];
    const isStandard = standardUnits.includes(entry.unit);
    setFormData({
      ...entry,
      quantity: entry.quantity || '',
      rate: entry.rate || '',
      totalAmount: entry.totalAmount || '',
      paidAmount: entry.paidAmount || '',
      unit: isStandard ? entry.unit : 'Custom',
      customUnit: isStandard ? '' : entry.unit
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
      alert('Please enter or select Supplier / Company Name');
      return;
    }
    if (!formData.productName.trim()) {
      alert('Please enter Product Name (e.g. Inks, Paper, Chemical)');
      return;
    }
    if (!formData.quantity) {
      alert('Please enter Quantity');
      return;
    }

    const finalUnit = formData.unit === 'Custom'
      ? (formData.customUnit.trim() || 'Unit')
      : formData.unit;

    const q = parseFloat(formData.quantity) || 0;
    const r = parseFloat(formData.rate) || 0;
    const total = parseFloat(formData.totalAmount) || (q * r);
    const paid = parseFloat(formData.paidAmount) || 0;
    const balance = Math.max(0, total - paid);

    const payload = {
      ...formData,
      quantity: q,
      rate: r,
      totalAmount: total,
      paidAmount: paid,
      balanceAmount: balance,
      unit: finalUnit
    };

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

  // Filter entries
  const isDateInRange = (dateStr) => {
    if (!dateStr) return false;
    if (datePreset === 'all') return true;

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

  const filteredEntries = useMemo(() => {
    return supplierEntries.filter(entry => {
      if (search.trim()) {
        const q = search.toLowerCase();
        const match =
          (entry.supplierName || '').toLowerCase().includes(q) ||
          (entry.productName || '').toLowerCase().includes(q) ||
          (entry.billNo || '').toLowerCase().includes(q) ||
          (entry.remarks || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      if (filterSupplier && entry.supplierName !== filterSupplier) return false;
      if (!isDateInRange(entry.date)) return false;
      return true;
    });
  }, [supplierEntries, search, filterSupplier, datePreset, fromDate, toDate]);

  // Overall calculations
  const stats = useMemo(() => {
    let totalPurchases = 0;
    let totalPaid = 0;
    let totalBalance = 0;
    filteredEntries.forEach(e => {
      totalPurchases += (parseFloat(e.totalAmount) || 0);
      totalPaid += (parseFloat(e.paidAmount) || 0);
      totalBalance += (parseFloat(e.balanceAmount) || 0);
    });
    return { totalPurchases, totalPaid, totalBalance };
  }, [filteredEntries]);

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

  const supplierOptions = [
    { value: '', label: 'All Suppliers' },
    ...suppliers.map(s => ({ value: s, label: s }))
  ];

  const datePresetOptions = [
    { value: 'all', label: 'All Dates' },
    { value: 'today', label: 'Today' },
    { value: 'yesterday', label: 'Yesterday' },
    { value: 'this-week', label: 'This Week' },
    { value: 'this-month', label: 'This Month' },
    { value: 'custom', label: 'Custom Range' }
  ];

  // Print & Export handlers
  const handlePrint = () => {
    document.body.classList.remove('printing-slip');
    if (window.api && window.api.printPage) {
      window.api.printPage({ landscape: true, pageSize: 'A4' });
    } else {
      window.print();
    }
  };

  const handleSavePDF = async () => {
    document.body.classList.remove('printing-slip');
    const safeTitle = filterSupplier
      ? `Supplier_${filterSupplier.replace(/[^a-zA-Z0-9_-]/g, '_')}_Khata_${new Date().toISOString().split('T')[0]}.pdf`
      : `Suppliers_Consolidated_Report_${new Date().toISOString().split('T')[0]}.pdf`;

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
  };

  const handleExportExcel = async () => {
    if (filteredEntries.length === 0) {
      alert('No records available to export.');
      return;
    }
    const rows = filteredEntries.map((e, idx) => ({
      'S.No': idx + 1,
      'Date': e.date || '',
      'Bill / Inv #': e.billNo || '',
      'Supplier / Company': e.supplierName || '',
      'Product / Item': e.productName || '',
      'Quantity': e.quantity || 0,
      'Unit': e.unit || '',
      'Rate (Rs.)': e.rate || 0,
      'Total Amount (Rs.)': e.totalAmount || 0,
      'Paid Amount (Rs.)': e.paidAmount || 0,
      'Balance (Rs.)': e.balanceAmount || 0,
      'Payment Date': e.paymentDate || '',
      'Remarks': e.remarks || ''
    }));

    if (window.api && window.api.exportExcel) {
      const res = await window.api.exportExcel({
        title: filterSupplier ? `${filterSupplier}_Khata_Report` : 'All_Suppliers_Inward_Report',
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
    const periodLabel = datePreset === 'all' ? 'All Recorded Dates' : (datePreset === 'custom' ? `${fromDate || 'Start'} to ${toDate || 'End'}` : datePreset);

    return (
      <div className="report-preview-wrapper">
        <div className="preview-toolbar no-print">
          <div className="flex items-center gap-3">
            <Button variant="secondary" size="sm" onClick={() => changeSubTab('list')}>
              <ArrowLeft size={15} />
              <span>Back to Inward List</span>
            </Button>
            <div className="text-xs text-slate-600 pl-2 border-l border-slate-300">
              <strong>Previewing Supplier Khata:</strong> {filterSupplier || 'All Suppliers Consolidated'} ({filteredEntries.length} entries, {pages.length} {pages.length === 1 ? 'Page' : 'Pages'})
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
                <div className="report-header">
                  <span className="date-top">Generated: {todayStr}</span>
                  <span className="title-tag">
                    {filterSupplier ? 'SUPPLIER KHATA STATEMENT' : 'SUPPLIERS CONSOLIDATED INWARD'}
                  </span>

                  <h1>{settings?.companyName || 'M.P. TEXTILE INDUSTRY'}</h1>
                  <p className="company-subtitle">{settings?.subtitle || 'SERVING THE TEXTILE INDUSTRY SINCE 1945'}</p>

                  <div className="report-sub-bar">
                    <div className="text-left">
                      <span className="text-[10px] uppercase font-bold text-slate-500">Supplier / Company:</span>
                      <div className="text-sm font-bold text-slate-900">
                        {filterSupplier ? filterSupplier.toUpperCase() : 'ALL SUPPLIERS / CONSOLIDATED REPORT'}
                      </div>
                    </div>
                    <div className="text-center">
                      <span className="text-[10px] uppercase font-bold text-slate-500">Date Range:</span>
                      <div className="text-xs font-semibold text-slate-800">{periodLabel}</div>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] uppercase font-bold text-slate-500">Status:</span>
                      <div className="text-xs font-semibold text-slate-800">
                        Total: {filteredEntries.length} Inwards | Page {pageIdx + 1} of {pages.length}
                      </div>
                    </div>
                  </div>
                </div>

                <table className="report-table">
                  <thead>
                    <tr>
                      <th style={{ width: '32px' }}>#</th>
                      <th style={{ width: '75px' }}>Date</th>
                      <th style={{ width: '70px' }}>Bill / Inv #</th>
                      <th style={{ width: '140px' }}>Supplier / Company</th>
                      <th style={{ width: '130px' }}>Product / Mal</th>
                      <th style={{ width: '80px' }}>Quantity</th>
                      <th style={{ width: '65px', textAlign: 'right' }}>Rate (Rs.)</th>
                      <th style={{ width: '85px', textAlign: 'right' }}>Total Amount</th>
                      <th style={{ width: '85px', textAlign: 'right' }}>Paid (Rs.)</th>
                      <th style={{ width: '85px', textAlign: 'right' }}>Balance (Rs.)</th>
                      <th style={{ width: '80px' }}>Payment Date</th>
                      <th>Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageRows.length === 0 ? (
                      <tr>
                        <td colSpan={12} style={{ textAlign: 'center', padding: '30px', color: '#64748b' }}>
                          No supplier inward entries found.
                        </td>
                      </tr>
                    ) : (
                      pageRows.map((entry, rIdx) => (
                        <tr key={entry.id || rIdx}>
                          <td className="text-center font-mono">{startIdx + rIdx + 1}</td>
                          <td className="text-center whitespace-nowrap">{formatDateDisplay(entry.date)}</td>
                          <td className="text-center font-mono">{entry.billNo || '-'}</td>
                          <td><strong>{entry.supplierName || '-'}</strong></td>
                          <td>{entry.productName || '-'}</td>
                          <td className="font-semibold text-slate-800">
                            {formatNumber(entry.quantity)} {entry.unit}
                          </td>
                          <td className="text-right font-mono">
                            {entry.rate ? formatNumber(entry.rate) : '-'}
                          </td>
                          <td className="text-right font-mono font-bold">
                            Rs. {formatNumber(entry.totalAmount)}
                          </td>
                          <td className="text-right font-mono text-slate-700">
                            {entry.paidAmount ? `Rs. ${formatNumber(entry.paidAmount)}` : 'Rs. 0'}
                          </td>
                          <td className="text-right font-mono font-bold text-slate-900">
                            Rs. {formatNumber(entry.balanceAmount)}
                          </td>
                          <td className="text-center text-xs whitespace-nowrap">
                            {entry.paymentDate ? formatDateDisplay(entry.paymentDate) : '-'}
                          </td>
                          <td className="text-xs">{entry.remarks || ''}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                  {isLastPage && (
                    <tfoot>
                      <tr className="tfoot-totals">
                        <td colSpan={7} style={{ textAlign: 'right', fontWeight: 'bold' }}>
                          GRAND TOTALS:
                        </td>
                        <td style={{ textAlign: 'right' }} className="font-bold font-mono">
                          Rs. {formatNumber(stats.totalPurchases)}
                        </td>
                        <td style={{ textAlign: 'right' }} className="font-bold font-mono">
                          Rs. {formatNumber(stats.totalPaid)}
                        </td>
                        <td style={{ textAlign: 'right' }} className="font-bold font-mono">
                          Rs. {formatNumber(stats.totalBalance)}
                        </td>
                        <td colSpan={2}></td>
                      </tr>
                    </tfoot>
                  )}
                </table>

                {isLastPage && (
                  <div className="report-footer-section">
                    <div className="signatures-grid">
                      <div className="signature-box">
                        <div className="sig-line"></div>
                        <span>Received By</span>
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
                )}

                <div className="page-number-footer">
                  Page {pageIdx + 1} of {pages.length}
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
      {/* Sub Tabs Navigation */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
        <div className="flex gap-2">
          <Button
            variant={subTab === 'list' ? 'default' : 'secondary'}
            size="sm"
            onClick={() => changeSubTab('list')}
          >
            <FileText size={14} />
            <span>Mal Inward Entries ({supplierEntries.length})</span>
          </Button>

          <Button
            variant={subTab === 'new' ? 'default' : 'secondary'}
            size="sm"
            onClick={() => {
              setEditingEntry(null);
              setFormData(defaultForm);
              changeSubTab('new');
            }}
          >
            <PlusCircle size={14} />
            <span>{editingEntry ? 'Edit Purchase Entry' : 'Record New Inward / Purchase'}</span>
          </Button>

          <Button
            variant={subTab === 'directory' ? 'default' : 'secondary'}
            size="sm"
            onClick={() => changeSubTab('directory')}
          >
            <Truck size={14} />
            <span>Suppliers Directory & Khata</span>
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
            <span>Print Report</span>
          </Button>
        )}
      </div>

      {/* Overview Stat Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-info">
            <h4>Total Inwards / Bills</h4>
            <div className="stat-number">{formatNumber(filteredEntries.length)}</div>
          </div>
          <div className="stat-icon blue"><FileText size={20} /></div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <h4>Total Mal Value</h4>
            <div className="stat-number">Rs. {formatNumber(stats.totalPurchases)}</div>
          </div>
          <div className="stat-icon green"><DollarSign size={20} /></div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <h4>Paid Amount</h4>
            <div className="stat-number">Rs. {formatNumber(stats.totalPaid)}</div>
          </div>
          <div className="stat-icon purple"><DollarSign size={20} /></div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <h4>Pending Balance</h4>
            <div className="stat-number" style={{ color: stats.totalBalance > 0 ? '#b91c1c' : '#1e293b' }}>
              Rs. {formatNumber(stats.totalBalance)}
            </div>
          </div>
          <div className="stat-icon orange"><DollarSign size={20} /></div>
        </div>
      </div>

      {/* VIEW 1: NEW / EDIT INWARD FORM */}
      {subTab === 'new' && (
        <Card className="max-w-4xl mx-auto">
          <CardHeader>
            <CardTitle>{editingEntry ? 'Edit Supplier Inward Entry' : 'Record Supplier Mal / Product Inward'}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmitForm} className="space-y-4">
              {/* Row 1: Supplier Name & Date */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <Label htmlFor="supplierName" required>Supplier / Company Name</Label>
                  <input
                    id="supplierName"
                    list="suppliers-list"
                    className="input-ui"
                    placeholder="Enter or select supplier (e.g. Crown Inks, Pak Paper)"
                    value={formData.supplierName}
                    onChange={(e) => setFormData({ ...formData, supplierName: e.target.value })}
                    required
                  />
                  <datalist id="suppliers-list">
                    {suppliers.map((s, i) => (
                      <option key={i} value={s} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <Label htmlFor="date" required>Receiving Date</Label>
                  <Input
                    type="date"
                    id="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    required
                  />
                </div>
              </div>

              {/* Row 2: Product, Quantity, Unit */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="md:col-span-2">
                  <Label htmlFor="productName" required>Product / Mal Description</Label>
                  <Input
                    id="productName"
                    placeholder="e.g. Heat Transfer Paper, Plastisol Ink, Fabric"
                    value={formData.productName}
                    onChange={(e) => setFormData({ ...formData, productName: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="quantity" required>Quantity</Label>
                  <Input
                    type="number"
                    id="quantity"
                    min="0"
                    step="any"
                    placeholder="e.g. 25"
                    value={formData.quantity}
                    onChange={(e) => handleQtyRateChange('quantity', e.target.value)}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="unit">Unit</Label>
                  <select
                    id="unit"
                    className="select-ui"
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                  >
                    <option value="KG">KG</option>
                    <option value="Meters">Meters</option>
                    <option value="Rolls">Rolls</option>
                    <option value="Bags">Bags</option>
                    <option value="Cartons">Cartons</option>
                    <option value="Pcs">Pcs</option>
                    <option value="Liters">Liters</option>
                    <option value="Custom">Custom / Other Unit...</option>
                  </select>
                </div>
              </div>

              {formData.unit === 'Custom' && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-md">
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

              {/* Row 3: Rate, Total Amount, Bill # */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="rate">Rate per Unit (Rs.)</Label>
                  <Input
                    type="number"
                    id="rate"
                    min="0"
                    step="any"
                    placeholder="e.g. 1500"
                    value={formData.rate}
                    onChange={(e) => handleQtyRateChange('rate', e.target.value)}
                  />
                </div>

                <div>
                  <Label htmlFor="totalAmount">Total Amount (Rs.)</Label>
                  <Input
                    type="number"
                    id="totalAmount"
                    min="0"
                    step="any"
                    placeholder="e.g. 37500"
                    value={formData.totalAmount}
                    onChange={(e) => setFormData({ ...formData, totalAmount: e.target.value })}
                  />
                </div>

                <div>
                  <Label htmlFor="billNo">Bill / Challan / Inv #</Label>
                  <Input
                    id="billNo"
                    placeholder="e.g. INV-402 (Optional)"
                    value={formData.billNo}
                    onChange={(e) => setFormData({ ...formData, billNo: e.target.value })}
                  />
                </div>
              </div>

              {/* Row 4: Payment Details */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-3">
                <div className="font-semibold text-xs text-slate-700 uppercase tracking-wider">
                  Payment & Balance Tracking
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="paidAmount">Paid Amount (Rs.)</Label>
                    <Input
                      type="number"
                      id="paidAmount"
                      min="0"
                      step="any"
                      placeholder="e.g. 15000"
                      value={formData.paidAmount}
                      onChange={(e) => setFormData({ ...formData, paidAmount: e.target.value })}
                    />
                  </div>

                  <div>
                    <Label htmlFor="paymentDate">Payment Date</Label>
                    <Input
                      type="date"
                      id="paymentDate"
                      value={formData.paymentDate}
                      onChange={(e) => setFormData({ ...formData, paymentDate: e.target.value })}
                    />
                  </div>

                  <div>
                    <Label>Calculated Balance (Rs.)</Label>
                    <div className="h-9 px-3 flex items-center bg-white border border-slate-300 rounded font-mono font-bold text-slate-900">
                      Rs. {formatNumber(Math.max(0, (parseFloat(formData.totalAmount) || 0) - (parseFloat(formData.paidAmount) || 0)))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Row 5: Remarks */}
              <div>
                <Label htmlFor="remarks">Remarks / Notes</Label>
                <Textarea
                  id="remarks"
                  rows={2}
                  placeholder="e.g. High quality chemical batch, balance payment due on 15th"
                  value={formData.remarks}
                  onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                />
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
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
                  {editingEntry ? 'Update Inward Entry' : 'Save Inward Entry'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* VIEW 2: INWARD ENTRIES LIST */}
      {subTab === 'list' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="filter-bar">
            <div className="search-input-box">
              <Search className="search-icon" size={16} />
              <input
                type="text"
                placeholder="Search Supplier, Product / Mal, Bill #..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="flex gap-2 items-center">
              <div style={{ width: '180px' }}>
                <Select
                  options={supplierOptions}
                  value={filterSupplier}
                  onChange={(val) => setFilterSupplier(val)}
                  placeholder="All Suppliers"
                />
              </div>

              <div style={{ width: '160px' }}>
                <Select
                  options={datePresetOptions}
                  value={datePreset}
                  onChange={(val) => setDatePreset(val)}
                  placeholder="All Dates"
                />
              </div>

              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setFilterSupplier('');
                  setDatePreset('all');
                  setFromDate('');
                  setToDate('');
                }}
              >
                <RotateCcw size={14} />
                <span>Reset</span>
              </Button>
            </div>
          </div>

          {/* Table */}
          <div className="data-table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: '40px' }}>#</th>
                  <th style={{ width: '85px' }}>Date</th>
                  <th style={{ width: '80px' }}>Bill #</th>
                  <th style={{ width: '160px' }}>Supplier / Company</th>
                  <th style={{ width: '160px' }}>Product / Mal</th>
                  <th style={{ width: '110px' }}>Quantity</th>
                  <th style={{ width: '85px', textAlign: 'right' }}>Rate (Rs.)</th>
                  <th style={{ width: '95px', textAlign: 'right' }}>Total (Rs.)</th>
                  <th style={{ width: '95px', textAlign: 'right' }}>Paid (Rs.)</th>
                  <th style={{ width: '95px', textAlign: 'right' }}>Balance</th>
                  <th>Remarks</th>
                  <th style={{ width: '85px', textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredEntries.length === 0 ? (
                  <tr>
                    <td colSpan={12} style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
                      No supplier inward entries found. Click "Record New Inward / Purchase" to add one.
                    </td>
                  </tr>
                ) : (
                  filteredEntries.map((e, idx) => (
                    <tr key={e.id || idx}>
                      <td style={{ textAlign: 'center', color: '#64748b' }}>{idx + 1}</td>
                      <td className="font-medium text-slate-700">{formatDateDisplay(e.date)}</td>
                      <td className="font-mono text-xs">{e.billNo || '-'}</td>
                      <td><strong className="font-semibold text-slate-800">{e.supplierName}</strong></td>
                      <td className="text-slate-700">{e.productName}</td>
                      <td>
                        <span className="font-semibold text-slate-800">
                          {formatNumber(e.quantity)} {e.unit}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }} className="font-mono text-slate-700">
                        {e.rate ? formatNumber(e.rate) : '-'}
                      </td>
                      <td style={{ textAlign: 'right' }} className="font-mono font-semibold text-slate-800">
                        Rs. {formatNumber(e.totalAmount)}
                      </td>
                      <td style={{ textAlign: 'right' }} className="font-mono text-slate-700">
                        {e.paidAmount ? `Rs. ${formatNumber(e.paidAmount)}` : 'Rs. 0'}
                      </td>
                      <td
                        style={{ textAlign: 'right' }}
                        className={`font-mono font-semibold ${e.balanceAmount > 0 ? 'text-red-700' : 'text-slate-700'}`}
                      >
                        Rs. {formatNumber(e.balanceAmount)}
                      </td>
                      <td style={{ fontSize: '12px' }} className="text-slate-500" title={e.remarks || ''}>
                        {e.remarks || '-'}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', gap: '4px' }}>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => handleStartEdit(e)}
                            title="Edit"
                          >
                            <Pencil size={13} />
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => onDeleteEntry(e)}
                            title="Delete"
                          >
                            <Trash2 size={13} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {filteredEntries.length > 0 && (
                <tfoot>
                  <tr style={{ background: '#f8fafc', fontWeight: '700', borderTop: '2px solid #cbd5e1' }}>
                    <td colSpan={7} style={{ textAlign: 'right', padding: '12px 14px', fontSize: '13px' }}>
                      GRAND TOTALS:
                    </td>
                    <td style={{ textAlign: 'right', padding: '12px 14px' }} className="font-mono">
                      Rs. {formatNumber(stats.totalPurchases)}
                    </td>
                    <td style={{ textAlign: 'right', padding: '12px 14px' }} className="font-mono">
                      Rs. {formatNumber(stats.totalPaid)}
                    </td>
                    <td style={{ textAlign: 'right', padding: '12px 14px' }} className="font-mono">
                      Rs. {formatNumber(stats.totalBalance)}
                    </td>
                    <td colSpan={2}></td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}

      {/* VIEW 3: SUPPLIERS DIRECTORY & KHATA SUMMARY */}
      {subTab === 'directory' && (
        <div className="space-y-4">
          <div className="data-table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: '40px' }}>#</th>
                  <th>Supplier / Company Name</th>
                  <th>Total Inwards</th>
                  <th>Total Mal Value</th>
                  <th>Total Paid</th>
                  <th>Outstanding Balance</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {suppliers.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '30px', color: '#64748b' }}>
                      No suppliers registered yet.
                    </td>
                  </tr>
                ) : (
                  suppliers.map((sup, idx) => {
                    const supEntries = supplierEntries.filter(e => e.supplierName === sup);
                    const totalVal = supEntries.reduce((acc, e) => acc + (parseFloat(e.totalAmount) || 0), 0);
                    const totalPd = supEntries.reduce((acc, e) => acc + (parseFloat(e.paidAmount) || 0), 0);
                    const bal = Math.max(0, totalVal - totalPd);

                    return (
                      <tr key={idx}>
                        <td>{idx + 1}</td>
                        <td><strong className="font-semibold text-slate-800 text-sm">{sup}</strong></td>
                        <td><span className="font-medium text-slate-700">{supEntries.length} Inwards</span></td>
                        <td><span className="font-mono font-semibold text-slate-800">Rs. {formatNumber(totalVal)}</span></td>
                        <td><span className="font-mono text-slate-700">Rs. {formatNumber(totalPd)}</span></td>
                        <td>
                          <span className={`font-mono font-bold ${bal > 0 ? 'text-red-700' : 'text-slate-800'}`}>
                            Rs. {formatNumber(bal)}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: '6px' }}>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => {
                                setFilterSupplier(sup);
                                changeSubTab('list');
                              }}
                            >
                              <FileText size={13} />
                              <span>View Mal History</span>
                            </Button>
                            <Button
                              variant="default"
                              size="sm"
                              onClick={() => {
                                setFilterSupplier(sup);
                                changeSubTab('preview');
                              }}
                            >
                              <Printer size={13} />
                              <span>Print Khata</span>
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => onDeleteSupplier(sup)}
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
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
