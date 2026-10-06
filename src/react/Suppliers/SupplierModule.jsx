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
  Building2,
  Receipt,
  Landmark,
  Wallet,
  CheckCircle2,
  X,
  CreditCard,
  Layers,
  FileCheck,
  ZoomIn,
  ZoomOut,
  Edit3,
  Check
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Textarea } from '../ui/Textarea';
import { Label } from '../ui/Label';
import { Badge } from '../ui/Badge';

export default function SupplierModule({
  suppliers = [],
  supplierEntries = [],
  supplierProfiles = {},
  banks = [],
  settings = {},
  onSaveEntry,
  onDeleteEntry,
  onAddSupplier,
  onDeleteSupplier,
  onSaveSupplierProfile,
  onSaveBank,
  onDeleteBank,
  onPreviewToggle
}) {
  // Navigation: 'list' (Roznamcha), 'inward' (New Purchase), 'payment' (Record Payment),
  // 'directory' (Suppliers & Opening Balances), 'banks' (Bank Accounts), 'preview' (Reports & Print)
  const [subTab, setSubTab] = useState('list');
  const [editingEntry, setEditingEntry] = useState(null);
  const [formError, setFormError] = useState('');

  // Selected Report Format in Print Center:
  // 'ledger' (Images 3,4,5,6,7), 'challan_summary' (Images 1,2,8), 'roznamcha' (Weekly/All), 'vouchers' (Credit/Debit Register)
  const [reportFormat, setReportFormat] = useState('ledger');

  // Page Orientation: 'portrait' (A4 Portrait - 210mm x 297mm) or 'landscape' (A4 Landscape - 297mm x 210mm)
  const [orientation, setOrientation] = useState('landscape');

  // Interactive Zoom Level (50% to 150%)
  const [zoom, setZoom] = useState(100);

  // In-place Report Editing Mode
  const [isEditMode, setIsEditMode] = useState(false);
  const [reportEdits, setReportEdits] = useState({});

  const handleClearEdits = () => {
    const count = Object.keys(reportEdits).length;
    if (count === 0) return;
    if (window.confirm(`Are you sure you want to reset and clear all ${count} edited field(s)? Original database data will be restored.`)) {
      setReportEdits({});
    }
  };

  const handleSelectReportFormat = (format) => {
    setReportFormat(format);
    if (format === 'challan_summary') {
      setOrientation('portrait');
    } else {
      setOrientation('landscape');
    }
  };

  const changeSubTab = (newTab) => {
    setSubTab(newTab);
    if (onPreviewToggle) {
      onPreviewToggle(newTab === 'preview');
    }
  };

  // -------------------------------------------------------------
  // FORMS STATE
  // -------------------------------------------------------------
  const defaultInwardForm = {
    id: '',
    entryType: 'inward',
    supplierName: '',
    date: new Date().toISOString().split('T')[0],
    billNo: '', // Invoice / Bill # e.g. CST0126-0015
    challanRef: '', // Challan No. REF e.g. C/73, C/75, C/82
    itemId: '', // Item Code / ID e.g. 0054, 0190
    productName: '', // Description e.g. SUPER WHITE
    drumsBalty: '0', // Drums / Balty count
    quantity: '', // Total KGs / Quantity
    unit: 'KG',
    customUnit: '',
    rate: '', // Price Per KG
    totalAmount: '', // Total Amount (Qty * Rate)
    remarks: ''
  };

  const defaultPaymentForm = {
    id: '',
    entryType: 'payment',
    supplierName: '',
    date: new Date().toISOString().split('T')[0],
    voucherNo: '', // e.g. V-000138
    paymentMode: 'Cheque', // 'Cheque', 'Bank Transfer', 'Cash', 'Pay Order'
    bankId: '', // Selected bank ID
    bankShortCode: '', // e.g. BAHL, MEBL
    bankName: '', // e.g. Bank AL Habib Limited
    chequeNo: '', // e.g. 11605192
    chequeDate: new Date().toISOString().split('T')[0], // Clearing date
    paidAmount: '',
    narration: '',
    remarks: ''
  };

  const [inwardForm, setInwardForm] = useState(defaultInwardForm);
  const [paymentForm, setPaymentForm] = useState(defaultPaymentForm);

  // Supplier Profile / Opening Balance Modal State
  const [profileModalSupplier, setProfileModalSupplier] = useState(null);
  const [profileFormData, setProfileFormData] = useState({
    openingBalance: '0',
    openingBalanceDate: '2025-01-01',
    openingBalanceType: 'DR',
    phone: '',
    address: '',
    contactPerson: '',
    ntn: ''
  });

  // Bank Modal State
  const [bankModalOpen, setBankModalOpen] = useState(false);
  const [editingBank, setEditingBank] = useState(null);
  const [bankFormData, setBankFormData] = useState({
    id: '',
    name: '',
    shortCode: '',
    accountNo: '',
    branch: ''
  });

  // -------------------------------------------------------------
  // FILTERS STATE
  // -------------------------------------------------------------
  const [search, setSearch] = useState('');
  const [directorySearch, setDirectorySearch] = useState('');
  const [filterSupplier, setFilterSupplier] = useState('');
  const [filterType, setFilterType] = useState('all'); // 'all', 'inward', 'payment'
  const [filterBank, setFilterBank] = useState('all');
  const [datePreset, setDatePreset] = useState('all'); // 'all', 'single', 'today', 'yesterday', 'this-week', 'this-month', 'custom'
  const [singleDate, setSingleDate] = useState(new Date().toISOString().split('T')[0]);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // Helper: Format Number
  const formatNumber = (num) => {
    if (num === null || num === undefined || isNaN(num)) return '0';
    return Number(num).toLocaleString('en-US');
  };

  // Helper: Format Date
  const formatDateDisplay = (dateStr) => {
    if (!dateStr) return '';
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    } catch (e) {}
    return dateStr;
  };

  const clampText = (str, maxChars = 75, fallback = '-') => {
    if (!str) return fallback;
    const trimmed = String(str).trim();
    if (!trimmed) return fallback;
    if (trimmed.length <= maxChars) return trimmed;
    return trimmed.substring(0, maxChars).trim() + '...';
  };

  // -------------------------------------------------------------
  // OPENING BALANCE CALCULATION FOR SUPPLIERS
  // -------------------------------------------------------------
  // Calculates starting opening balance for any supplier on any given start date
  const getSupplierOpeningBalance = (supplierName, forDateStr = null) => {
    if (!supplierName) return 0;
    const profile = supplierProfiles[supplierName] || {};
    let bal = parseFloat(profile.openingBalance) || 0;
    if (profile.openingBalanceType === 'CR') bal = -bal;

    // Roll forward all transactions of this supplier that happened BEFORE forDateStr
    if (forDateStr) {
      supplierEntries.forEach((e) => {
        if (e.supplierName !== supplierName) return;
        if (e.date && e.date < forDateStr) {
          const isPay =
            e.entryType === 'payment' ||
            (!e.productName && (parseFloat(e.paidAmount) || 0) > 0);
          if (isPay) {
            bal -= (parseFloat(e.paidAmount || e.totalAmount) || 0);
          } else {
            bal += (parseFloat(e.totalAmount) || 0);
          }
        }
      });
    }
    return bal;
  };

  // -------------------------------------------------------------
  // DATE FILTER EVALUATION
  // -------------------------------------------------------------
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
      return (
        targetDate.getMonth() === today.getMonth() &&
        targetDate.getFullYear() === today.getFullYear()
      );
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

  // Determine starting date of current filter period for opening balance label
  const periodStartDate = useMemo(() => {
    if (datePreset === 'custom' && fromDate) return fromDate;
    if (datePreset === 'single') return singleDate;
    if (datePreset === 'today') return new Date().toISOString().split('T')[0];
    if (datePreset === 'yesterday') {
      const d = new Date();
      d.setDate(d.getDate() - 1);
      return d.toISOString().split('T')[0];
    }
    if (datePreset === 'this-week') {
      const d = new Date();
      d.setDate(d.getDate() - 7);
      return d.toISOString().split('T')[0];
    }
    if (datePreset === 'this-month') {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
    }
    // Default or 'all'
    const profile = filterSupplier ? supplierProfiles[filterSupplier] : null;
    return profile?.openingBalanceDate || '2025-01-01';
  }, [datePreset, fromDate, singleDate, filterSupplier, supplierProfiles]);

  // -------------------------------------------------------------
  // DATA FILTERING & LEDGER BALANCE ENGINE
  // -------------------------------------------------------------
  const { filteredEntries, stats, supplierSummaryList } = useMemo(() => {
    // 1. Filter entries
    const list = supplierEntries.filter((entry) => {
      const isPayment =
        entry.entryType === 'payment' ||
        (!entry.productName && (parseFloat(entry.paidAmount) || 0) > 0);
      const eType = isPayment ? 'payment' : 'inward';

      if (filterType !== 'all' && filterType !== eType) return false;
      if (filterSupplier && entry.supplierName !== filterSupplier) return false;
      if (filterBank !== 'all') {
        const entryBank = entry.bankShortCode || entry.bankName || '';
        if (entryBank !== filterBank) return false;
      }
      if (!isDateInRange(entry.date)) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const match =
          (entry.supplierName || '').toLowerCase().includes(q) ||
          (entry.productName || '').toLowerCase().includes(q) ||
          (entry.billNo || '').toLowerCase().includes(q) ||
          (entry.voucherNo || '').toLowerCase().includes(q) ||
          (entry.receiptNo || '').toLowerCase().includes(q) ||
          (entry.challanRef || '').toLowerCase().includes(q) ||
          (entry.chequeNo || '').toLowerCase().includes(q) ||
          (entry.bankShortCode || '').toLowerCase().includes(q) ||
          (entry.bankName || '').toLowerCase().includes(q) ||
          (entry.paymentMode || '').toLowerCase().includes(q) ||
          (entry.remarks || '').toLowerCase().includes(q) ||
          (entry.narration || '').toLowerCase().includes(q);
        if (!match) return false;
      }

      return true;
    });

    // 2. Sort chronologically for ledger
    const sorted = [...list].sort((a, b) => new Date(a.date) - new Date(b.date));

    // Calculate effective opening balance for the selected supplier
    const openingBal = filterSupplier
      ? getSupplierOpeningBalance(filterSupplier, datePreset === 'all' ? null : periodStartDate)
      : 0;

    let running = openingBal;
    let totalPurchases = 0;
    let totalPaid = 0;

    const withBalance = sorted.map((e, idx) => {
      const isPayment =
        e.entryType === 'payment' ||
        (!e.productName && (parseFloat(e.paidAmount) || 0) > 0);
      const inwardVal = isPayment ? 0 : parseFloat(e.totalAmount) || 0;
      const paidVal = isPayment
        ? parseFloat(e.paidAmount || e.totalAmount) || 0
        : parseFloat(e.paidAmount) || 0;

      totalPurchases += inwardVal;
      totalPaid += paidVal;
      running += inwardVal - paidVal;

      // Extract cheque & bank details for narration / details column
      const bankCode = e.bankShortCode || (e.bankName ? e.bankName.substring(0, 4).toUpperCase() : '');
      const chq = e.chequeNo || e.receiptNo || '';
      const clrDate = e.chequeDate ? formatDateDisplay(e.chequeDate) : '';

      let detailsCol = e.details || '';
      if (!detailsCol) {
        if (isPayment) {
          if (chq || bankCode) {
            detailsCol = `${chq ? chq + ' ' : ''}${bankCode}${clrDate ? '-' + clrDate : ''}`.trim();
          } else {
            detailsCol = e.paymentMode || 'Cash';
          }
        } else {
          detailsCol = e.challanRef
            ? (e.challanRef.toLowerCase().includes('challan') ? e.challanRef : `M.Challan No. ${e.challanRef}`)
            : (e.billNo ? `Bill: ${e.billNo}` : '-');
        }
      }

      let narrationCol = e.narration || '';
      if (!narrationCol) {
        if (isPayment) {
          narrationCol = `CHQ RCVD/ISSUED FROM MODERN (${e.paymentMode || 'Cheque'}${chq ? ' #: ' + chq : ''}${bankCode ? ' ' + bankCode : ''})`;
        } else {
          narrationCol = `SALES INVOICE NO ${e.billNo || 'REF'}, CLIENT: MODERN SCREEN PRINT`;
        }
      }

      const voucherDisplay = e.voucherNo || e.billNo || (isPayment ? `V-${String(1000 + idx).padStart(6, '0')}` : `INV-${String(2000 + idx).padStart(6, '0')}`);

      return {
        ...e,
        postingNo: e.postingNo || idx + 1,
        isPayment,
        inwardVal,
        paidVal,
        runningBalance: running,
        detailsCol,
        narrationCol,
        voucherDisplay
      };
    });

    // 3. Compute per-supplier summary directory metrics
    const suppMap = {};
    suppliers.forEach((s) => {
      const prof = supplierProfiles[s] || {};
      const initialOpBal = parseFloat(prof.openingBalance) || 0;
      suppMap[s] = {
        name: s,
        openingBalance: initialOpBal,
        openingBalanceDate: prof.openingBalanceDate || '2025-01-01',
        openingBalanceType: prof.openingBalanceType || 'DR',
        phone: prof.phone || '',
        address: prof.address || '',
        contactPerson: prof.contactPerson || '',
        totalPurchases: 0,
        totalPaid: 0,
        currentBalance: initialOpBal * (prof.openingBalanceType === 'CR' ? -1 : 1)
      };
    });

    supplierEntries.forEach((e) => {
      if (!suppMap[e.supplierName]) {
        suppMap[e.supplierName] = {
          name: e.supplierName,
          openingBalance: 0,
          openingBalanceDate: '2025-01-01',
          openingBalanceType: 'DR',
          phone: '',
          address: '',
          contactPerson: '',
          totalPurchases: 0,
          totalPaid: 0,
          currentBalance: 0
        };
      }
      const isPay =
        e.entryType === 'payment' ||
        (!e.productName && (parseFloat(e.paidAmount) || 0) > 0);
      const inVal = isPay ? 0 : parseFloat(e.totalAmount) || 0;
      const pdVal = isPay
        ? parseFloat(e.paidAmount || e.totalAmount) || 0
        : parseFloat(e.paidAmount) || 0;

      suppMap[e.supplierName].totalPurchases += inVal;
      suppMap[e.supplierName].totalPaid += pdVal;
      suppMap[e.supplierName].currentBalance += inVal - pdVal;
    });

    return {
      filteredEntries: withBalance,
      stats: {
        openingBalance: openingBal,
        totalPurchases,
        totalPaid,
        netBalance: openingBal + totalPurchases - totalPaid
      },
      supplierSummaryList: Object.values(suppMap)
    };
  }, [
    supplierEntries,
    suppliers,
    supplierProfiles,
    search,
    filterSupplier,
    filterType,
    filterBank,
    datePreset,
    singleDate,
    fromDate,
    toDate,
    periodStartDate
  ]);

  // -------------------------------------------------------------
  // LEDGER REPORT AGGREGATION (FORMAT 1)
  // -------------------------------------------------------------
  // Combines individual delivery challans of the same bill / date into a single ledger transaction row
  // with auto-generated Details listing all challans and total debit sum, exactly as requested.
  const ledgerGroupedEntries = useMemo(() => {
    if (filteredEntries.length === 0) return [];

    const openingBal = stats.openingBalance || 0;
    const groups = [];
    let currentInwardGroup = null;

    for (const e of filteredEntries) {
      if (e.isPayment) {
        if (currentInwardGroup) {
          groups.push(currentInwardGroup);
          currentInwardGroup = null;
        }
        groups.push({
          ...e,
          isGroup: false
        });
      } else {
        // Group key based on voucherNo or billNo or date
        const groupKey = e.voucherNo || e.billNo || `${e.supplierName}_${e.date}`;
        if (currentInwardGroup && currentInwardGroup.groupKey === groupKey) {
          currentInwardGroup.inwardVal += e.inwardVal;
          if (e.challanRef && !currentInwardGroup.challanRefs.includes(e.challanRef)) {
            currentInwardGroup.challanRefs.push(e.challanRef);
          }
          currentInwardGroup.subItems.push(e);
        } else {
          if (currentInwardGroup) {
            groups.push(currentInwardGroup);
          }
          currentInwardGroup = {
            id: `grp_${e.voucherNo || e.billNo || e.id}`,
            groupKey,
            supplierName: e.supplierName,
            date: e.date,
            billNo: e.billNo,
            voucherNo: e.voucherNo || e.billNo,
            postingNo: e.postingNo,
            isPayment: false,
            voucherDisplay: e.voucherDisplay || e.voucherNo || e.billNo,
            inwardVal: e.inwardVal,
            paidVal: 0,
            challanRefs: e.challanRef ? [e.challanRef] : [],
            subItems: [e]
          };
        }
      }
    }
    if (currentInwardGroup) {
      groups.push(currentInwardGroup);
    }

    let running = openingBal;
    return groups.map((g, idx) => {
      running += g.inwardVal - g.paidVal;
      let detailsCol = g.detailsCol || '';
      if (!g.isPayment) {
        if (g.challanRefs && g.challanRefs.length > 0) {
          const formatted = g.challanRefs.map(c => (c.startsWith('C/') || c.startsWith('SR') ? c : `C/${c}`));
          detailsCol = `M.Challan No. ${formatted.join(', ')}`;
        } else {
          detailsCol = g.billNo ? `Bill: ${g.billNo}` : '-';
        }
      }
      return {
        ...g,
        postingNo: g.postingNo || idx + 1,
        runningBalance: running,
        detailsCol
      };
    });
  }, [filteredEntries, stats.openingBalance]);

  // -------------------------------------------------------------
  // PAGINATION ENGINE FOR MULTI-PAGE PRINT (PORTRAIT & LANDSCAPE)
  // -------------------------------------------------------------
  const isPortrait = orientation === 'portrait';

  // Smart Page Budget: In challan_summary, each unique date creates a banner row.
  // We calculate weight units so that neither portrait nor landscape ever cuts off rows at the bottom!
  const pages = useMemo(() => {
    const targetList = reportFormat === 'ledger' ? ledgerGroupedEntries : filteredEntries;
    if (targetList.length === 0) return [[]];

    if (reportFormat === 'challan_summary') {
      const maxUnits = isPortrait ? 21 : 12;
      const chunked = [];
      let currentPage = [];
      let currentUnits = 0;
      let lastDate = null;

      for (let i = 0; i < targetList.length; i++) {
        const entry = targetList[i];
        const needsBanner = (lastDate !== entry.date);
        const entryUnits = needsBanner ? 1.6 : 1.0;

        if (currentPage.length > 0 && (currentUnits + entryUnits > maxUnits)) {
          chunked.push(currentPage);
          currentPage = [entry];
          currentUnits = 1.6;
          lastDate = entry.date;
        } else {
          currentPage.push(entry);
          currentUnits += entryUnits;
          lastDate = entry.date;
        }
      }
      if (currentPage.length > 0) {
        chunked.push(currentPage);
      }
      return chunked;
    }

    // Smart page budget for ledger (grouped vouchers matching printed paper)
    if (reportFormat === 'ledger') {
      const maxRows = isPortrait ? 16 : 12;
      const chunked = [];
      for (let i = 0; i < targetList.length; i += maxRows) {
        chunked.push(targetList.slice(i, i + maxRows));
      }
      return chunked;
    }

    // Default for roznamcha / vouchers
    const maxRows = isPortrait ? 22 : 14;
    const chunked = [];
    for (let i = 0; i < targetList.length; i += maxRows) {
      chunked.push(targetList.slice(i, i + maxRows));
    }
    return chunked;
  }, [filteredEntries, ledgerGroupedEntries, reportFormat, isPortrait]);

  // -------------------------------------------------------------
  // FORM HANDLERS (INWARD & PAYMENT)
  // -------------------------------------------------------------
  const handleStartEdit = (entry) => {
    setEditingEntry(entry);
    const isPayment =
      entry.entryType === 'payment' ||
      (!entry.productName && (parseFloat(entry.paidAmount) || 0) > 0);

    if (isPayment) {
      setPaymentForm({
        id: entry.id,
        entryType: 'payment',
        supplierName: entry.supplierName || '',
        date: entry.date || new Date().toISOString().split('T')[0],
        voucherNo: entry.voucherNo || entry.billNo || '',
        paymentMode: entry.paymentMode || 'Cheque',
        bankId: entry.bankId || '',
        bankShortCode: entry.bankShortCode || '',
        bankName: entry.bankName || '',
        chequeNo: entry.chequeNo || entry.receiptNo || '',
        chequeDate: entry.chequeDate || entry.date || new Date().toISOString().split('T')[0],
        paidAmount: entry.paidAmount || entry.totalAmount || '',
        narration: entry.narration || '',
        remarks: entry.remarks || ''
      });
      changeSubTab('payment');
    } else {
      const standardUnits = ['KG', 'Meters', 'Rolls', 'Bags', 'Cartons', 'Pcs', 'Liters'];
      const isStandard = standardUnits.includes(entry.unit);
      setInwardForm({
        id: entry.id,
        entryType: 'inward',
        supplierName: entry.supplierName || '',
        date: entry.date || new Date().toISOString().split('T')[0],
        billNo: entry.billNo || '',
        challanRef: entry.challanRef || '',
        itemId: entry.itemId || '',
        productName: entry.productName || '',
        drumsBalty: entry.drumsBalty || '0',
        quantity: entry.quantity || '',
        unit: isStandard ? entry.unit || 'KG' : 'Custom',
        customUnit: isStandard ? '' : entry.unit || '',
        rate: entry.rate || '',
        totalAmount: entry.totalAmount || '',
        remarks: entry.remarks || ''
      });
      changeSubTab('inward');
    }
  };

  const handleSubmitInward = (e) => {
    e.preventDefault();
    if (!inwardForm.supplierName.trim()) {
      setFormError('Please select or enter Supplier / Company Name');
      return;
    }
    if (!inwardForm.productName.trim()) {
      setFormError('Please enter Product Description (e.g. SUPER WHITE, FLOCK GELL, RED PHF)');
      return;
    }
    if (!inwardForm.quantity || parseFloat(inwardForm.quantity) <= 0) {
      setFormError('Please enter valid Quantity');
      return;
    }

    const finalUnit =
      inwardForm.unit === 'Custom'
        ? inwardForm.customUnit.trim() || 'Unit'
        : inwardForm.unit;

    const q = parseFloat(inwardForm.quantity) || 0;
    const r = parseFloat(inwardForm.rate) || 0;
    const total = parseFloat(inwardForm.totalAmount) || q * r;

    const payload = {
      ...inwardForm,
      entryType: 'inward',
      quantity: q,
      rate: r,
      totalAmount: total,
      paidAmount: 0,
      unit: finalUnit
    };

    onSaveEntry(payload);
    setInwardForm(defaultInwardForm);
    setEditingEntry(null);
    setFormError('');
    changeSubTab('list');
  };

  const handleSubmitPayment = (e) => {
    e.preventDefault();
    if (!paymentForm.supplierName.trim()) {
      setFormError('Please select or enter Supplier / Company Name');
      return;
    }
    if (!paymentForm.paidAmount || parseFloat(paymentForm.paidAmount) <= 0) {
      setFormError('Please enter valid Paid Amount');
      return;
    }

    const paid = parseFloat(paymentForm.paidAmount) || 0;
    const bankObj = banks.find((b) => b.id === paymentForm.bankId) || {};
    const shortCode = paymentForm.bankShortCode || bankObj.shortCode || '';
    const bName = paymentForm.bankName || bankObj.name || '';

    // Auto-generate standard narration if left empty
    let narr = paymentForm.narration.trim();
    if (!narr) {
      if (paymentForm.paymentMode === 'Cheque') {
        narr = `CHQ RCVD/ISSUED FROM MODERN (Cheque # ${paymentForm.chequeNo || 'N/A'}${shortCode ? ' ' + shortCode : ''})`;
      } else if (paymentForm.paymentMode === 'Bank Transfer') {
        narr = `BANK TRANSFER VIA ${shortCode || bName || 'ONLINE'}${paymentForm.chequeNo ? ' REF: ' + paymentForm.chequeNo : ''}`;
      } else {
        narr = `CASH RCVD/PAID TO ${paymentForm.supplierName}`;
      }
    }

    const payload = {
      ...paymentForm,
      entryType: 'payment',
      bankShortCode: shortCode,
      bankName: bName,
      productName: `Payment (${paymentForm.paymentMode || 'Cash'})`,
      quantity: 0,
      rate: 0,
      totalAmount: 0,
      paidAmount: paid,
      unit: '',
      narration: narr,
      billNo: paymentForm.voucherNo || paymentForm.chequeNo || ''
    };

    onSaveEntry(payload);
    setPaymentForm(defaultPaymentForm);
    setEditingEntry(null);
    setFormError('');
    changeSubTab('list');
  };

  // -------------------------------------------------------------
  // SUPPLIER PROFILE & OPENING BALANCE HANDLERS
  // -------------------------------------------------------------
  const handleOpenProfileModal = (supplierName) => {
    setProfileModalSupplier(supplierName);
    const existing = supplierProfiles[supplierName] || {};
    setProfileFormData({
      openingBalance: existing.openingBalance !== undefined ? String(existing.openingBalance) : '0',
      openingBalanceDate: existing.openingBalanceDate || '2025-01-01',
      openingBalanceType: existing.openingBalanceType || 'DR',
      phone: existing.phone || '',
      address: existing.address || '',
      contactPerson: existing.contactPerson || '',
      ntn: existing.ntn || ''
    });
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    if (!profileModalSupplier) return;
    if (onSaveSupplierProfile) {
      onSaveSupplierProfile(profileModalSupplier, {
        ...profileFormData,
        openingBalance: parseFloat(profileFormData.openingBalance) || 0
      });
    }
    setProfileModalSupplier(null);
  };

  // -------------------------------------------------------------
  // BANK ACCOUNTS HANDLERS
  // -------------------------------------------------------------
  const handleOpenBankModal = (bank = null) => {
    if (bank) {
      setEditingBank(bank);
      setBankFormData({
        id: bank.id,
        name: bank.name || '',
        shortCode: bank.shortCode || '',
        accountNo: bank.accountNo || '',
        branch: bank.branch || ''
      });
    } else {
      setEditingBank(null);
      setBankFormData({
        id: '',
        name: '',
        shortCode: '',
        accountNo: '',
        branch: ''
      });
    }
    setBankModalOpen(true);
  };

  const handleSaveBankForm = (e) => {
    e.preventDefault();
    if (!bankFormData.name.trim()) return;
    if (onSaveBank) {
      onSaveBank({
        ...bankFormData,
        shortCode: (bankFormData.shortCode || bankFormData.name.substring(0, 4)).toUpperCase().trim()
      });
    }
    setBankModalOpen(false);
  };

  // -------------------------------------------------------------
  // PRINT & EXPORT HANDLERS (PORTRAIT & LANDSCAPE AWARE)
  // -------------------------------------------------------------
  const handlePrint = () => {
    document.body.classList.remove('printing-slip');
    if (isPortrait) {
      document.body.classList.add('print-portrait');
    } else {
      document.body.classList.remove('print-portrait');
    }
    if (window.api && window.api.printPage) {
      window.api.printPage({ landscape: !isPortrait, pageSize: 'A4' });
    } else {
      window.print();
    }
  };

  const handleSavePDF = async () => {
    document.body.classList.remove('printing-slip');
    if (isPortrait) {
      document.body.classList.add('print-portrait');
    } else {
      document.body.classList.remove('print-portrait');
    }

    let titlePrefix = 'Supplier';
    if (reportFormat === 'ledger') {
      titlePrefix = filterSupplier ? `Ledger_${filterSupplier.replace(/[^a-zA-Z0-9_-]/g, '_')}` : 'Suppliers_Ledger';
    } else if (reportFormat === 'challan_summary') {
      titlePrefix = `Challan_Summary_${filterSupplier ? filterSupplier.replace(/[^a-zA-Z0-9_-]/g, '_') : 'Bill'}`;
    } else if (reportFormat === 'roznamcha') {
      titlePrefix = 'Suppliers_Weekly_Roznamcha';
    } else {
      titlePrefix = 'Suppliers_Voucher_Register';
    }
    const safeTitle = `${titlePrefix}_${new Date().toISOString().split('T')[0]}.pdf`;

    try {
      if (window.api && window.api.exportPDF) {
        const res = await window.api.exportPDF({ landscape: !isPortrait, fileName: safeTitle });
        if (res.success) {
          alert('PDF document saved successfully: ' + res.filePath);
        } else if (res.error) {
          alert('PDF export error: ' + res.error);
        }
      } else {
        window.print();
      }
    } catch (err) {
      alert('Error exporting PDF: ' + err.message);
    } finally {
      document.body.classList.remove('print-portrait');
    }
  };

  const handleExportExcel = async () => {
    if (filteredEntries.length === 0) {
      alert('No records available to export.');
      return;
    }

    const sourceList = reportFormat === 'ledger' ? ledgerGroupedEntries : filteredEntries;
    const rows = sourceList.map((e, idx) => {
      if (reportFormat === 'challan_summary') {
        const pName = reportEdits[`${e.id}_productName`] ?? (e.productName || (e.isPayment ? 'Payment Cleared' : '-'));
        const cRef = reportEdits[`${e.id}_challanRef`] ?? (e.challanRef || e.billNo || '-');
        const rVal = reportEdits[`${e.id}_rate`] ?? (e.isPayment || !e.rate ? '-' : formatNumber(e.rate));
        const dVal = reportEdits[`${e.id}_drumsBalty`] ?? (e.drumsBalty || '0');
        const qVal = reportEdits[`${e.id}_quantity`] ?? (e.isPayment ? '-' : formatNumber(e.quantity));
        const amt = reportEdits[`${e.id}_amount`] ?? (e.inwardVal ? formatNumber(e.inwardVal) : (e.isPayment ? `(Rs. ${formatNumber(e.paidVal)})` : '-'));

        return {
          'S.No': idx + 1,
          Date: e.date || '',
          'Item ID': reportEdits[`${e.id}_itemId`] ?? (e.itemId || ''),
          'Description': pName,
          'Challan No(s).': cRef,
          'Price Per KG': rVal,
          'Drums / Balty': dVal,
          'Total KGs': qVal,
          'Net Amount': amt
        };
      }

      const det = reportEdits[`${e.id}_details`] ?? (e.detailsCol || '');
      const deb = reportEdits[`${e.id}_debit`] ?? (e.inwardVal || 0);
      const crd = reportEdits[`${e.id}_credit`] ?? (e.paidVal || 0);
      const bal = reportEdits[`${e.id}_balance`] ?? (e.runningBalance !== undefined ? `${e.runningBalance} DR` : '');

      return {
        'Posting #': reportEdits[`${e.id}_postingNo`] ?? e.postingNo,
        'Voucher #': reportEdits[`${e.id}_voucherDisplay`] ?? e.voucherDisplay,
        Date: e.date || '',
        Type: e.isPayment ? 'Credit Note (Payment)' : 'Debit Note (Inward)',
        'Supplier / Party': e.supplierName || '',
        Details: det,
        'Debit (Inward Rs.)': deb,
        'Credit (Paid Rs.)': crd,
        'Running Balance (Rs.)': bal
      };
    });

    if (window.api && window.api.exportExcel) {
      const res = await window.api.exportExcel({
        title: filterSupplier
          ? `${filterSupplier}_${reportFormat === 'challan_summary' ? 'Challan_Bill' : 'Statement'}`
          : 'Suppliers_Statement',
        rows
      });
      if (res.success) {
        alert('Excel file saved: ' + res.filePath);
      }
    }
  };

  const periodLabel = useMemo(() => {
    if (datePreset === 'all') return 'All Recorded Dates';
    if (datePreset === 'single') return `Date: ${formatDateDisplay(singleDate)}`;
    if (datePreset === 'today') return 'Today';
    if (datePreset === 'yesterday') return 'Yesterday';
    if (datePreset === 'this-week') return 'This Week / Past 7 Days';
    if (datePreset === 'this-month') return 'This Month';
    if (datePreset === 'custom') {
      const f = fromDate ? formatDateDisplay(fromDate) : 'Start';
      const t = toDate ? formatDateDisplay(toDate) : 'Present';
      return `${f} to ${t}`;
    }
    return 'All Dates';
  }, [datePreset, singleDate, fromDate, toDate]);

  // Timestamp for report header
  const todayStr = useMemo(() => {
    const d = new Date();
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    return `${day}/${month}/${year} ${time}`;
  }, []);

  // -------------------------------------------------------------
  // IN-PLACE EDITABLE TEXT HELPER
  // -------------------------------------------------------------
  const EditableText = ({
    editKey,
    value,
    className = '',
    style = {},
    as: Comp = 'span'
  }) => {
    const currentVal =
      reportEdits[editKey] !== undefined
        ? reportEdits[editKey]
        : value !== null && value !== undefined
        ? String(value)
        : '';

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
            ? 'bg-amber-100/80 text-slate-950 font-bold rounded px-0.5'
            : 'hover:bg-slate-100/90 focus:bg-amber-50/70 rounded px-0.5'
        }`}
        style={{
          ...style,
          outline: 'none',
          border: 'none',
          display: Comp === 'span' ? 'inline-block' : undefined
        }}
        onBlur={(e) => {
          const newVal = e.currentTarget.innerText;
          if (newVal !== String(value || '')) {
            setReportEdits((prev) => ({ ...prev, [editKey]: newVal }));
          } else if (reportEdits[editKey] !== undefined) {
            setReportEdits((prev) => {
              const copy = { ...prev };
              delete copy[editKey];
              return copy;
            });
          }
        }}
        title="Directly editable text"
      >
        {currentVal}
      </Comp>
    );
  };

  // -------------------------------------------------------------
  // RENDER REPORT PREVIEW SCREEN (4 FORMATS)
  // -------------------------------------------------------------
  if (subTab === 'preview') {
    return (
      <>
        <style>{`
          @page { size: ${isPortrait ? 'A4 portrait' : 'A4 landscape'}; margin: 0; }
          @media print {
            body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          }
        `}</style>

        <div className="report-preview-wrapper">
          {/* Action Toolbar on Screen (Hidden During Print) */}
          <div className="preview-toolbar no-print">
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="secondary" size="sm" onClick={() => changeSubTab('list')}>
                <ArrowLeft size={15} />
                <span>Back to Entries</span>
              </Button>

              {/* Report Format Switcher */}
              <div className="flex items-center gap-2 border-l border-slate-300 pl-3">
                <span className="text-xs font-bold text-slate-700">Report Format:</span>
                <select
                  value={reportFormat}
                  onChange={(e) => handleSelectReportFormat(e.target.value)}
                  className="text-xs border border-slate-300 rounded px-2.5 py-1.5 bg-white font-semibold text-slate-900 shadow-xs focus:ring-1 focus:ring-primary"
                >
                  <option value="ledger">1. Supplier Ledger Statement (Khata - Photos 3,4,5)</option>
                  <option value="challan_summary">2. Inward Challan Summary (Purchase Bill - Photos 1,2)</option>
                  <option value="roznamcha">3. Weekly Consolidated Roznamcha (All Suppliers)</option>
                  <option value="vouchers">4. Voucher Register (Credit & Debit Notes)</option>
                </select>
              </div>

              {/* Page Orientation Selector */}
              <div className="flex items-center bg-slate-100 p-0.5 rounded border border-slate-300">
                <button
                  type="button"
                  onClick={() => setOrientation('portrait')}
                  className={`px-2.5 py-1 text-xs font-bold rounded transition-colors ${
                    isPortrait
                      ? 'bg-primary text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                  title="A4 Portrait (Vertical 210mm x 297mm) - Recommended for Inward Challan Bill"
                >
                  Portrait (A4)
                </button>
                <button
                  type="button"
                  onClick={() => setOrientation('landscape')}
                  className={`px-2.5 py-1 text-xs font-bold rounded transition-colors ${
                    !isPortrait
                      ? 'bg-primary text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                  title="A4 Landscape (Horizontal 297mm x 210mm) - Recommended for Accounting Ledgers"
                >
                  Landscape (A4)
                </button>
              </div>

              {/* Interactive Zoom Controls */}
              <div className="flex items-center bg-slate-100 p-0.5 rounded border border-slate-300">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(50, z - 10))}
                  className="p-1 text-xs font-black text-slate-700 hover:text-slate-900 rounded hover:bg-slate-200 transition-colors"
                  title="Zoom Out"
                >
                  <ZoomOut size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom(100)}
                  className="px-2 py-0.5 text-xs font-mono font-bold text-slate-700 hover:text-slate-900 min-w-[46px] text-center"
                  title="Reset Zoom to 100%"
                >
                  {zoom}%
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(150, z + 10))}
                  className="p-1 text-xs font-black text-slate-700 hover:text-slate-900 rounded hover:bg-slate-200 transition-colors"
                  title="Zoom In"
                >
                  <ZoomIn size={13} />
                </button>
              </div>

              {/* In-place Editable Toggle */}
              <div className="flex items-center gap-1.5 border-l border-slate-300 pl-3">
                <Button
                  variant={isEditMode ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setIsEditMode((prev) => !prev)}
                  className={isEditMode ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-xs' : 'text-slate-700 font-semibold'}
                  title="Click to edit text, items or amounts directly on the report"
                >
                  <Edit3 size={14} />
                  <span>{isEditMode ? '✓ Editing Mode' : 'Edit Report'}</span>
                </Button>

                {Object.keys(reportEdits).length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleClearEdits}
                    className="text-red-600 hover:text-red-700 border-red-200 hover:bg-red-50 text-xs"
                    title="Clear all edits and restore original values"
                  >
                    <RotateCcw size={13} />
                    <span>Clear Edits ({Object.keys(reportEdits).length})</span>
                  </Button>
                )}
              </div>

              <div className="text-xs text-slate-600 pl-2">
                <strong>{filterSupplier ? filterSupplier : 'All Suppliers'}</strong> ({reportFormat === 'ledger' ? ledgerGroupedEntries.length : filteredEntries.length} {reportFormat === 'ledger' ? 'Vouchers' : 'Records'}, {pages.length} {pages.length === 1 ? 'Page' : 'Pages'})
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={handleExportExcel}>
                <FileSpreadsheet size={15} />
                <span>Export Excel</span>
              </Button>
              <Button variant="secondary" size="sm" onClick={handleSavePDF}>
                <FileDown size={15} />
                <span>Save PDF ({isPortrait ? 'Portrait' : 'Landscape'})</span>
              </Button>
              <Button variant="default" size="sm" onClick={handlePrint}>
                <Printer size={15} />
                <span>Print ({isPortrait ? 'Portrait' : 'Landscape'})</span>
              </Button>
            </div>
          </div>

          {/* Edit Mode Notification Banner */}
          {isEditMode && (
            <div className="bg-amber-500/10 border-b border-amber-500/30 px-6 py-2 flex items-center justify-between text-xs text-amber-950 no-print">
              <div className="flex items-center gap-2">
                <span className="font-extrabold bg-amber-600 text-white px-1.5 py-0.5 rounded text-[10px] uppercase tracking-wide">
                  Edit Mode Active
                </span>
                <span>
                  Click any cell, title, item, or amount on the report to edit it directly. Your edits will be included in <strong>Print</strong>, <strong>PDF Export</strong>, and <strong>Excel</strong>.
                </span>
              </div>
              {Object.keys(reportEdits).length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="font-bold text-amber-900">{Object.keys(reportEdits).length} field(s) edited</span>
                  <button
                    onClick={handleClearEdits}
                    className="text-[11px] bg-red-600 hover:bg-red-700 text-white px-2 py-0.5 rounded font-bold transition-colors"
                  >
                    Restore Original
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Printable Pages Canvas Viewport with Zoom */}
          <div className="zoom-viewport">
            <div
              className="pages-canvas"
              style={{
                transform: zoom !== 100 ? `scale(${zoom / 100})` : 'none',
                transformOrigin: 'top center',
                transition: 'transform 0.15s ease-out',
                marginBottom: zoom < 100 ? `-${(100 - zoom) * 8}px` : `${(zoom - 100) * 8}px`
              }}
            >
              {pages.map((pageRows, pageIdx) => {
                const isFirstPage = pageIdx === 0;
                const isLastPage = pageIdx === pages.length - 1;
                const startIdx = pages.slice(0, pageIdx).reduce((acc, p) => acc + p.length, 0);

                return (
                  <div key={pageIdx} className={isPortrait ? "a4-portrait-page" : "a4-landscape-page"}>
                  <div className="report-top-section">
                    {/* ========================================================= */}
                    {/* FORMAT 1: AUTHENTIC SUPPLIER LEDGER (MATCHING IMAGES 3-7) */}
                    {/* ========================================================= */}
                    {reportFormat === 'ledger' && (
                      <>
                        <div className="ledger-header">
                          <span className="meta-top-left">
                            Print Date & Time : <EditableText editKey="ledger_printTime" value={todayStr} />
                          </span>
                          <span className="meta-top-right">Page No : Page {pageIdx + 1} of {pages.length}</span>

                          <EditableText
                            editKey="ledger_companyTitle"
                            value={settings?.companyName || 'IQRA DYES & CHEMICALS'}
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
                              <span className="text-[9.5px] uppercase font-bold text-slate-600">Account / Supplier:</span>
                              <div className="text-xs font-bold text-slate-900 tracking-tight">
                                <EditableText
                                  editKey="ledger_accountName"
                                  value={filterSupplier ? `300200100002 - ${filterSupplier.toUpperCase()}` : '300200100002 - MODERN SCREEN PRINT'}
                                />
                              </div>
                            </div>
                            <div className="text-right">
                              <span className="text-[9.5px] uppercase font-bold text-slate-600">Net Balance:</span>
                              <div className="text-xs font-bold font-mono text-slate-900">
                                <EditableText
                                  editKey="ledger_netBalTop"
                                  value={`Rs. ${formatNumber(Math.abs(stats.netBalance))} ${stats.netBalance >= 0 ? 'DR' : 'CR'}`}
                                />
                              </div>
                            </div>
                          </div>
                        </div>

                        <table className="ledger-table">
                          <thead>
                            <tr>
                              <th style={{ width: '45px' }}>Posting #</th>
                              <th style={{ width: '95px' }}>Voucher #</th>
                              <th style={{ width: '75px' }}>Voucher Date</th>
                              <th style={{ width: '80px' }}>Voucher Type</th>
                              <th style={{ width: '280px' }}>Details</th>
                              <th style={{ width: '95px', textAlign: 'right' }}>Debit</th>
                              <th style={{ width: '90px', textAlign: 'right' }}>Credit</th>
                              <th style={{ width: '100px', textAlign: 'right' }}>Balance</th>
                            </tr>
                          </thead>
                          <tbody>
                            {/* Opening Balance Row on Page 1 */}
                            {isFirstPage && (
                              <tr className="ledger-opening-row">
                                <td colSpan={4} className="text-center italic font-semibold">
                                  <EditableText
                                    editKey="ledger_obLabel"
                                    value={`Opening Balance on ${periodStartDate ? formatDateDisplay(periodStartDate) : '01/01/2025'}`}
                                  />
                                </td>
                                <td className="text-center font-mono">-</td>
                                <td className="text-right font-mono font-bold">
                                  <EditableText
                                    editKey="ledger_obDebit"
                                    value={stats.openingBalance >= 0 ? formatNumber(stats.openingBalance) : '0.00'}
                                  />
                                </td>
                                <td className="text-right font-mono font-bold">
                                  <EditableText
                                    editKey="ledger_obCredit"
                                    value={stats.openingBalance < 0 ? formatNumber(Math.abs(stats.openingBalance)) : '0.00'}
                                  />
                                </td>
                                <td className="text-right font-mono font-bold text-slate-900">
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
                                    <td className="text-center font-mono">
                                      <EditableText editKey={`${entry.id}_postingNo`} value={entry.postingNo || startIdx + rIdx + 1} />
                                    </td>
                                    <td className="text-center font-mono font-semibold">
                                      <EditableText editKey={`${entry.id}_voucherDisplay`} value={entry.voucherDisplay} />
                                    </td>
                                    <td className="text-center">
                                      <EditableText editKey={`${entry.id}_date`} value={formatDateDisplay(entry.date)} />
                                    </td>
                                    <td className="text-center">
                                      <span className={`text-[8px] font-bold uppercase px-1 py-0.5 rounded ${entry.isPayment ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'}`}>
                                        <EditableText editKey={`${entry.id}_type`} value={entry.isPayment ? 'Credit Note' : 'Debit Note'} />
                                      </span>
                                    </td>
                                    <td className="text-left font-mono text-[8.5px] leading-snug" style={{ whiteSpace: 'normal', wordBreak: 'break-word' }}>
                                      <div className="leading-snug py-1" style={{ whiteSpace: 'normal', wordBreak: 'break-word' }}>
                                        <EditableText editKey={`${entry.id}_details`} value={entry.detailsCol} />
                                      </div>
                                    </td>
                                    <td className="text-right font-mono font-bold">
                                      <EditableText editKey={`${entry.id}_debit`} value={isDebit ? formatNumber(entry.inwardVal) : '0.00'} />
                                    </td>
                                    <td className="text-right font-mono font-bold">
                                      <EditableText editKey={`${entry.id}_credit`} value={!isDebit ? formatNumber(entry.paidVal) : '0.00'} />
                                    </td>
                                    <td className="text-right font-mono font-bold text-slate-900">
                                      <EditableText editKey={`${entry.id}_balance`} value={`${formatNumber(Math.abs(entry.runningBalance))} ${entry.runningBalance >= 0 ? 'DR' : 'CR'}`} />
                                    </td>
                                  </tr>
                                );
                              })
                            )}
                          </tbody>

                          {/* Final Totals on Last Page */}
                          {isLastPage && (
                            <tfoot>
                              <tr className="ledger-total-row">
                                <td colSpan={5} className="text-right font-bold uppercase pr-4">Total</td>
                                <td className="text-right font-mono font-bold">
                                  <EditableText editKey="ledger_totalPurchases" value={formatNumber(stats.totalPurchases)} />
                                </td>
                                <td className="text-right font-mono font-bold">
                                  <EditableText editKey="ledger_totalPaid" value={formatNumber(stats.totalPaid)} />
                                </td>
                                <td className="text-right font-mono font-bold">
                                  <EditableText editKey="ledger_totalNetBalance" value={`${formatNumber(Math.abs(stats.netBalance))} ${stats.netBalance >= 0 ? 'DR' : 'CR'}`} />
                                </td>
                              </tr>
                              <tr className="ledger-grand-total-row">
                                <td colSpan={5} className="text-right font-black uppercase pr-4">Grand Total</td>
                                <td className="text-right font-mono font-black">
                                  <EditableText editKey="ledger_gtPurchases" value={formatNumber(stats.totalPurchases)} />
                                </td>
                                <td className="text-right font-mono font-black">
                                  <EditableText editKey="ledger_gtPaid" value={formatNumber(stats.totalPaid)} />
                                </td>
                                <td className="text-right font-mono font-black">
                                  <EditableText editKey="ledger_gtNetBalance" value={`${formatNumber(Math.abs(stats.netBalance))} ${stats.netBalance >= 0 ? 'DR' : 'CR'}`} />
                                </td>
                              </tr>
                            </tfoot>
                          )}
                        </table>
                      </>
                    )}

                    {/* ========================================================= */}
                    {/* FORMAT 2: INWARD CHALLAN SUMMARY BILL (MATCHING IMAGES 1, 2, 8) */}
                    {/* ========================================================= */}
                    {reportFormat === 'challan_summary' && (
                      <>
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
                              value="SHOP NO# L-37 11 G NEAR USMAN PUBLIC SCHOOL 7 NO NEW KARACHI"
                              className="text-[9px] text-slate-600 font-medium"
                              as="p"
                            />
                            <EditableText
                              editKey="bill_contacts"
                              value="Contact No(s): 03452966794 / 021-36993159"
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

                        <table className="report-table">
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
                      </>
                    )}

                    {/* ========================================================= */}
                    {/* FORMAT 3: WEEKLY CONSOLIDATED ROZNAMCHA (ALL SUPPLIERS)   */}
                    {/* ========================================================= */}
                    {reportFormat === 'roznamcha' && (
                      <>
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

                        <table className="report-table">
                          <thead>
                            <tr>
                              <th style={{ width: '32px' }}>#</th>
                              <th style={{ width: '70px' }}>Date</th>
                              <th style={{ width: '70px' }}>Type</th>
                              <th style={{ width: '130px' }}>Supplier / Company</th>
                              <th>Particulars / Product / Mode</th>
                              <th style={{ width: '85px' }}>Ref / Bill #</th>
                              <th style={{ width: '65px' }}>Qty</th>
                              <th style={{ width: '55px', textAlign: 'right' }}>Rate</th>
                              <th style={{ width: '85px', textAlign: 'right' }}>Inward (Rs.)</th>
                              <th style={{ width: '85px', textAlign: 'right' }}>Paid (Rs.)</th>
                              <th style={{ width: '90px', textAlign: 'right' }}>Balance</th>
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
                                  <EditableText editKey={`${entry.id}_roz_supplier`} value={clampText(entry.supplierName, 30)} />
                                </td>
                                <td>
                                  <EditableText editKey={`${entry.id}_roz_product`} value={clampText(entry.productName || entry.narrationCol, 45)} />
                                </td>
                                <td className="text-center font-mono">
                                  <EditableText editKey={`${entry.id}_roz_voucher`} value={entry.voucherDisplay} />
                                </td>
                                <td className="text-center">
                                  <EditableText editKey={`${entry.id}_roz_qty`} value={entry.isPayment ? '-' : `${entry.quantity} ${entry.unit}`} />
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
                      </>
                    )}

                    {/* ========================================================= */}
                    {/* FORMAT 4: PAYMENT & VOUCHER REGISTER (CREDIT NOTES)       */}
                    {/* ========================================================= */}
                    {reportFormat === 'vouchers' && (
                      <>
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

                        <table className="report-table">
                          <thead>
                            <tr>
                              <th style={{ width: '40px' }}>#</th>
                              <th style={{ width: '85px' }}>Voucher #</th>
                              <th style={{ width: '70px' }}>Date</th>
                              <th style={{ width: '130px' }}>Supplier / Party</th>
                              <th style={{ width: '75px' }}>Payment Mode</th>
                              <th style={{ width: '90px' }}>Bank</th>
                              <th style={{ width: '85px' }}>Cheque / Ref #</th>
                              <th style={{ width: '75px' }}>Clear Date</th>
                              <th style={{ width: '90px', textAlign: 'right' }}>Amount Paid</th>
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
                                  <EditableText editKey={`${entry.id}_v_supplier`} value={clampText(entry.supplierName, 30)} />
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
                                  <EditableText editKey={`${entry.id}_v_remarks`} value={clampText(entry.narrationCol || entry.remarks, 45)} />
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
                      </>
                    )}
                  </div>

                  {/* Page Footer Section */}
                  <div className="report-bottom-section">
                    {isLastPage ? (
                      <div className="report-footer-section">
                        {reportFormat === 'challan_summary' ? (
                          <div className="flex justify-between items-end px-3 pt-2">
                            <div className="signature-box" style={{ width: isPortrait ? '135px' : '160px' }}>
                              <div className="sig-line"></div>
                              <span className="text-[9px] font-bold text-slate-800 uppercase">
                                <EditableText editKey="sig_receiver" value="Receiver's Signature & Stamp" />
                              </span>
                            </div>
                            <div className="text-center pb-1">
                              <span className="stamp-clear-box">
                                <EditableText editKey="stamp_text" value="GOODS RECEIVED IN FULL" />
                              </span>
                            </div>
                            <div className="signature-box" style={{ width: isPortrait ? '135px' : '160px' }}>
                              <div className="sig-line"></div>
                              <span className="text-[9px] font-bold text-slate-800 uppercase">
                                <EditableText editKey="sig_auth" value="Authorized Signature" />
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div className="signatures-grid">
                            <div className="signature-box">
                              <div className="sig-line"></div>
                              <span>Prepared By</span>
                              <div className="sig-name">
                                <EditableText editKey="sig_prep_name" value={settings?.defaultPreparedBy || 'Store Incharge'} />
                              </div>
                            </div>
                            <div className="signature-box">
                              <div className="sig-line"></div>
                              <span>Accounts / Verified</span>
                              <div className="sig-name">
                                <EditableText editKey="sig_acc_name" value="M.P. Textile Industry" />
                              </div>
                            </div>
                            <div className="signature-box">
                              <div className="sig-line"></div>
                              <span>Authorized Signatory</span>
                              <div className="sig-name">
                                <EditableText editKey="sig_auth_name" value="Proprietor" />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="report-continuation-note">
                        <EditableText editKey={`cont_note_${pageIdx}`} value={`* Continued on Page ${pageIdx + 2}...`} />
                      </div>
                    )}

                    <div className="report-page-footer">
                      <div>
                        <EditableText editKey="footer_conf" value={`${settings?.companyName || 'M.P. TEXTILE INDUSTRY'} - CONFIDENTIAL SUPPLIER RECORD`} />
                      </div>
                      <div>Page {pageIdx + 1} of {pages.length}</div>
                    </div>
                  </div>
                </div>
              );
            })}
            </div>
          </div>
        </div>
      </>
    );
  }

  // -------------------------------------------------------------
  // MAIN DASHBOARD VIEW (LIST, INWARD, PAYMENT, DIRECTORY, BANKS)
  // -------------------------------------------------------------
  return (
    <div className="space-y-4">
      {/* Top Header & Navigation Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between border-b border-border pb-3 gap-3">
        <div className="flex flex-wrap gap-2">
          <Button
            variant={subTab === 'list' ? 'default' : 'outline'}
            size="sm"
            onClick={() => changeSubTab('list')}
          >
            <FileText size={14} />
            <span>Roznamcha / All Entries ({supplierEntries.length})</span>
          </Button>

          <Button
            variant={subTab === 'inward' ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              setEditingEntry(null);
              setInwardForm(defaultInwardForm);
              setFormError('');
              changeSubTab('inward');
            }}
          >
            <PlusCircle size={14} />
            <span>+ New Inward / Purchase (Maal Aaya)</span>
          </Button>

          <Button
            variant={subTab === 'payment' ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              setEditingEntry(null);
              setPaymentForm(defaultPaymentForm);
              setFormError('');
              changeSubTab('payment');
            }}
          >
            <DollarSign size={14} />
            <span>+ Record Payment (Paise Diye)</span>
          </Button>

          <Button
            variant={subTab === 'directory' ? 'default' : 'outline'}
            size="sm"
            onClick={() => changeSubTab('directory')}
          >
            <Building2 size={14} />
            <span>Suppliers & Opening Balances ({suppliers.length})</span>
          </Button>

          <Button
            variant={subTab === 'banks' ? 'default' : 'outline'}
            size="sm"
            onClick={() => changeSubTab('banks')}
          >
            <Landmark size={14} />
            <span>Bank Accounts ({banks.length})</span>
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="default"
            size="sm"
            onClick={() => changeSubTab('preview')}
            className="shadow-sm"
          >
            <Printer size={14} />
            <span>Reports & Print Center</span>
          </Button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* TAB 1: ALL ENTRIES & ROZNAMCHA LIST                       */}
      {/* ========================================================= */}
      {subTab === 'list' && (
        <div className="space-y-4">
          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Card className="p-3 bg-gradient-to-br from-card to-muted/20 border-border">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase">Total Inward Purchases</p>
                  <p className="text-xl font-bold font-mono text-foreground mt-0.5">Rs. {formatNumber(stats.totalPurchases)}</p>
                </div>
                <div className="h-9 w-9 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                  <Truck size={18} />
                </div>
              </div>
            </Card>

            <Card className="p-3 bg-gradient-to-br from-card to-muted/20 border-border">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase">Total Payments Made</p>
                  <p className="text-xl font-bold font-mono text-emerald-700 mt-0.5">Rs. {formatNumber(stats.totalPaid)}</p>
                </div>
                <div className="h-9 w-9 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <DollarSign size={18} />
                </div>
              </div>
            </Card>

            <Card className="p-3 bg-gradient-to-br from-card to-muted/20 border-border">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase">
                    {filterSupplier ? `${filterSupplier} Net Balance` : 'Consolidated Net Payable'}
                  </p>
                  <p className={`text-xl font-bold font-mono mt-0.5 ${stats.netBalance > 0 ? 'text-red-600' : 'text-foreground'}`}>
                    Rs. {formatNumber(Math.abs(stats.netBalance))} {stats.netBalance >= 0 ? 'DR' : 'CR'}
                  </p>
                </div>
                <div className="h-9 w-9 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                  <Wallet size={18} />
                </div>
              </div>
            </Card>

            <Card className="p-3 bg-gradient-to-br from-card to-muted/20 border-border">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase">Filtered Records</p>
                  <p className="text-xl font-bold font-mono text-foreground mt-0.5">{filteredEntries.length} Transactions</p>
                </div>
                <div className="h-9 w-9 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center">
                  <Receipt size={18} />
                </div>
              </div>
            </Card>
          </div>

          {/* Filters Bar */}
          <Card className="p-3.5 bg-card">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-4">
                <Label className="text-xs font-semibold">Search Entries</Label>
                <div className="relative mt-1">
                  <Search size={14} className="absolute left-2.5 top-2.5 text-muted-foreground" />
                  <Input
                    placeholder="Search supplier, item, bill #, cheque #, bank, remarks..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-8 text-xs h-8"
                  />
                </div>
              </div>

              <div className="md:col-span-3">
                <Label className="text-xs font-semibold">Filter Supplier</Label>
                <select
                  value={filterSupplier}
                  onChange={(e) => setFilterSupplier(e.target.value)}
                  className="w-full mt-1 text-xs border border-input rounded-md h-8 px-2 bg-background font-medium"
                >
                  <option value="">All Registered Suppliers</option>
                  {suppliers.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <Label className="text-xs font-semibold">Type</Label>
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="w-full mt-1 text-xs border border-input rounded-md h-8 px-2 bg-background font-medium"
                >
                  <option value="all">All Types</option>
                  <option value="inward">Inward (Maal Aaya)</option>
                  <option value="payment">Payment (Paise Diye)</option>
                </select>
              </div>

              <div className="md:col-span-3">
                <Label className="text-xs font-semibold">Date Range</Label>
                <select
                  value={datePreset}
                  onChange={(e) => setDatePreset(e.target.value)}
                  className="w-full mt-1 text-xs border border-input rounded-md h-8 px-2 bg-background font-medium"
                >
                  <option value="all">All Recorded Dates</option>
                  <option value="single">Single Specific Day</option>
                  <option value="today">Today</option>
                  <option value="yesterday">Yesterday</option>
                  <option value="this-week">This Week / Past 7 Days</option>
                  <option value="this-month">This Month</option>
                  <option value="custom">Custom Date Range</option>
                </select>
              </div>
            </div>

            {/* Sub-date inputs when single or custom range is active */}
            {datePreset === 'single' && (
              <div className="mt-3 pt-3 border-t border-border flex items-center gap-3">
                <Label className="text-xs font-semibold">Select Day:</Label>
                <Input
                  type="date"
                  value={singleDate}
                  onChange={(e) => setSingleDate(e.target.value)}
                  className="w-48 text-xs h-8"
                />
              </div>
            )}

            {datePreset === 'custom' && (
              <div className="mt-3 pt-3 border-t border-border flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <Label className="text-xs font-semibold">From:</Label>
                  <Input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="w-40 text-xs h-8"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Label className="text-xs font-semibold">To:</Label>
                  <Input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="w-40 text-xs h-8"
                  />
                </div>
              </div>
            )}
          </Card>

          {/* Transactions Table */}
          <Card className="overflow-hidden border-border">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/50 border-b border-border text-muted-foreground uppercase text-[10px] font-bold">
                  <tr>
                    <th className="p-2.5 text-center">#</th>
                    <th className="p-2.5">Date</th>
                    <th className="p-2.5 text-center">Type</th>
                    <th className="p-2.5">Supplier Name</th>
                    <th className="p-2.5">Particulars / Details</th>
                    <th className="p-2.5">Voucher / Bill #</th>
                    <th className="p-2.5 text-right">Debit (Inward)</th>
                    <th className="p-2.5 text-right">Credit (Paid)</th>
                    <th className="p-2.5 text-right">Running Bal</th>
                    <th className="p-2.5 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredEntries.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="p-8 text-center text-muted-foreground">
                        No transactions found for the selected criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredEntries.map((e, idx) => (
                      <tr key={e.id || idx} className="hover:bg-muted/30 transition-colors">
                        <td className="p-2.5 text-center font-mono text-muted-foreground">{idx + 1}</td>
                        <td className="p-2.5 font-medium whitespace-nowrap">{formatDateDisplay(e.date)}</td>
                        <td className="p-2.5 text-center">
                          <Badge variant={e.isPayment ? 'success' : 'default'} className="text-[10px]">
                            {e.isPayment ? 'Payment' : 'Inward'}
                          </Badge>
                        </td>
                        <td className="p-2.5 font-bold text-foreground">
                          {e.supplierName}
                        </td>
                        <td className="p-2.5 max-w-xs truncate" title={e.narrationCol || e.productName}>
                          <div className="font-medium text-foreground">{e.productName || e.narrationCol}</div>
                          {e.detailsCol && <div className="text-[10px] text-muted-foreground font-mono">{e.detailsCol}</div>}
                        </td>
                        <td className="p-2.5 font-mono text-xs">{e.voucherDisplay}</td>
                        <td className="p-2.5 text-right font-mono font-bold text-foreground">
                          {e.inwardVal ? `Rs. ${formatNumber(e.inwardVal)}` : '-'}
                        </td>
                        <td className="p-2.5 text-right font-mono font-bold text-emerald-700">
                          {e.paidVal ? `Rs. ${formatNumber(e.paidVal)}` : '-'}
                        </td>
                        <td className="p-2.5 text-right font-mono font-bold text-foreground">
                          Rs. {formatNumber(Math.abs(e.runningBalance))} {e.runningBalance >= 0 ? 'DR' : 'CR'}
                        </td>
                        <td className="p-2.5 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleStartEdit(e)}
                              className="h-7 w-7 p-0"
                            >
                              <Pencil size={13} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onDeleteEntry(e)}
                              className="h-7 w-7 p-0 text-destructive hover:bg-destructive/10"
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
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: NEW INWARD / PURCHASE ENTRY (MAAL AAYA)            */}
      {/* ========================================================= */}
      {subTab === 'inward' && (
        <Card className="max-w-3xl mx-auto p-6 border-border">
          <div className="flex items-center justify-between pb-4 border-b border-border">
            <div>
              <h2 className="text-base font-bold text-foreground">
                {editingEntry ? 'Edit Inward / Purchase Entry' : 'Record New Inward Entry (Maal Aaya)'}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Record raw materials, inks, chemicals, fabrics, or paper received from suppliers
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => changeSubTab('list')}>
              <X size={16} />
            </Button>
          </div>

          {formError && (
            <div className="mt-4 p-2.5 bg-destructive/10 border border-destructive/20 text-destructive text-xs rounded-md">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmitInward} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-semibold">Supplier / Company Name *</Label>
                <select
                  value={inwardForm.supplierName}
                  onChange={(e) => setInwardForm({ ...inwardForm, supplierName: e.target.value })}
                  className="w-full mt-1.5 text-xs border border-input rounded-md h-9 px-2.5 bg-background font-semibold"
                >
                  <option value="">-- Select Registered Supplier --</option>
                  {suppliers.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div>
                <Label className="text-xs font-semibold">Inward Date *</Label>
                <Input
                  type="date"
                  value={inwardForm.date}
                  onChange={(e) => setInwardForm({ ...inwardForm, date: e.target.value })}
                  className="mt-1.5 text-xs h-9"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <Label className="text-xs font-semibold">Bill / Invoice # (e.g. CST0126-0015)</Label>
                <Input
                  placeholder="INV-XXXX or Bill #"
                  value={inwardForm.billNo}
                  onChange={(e) => setInwardForm({ ...inwardForm, billNo: e.target.value })}
                  className="mt-1.5 text-xs h-9 font-mono"
                />
              </div>

              <div>
                <Label className="text-xs font-semibold">Challan No. REF (e.g. C/73, C/75, C/82)</Label>
                <Input
                  placeholder="C/73, C/75..."
                  value={inwardForm.challanRef}
                  onChange={(e) => setInwardForm({ ...inwardForm, challanRef: e.target.value })}
                  className="mt-1.5 text-xs h-9 font-mono"
                />
              </div>

              <div>
                <Label className="text-xs font-semibold">Item ID / Code (e.g. 0054, 0190)</Label>
                <Input
                  placeholder="Item code (optional)"
                  value={inwardForm.itemId}
                  onChange={(e) => setInwardForm({ ...inwardForm, itemId: e.target.value })}
                  className="mt-1.5 text-xs h-9 font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-semibold">Product / Particulars Description *</Label>
                <Input
                  placeholder="e.g. SUPER WHITE, FLOCK GELL, RED PHF, SINGLE JERSEY"
                  value={inwardForm.productName}
                  onChange={(e) => setInwardForm({ ...inwardForm, productName: e.target.value })}
                  className="mt-1.5 text-xs h-9 font-semibold"
                  required
                />
              </div>

              <div>
                <Label className="text-xs font-semibold">Drums / Balty Count</Label>
                <Input
                  type="number"
                  placeholder="0"
                  value={inwardForm.drumsBalty}
                  onChange={(e) => setInwardForm({ ...inwardForm, drumsBalty: e.target.value })}
                  className="mt-1.5 text-xs h-9"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <Label className="text-xs font-semibold">Total Quantity / KGs *</Label>
                <Input
                  type="number"
                  step="any"
                  placeholder="0.00"
                  value={inwardForm.quantity}
                  onChange={(e) => {
                    const q = e.target.value;
                    const r = inwardForm.rate;
                    const tot = (parseFloat(q) || 0) * (parseFloat(r) || 0);
                    setInwardForm({
                      ...inwardForm,
                      quantity: q,
                      totalAmount: tot ? String(tot.toFixed(0)) : inwardForm.totalAmount
                    });
                  }}
                  className="mt-1.5 text-xs h-9 font-mono"
                  required
                />
              </div>

              <div>
                <Label className="text-xs font-semibold">Unit</Label>
                <select
                  value={inwardForm.unit}
                  onChange={(e) => setInwardForm({ ...inwardForm, unit: e.target.value })}
                  className="w-full mt-1.5 text-xs border border-input rounded-md h-9 px-2.5 bg-background font-medium"
                >
                  <option value="KG">KG (Kilograms)</option>
                  <option value="Meters">Meters</option>
                  <option value="Rolls">Rolls</option>
                  <option value="Bags">Bags</option>
                  <option value="Cartons">Cartons</option>
                  <option value="Pcs">Pcs</option>
                  <option value="Liters">Liters</option>
                  <option value="Custom">Custom Unit...</option>
                </select>
              </div>

              <div>
                <Label className="text-xs font-semibold">Rate / Price Per Unit (Rs.)</Label>
                <Input
                  type="number"
                  step="any"
                  placeholder="0.00"
                  value={inwardForm.rate}
                  onChange={(e) => {
                    const r = e.target.value;
                    const q = inwardForm.quantity;
                    const tot = (parseFloat(q) || 0) * (parseFloat(r) || 0);
                    setInwardForm({
                      ...inwardForm,
                      rate: r,
                      totalAmount: tot ? String(tot.toFixed(0)) : inwardForm.totalAmount
                    });
                  }}
                  className="mt-1.5 text-xs h-9 font-mono"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold">Total Inward Net Amount (Rs.) *</Label>
              <Input
                type="number"
                placeholder="Total Amount"
                value={inwardForm.totalAmount}
                onChange={(e) => setInwardForm({ ...inwardForm, totalAmount: e.target.value })}
                className="mt-1.5 text-sm h-10 font-mono font-bold"
                required
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">Remarks / Gate Pass Inward Reference</Label>
              <Textarea
                placeholder="Gate Pass GP-955, quality checks, lot remarks..."
                value={inwardForm.remarks}
                onChange={(e) => setInwardForm({ ...inwardForm, remarks: e.target.value })}
                className="mt-1.5 text-xs h-20 resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
              <Button type="button" variant="outline" size="sm" onClick={() => changeSubTab('list')}>
                Cancel
              </Button>
              <Button type="submit" variant="default" size="sm">
                {editingEntry ? 'Update Inward Entry' : 'Save Inward Entry'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* ========================================================= */}
      {/* TAB 3: RECORD PAYMENT FORM (PAISE DIYE / VOUCHER)          */}
      {/* ========================================================= */}
      {subTab === 'payment' && (
        <Card className="max-w-3xl mx-auto p-6 border-border">
          <div className="flex items-center justify-between pb-4 border-b border-border">
            <div>
              <h2 className="text-base font-bold text-foreground">
                {editingEntry ? 'Edit Payment Voucher' : 'Record Supplier Payment Voucher (Paise Diye)'}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Issue cheque, bank online transfer, or cash payment to clear supplier khata
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => changeSubTab('list')}>
              <X size={16} />
            </Button>
          </div>

          {formError && (
            <div className="mt-4 p-2.5 bg-destructive/10 border border-destructive/20 text-destructive text-xs rounded-md">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmitPayment} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-semibold">Supplier / Company Name *</Label>
                <select
                  value={paymentForm.supplierName}
                  onChange={(e) => setPaymentForm({ ...paymentForm, supplierName: e.target.value })}
                  className="w-full mt-1.5 text-xs border border-input rounded-md h-9 px-2.5 bg-background font-semibold"
                >
                  <option value="">-- Select Registered Supplier --</option>
                  {suppliers.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div>
                <Label className="text-xs font-semibold">Payment Voucher Date *</Label>
                <Input
                  type="date"
                  value={paymentForm.date}
                  onChange={(e) => setPaymentForm({ ...paymentForm, date: e.target.value })}
                  className="mt-1.5 text-xs h-9"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-semibold">Voucher # (e.g. V-000138)</Label>
                <Input
                  placeholder="V-000138"
                  value={paymentForm.voucherNo}
                  onChange={(e) => setPaymentForm({ ...paymentForm, voucherNo: e.target.value })}
                  className="mt-1.5 text-xs h-9 font-mono"
                />
              </div>

              <div>
                <Label className="text-xs font-semibold">Payment Mode *</Label>
                <select
                  value={paymentForm.paymentMode}
                  onChange={(e) => setPaymentForm({ ...paymentForm, paymentMode: e.target.value })}
                  className="w-full mt-1.5 text-xs border border-input rounded-md h-9 px-2.5 bg-background font-semibold"
                >
                  <option value="Cheque">Cheque (Cross Cheque)</option>
                  <option value="Bank Transfer">Bank Transfer / Online (Raast/IBFT)</option>
                  <option value="Cash">Cash Payment</option>
                  <option value="Pay Order">Pay Order / Demand Draft</option>
                </select>
              </div>
            </div>

            {/* Bank details shown when payment is via Cheque or Bank Transfer */}
            {(paymentForm.paymentMode === 'Cheque' || paymentForm.paymentMode === 'Bank Transfer' || paymentForm.paymentMode === 'Pay Order') && (
              <div className="p-3.5 bg-muted/20 border border-border rounded-lg space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-primary">
                  <Landmark size={15} />
                  <span>Bank & Cheque Details</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <Label className="text-[11px] font-semibold">Select Bank</Label>
                    <select
                      value={paymentForm.bankId}
                      onChange={(e) => {
                        const bId = e.target.value;
                        const b = banks.find((item) => item.id === bId);
                        setPaymentForm({
                          ...paymentForm,
                          bankId: bId,
                          bankShortCode: b?.shortCode || '',
                          bankName: b?.name || ''
                        });
                      }}
                      className="w-full mt-1 text-xs border border-input rounded-md h-8 px-2 bg-background font-medium"
                    >
                      <option value="">-- Choose Bank --</option>
                      {banks.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} ({b.shortCode})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <Label className="text-[11px] font-semibold">Cheque # / Ref # (e.g. 11605192)</Label>
                    <Input
                      placeholder="Cheque # 11689664"
                      value={paymentForm.chequeNo}
                      onChange={(e) => setPaymentForm({ ...paymentForm, chequeNo: e.target.value })}
                      className="mt-1 text-xs h-8 font-mono"
                    />
                  </div>

                  <div>
                    <Label className="text-[11px] font-semibold">Cheque / Clearing Date</Label>
                    <Input
                      type="date"
                      value={paymentForm.chequeDate}
                      onChange={(e) => setPaymentForm({ ...paymentForm, chequeDate: e.target.value })}
                      className="mt-1 text-xs h-8"
                    />
                  </div>
                </div>
              </div>
            )}

            <div>
              <Label className="text-xs font-semibold">Paid Amount (Rs.) *</Label>
              <Input
                type="number"
                placeholder="Amount in Rupees"
                value={paymentForm.paidAmount}
                onChange={(e) => setPaymentForm({ ...paymentForm, paidAmount: e.target.value })}
                className="mt-1.5 text-sm h-10 font-mono font-bold text-emerald-700"
                required
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">Narration / Description (Shows on Ledger Statement)</Label>
              <Input
                placeholder="e.g. CHQ RCVD/ISSUED FROM MODERN (Cheque # 11689664 BAHL)"
                value={paymentForm.narration}
                onChange={(e) => setPaymentForm({ ...paymentForm, narration: e.target.value })}
                className="mt-1.5 text-xs h-9"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">Internal Remarks / Notes</Label>
              <Textarea
                placeholder="Cheque cleared by bank, payment memo reference..."
                value={paymentForm.remarks}
                onChange={(e) => setPaymentForm({ ...paymentForm, remarks: e.target.value })}
                className="mt-1.5 text-xs h-16 resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
              <Button type="button" variant="outline" size="sm" onClick={() => changeSubTab('list')}>
                Cancel
              </Button>
              <Button type="submit" variant="default" size="sm">
                {editingEntry ? 'Update Payment' : 'Save Payment Voucher'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* ========================================================= */}
      {/* TAB 4: SUPPLIERS DIRECTORY & OPENING BALANCES             */}
      {/* ========================================================= */}
      {subTab === 'directory' && (
        <div className="space-y-4">
          <Card className="p-4 border-border">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-foreground">Registered Suppliers & Opening Balances</h3>
                <p className="text-xs text-muted-foreground">
                  Set prior year opening balances, phone, and view live payable net positions
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search size={14} className="absolute left-2.5 top-2.5 text-muted-foreground" />
                  <Input
                    placeholder="Search supplier..."
                    value={directorySearch}
                    onChange={(e) => setDirectorySearch(e.target.value)}
                    className="pl-8 text-xs h-8 w-60"
                  />
                </div>
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {supplierSummaryList
              .filter((s) => !directorySearch.trim() || s.name.toLowerCase().includes(directorySearch.toLowerCase()))
              .map((s) => (
                <Card key={s.name} className="p-4 border-border flex flex-col justify-between hover:shadow-md transition-shadow">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                          {s.name.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-foreground leading-snug">{s.name}</h4>
                          <p className="text-[11px] text-muted-foreground">{s.contactPerson || s.phone || 'Supplier Account'}</p>
                        </div>
                      </div>

                      <Badge variant={s.currentBalance > 0 ? 'destructive' : 'secondary'} className="font-mono text-[10px]">
                        Rs. {formatNumber(Math.abs(s.currentBalance))} {s.currentBalance >= 0 ? 'DR' : 'CR'}
                      </Badge>
                    </div>

                    <div className="p-2.5 bg-muted/30 rounded-lg space-y-1.5 text-xs font-mono">
                      <div className="flex justify-between text-muted-foreground">
                        <span>Opening Balance:</span>
                        <span className="font-bold text-foreground">
                          Rs. {formatNumber(s.openingBalance)} {s.openingBalanceType} ({formatDateDisplay(s.openingBalanceDate)})
                        </span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>Total Inwards:</span>
                        <span className="font-bold text-blue-700">Rs. {formatNumber(s.totalPurchases)}</span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>Total Paid:</span>
                        <span className="font-bold text-emerald-700">Rs. {formatNumber(s.totalPaid)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 mt-3 border-t border-border flex items-center justify-between gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenProfileModal(s.name)}
                      className="text-xs h-7 gap-1"
                    >
                      <Pencil size={12} />
                      <span>Opening Bal & Info</span>
                    </Button>

                    <Button
                      variant="default"
                      size="sm"
                      onClick={() => {
                        setFilterSupplier(s.name);
                        setReportFormat('ledger');
                        changeSubTab('preview');
                      }}
                      className="text-xs h-7 gap-1"
                    >
                      <FileCheck size={12} />
                      <span>View Khata</span>
                    </Button>
                  </div>
                </Card>
              ))}
          </div>

          {/* Modal for Supplier Profile & Opening Balance */}
          {profileModalSupplier && (
            <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
              <Card className="w-full max-w-md p-6 bg-card border-border shadow-2xl">
                <div className="flex items-center justify-between pb-3 border-b border-border">
                  <h3 className="text-sm font-bold text-foreground">
                    Supplier Profile & Opening Balance: {profileModalSupplier}
                  </h3>
                  <Button variant="ghost" size="sm" onClick={() => setProfileModalSupplier(null)} className="h-7 w-7 p-0">
                    <X size={15} />
                  </Button>
                </div>

                <form onSubmit={handleSaveProfile} className="mt-4 space-y-3.5">
                  <div className="p-3 bg-muted/20 border border-border rounded-lg space-y-2">
                    <Label className="text-xs font-bold text-primary">Opening Balance Setting</Label>
                    <p className="text-[11px] text-muted-foreground">
                      Balance from 2024 or earlier before system recorded transactions
                    </p>

                    <div className="grid grid-cols-2 gap-2 mt-2">
                      <div>
                        <Label className="text-[11px] font-semibold">Amount (Rs.)</Label>
                        <Input
                          type="number"
                          value={profileFormData.openingBalance}
                          onChange={(e) => setProfileFormData({ ...profileFormData, openingBalance: e.target.value })}
                          className="mt-1 text-xs h-8 font-mono font-bold"
                          placeholder="584066"
                        />
                      </div>

                      <div>
                        <Label className="text-[11px] font-semibold">Balance Type</Label>
                        <select
                          value={profileFormData.openingBalanceType}
                          onChange={(e) => setProfileFormData({ ...profileFormData, openingBalanceType: e.target.value })}
                          className="w-full mt-1 text-xs border border-input rounded-md h-8 px-2 bg-background font-semibold"
                        >
                          <option value="DR">DR (Payable - We Owe)</option>
                          <option value="CR">CR (Advance Paid)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <Label className="text-[11px] font-semibold">Opening Balance Date</Label>
                      <Input
                        type="date"
                        value={profileFormData.openingBalanceDate}
                        onChange={(e) => setProfileFormData({ ...profileFormData, openingBalanceDate: e.target.value })}
                        className="mt-1 text-xs h-8"
                      />
                    </div>
                  </div>

                  <div>
                    <Label className="text-xs font-semibold">Contact Person</Label>
                    <Input
                      placeholder="e.g. Imran Bhai, Tariq Sahab"
                      value={profileFormData.contactPerson}
                      onChange={(e) => setProfileFormData({ ...profileFormData, contactPerson: e.target.value })}
                      className="mt-1 text-xs h-8"
                    />
                  </div>

                  <div>
                    <Label className="text-xs font-semibold">Phone #</Label>
                    <Input
                      placeholder="0300-XXXXXXX"
                      value={profileFormData.phone}
                      onChange={(e) => setProfileFormData({ ...profileFormData, phone: e.target.value })}
                      className="mt-1 text-xs h-8"
                    />
                  </div>

                  <div>
                    <Label className="text-xs font-semibold">Address / Location</Label>
                    <Input
                      placeholder="New Karachi Industrial Area"
                      value={profileFormData.address}
                      onChange={(e) => setProfileFormData({ ...profileFormData, address: e.target.value })}
                      className="mt-1 text-xs h-8"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                    <Button type="button" variant="outline" size="sm" onClick={() => setProfileModalSupplier(null)}>
                      Cancel
                    </Button>
                    <Button type="submit" variant="default" size="sm">
                      Save Profile & Balance
                    </Button>
                  </div>
                </form>
              </Card>
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 5: BANK ACCOUNTS DIRECTORY                            */}
      {/* ========================================================= */}
      {subTab === 'banks' && (
        <div className="space-y-4">
          <Card className="p-4 border-border">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-foreground">Registered Bank Accounts</h3>
                <p className="text-xs text-muted-foreground">
                  Banks and short codes used in cheques, vouchers, and payment records (e.g. BAHL, MEBL, HBL)
                </p>
              </div>

              <Button variant="default" size="sm" onClick={() => handleOpenBankModal(null)}>
                <PlusCircle size={14} />
                <span>+ Add Bank Account</span>
              </Button>
            </div>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {banks.map((b) => {
              // Calculate volume routed through this bank
              const bankPayments = supplierEntries.filter(
                (e) => (e.bankShortCode && e.bankShortCode === b.shortCode) || (e.bankId && e.bankId === b.id)
              );
              const totalCleared = bankPayments.reduce(
                (acc, e) => acc + (parseFloat(e.paidAmount || e.totalAmount) || 0),
                0
              );

              return (
                <Card key={b.id} className="p-4 border-border flex flex-col justify-between hover:shadow-md transition-shadow">
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-black text-xs font-mono">
                          {b.shortCode || b.name.substring(0, 4).toUpperCase()}
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-foreground leading-snug">{b.name}</h4>
                          <Badge variant="outline" className="font-mono text-[10px] mt-0.5">
                            Code: {b.shortCode}
                          </Badge>
                        </div>
                      </div>
                    </div>

                    <div className="p-2.5 bg-muted/30 rounded-lg space-y-1 text-xs">
                      <div className="flex justify-between text-muted-foreground">
                        <span>Account #:</span>
                        <span className="font-mono font-semibold text-foreground">{b.accountNo || 'Not Specified'}</span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>Branch:</span>
                        <span className="font-medium text-foreground">{b.branch || 'Karachi Branch'}</span>
                      </div>
                      <div className="flex justify-between text-muted-foreground pt-1 border-t border-border/50">
                        <span>Total Paid Through Bank:</span>
                        <span className="font-mono font-bold text-emerald-700">Rs. {formatNumber(totalCleared)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 mt-3 border-t border-border flex items-center justify-between">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenBankModal(b)}
                      className="text-xs h-7 gap-1"
                    >
                      <Pencil size={12} />
                      <span>Edit Bank</span>
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onDeleteBank(b)}
                      className="text-xs h-7 text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 size={12} />
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Modal for Adding / Editing Bank */}
          {bankModalOpen && (
            <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
              <Card className="w-full max-w-md p-6 bg-card border-border shadow-2xl">
                <div className="flex items-center justify-between pb-3 border-b border-border">
                  <h3 className="text-sm font-bold text-foreground">
                    {editingBank ? 'Edit Bank Account' : 'Add New Bank Account'}
                  </h3>
                  <Button variant="ghost" size="sm" onClick={() => setBankModalOpen(false)} className="h-7 w-7 p-0">
                    <X size={15} />
                  </Button>
                </div>

                <form onSubmit={handleSaveBankForm} className="mt-4 space-y-3.5">
                  <div>
                    <Label className="text-xs font-semibold">Bank Full Name * (e.g. Bank AL Habib Limited)</Label>
                    <Input
                      placeholder="Bank AL Habib Limited"
                      value={bankFormData.name}
                      onChange={(e) => setBankFormData({ ...bankFormData, name: e.target.value })}
                      className="mt-1 text-xs h-8 font-semibold"
                      required
                    />
                  </div>

                  <div>
                    <Label className="text-xs font-semibold">Short Code / Abbreviation * (e.g. BAHL, MEBL, HBL)</Label>
                    <Input
                      placeholder="BAHL"
                      value={bankFormData.shortCode}
                      onChange={(e) => setBankFormData({ ...bankFormData, shortCode: e.target.value.toUpperCase() })}
                      className="mt-1 text-xs h-8 font-mono font-bold"
                      required
                    />
                  </div>

                  <div>
                    <Label className="text-xs font-semibold">Account Number (Optional)</Label>
                    <Input
                      placeholder="1002-0081-002931-01"
                      value={bankFormData.accountNo}
                      onChange={(e) => setBankFormData({ ...bankFormData, accountNo: e.target.value })}
                      className="mt-1 text-xs h-8 font-mono"
                    />
                  </div>

                  <div>
                    <Label className="text-xs font-semibold">Branch Name / Location (Optional)</Label>
                    <Input
                      placeholder="New Karachi Industrial Branch"
                      value={bankFormData.branch}
                      onChange={(e) => setBankFormData({ ...bankFormData, branch: e.target.value })}
                      className="mt-1 text-xs h-8"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                    <Button type="button" variant="outline" size="sm" onClick={() => setBankModalOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" variant="default" size="sm">
                      {editingBank ? 'Update Bank' : 'Save Bank'}
                    </Button>
                  </div>
                </form>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
