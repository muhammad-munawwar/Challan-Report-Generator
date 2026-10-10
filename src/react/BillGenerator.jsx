import React, { useState, useMemo, useEffect } from 'react';
import {
  FileText,
  Plus,
  Trash2,
  Printer,
  FileDown,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Building2,
  Receipt,
  Search,
  Sparkles,
  Eye,
  ArrowLeft,
  Calendar,
  Layers,
  Edit3,
  Check,
  ChevronRight,
  ExternalLink,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from './ui/Card';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Textarea } from './ui/Textarea';
import { Label } from './ui/Label';
import { Badge } from './ui/Badge';

export default function BillGenerator({
  customers = [],
  customerProfiles = {},
  challans = [],
  savedBills = [],
  settings = {},
  onSaveBill,
  onSaveBills,
  onDeleteBill,
  onSaveCustomerProfile,
  onPreviewToggle
}) {
  const [activeTab, setActiveTab] = useState('create'); // 'create', 'history', 'preview'
  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [terms, setTerms] = useState('Net 90');
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 90);
    return d.toISOString().split('T')[0];
  });
  const [departmentSubject, setDepartmentSubject] = useState('TR'); // 'TR' or 'TB'
  const [formError, setFormError] = useState('');

  // Queue of bills (can create 1, 2, 3, 4+ at once!)
  const [billsQueue, setBillsQueue] = useState([
    {
      id: 'temp_1',
      invoiceNo: settings?.nextInvoiceNo || 'INV-001083',
      itemDescription: '',
      quantity: '',
      unit: 'PCS',
      rate: '',
      amount: 0,
      notes: 'Thanks for your business.\nChallan Number: ',
      selectedChallans: []
    }
  ]);

  // Modal for picking recorded challans for a bill item
  const [challanPickerModal, setChallanPickerModal] = useState({
    isOpen: false,
    billIndex: null,
    selectedIds: []
  });

  // Modal for editing customer address profile
  const [customerProfileModal, setCustomerProfileModal] = useState({
    isOpen: false,
    customer: '',
    address: '',
    phone: '',
    contactPerson: ''
  });

  // Preview State & Interactive Calculations
  const [previewBills, setPreviewBills] = useState([]);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [editablePreviewData, setEditablePreviewData] = useState({});
  const [zoom, setZoom] = useState(90); // Default 90% zoom for perfect screen fit
  const [isEditMode, setIsEditMode] = useState(false);
  const [showDuplicate, setShowDuplicate] = useState(true);
  const [reportEdits, setReportEdits] = useState({});

  // In-place editable text helper component (same as SupplierLedgerReport)
  const EditableText = ({
    editKey,
    value,
    className = "",
    style = {},
    as: Comp = "span",
    onValueChange
  }) => {
    const currentVal =
      reportEdits[editKey] !== undefined
        ? reportEdits[editKey]
        : value !== null && value !== undefined
          ? String(value)
          : "";

    if (!isEditMode) {
      return (
        <Comp className={className} style={style}>
          {currentVal}
        </Comp>
      );
    }

    const isEdited = reportEdits[editKey] !== undefined;

    return (
      <Comp
        contentEditable
        suppressContentEditableWarning
        className={`${className} cursor-text transition-colors duration-150 ${
          isEdited
            ? "bg-amber-100/90 text-slate-950 font-bold rounded px-1 ring-1 ring-amber-400"
            : "hover:bg-amber-50/80 focus:bg-amber-50 focus:ring-1 focus:ring-amber-500 rounded px-0.5"
        }`}
        style={{
          ...style,
          outline: "none",
          display: Comp === "span" ? "inline-block" : undefined,
        }}
        onBlur={(e) => {
          const newVal = e.currentTarget.innerText;
          if (newVal !== String(value || "")) {
            setReportEdits((prev) => ({ ...prev, [editKey]: newVal }));
            if (onValueChange) onValueChange(newVal);
          } else if (reportEdits[editKey] !== undefined) {
            setReportEdits((prev) => {
              const copy = { ...prev };
              delete copy[editKey];
              return copy;
            });
            if (onValueChange) onValueChange(value);
          }
        }}
        title="Directly editable text"
      >
        {currentVal}
      </Comp>
    );
  };

  // Auto calculate due date when invoice date or terms change
  useEffect(() => {
    if (invoiceDate) {
      try {
        const d = new Date(invoiceDate);
        let days = 90;
        if (terms && terms.includes('30')) days = 30;
        else if (terms && terms.includes('60')) days = 60;
        else if (terms && terms.includes('90')) days = 90;
        d.setDate(d.getDate() + days);
        setDueDate(d.toISOString().split('T')[0]);
      } catch (e) {}
    }
  }, [invoiceDate, terms]);

  // When customer changes, if address profile exists, inform user
  const currentCustomerProfile = useMemo(() => {
    if (!selectedCustomer) return null;
    return customerProfiles[selectedCustomer] || null;
  }, [selectedCustomer, customerProfiles]);

  // Previous items from this customer's challans for instant autofill
  const customerPreviousItems = useMemo(() => {
    if (!selectedCustomer || !challans.length) return [];
    const custLower = selectedCustomer.trim().toLowerCase();
    const matched = challans.filter(c => (c.customer || '').trim().toLowerCase() === custLower);
    const map = new Map();
    matched.forEach(c => {
      const it = (c.item || '').trim();
      const st = (c.styleNo || '').trim();
      const ds = (c.design || '').trim();
      if (it && !map.has(it.toLowerCase())) {
        map.set(it.toLowerCase(), {
          item: it,
          styleNo: st,
          design: ds,
          sampleFormatted: `${ds ? ds + '\n' : ''}${it}${st ? '\nSTY#' + st : ''}`
        });
      }
    });
    return Array.from(map.values());
  }, [selectedCustomer, challans]);

  // Candidate challans for this customer
  const customerChallans = useMemo(() => {
    if (!selectedCustomer || !challans.length) return [];
    const custLower = selectedCustomer.trim().toLowerCase();
    return challans.filter(c => (c.customer || '').trim().toLowerCase() === custLower);
  }, [selectedCustomer, challans]);

  // Add another bill to queue
  const handleAddMoreBill = () => {
    const lastBill = billsQueue[billsQueue.length - 1];
    let nextInv = settings?.nextInvoiceNo || 'INV-001083';
    if (lastBill && lastBill.invoiceNo) {
      const match = String(lastBill.invoiceNo).match(/(INV-?)(\d+)/i);
      if (match) {
        const nextNum = (parseInt(match[2], 10) + 1).toString().padStart(match[2].length, '0');
        nextInv = `${match[1]}${nextNum}`;
      }
    }

    setBillsQueue(prev => [
      ...prev,
      {
        id: 'temp_' + Date.now(),
        invoiceNo: nextInv,
        itemDescription: '',
        quantity: '',
        unit: 'PCS',
        rate: '',
        amount: 0,
        notes: 'Thanks for your business.\nChallan Number: ',
        selectedChallans: []
      }
    ]);
  };

  // Remove a bill from queue
  const handleRemoveBill = (index) => {
    if (billsQueue.length <= 1) return;
    setBillsQueue(prev => prev.filter((_, i) => i !== index));
  };

  // Update specific bill in queue
  const handleBillChange = (index, field, value) => {
    setBillsQueue(prev => {
      const updated = [...prev];
      const target = { ...updated[index], [field]: value };

      if (field === 'quantity' || field === 'rate') {
        const q = parseFloat(field === 'quantity' ? value : target.quantity) || 0;
        const r = parseFloat(field === 'rate' ? value : target.rate) || 0;
        target.amount = Math.round(q * r * 100) / 100;
      }

      updated[index] = target;
      return updated;
    });
    if (formError) setFormError('');
  };

  // Helper to open Challan picker
  const handleOpenChallanPicker = (index) => {
    if (!selectedCustomer) {
      setFormError('Please select a Customer first!');
      return;
    }
    const currentSelected = billsQueue[index]?.selectedChallans || [];
    setChallanPickerModal({
      isOpen: true,
      billIndex: index,
      selectedIds: currentSelected
    });
  };

  // Confirm Challans picked
  const handleApplyPickedChallans = () => {
    const { billIndex, selectedIds } = challanPickerModal;
    if (billIndex === null) return;

    const picked = customerChallans.filter(c => selectedIds.includes(c.id));
    const totalQty = picked.reduce((sum, c) => sum + (parseFloat(c.totalQuantity) || 0), 0);
    const challanNumbers = picked
      .map(c => c.serialNo || c.challanNo || '')
      .filter(Boolean)
      .join(', ');

    setBillsQueue(prev => {
      const updated = [...prev];
      const target = { ...updated[billIndex] };

      target.selectedChallans = selectedIds;
      if (totalQty > 0) {
        target.quantity = totalQty;
        const rate = parseFloat(target.rate) || 0;
        target.amount = Math.round(totalQty * rate * 100) / 100;
      }
      if (challanNumbers) {
        target.notes = `Thanks for your business.\nChallan Number: ${challanNumbers}`;
      }

      // If item description is empty, auto-fill from first picked challan
      if (!target.itemDescription.trim() && picked.length > 0) {
        const first = picked[0];
        const lines = [];
        if (first.design) lines.push(first.design);
        if (first.item) lines.push(first.item);
        if (first.styleNo) lines.push(`STY# ${first.styleNo}`);
        target.itemDescription = lines.join('\n');
      }

      updated[billIndex] = target;
      return updated;
    });

    setChallanPickerModal({ isOpen: false, billIndex: null, selectedIds: [] });
  };

  // Open Customer Profile Editor
  const handleOpenProfileEditor = () => {
    if (!selectedCustomer) return;
    const prof = customerProfiles[selectedCustomer] || {};
    setCustomerProfileModal({
      isOpen: true,
      customer: selectedCustomer,
      address: prof.address || 'Plot # 20 Sector 12 - B NKIA, Karachi Pakistan\nKarachi\nSind\nPakistan',
      phone: prof.phone || '',
      contactPerson: prof.contactPerson || ''
    });
  };

  // Save Customer Profile
  const handleSaveProfile = async () => {
    if (!customerProfileModal.customer) return;
    await onSaveCustomerProfile(customerProfileModal.customer, {
      name: customerProfileModal.customer,
      address: customerProfileModal.address,
      phone: customerProfileModal.phone,
      contactPerson: customerProfileModal.contactPerson
    });
    setCustomerProfileModal(prev => ({ ...prev, isOpen: false }));
  };

  // Launch Live Preview
  const handleLaunchPreview = () => {
    if (!selectedCustomer.trim()) {
      setFormError('Customer / Party Name is required!');
      return;
    }

    for (let i = 0; i < billsQueue.length; i++) {
      const b = billsQueue[i];
      if (!b.itemDescription.trim()) {
        setFormError(`Bill #${i + 1}: Item Description is required!`);
        return;
      }
      if (!b.quantity || parseFloat(b.quantity) <= 0) {
        setFormError(`Bill #${i + 1}: Please enter a valid Quantity!`);
        return;
      }
      if (!b.rate || parseFloat(b.rate) <= 0) {
        setFormError(`Bill #${i + 1}: Please enter a valid Rate!`);
        return;
      }
    }

    const companyInfo = settings?.companyBilling || {
      name: 'Modern Screen Printing',
      companyId: 'MSP',
      address: 'Plot No 58 Sector 12D North Karachi Industrial Area\nKarachi Sind\nPakistan',
      phone: '03323158939\n202modrenprint@gmail.com'
    };

    const prof = customerProfiles[selectedCustomer] || {};
    const fullCustomerAddress = prof.address || 'Plot # 20 Sector 12 - B NKIA, Karachi Pakistan\nKarachi\nSind\nPakistan';

    const preparedBills = billsQueue.map((b, idx) => ({
      ...b,
      customer: selectedCustomer,
      customerAddress: fullCustomerAddress,
      invoiceDate: invoiceDate,
      terms: terms,
      dueDate: dueDate,
      departmentSubject: departmentSubject,
      companyInfo: companyInfo
    }));

    setPreviewBills(preparedBills);
    setPreviewIndex(0);
    setEditablePreviewData({ ...preparedBills[0] });
    setActiveTab('preview');
    if (onPreviewToggle) onPreviewToggle(true);
  };

  // Direct save from form without entering preview
  const handleDirectSaveFromForm = async () => {
    if (!selectedCustomer.trim()) {
      setFormError('Customer / Party Name is required!');
      return;
    }

    for (let i = 0; i < billsQueue.length; i++) {
      const b = billsQueue[i];
      if (!b.itemDescription.trim()) {
        setFormError(`Bill #${i + 1}: Item Description is required!`);
        return;
      }
      if (!b.quantity || parseFloat(b.quantity) <= 0) {
        setFormError(`Bill #${i + 1}: Please enter a valid Quantity!`);
        return;
      }
      if (!b.rate || parseFloat(b.rate) <= 0) {
        setFormError(`Bill #${i + 1}: Please enter a valid Rate!`);
        return;
      }
    }

    const companyInfo = settings?.companyBilling || {
      name: 'Modern Screen Printing',
      companyId: 'MSP',
      address: 'Plot No 58 Sector 12D North Karachi Industrial Area\nKarachi Sind\nPakistan',
      phone: '03323158939\n202modrenprint@gmail.com'
    };

    const prof = customerProfiles[selectedCustomer] || {};
    const fullCustomerAddress = prof.address || 'Plot # 20 Sector 12 - B NKIA, Karachi Pakistan\nKarachi\nSind\nPakistan';

    const preparedBills = billsQueue.map((b, idx) => ({
      ...b,
      id: `inv_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 6)}`,
      customer: selectedCustomer,
      customerAddress: fullCustomerAddress,
      invoiceDate: invoiceDate,
      terms: terms,
      dueDate: dueDate,
      departmentSubject: departmentSubject,
      companyInfo: companyInfo
    }));

    if (onSaveBills) {
      await onSaveBills(preparedBills);
    } else if (onSaveBill) {
      for (const bill of preparedBills) {
        await onSaveBill(bill);
      }
    }

    // Auto update nextInvoiceNo in queue
    let lastInv = preparedBills[preparedBills.length - 1]?.invoiceNo || 'INV-001082';
    const match = String(lastInv).match(/(INV-?)(\d+)/i);
    let nextInv = 'INV-001083';
    if (match) {
      nextInv = `${match[1]}${(parseInt(match[2], 10) + 1).toString().padStart(match[2].length, '0')}`;
    }
    setBillsQueue([{
      id: 'temp_' + Date.now(),
      invoiceNo: nextInv,
      itemDescription: '',
      quantity: '',
      unit: 'PCS',
      rate: '',
      amount: 0,
      notes: 'Thanks for your business.\nChallan Number: ',
      selectedChallans: []
    }]);

    setActiveTab('history');
    if (onPreviewToggle) onPreviewToggle(false);
  };

  // Save generated bills to database from preview
  const handleSaveGeneratedBills = async () => {
    let toSave = [];
    if (previewBills.length > 0) {
      toSave = previewBills.map((b, idx) => {
        if (idx === previewIndex) {
          const merged = { ...b, ...editablePreviewData };
          if (reportEdits['invoiceNo'] || reportEdits['inv_invoiceNo']) merged.invoiceNo = reportEdits['invoiceNo'] || reportEdits['inv_invoiceNo'];
          if (reportEdits['customer'] || reportEdits['inv_customer']) merged.customer = reportEdits['customer'] || reportEdits['inv_customer'];
          if (reportEdits['customerAddress'] || reportEdits['inv_customerAddress']) merged.customerAddress = reportEdits['customerAddress'] || reportEdits['inv_customerAddress'];
          if (reportEdits['departmentSubject'] || reportEdits['inv_subject']) merged.departmentSubject = reportEdits['departmentSubject'] || reportEdits['inv_subject'];
          if (reportEdits['itemDescription'] || reportEdits['inv_desc']) merged.itemDescription = reportEdits['itemDescription'] || reportEdits['inv_desc'];
          if (reportEdits['quantity'] || reportEdits['inv_qty']) merged.quantity = parseFloat(String(reportEdits['quantity'] || reportEdits['inv_qty']).replace(/,/g, '')) || merged.quantity;
          if (reportEdits['rate'] || reportEdits['inv_rate']) merged.rate = parseFloat(String(reportEdits['rate'] || reportEdits['inv_rate']).replace(/,/g, '')) || merged.rate;
          if (reportEdits['amount'] || reportEdits['inv_amount']) merged.amount = parseFloat(String(reportEdits['amount'] || reportEdits['inv_amount']).replace(/,/g, '')) || merged.amount;
          if (reportEdits['notes'] || reportEdits['inv_notes']) merged.notes = reportEdits['notes'] || reportEdits['inv_notes'];
          if (reportEdits['terms']) merged.terms = reportEdits['terms'];
          if (reportEdits['invoiceDate']) merged.invoiceDate = reportEdits['invoiceDate'];
          if (reportEdits['dueDate']) merged.dueDate = reportEdits['dueDate'];
          if (reportEdits['companyName']) merged.companyName = reportEdits['companyName'];
          return merged;
        }
        return b;
      });
    } else {
      toSave = billsQueue.map(b => ({
        ...b,
        customer: selectedCustomer,
        customerAddress: customerProfiles[selectedCustomer]?.address || '',
        invoiceDate,
        terms,
        dueDate,
        departmentSubject,
        companyInfo: settings?.companyBilling || {}
      }));
    }

    toSave = toSave.map((b, idx) => ({
      ...b,
      id: (!b.id || String(b.id).startsWith('temp_')) ? `inv_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 6)}` : b.id
    }));

    if (onSaveBills) {
      await onSaveBills(toSave);
    } else if (onSaveBill) {
      for (const bill of toSave) {
        await onSaveBill(bill);
      }
    }

    setReportEdits({});
    setIsEditMode(false);
    setActiveTab('history');
    if (onPreviewToggle) onPreviewToggle(false);
  };

  const handlePrintWindow = () => {
    document.body.classList.add('exporting-pdf');
    document.body.classList.add('print-portrait');
    if (window.api && window.api.printPage) {
      window.api.printPage({ landscape: false, pageSize: 'A4' });
    } else {
      window.print();
    }
    setTimeout(() => {
      document.body.classList.remove('exporting-pdf');
      document.body.classList.remove('print-portrait');
    }, 1500);
  };

  const handleExportPDF = async () => {
    if (window.api && window.api.exportPDF) {
      const invNo = editablePreviewData?.invoiceNo || 'INV-001081';
      const custClean = (selectedCustomer || editablePreviewData?.customer || 'Invoice').replace(/[^a-zA-Z0-9_-]/g, '_');
      await window.api.exportPDF({
        landscape: false,
        pageSize: 'A4',
        fileName: `Invoice_${invNo}_${custClean}.pdf`
      });
    }
  };

  const formatNumber = (num) => {
    if (num === null || num === undefined || isNaN(num)) return '0.00';
    return Number(num).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const formatVerboseDateDisplay = (dateStr) => {
    if (!dateStr) return '';
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const mIdx = parseInt(parts[1], 10) - 1;
        return `${parts[2]} ${months[mIdx] || parts[1]} ${parts[0]}`;
      }
    } catch (e) {}
    return dateStr;
  };

  if (activeTab === 'preview' && editablePreviewData) {
    return (
      <div className="report-preview-wrapper h-full flex flex-col">
        {/* Dynamic Portrait Page Style */}
        <style>{`
          @page {
            size: A4 portrait !important;
            margin: 0 !important;
          }
          @media print {
            body {
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            .no-print {
              display: none !important;
            }
            .report-preview-wrapper {
              background: transparent !important;
              padding: 0 !important;
              margin: 0 !important;
              height: auto !important;
              width: 210mm !important;
            }
            .zoom-viewport {
              padding: 0 !important;
              margin: 0 !important;
              background: transparent !important;
              overflow: visible !important;
              height: auto !important;
              width: 210mm !important;
            }
            .pages-canvas {
              transform: none !important;
              width: 210mm !important;
              margin: 0 auto !important;
              padding: 0 !important;
            }
            .invoice-a4-page {
              box-shadow: none !important;
              margin: 0 auto !important;
              break-inside: avoid !important;
              page-break-after: auto !important;
            }
          }
        `}</style>

        {/* Action Toolbar on Screen (Hidden during print) */}
        <div className="preview-toolbar no-print flex items-center justify-between border-b border-border bg-card px-4 py-2 shrink-0">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setActiveTab('create');
                if (onPreviewToggle) onPreviewToggle(false);
              }}
              className="text-xs gap-1"
            >
              <ArrowLeft size={13} />
              <span>Back to Form</span>
            </Button>

            {/* Duplicate Checkbox Toggle */}
            <label
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-semibold cursor-pointer select-none transition-colors shadow-2xs ${
                showDuplicate
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
              title="Toggle DUPLICATE badge on invoice"
            >
              <input
                type="checkbox"
                checked={showDuplicate}
                onChange={(e) => setShowDuplicate(e.target.checked)}
                className="w-3.5 h-3.5 rounded cursor-pointer accent-primary"
              />
              <span>Duplicate</span>
            </label>

            {/* In-place Editable Toggle */}
            <Button
              variant={isEditMode ? 'default' : 'outline'}
              size="sm"
              onClick={() => setIsEditMode(prev => !prev)}
              className={
                isEditMode
                  ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-xs text-xs gap-1'
                  : 'text-slate-700 font-semibold text-xs gap-1'
              }
              title="Click to edit text, party, dates, rate or items directly on the invoice"
            >
              <Edit3 size={13} />
              <span>{isEditMode ? '✓ Editing Mode' : 'Edit Report'}</span>
            </Button>

            {Object.keys(reportEdits).length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setReportEdits({})}
                className="text-red-600 hover:text-red-700 border-red-200 hover:bg-red-50 text-xs gap-1"
                title="Clear all edits and restore original values"
              >
                <RotateCcw size={12} />
                <span>Clear Edits ({Object.keys(reportEdits).length})</span>
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Zoom Controls */}
            <div className="flex items-center bg-slate-100 p-0.5 rounded border border-slate-300">
              <button
                type="button"
                onClick={() => setZoom(z => Math.max(50, z - 10))}
                className="p-1 text-xs font-black text-slate-700 hover:text-slate-900 rounded hover:bg-slate-200 transition-colors cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut size={13} />
              </button>
              <button
                type="button"
                onClick={() => setZoom(90)}
                className="px-2 py-0.5 text-xs font-mono font-bold text-slate-700 hover:text-slate-900 min-w-[42px] text-center cursor-pointer"
                title="Reset Zoom to 90%"
              >
                {zoom}%
              </button>
              <button
                type="button"
                onClick={() => setZoom(z => Math.min(150, z + 10))}
                className="p-1 text-xs font-black text-slate-700 hover:text-slate-900 rounded hover:bg-slate-200 transition-colors cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn size={13} />
              </button>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleExportPDF}
              className="text-xs gap-1"
            >
              <FileDown size={13} />
              <span>Save PDF</span>
            </Button>
            <Button
              variant="default"
              size="sm"
              onClick={handlePrintWindow}
              className="text-xs gap-1"
            >
              <Printer size={13} />
              <span>Print Invoice (A4)</span>
            </Button>
            <Button
              variant="default"
              size="sm"
              onClick={handleSaveGeneratedBills}
              className="text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
            >
              <CheckCircle2 size={13} />
              <span>Save to History</span>
            </Button>
          </div>
        </div>

        {/* Multi-page switcher bar if multiple bills created */}
        {previewBills.length > 1 && (
          <div className="bg-slate-800 text-white px-4 py-2 flex items-center justify-between text-xs font-semibold shrink-0 no-print">
            <span>Multiple Invoices Generated ({previewBills.length} Total)</span>
            <div className="flex items-center gap-1.5">
              {previewBills.map((b, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setPreviewIndex(idx);
                    setEditablePreviewData({ ...previewBills[idx] });
                  }}
                  className={`px-2.5 py-1 rounded text-xs font-mono font-bold cursor-pointer transition-all ${
                    previewIndex === idx
                      ? 'bg-primary text-white shadow-xs'
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                  }`}
                >
                  #{idx + 1} ({b.invoiceNo})
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Edit Mode Notification Banner */}
        {isEditMode && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 flex items-center justify-between text-xs text-amber-900 font-medium shrink-0 no-print">
            <div className="flex items-center gap-2">
              <span className="font-extrabold bg-amber-600 text-white px-1.5 py-0.5 rounded text-[10px] uppercase tracking-wide">
                Edit Mode Active
              </span>
              <span>
                Click any text on the invoice (Company, Party, Dates, Rates, Quantities, Notes) to edit directly. Your edits will be saved and printed.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsEditMode(false)}
              className="font-bold underline text-amber-900 hover:text-amber-950 cursor-pointer text-xs"
            >
              Finish Editing
            </button>
          </div>
        )}

        {/* Scrollable Viewport with A4 Sheet */}
        <div className="zoom-viewport flex-1 py-4 overflow-y-auto">
          <div
            className="pages-canvas"
            style={{
              transform: zoom !== 100 ? `scale(${zoom / 100})` : 'none',
              transformOrigin: 'top center',
              transition: 'transform 0.15s ease-out',
              marginBottom:
                zoom > 100
                  ? `${Math.max(40, Math.round(((zoom - 100) / 100) * 1122 + 80))}px`
                  : '40px',
            }}
          >
            {/* THE EXACT PHYSICAL A4 INVOICE SHEET (Matching User Image) */}
            <div className="invoice-a4-page shadow-2xl">
              {/* Calculated Top Section: Header + Table + Totals */}
              <div className="report-top-section">
                {/* Header Row: Left (Logo + Company + Bill To + Subject) & Right (Badge + Invoice # + Balance + Dates) */}
                <div className="flex justify-between items-start pb-4">
                  {/* Left Column */}
                  <div className="flex flex-col items-start w-[52%]">
                    {/* Official MSP Round Logo in Grayscale / Black & White */}
                    <img
                      src="assets/logo.png"
                      alt="MSP Logo"
                      className="object-contain filter grayscale contrast-125 mb-5"
                      style={{ filter: 'grayscale(100%)', width: '200px', height: '200px' }}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = '../assets/logo.png';
                      }}
                    />

                    {/* Company Details */}
                    <div className="text-left space-y-0.5 text-slate-700">
                      <EditableText
                        editKey="companyName"
                        value={editablePreviewData?.companyName || "Modern Screen Printing"}
                        as="h2"
                        className="font-bold tracking-wider text-[16px] text-slate-900 leading-tight"
                      />
                      <div className="text-sm text-slate-600 leading-snug space-y-0.5">
                        <EditableText editKey="companyId" value="Company ID : MSP" as="p" />
                        <EditableText editKey="companyAddress1" value="Plot No 58 Sector 12D North Karachi Industrial Area" as="p" />
                        <EditableText editKey="companyCity" value="Karachi Sind" as="p" />
                        <EditableText editKey="companyCountry" value="Pakistan" as="p" />
                        <EditableText editKey="companyPhone" value="03323158939" as="p" />
                        <EditableText editKey="companyEmail" value="202modrenprint@gmail.com" as="p" />
                      </div>
                    </div>

                    {/* Bill To Section */}
                    <div className="mt-5 text-left space-y-0.5">
                      <span className="text-[16px] font-medium text-slate-500 uppercase tracking-wider block">
                        Bill To
                      </span>
                      <EditableText
                        editKey="customer"
                        value={editablePreviewData?.customer || selectedCustomer || 'SELIMPEX'}
                        as="h3"
                        className="font-bold text-[16px] text-slate-900 uppercase tracking-tight"
                      />
                      <EditableText
                        editKey="customerAddress"
                        value={editablePreviewData?.customerAddress || 'Plot # 20 Sector 12 - B NKIA, Karachi Pakistan\nKarachi\nSind\nPakistan'}
                        as="div"
                        className="text-sm text-slate-600 leading-normal whitespace-pre-line mt-0.5"
                      />
                    </div>

                    {/* Subject Section */}
                    <div className="mt-4 text-sm flex items-center gap-1.5 text-slate-700">
                      <span className="font-medium text-slate-600">Subject :</span>
                      <EditableText
                        editKey="departmentSubject"
                        value={editablePreviewData?.departmentSubject || 'TR'}
                        className="font-medium text-slate-900"
                      />
                    </div>
                  </div>

                  {/* Right Column: DUPLICATE badge, INVOICE, Number, Balance Due, Dates */}
                  <div className="text-right flex flex-col items-end w-[46%] h-full">
                    {showDuplicate && (
                      <div className="border border-slate-300 rounded px-2.5 py-0.5 inline-block">
                        <EditableText
                          editKey="duplicateBadge"
                          value="DUPLICATE"
                          className="text-[9px] font-bold text-slate-500 uppercase tracking-widest"
                        />
                      </div>
                    )}
                    <EditableText
                      editKey="invoiceTitle"
                      value="INVOICE"
                      as="h2"
                      className="text-5xl font-semibold tracking-tight text-slate-900 mt-2"
                    />
                    <div className="text-sm font-semibold text-slate-600 mt-0.5">
                      # <EditableText
                        editKey="invoiceNo"
                        value={editablePreviewData?.invoiceNo || 'INV-001082'}
                        className="font-bold text-slate-800"
                      />
                    </div>

                    <div className="mt-4 text-right">
                      <span className="text-xs font-medium text-slate-500 block">
                        Balance Due
                      </span>
                      <div className="text-xl font-semibold text-slate-950 mt-0.5">
                        PKR<EditableText
                          editKey="topBalanceDue"
                          value={formatNumber(editablePreviewData?.amount)}
                        />
                      </div>
                    </div>

                    {/* Aligned Dates & Terms Block */}
                    <div className="mt-auto mb-10 space-y-1.5 text-right w-full max-w-[400px]">
                      <div className="flex justify-end items-center text-sm">
                        <span className="text-slate-500 font-medium">Invoice Date :</span>
                        <EditableText
                          editKey="invoiceDate"
                          value={formatVerboseDateDisplay(editablePreviewData?.invoiceDate) || '10 Oct 2026'}
                          className="font-semibold w-[160px] text-slate-900 text-right"
                        />
                      </div>
                      <div className="flex justify-end items-center text-sm">
                        <span className="text-slate-500 font-medium">Terms :</span>
                        <EditableText
                          editKey="terms"
                          value={editablePreviewData?.terms || 'Net 90'}
                          className="font-semibold w-[160px] text-slate-900 text-right"
                        />
                      </div>
                      <div className="flex justify-end items-center text-sm">
                        <span className="text-slate-500 font-medium">Due Date :</span>
                        <EditableText
                          editKey="dueDate"
                          value={formatVerboseDateDisplay(editablePreviewData?.dueDate) || '08 Jan 2027'}
                          className="font-semibold w-[160px] text-slate-900 text-right"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Main Data Table */}
                <div className="mt-3">
                  <table className="invoice-table">
                    <thead>
                      <tr>
                        <th style={{ width: '40px', textAlign: 'center' }}>#</th>
                        <th style={{ textAlign: 'left' }}>Item & Description</th>
                        <th style={{ width: '120px', textAlign: 'right' }}>Qty</th>
                        <th style={{ width: '90px', textAlign: 'right' }}>Rate</th>
                        <th style={{ width: '120px', textAlign: 'right' }}>Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td style={{ textAlign: 'center', fontWeight: 'semibold' }}>
                          <EditableText editKey="rowNo_1" value="1" />
                        </td>
                        <td>
                          <EditableText
                            editKey="itemDescription"
                            value={editablePreviewData?.itemDescription || 'PETROL (STY#TSR-001)\nUNIT .01\nLABLE\nDSN PETROL\nSTY#TSR-001'}
                            as="div"
                            className="font-mono text-xs font-semibold text-slate-900 whitespace-pre-line leading-relaxed"
                          />
                        </td>
                        <td className="qty-col">
                          <EditableText
                            editKey="quantity"
                            value={formatNumber(editablePreviewData?.quantity)}
                            className="font-mono font-bold text-slate-900"
                            onValueChange={(val) => {
                              const q = parseFloat(String(val).replace(/,/g, '')) || 0;
                              const r = parseFloat(editablePreviewData?.rate) || 0;
                              const a = Math.round(q * r * 100) / 100;
                              setEditablePreviewData(prev => ({ ...prev, quantity: q, amount: a }));
                            }}
                          />
                        </td>
                        <td className="rate-col">
                          <EditableText
                            editKey="rate"
                            value={formatNumber(editablePreviewData?.rate)}
                            className="font-mono font-bold text-slate-900"
                            onValueChange={(val) => {
                              const r = parseFloat(String(val).replace(/,/g, '')) || 0;
                              const q = parseFloat(editablePreviewData?.quantity) || 0;
                              const a = Math.round(q * r * 100) / 100;
                              setEditablePreviewData(prev => ({ ...prev, rate: r, amount: a }));
                            }}
                          />
                        </td>
                        <td className="amount-col">
                          <EditableText
                            editKey="amount"
                            value={formatNumber(editablePreviewData?.amount)}
                            className="font-mono font-bold text-slate-950"
                            onValueChange={(val) => {
                              const a = parseFloat(String(val).replace(/,/g, '')) || 0;
                              setEditablePreviewData(prev => ({ ...prev, amount: a }));
                            }}
                          />
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  {/* Totals Box */}
                  <div className="flex justify-end mt-4">
                    <div className="w-[400px] text-xs">
                      <div className="invoice-due-highlight-no-bg">
                        <span className="font-semibold text-slate-600">Sub Total</span>
                        <span className="w-[180px] text-right font-semibold text-slate-900">
                          <EditableText editKey="subTotal" value={formatNumber(editablePreviewData?.amount)} />
                        </span>
                      </div>
                      <div className="invoice-due-highlight-no-bg">
                        <span className="font-semibold text-slate-600">Total</span>
                        <span className="w-[180px] text-right font-semibold text-slate-900">
                          PKR<EditableText editKey="totalAmount" value={formatNumber(editablePreviewData?.amount)} />
                        </span>
                      </div>
                      <div className="invoice-due-highlight">
                        <span>Balance Due</span>
                        <span className="w-[180px] text-right font-semibold text-slate-950">
                          PKR<EditableText editKey="bottomBalanceDue" value={formatNumber(editablePreviewData?.amount)} />
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Calculated Bottom Section: Notes & Signatures */}
              <div className="report-bottom-section pt-5 mt-auto">
                <div className="grid grid-cols-2 gap-6 items-end">
                  {/* Notes & Challan Numbers */}
                  <div>
                    <span className="text-[12px] font-semibold text-slate-800 block mb-1">
                      Notes
                    </span>
                    <EditableText
                      editKey="notes"
                      value={editablePreviewData?.notes || 'Thanks for your business.\nChallan Number: 3706, 3708, 3700, 3721, 3723, 3725, 3728, 3729'}
                      as="div"
                      className="text-[11px] text-slate-700 whitespace-pre-line"
                    />
                  </div>
                </div>

                {/* Clean Footer Page Number */}
                <div className="flex justify-end text-[10px] pt-1 border-t border-slate-800 font-mono text-slate-500 mt-4">
                  <EditableText editKey="pageNo" value="1" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full space-y-4">
      {/* Top Navigation Bar */}
      <div className="flex items-center justify-between border-b border-border pb-3 shrink-0 no-print">
        <div className="flex items-center gap-2">
          <Button
            variant={activeTab === 'create' ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              setActiveTab('create');
              if (onPreviewToggle) onPreviewToggle(false);
            }}
            className="text-xs gap-1.5"
          >
            <Plus size={14} />
            <span>Create Bill(s)</span>
          </Button>

          <Button
            variant={activeTab === 'history' ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              setActiveTab('history');
              if (onPreviewToggle) onPreviewToggle(false);
            }}
            className="text-xs gap-1.5"
          >
            <Receipt size={14} />
            <span>Saved Invoices</span>
            {savedBills && savedBills.length > 0 && (
              <Badge variant="secondary" className="ml-1 text-[10px] px-1.5 py-0 font-mono">
                {savedBills.length}
              </Badge>
            )}
          </Button>
        </div>
      </div>

      {/* TAB 1: CREATE BILL / BATCH BILLS */}
      {activeTab === 'create' && (
        <div className="flex-1 overflow-y-auto space-y-5 pb-10">
          <Card className="shadow-xs border border-border">
            <CardHeader className="pb-3 border-b border-border bg-muted/20">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base font-bold text-foreground">
                    Customer Bill & Invoice Generation
                  </CardTitle>
                  <CardDescription>
                    Configure party, invoice dates, and add one or multiple bill items for A4 invoice printing
                  </CardDescription>
                </div>
                {selectedCustomer && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleOpenProfileEditor}
                    className="text-xs gap-1"
                  >
                    <Building2 size={13} />
                    <span>Customer Address Profile</span>
                  </Button>
                )}
              </div>
            </CardHeader>

            <CardContent className="pt-4 space-y-5">
              {formError && (
                <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs font-semibold text-destructive animate-in fade-in">
                  <AlertCircle size={15} />
                  <span>{formError}</span>
                </div>
              )}

              {/* Master Header Fields: Customer, Dates, Subject */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="md:col-span-2">
                  <Label htmlFor="bill-customer" required className="font-bold">
                    Select Customer / Party Name *
                  </Label>
                  <Input
                    id="bill-customer"
                    list="bill-customer-datalist"
                    value={selectedCustomer}
                    onChange={(e) => {
                      setSelectedCustomer(e.target.value);
                      if (formError) setFormError('');
                    }}
                    placeholder="e.g. SELIMPEX, Sedimpex International, A.M. MER (PVT) LTD..."
                    className="mt-1 font-semibold"
                    autoComplete="off"
                    required
                  />
                  <datalist id="bill-customer-datalist">
                    {customers.map((c, i) => (
                      <option key={i} value={c} />
                    ))}
                  </datalist>

                  {/* Customer Address Preview Bar */}
                  {selectedCustomer && (
                    <div className="mt-2 p-2 rounded bg-white border border-slate-200 text-[11px] text-slate-600 flex items-start justify-between">
                      <div>
                        <span className="font-bold text-slate-900">Bill To: </span>
                        <span>
                          {currentCustomerProfile?.address
                            ? currentCustomerProfile.address.replace(/\n/g, ', ')
                            : 'Plot # 20 Sector 12 - B NKIA, Karachi Pakistan'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleOpenProfileEditor}
                        className="text-primary hover:underline font-bold text-[10px] shrink-0 ml-2 cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <Label htmlFor="bill-date" required>
                    Invoice Date
                  </Label>
                  <Input
                    type="date"
                    id="bill-date"
                    value={invoiceDate}
                    onChange={(e) => setInvoiceDate(e.target.value)}
                    className="mt-1"
                  />
                  <p className="mt-1 text-[10px] text-muted-foreground font-semibold">
                    {formatVerboseDateDisplay(invoiceDate)}
                  </p>
                </div>

                <div>
                  <Label htmlFor="bill-subject">
                    Subject / Dept
                  </Label>
                  <div className="mt-1 grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setDepartmentSubject('TR')}
                      className={`h-9 px-2 text-xs font-bold rounded border transition-all cursor-pointer ${
                        departmentSubject === 'TR'
                          ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                          : 'bg-white text-muted-foreground border-input'
                      }`}
                    >
                      TR
                    </button>
                    <button
                      type="button"
                      onClick={() => setDepartmentSubject('TB')}
                      className={`h-9 px-2 text-xs font-bold rounded border transition-all cursor-pointer ${
                        departmentSubject === 'TB'
                          ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                          : 'bg-white text-muted-foreground border-input'
                      }`}
                    >
                      TB
                    </button>
                  </div>
                </div>
              </div>

              {/* Bills Cards Queue (1, 2, 3, 4+ at once!) */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                    <Receipt size={16} className="text-primary" />
                    <span>Invoices & Items to Generate ({billsQueue.length})</span>
                  </h3>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddMoreBill}
                    className="text-xs gap-1 border-primary/30 text-primary hover:bg-primary/5 cursor-pointer font-bold"
                  >
                    <Plus size={14} />
                    <span>Add Another Bill / Invoice</span>
                  </Button>
                </div>

                {billsQueue.map((bill, index) => (
                  <div
                    key={bill.id || index}
                    className="p-4 rounded-xl border border-border bg-card shadow-xs space-y-4 relative group"
                  >
                    {/* Bill Header Row */}
                    <div className="flex items-center justify-between border-b border-border/70 pb-2.5">
                      <div className="flex items-center gap-3">
                        <Badge variant="default" className="text-xs font-mono font-bold px-2 py-0.5">
                          Bill #{index + 1}
                        </Badge>
                        <div className="flex items-center gap-2">
                          <Label htmlFor={`inv-${index}`} className="text-xs font-semibold text-muted-foreground">
                            Invoice No:
                          </Label>
                          <Input
                            id={`inv-${index}`}
                            value={bill.invoiceNo}
                            onChange={(e) => handleBillChange(index, 'invoiceNo', e.target.value)}
                            className="h-7 w-36 text-xs font-mono font-bold bg-primary/5 border-primary/20 text-primary"
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {customerChallans.length > 0 && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleOpenChallanPicker(index)}
                            className="h-7 text-[11px] gap-1 text-primary border-primary/30 hover:bg-primary/5"
                          >
                            <ExternalLink size={12} />
                            <span>Select from Recorded Challans ({customerChallans.length})</span>
                          </Button>
                        )}
                        {billsQueue.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleRemoveBill(index)}
                            className="h-7 w-7 text-muted-foreground hover:text-destructive"
                            title="Remove Bill"
                          >
                            <Trash2 size={13} />
                          </Button>
                        )}
                      </div>
                    </div>

                    {/* Quick Item Fill Chips from previous challans */}
                    {customerPreviousItems.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <span className="text-[10.5px] font-bold text-muted-foreground flex items-center gap-1">
                          <Sparkles size={11} className="text-amber-500" />
                          Quick Item Autofill:
                        </span>
                        {customerPreviousItems.map((sug, sIdx) => (
                          <button
                            key={sIdx}
                            type="button"
                            onClick={() => handleBillChange(index, 'itemDescription', sug.sampleFormatted)}
                            className="text-[10px] px-2 py-0.5 rounded bg-muted hover:bg-primary hover:text-white transition-all font-medium border border-border cursor-pointer"
                          >
                            {sug.item} {sug.design && `(${sug.design})`}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Inputs: Item Description, Quantity, Unit, Rate, Amount */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
                      <div className="md:col-span-5">
                        <Label htmlFor={`desc-${index}`} required className="text-xs">
                          Item & Description (Multilines for Invoice) *
                        </Label>
                        <Textarea
                          id={`desc-${index}`}
                          rows={3}
                          value={bill.itemDescription}
                          onChange={(e) => handleBillChange(index, 'itemDescription', e.target.value)}
                          placeholder="e.g.&#10;PETROL (STY#TSR-001)&#10;UNIT .01&#10;LABLE&#10;DSN PETROL&#10;STY#TSR-001"
                          className="mt-1 font-mono text-xs"
                          required
                        />
                      </div>

                      <div className="md:col-span-2">
                        <Label htmlFor={`qty-${index}`} required className="text-xs">
                          Quantity *
                        </Label>
                        <Input
                          type="number"
                          id={`qty-${index}`}
                          value={bill.quantity}
                          onChange={(e) => handleBillChange(index, 'quantity', e.target.value)}
                          placeholder="e.g. 27268"
                          min="0"
                          step="any"
                          className="mt-1 font-mono font-bold text-sm"
                          required
                        />
                      </div>

                      <div className="md:col-span-1">
                        <Label htmlFor={`unit-${index}`} className="text-xs">
                          Unit
                        </Label>
                        <select
                          id={`unit-${index}`}
                          value={bill.unit || 'PCS'}
                          onChange={(e) => handleBillChange(index, 'unit', e.target.value)}
                          className="w-full mt-1 text-xs font-semibold border border-input rounded-md h-9 px-1.5 bg-background text-foreground"
                        >
                          <option value="PCS">PCS</option>
                          <option value="KG">KG</option>
                          <option value="SET">SET</option>
                          <option value="MTR">MTR</option>
                          <option value="ROLL">ROLL</option>
                        </select>
                      </div>

                      <div className="md:col-span-2">
                        <Label htmlFor={`rate-${index}`} required className="text-xs">
                          Rate (Rs.) *
                        </Label>
                        <Input
                          type="number"
                          id={`rate-${index}`}
                          value={bill.rate}
                          onChange={(e) => handleBillChange(index, 'rate', e.target.value)}
                          placeholder="e.g. 4.50"
                          min="0"
                          step="any"
                          className="mt-1 font-mono font-bold text-sm text-primary"
                          required
                        />
                      </div>

                      <div className="md:col-span-2">
                        <Label className="text-xs font-bold text-emerald-800">
                          Amount (PKR)
                        </Label>
                        <div className="mt-1 h-9 px-3 flex items-center font-mono font-black text-sm text-emerald-700 bg-emerald-50 rounded-md border border-emerald-200">
                          Rs. {formatNumber(bill.amount)}
                        </div>
                      </div>
                    </div>

                    {/* Notes & Challan Numbers Row */}
                    <div>
                      <Label htmlFor={`notes-${index}`} className="text-xs">
                        Notes & Challan Numbers (Appears at bottom of Invoice)
                      </Label>
                      <Input
                        id={`notes-${index}`}
                        value={bill.notes}
                        onChange={(e) => handleBillChange(index, 'notes', e.target.value)}
                        placeholder="e.g. Thanks for your business. Challan Number: 3706, 3708, 3700..."
                        className="mt-1 text-xs font-mono"
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Action Buttons Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  size="default"
                  onClick={handleAddMoreBill}
                  className="gap-1.5 font-bold"
                >
                  <Plus size={15} />
                  <span>Add Another Bill / Item</span>
                </Button>

                <div className="flex items-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="default"
                    onClick={() => {
                      setBillsQueue([
                        {
                          id: 'temp_1',
                          invoiceNo: settings?.nextInvoiceNo || 'INV-001083',
                          itemDescription: '',
                          quantity: '',
                          unit: 'PCS',
                          rate: '',
                          amount: 0,
                          notes: 'Thanks for your business.\nChallan Number: ',
                          selectedChallans: []
                        }
                      ]);
                      setFormError('');
                    }}
                  >
                    <RotateCcw size={14} />
                    <span>Reset</span>
                  </Button>

                  <Button
                    type="button"
                    variant="default"
                    size="default"
                    onClick={handleLaunchPreview}
                    className="gap-2 font-bold px-5 bg-primary hover:bg-primary/90"
                  >
                    <Eye size={15} />
                    <span>Preview & Edit A4 Invoice ({billsQueue.length})</span>
                  </Button>

                  <Button
                    type="button"
                    variant="default"
                    size="default"
                    onClick={handleDirectSaveFromForm}
                    className="gap-2 font-bold px-5 bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    <CheckCircle2 size={15} />
                    <span>Save Bill to History ({billsQueue.length})</span>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}


      {/* TAB 3: SAVED INVOICES REGISTER */}
      {activeTab === 'history' && (
        <Card className="flex-1 overflow-hidden border border-border shadow-xs">
          <CardHeader className="pb-3 border-b border-border bg-muted/20">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-bold text-foreground">
                  Saved Customer Invoices ({savedBills.length})
                </CardTitle>
                <CardDescription>
                  View, reprint, or manage all generated customer bills
                </CardDescription>
              </div>
              <Button
                variant="default"
                size="sm"
                onClick={() => setActiveTab('create')}
                className="text-xs gap-1"
              >
                <Plus size={14} />
                <span>New Invoice</span>
              </Button>
            </div>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/50 text-muted-foreground font-semibold">
                  <th className="py-2.5 px-4 w-12 text-center">#</th>
                  <th className="py-2.5 px-4">Invoice #</th>
                  <th className="py-2.5 px-4">Date</th>
                  <th className="py-2.5 px-4">Customer</th>
                  <th className="py-2.5 px-4">Item & Description</th>
                  <th className="py-2.5 px-4 text-right">Quantity</th>
                  <th className="py-2.5 px-4 text-right">Rate</th>
                  <th className="py-2.5 px-4 text-right">Amount (PKR)</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {savedBills.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-muted-foreground">
                      <Receipt className="mx-auto h-8 w-8 text-muted-foreground/40 mb-2" />
                      No customer invoices generated yet. Click "Create Bill(s)" above to generate one!
                    </td>
                  </tr>
                ) : (
                  savedBills.map((bill, idx) => (
                    <tr key={bill.id || idx} className="hover:bg-muted/30 transition-colors">
                      <td className="py-2.5 px-4 text-center font-mono text-muted-foreground">{idx + 1}</td>
                      <td className="py-2.5 px-4 font-mono font-bold text-primary">
                        {bill.invoiceNo || 'INV-001081'}
                      </td>
                      <td className="py-2.5 px-4">{formatVerboseDateDisplay(bill.invoiceDate)}</td>
                      <td className="py-2.5 px-4 font-bold text-foreground">{bill.customer}</td>
                      <td className="py-2.5 px-4 font-mono text-[11px] max-w-xs truncate">
                        {bill.itemDescription}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-semibold">
                        {formatNumber(bill.quantity)} {bill.unit || 'PCS'}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono">
                        {formatNumber(bill.rate)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-extrabold text-emerald-600">
                        Rs. {formatNumber(bill.amount)}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setPreviewBills([bill]);
                              setPreviewIndex(0);
                              setEditablePreviewData({ ...bill });
                              setActiveTab('preview');
                              if (onPreviewToggle) onPreviewToggle(true);
                            }}
                            className="h-7 text-xs gap-1"
                          >
                            <Eye size={12} />
                            <span>Preview</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => onDeleteBill && onDeleteBill(bill.id)}
                            className="h-7 w-7 text-muted-foreground hover:text-destructive"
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
            </table>
          </div>
        </Card>
      )}

      {/* MODAL 1: PICK CHALLANS FOR A BILL */}
      {challanPickerModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-2xs">
          <div className="w-full max-w-2xl bg-card border border-border rounded-xl shadow-2xl p-5 space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <div>
                <h3 className="font-bold text-sm text-foreground">
                  Select Recorded Challans for {selectedCustomer}
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  Checkmark challans to auto-calculate total quantity and auto-fill challan numbers
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setChallanPickerModal({ isOpen: false, billIndex: null, selectedIds: [] })}
              >
                ✕
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-1.5 divide-y divide-border">
              {customerChallans.map((ch) => {
                const isChecked = challanPickerModal.selectedIds.includes(ch.id);
                return (
                  <label
                    key={ch.id}
                    className="flex items-center gap-3 p-2.5 hover:bg-muted/30 rounded cursor-pointer transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => {
                        setChallanPickerModal(prev => {
                          const current = [...prev.selectedIds];
                          const exists = current.includes(ch.id);
                          return {
                            ...prev,
                            selectedIds: exists ? current.filter(id => id !== ch.id) : [...current, ch.id]
                          };
                        });
                      }}
                      className="rounded border-input text-primary focus:ring-primary h-4 w-4"
                    />
                    <div className="flex-1 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-primary">#{ch.serialNo}</span>
                        {ch.challanNo && <span className="text-muted-foreground font-mono">({ch.challanNo})</span>}
                        <span className="font-semibold text-foreground">{ch.item || 'Panel'}</span>
                        {ch.design && <span className="text-muted-foreground">({ch.design})</span>}
                      </div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">
                        Date: {ch.date} | Dept: {ch.department} | Quantity: <strong className="text-foreground">{ch.totalQuantity} {ch.quantityUnit || 'Pcs'}</strong>
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="flex justify-between items-center pt-3 border-t border-border">
              <span className="text-xs text-muted-foreground">
                Selected: <strong>{challanPickerModal.selectedIds.length}</strong> challan(s)
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setChallanPickerModal({ isOpen: false, billIndex: null, selectedIds: [] })}
                >
                  Cancel
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  onClick={handleApplyPickedChallans}
                  className="gap-1 font-bold"
                >
                  <Check size={14} />
                  <span>Apply to Bill</span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: CUSTOMER ADDRESS PROFILE EDITOR */}
      {customerProfileModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-2xs">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <h3 className="font-bold text-sm text-foreground">
                Customer Billing Profile: {customerProfileModal.customer}
              </h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCustomerProfileModal(prev => ({ ...prev, isOpen: false }))}
              >
                ✕
              </Button>
            </div>

            <div className="space-y-3">
              <div>
                <Label htmlFor="prof-address" required className="text-xs">
                  Full Billing Address (Printed on Invoices)
                </Label>
                <Textarea
                  id="prof-address"
                  rows={4}
                  value={customerProfileModal.address}
                  onChange={(e) => setCustomerProfileModal(prev => ({ ...prev, address: e.target.value }))}
                  placeholder="Plot # 20 Sector 12 - B NKIA, Karachi Pakistan&#10;Karachi&#10;Sind&#10;Pakistan"
                  className="mt-1 text-xs leading-relaxed"
                />
              </div>

              <div>
                <Label htmlFor="prof-phone" className="text-xs">
                  Phone / Mobile
                </Label>
                <Input
                  id="prof-phone"
                  value={customerProfileModal.phone}
                  onChange={(e) => setCustomerProfileModal(prev => ({ ...prev, phone: e.target.value }))}
                  placeholder="e.g. 021-36993159"
                  className="mt-1 text-xs"
                />
              </div>

              <div>
                <Label htmlFor="prof-contact" className="text-xs">
                  Contact Person
                </Label>
                <Input
                  id="prof-contact"
                  value={customerProfileModal.contactPerson}
                  onChange={(e) => setCustomerProfileModal(prev => ({ ...prev, contactPerson: e.target.value }))}
                  placeholder="e.g. Tariq Bhai"
                  className="mt-1 text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-border">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCustomerProfileModal(prev => ({ ...prev, isOpen: false }))}
              >
                Cancel
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={handleSaveProfile}
                className="gap-1 font-bold"
              >
                <Check size={14} />
                <span>Save Profile</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
