import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  FileText,
  Printer,
  RotateCcw,
  Building2,
  Receipt,
  Coins,
  CheckCircle2,
  Clock,
  Layers,
  Search,
  Calendar,
  Users,
  ChevronDown,
  Check,
  CheckSquare,
  Square,
  X,
  ArrowUpDown,
  Banknote
} from 'lucide-react';
import { Button } from './ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from './ui/Card';
import { Badge } from './ui/Badge';
import { Label } from './ui/Label';
import { Input } from './ui/Input';
import ReportPrintPreview from './ReportPrintPreview';
import { formatCustomerWithUnit } from './lib/utils';

export default function Reports({
  challans = [],
  customers = [],
  settings = {},
  selectedCustomer,
  onSelectCustomer,
  onViewSlip,
  onPreviewToggle
}) {
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all'); // 'all', 'TR', 'TB'
  const [billTypeFilter, setBillTypeFilter] = useState('all'); // 'all', 'Bill Done', 'Bill Pending'
  const [processFilter, setProcessFilter] = useState('');

  // Date Range state
  const [datePreset, setDatePreset] = useState('all');
  const [selectedYear, setSelectedYear] = useState(String(new Date().getFullYear()));
  const [selectedMonth, setSelectedMonth] = useState(String(new Date().getMonth() + 1));
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [sortBy, setSortBy] = useState('date-asc'); // 'date-asc' | 'date-desc' | 'serial-asc' | 'serial-desc'

  // Party Multi-Select State
  const [partyDropdownOpen, setPartyDropdownOpen] = useState(false);
  const [partySearch, setPartySearch] = useState('');
  const partyDropdownRef = useRef(null);

  // Consolidated & sorted list of all unique parties
  const allPartyList = useMemo(() => {
    const set = new Set();
    (customers || []).forEach(c => {
      const name = typeof c === 'string' ? c : (c?.name || '');
      if (name && name.trim()) set.add(name.trim());
    });
    (challans || []).forEach(c => {
      if (c.customer && typeof c.customer === 'string' && c.customer.trim()) {
        set.add(c.customer.trim());
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [customers, challans]);

  // Slip count lookup per party
  const partySlipCounts = useMemo(() => {
    const counts = {};
    (challans || []).forEach(c => {
      const cust = (c.customer || '').trim();
      if (cust) {
        counts[cust] = (counts[cust] || 0) + 1;
      }
    });
    return counts;
  }, [challans]);

  // Selected parties state (default: all parties selected)
  const [selectedParties, setSelectedParties] = useState(() => {
    if (selectedCustomer && typeof selectedCustomer === 'string' && selectedCustomer.trim() && selectedCustomer !== '__NONE__') {
      return [selectedCustomer.trim()];
    }
    if (Array.isArray(selectedCustomer) && selectedCustomer.length > 0) {
      return selectedCustomer;
    }
    const set = new Set();
    (customers || []).forEach(c => {
      const name = typeof c === 'string' ? c : (c?.name || '');
      if (name && name.trim()) set.add(name.trim());
    });
    (challans || []).forEach(c => {
      if (c.customer && typeof c.customer === 'string' && c.customer.trim()) {
        set.add(c.customer.trim());
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  });

  const hasInitializedRef = useRef(false);

  // Default to selecting ALL parties once party list becomes available
  useEffect(() => {
    if (!hasInitializedRef.current && allPartyList.length > 0) {
      if (selectedCustomer && typeof selectedCustomer === 'string' && selectedCustomer.trim() && selectedCustomer !== '__NONE__') {
        setSelectedParties([selectedCustomer.trim()]);
      } else if (Array.isArray(selectedCustomer) && selectedCustomer.length > 0) {
        setSelectedParties(selectedCustomer);
      } else {
        setSelectedParties([...allPartyList]);
      }
      hasInitializedRef.current = true;
    }
  }, [allPartyList, selectedCustomer]);

  // Sync when selectedCustomer changes from outside (e.g. "View Statement" from Customers tab)
  useEffect(() => {
    if (selectedCustomer && typeof selectedCustomer === 'string' && selectedCustomer.trim() && selectedCustomer !== '__NONE__') {
      setSelectedParties([selectedCustomer.trim()]);
    }
  }, [selectedCustomer]);

  // Close party dropdown on outside click or escape
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (partyDropdownRef.current && !partyDropdownRef.current.contains(e.target)) {
        setPartyDropdownOpen(false);
        setPartySearch('');
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setPartyDropdownOpen(false);
        setPartySearch('');
      }
    };
    if (partyDropdownOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [partyDropdownOpen]);

  const isAllSelected = allPartyList.length > 0 && selectedParties.length === allPartyList.length;
  const isNoneSelected = selectedParties.length === 0;

  // Party Selection Handlers
  const handleSelectAllParties = () => {
    setSelectedParties([...allPartyList]);
    if (onSelectCustomer) onSelectCustomer('');
  };

  const handleDeselectAllParties = () => {
    setSelectedParties([]);
    if (onSelectCustomer) onSelectCustomer('__NONE__');
  };

  const handleToggleParty = (party) => {
    setSelectedParties(prev => {
      let next;
      if (prev.includes(party)) {
        next = prev.filter(p => p !== party);
      } else {
        next = [...prev, party];
      }
      if (onSelectCustomer) {
        if (next.length === allPartyList.length) onSelectCustomer('');
        else if (next.length === 1) onSelectCustomer(next[0]);
        else onSelectCustomer(next);
      }
      return next;
    });
  };

  const handleSelectOnlyParty = (party, e) => {
    if (e) e.stopPropagation();
    setSelectedParties([party]);
    if (onSelectCustomer) onSelectCustomer(party);
  };

  // Filter parties for search within dropdown
  const filteredPartyList = useMemo(() => {
    if (!partySearch.trim()) return allPartyList;
    const q = partySearch.toLowerCase();
    return allPartyList.filter(p => p.toLowerCase().includes(q));
  }, [allPartyList, partySearch]);

  const handleOpenPreview = () => {
    setIsPreviewOpen(true);
    if (onPreviewToggle) onPreviewToggle(true);
  };

  const handleClosePreview = () => {
    setIsPreviewOpen(false);
    if (onPreviewToggle) onPreviewToggle(false);
  };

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

  const isDateInRange = (dateStr) => {
    if (!dateStr) return false;
    if (datePreset === 'all') return true;

    const parts = dateStr.split('-');
    if (parts.length !== 3) return true;
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    const d = parseInt(parts[2], 10);
    const targetDate = new Date(y, m - 1, d);

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (datePreset === 'today') {
      return targetDate.getTime() === today.getTime();
    }
    if (datePreset === 'yesterday') {
      const yest = new Date(today);
      yest.setDate(yest.getDate() - 1);
      return targetDate.getTime() === yest.getTime();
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
    if (datePreset === 'month') {
      const selY = parseInt(selectedYear, 10);
      const selM = parseInt(selectedMonth, 10) - 1;
      return targetDate.getFullYear() === selY && targetDate.getMonth() === selM;
    }
    if (datePreset === 'custom') {
      if (fromDate) {
        const [fy, fm, fd] = fromDate.split('-').map(Number);
        const fDate = new Date(fy, fm - 1, fd);
        if (targetDate < fDate) return false;
      }
      if (toDate) {
        const [ty, tm, td] = toDate.split('-').map(Number);
        const tDate = new Date(ty, tm - 1, td, 23, 59, 59);
        if (targetDate > tDate) return false;
      }
      return true;
    }
    return true;
  };

  const parseDateToTimestamp = (dateStr) => {
    if (!dateStr) return 0;
    const trimmed = String(dateStr).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return new Date(trimmed + 'T00:00:00').getTime();
    }
    const parts = trimmed.split(/[-/]/);
    if (parts.length === 3) {
      if (parts[0].length === 4) {
        return new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10)).getTime();
      } else {
        return new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10)).getTime();
      }
    }
    const parsed = Date.parse(trimmed);
    return isNaN(parsed) ? 0 : parsed;
  };

  const compareChallans = (a, b, sortKey) => {
    if (sortKey === 'date-asc') {
      const tA = parseDateToTimestamp(a.date);
      const tB = parseDateToTimestamp(b.date);
      if (tA !== tB) return tA - tB;
      return (a.serialNo || '').localeCompare(b.serialNo || '', undefined, { numeric: true });
    }
    if (sortKey === 'date-desc') {
      const tA = parseDateToTimestamp(a.date);
      const tB = parseDateToTimestamp(b.date);
      if (tA !== tB) return tB - tA;
      return (b.serialNo || '').localeCompare(a.serialNo || '', undefined, { numeric: true });
    }
    if (sortKey === 'serial-asc') {
      return (a.serialNo || '').localeCompare(b.serialNo || '', undefined, { numeric: true });
    }
    if (sortKey === 'serial-desc') {
      return (b.serialNo || '').localeCompare(a.serialNo || '', undefined, { numeric: true });
    }
    return 0;
  };

  const filteredChallans = useMemo(() => {
    const list = challans.filter(c => {
      if (search.trim()) {
        const q = search.toLowerCase();
        const match =
          (c.serialNo || '').toLowerCase().includes(q) ||
          (c.challanNo || '').toLowerCase().includes(q) ||
          (c.customer || '').toLowerCase().includes(q) ||
          (c.unit || '').toLowerCase().includes(q) ||
          formatCustomerWithUnit(c.customer, c.unit).toLowerCase().includes(q) ||
          (c.department || '').toLowerCase().includes(q) ||
          (c.billType || '').toLowerCase().includes(q) ||
          (c.billNo || '').toLowerCase().includes(q) ||
          (c.item || '').toLowerCase().includes(q) ||
          (c.styleNo || '').toLowerCase().includes(q) ||
          (c.design || '').toLowerCase().includes(q) ||
          (c.quantityDetails || '').toLowerCase().includes(q);
        if (!match) return false;
      }

      // Party filter:
      if (isNoneSelected) return false;
      if (!isAllSelected) {
        const cust = (c.customer || '').trim();
        if (!selectedParties.includes(cust)) return false;
      }

      if (departmentFilter !== 'all' && (c.department || 'TR') !== departmentFilter) return false;
      if (billTypeFilter !== 'all') {
        const bType = c.billType || 'Bill Pending';
        if (bType !== billTypeFilter) return false;
      }
      if (processFilter && c.processType !== processFilter) return false;
      if (!isDateInRange(c.date)) return false;

      return true;
    });

    return list.sort((a, b) => compareChallans(a, b, sortBy));
  }, [
    challans,
    search,
    selectedParties,
    isNoneSelected,
    isAllSelected,
    departmentFilter,
    billTypeFilter,
    processFilter,
    datePreset,
    selectedYear,
    selectedMonth,
    fromDate,
    toDate,
    sortBy
  ]);

  const metrics = useMemo(() => {
    let totalAmount = 0;
    let trCount = 0;
    let tbCount = 0;
    let billDoneCount = 0;
    let billPendingCount = 0;
    let cashCount = 0;

    filteredChallans.forEach(c => {
      totalAmount += parseFloat(c.amount) || 0;
      const dept = c.department || 'TR';
      if (dept === 'TB') tbCount++;
      else trCount++;

      const bType = c.billType || 'Bill Pending';
      if (bType === 'Bill Done') billDoneCount++;
      else if (bType === 'Cash Payment') cashCount++;
      else billPendingCount++;
    });

    return {
      totalSlips: filteredChallans.length,
      totalAmount,
      trCount,
      tbCount,
      billDoneCount,
      billPendingCount,
      cashCount
    };
  }, [filteredChallans]);

  const customerTitleForPrint = useMemo(() => {
    if (isNoneSelected) return 'NO PARTY SELECTED';
    if (isAllSelected) return '';
    if (selectedParties.length === 1) return selectedParties[0];
    if (selectedParties.length <= 3) return selectedParties.join(', ');
    return `${selectedParties.length} Selected Parties (${selectedParties.slice(0, 2).join(', ')}...)`;
  }, [isNoneSelected, isAllSelected, selectedParties]);

  const handleResetFilters = () => {
    setSearch('');
    setSelectedParties([...allPartyList]);
    if (onSelectCustomer) onSelectCustomer('');
    setDepartmentFilter('all');
    setBillTypeFilter('all');
    setProcessFilter('');
    setDatePreset('all');
    setSortBy('date-asc');
    setFromDate('');
    setToDate('');
  };

  const months = [
    { value: '1', label: 'January' },
    { value: '2', label: 'February' },
    { value: '3', label: 'March' },
    { value: '4', label: 'April' },
    { value: '5', label: 'May' },
    { value: '6', label: 'June' },
    { value: '7', label: 'July' },
    { value: '8', label: 'August' },
    { value: '9', label: 'September' },
    { value: '10', label: 'October' },
    { value: '11', label: 'November' },
    { value: '12', label: 'December' }
  ];

  const currentYear = new Date().getFullYear();
  const years = [
    String(currentYear - 2),
    String(currentYear - 1),
    String(currentYear),
    String(currentYear + 1)
  ];

  // If user clicked Print, render dedicated A4 print preview
  if (isPreviewOpen) {
    return (
      <ReportPrintPreview
        filteredChallans={filteredChallans}
        selectedCustomer={customerTitleForPrint}
        selectedCustomers={selectedParties}
        departmentFilter={departmentFilter}
        billTypeFilter={billTypeFilter}
        datePreset={datePreset}
        fromDate={fromDate}
        toDate={toDate}
        selectedYear={selectedYear}
        selectedMonth={selectedMonth}
        processFilter={processFilter}
        settings={settings}
        defaultSortBy={sortBy}
        onBack={handleClosePreview}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* ========================================================= */}
      {/* SUMMARY STATS TILES                                       */}
      {/* ========================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        <Card className="p-3 border-border bg-card">
          <div className="flex items-center justify-between text-muted-foreground text-[11px] font-semibold">
            <span>Total Slips</span>
            <Layers size={14} className="text-primary" />
          </div>
          <div className="text-lg font-bold text-foreground mt-1 font-mono">
            {metrics.totalSlips}
          </div>
        </Card>

        <Card className="p-3 border-border bg-card">
          <div className="flex items-center justify-between text-muted-foreground text-[11px] font-semibold">
            <span>Dept: TR</span>
            <Building2 size={14} className="text-blue-600" />
          </div>
          <div className="text-lg font-bold text-blue-700 mt-1 font-mono">
            {metrics.trCount}
          </div>
        </Card>

        <Card className="p-3 border-border bg-card">
          <div className="flex items-center justify-between text-muted-foreground text-[11px] font-semibold">
            <span>Dept: TB</span>
            <Building2 size={14} className="text-purple-600" />
          </div>
          <div className="text-lg font-bold text-purple-700 mt-1 font-mono">
            {metrics.tbCount}
          </div>
        </Card>

        <Card className="p-3 border-border bg-card">
          <div className="flex items-center justify-between text-muted-foreground text-[11px] font-semibold">
            <span>Bill Done</span>
            <CheckCircle2 size={14} className="text-emerald-600" />
          </div>
          <div className="text-lg font-bold text-emerald-700 mt-1 font-mono">
            {metrics.billDoneCount}
          </div>
        </Card>

        <Card className="p-3 border-border bg-card">
          <div className="flex items-center justify-between text-muted-foreground text-[11px] font-semibold">
            <span>Bill Pending</span>
            <Clock size={14} className="text-amber-600" />
          </div>
          <div className="text-lg font-bold text-amber-700 mt-1 font-mono">
            {metrics.billPendingCount}
          </div>
        </Card>

        <Card className="p-3 border-border bg-card">
          <div className="flex items-center justify-between text-muted-foreground text-[11px] font-semibold">
            <span>Cash Pay</span>
            <Banknote size={14} className="text-green-600" />
          </div>
          <div className="text-lg font-bold text-green-700 mt-1 font-mono">
            {metrics.cashCount}
          </div>
        </Card>

        <Card className="p-3 border-border bg-card">
          <div className="flex items-center justify-between text-muted-foreground text-[11px] font-semibold">
            <span>Total Amount</span>
            <Coins size={14} className="text-emerald-600" />
          </div>
          <div className="text-base font-bold text-emerald-700 mt-1 font-mono truncate" title={`Rs. ${formatNumber(metrics.totalAmount)}`}>
            Rs. {formatNumber(metrics.totalAmount)}
          </div>
        </Card>
      </div>

      {/* ========================================================= */}
      {/* FILTER CONTROLS CARD                                      */}
      {/* ========================================================= */}
      <Card className="border border-border shadow-xs">
        <CardHeader className="pb-3 border-b border-border flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base font-bold text-foreground">Filter Reports & Statements</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">Generate print and PDF statements by party, department, and billing status</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleResetFilters}
            >
              <RotateCcw size={13} />
              <span>Reset</span>
            </Button>
            <Button
              variant="default"
              size="sm"
              onClick={handleOpenPreview}
              disabled={filteredChallans.length === 0}
            >
              <Printer size={14} />
              <span>Open Print Center ({filteredChallans.length})</span>
            </Button>
          </div>
        </CardHeader>

        <CardContent className="pt-4 space-y-3.5">
          {/* Keyword Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={15} />
            <input
              type="text"
              placeholder="Search reports by Challan #, Serial #, Customer, Style, Design, Bill #..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-md border border-input bg-background placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
            {/* Customer / Party Multi-Select Filter */}
            <div className="lg:col-span-4 relative" ref={partyDropdownRef}>
              <div className="flex items-center justify-between mb-1">
                <Label className="text-xs font-semibold flex items-center gap-1.5">
                  <Users size={13} className="text-primary" />
                  <span>Customer / Party</span>
                </Label>
                <div className="flex items-center gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={handleSelectAllParties}
                    className="text-primary hover:underline font-semibold transition-colors cursor-pointer"
                    title="Select all parties"
                  >
                    All
                  </button>
                  <span className="text-muted-foreground/60">•</span>
                  <button
                    type="button"
                    onClick={handleDeselectAllParties}
                    className="text-muted-foreground hover:text-foreground font-semibold transition-colors cursor-pointer"
                    title="Deselect all parties"
                  >
                    Clear
                  </button>
                  <span className="text-muted-foreground/50 font-mono text-[10px] ml-0.5">
                    ({selectedParties.length}/{allPartyList.length})
                  </span>
                </div>
              </div>

              {/* Multi-Select Trigger Button */}
              <button
                type="button"
                onClick={() => setPartyDropdownOpen(!partyDropdownOpen)}
                className={`w-full text-xs border rounded-md h-9 px-2.5 bg-background text-foreground flex items-center justify-between transition-colors shadow-2xs hover:border-input focus:outline-none focus:ring-1 focus:ring-ring ${
                  partyDropdownOpen ? 'border-primary ring-1 ring-ring' : 'border-input'
                }`}
              >
                <div className="truncate flex-1 pr-2 font-medium text-left">
                  {isAllSelected ? (
                    <span className="text-foreground flex items-center gap-1.5">
                      <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
                      <span className="truncate">All Parties Selected ({allPartyList.length})</span>
                    </span>
                  ) : isNoneSelected ? (
                    <span className="text-destructive flex items-center gap-1.5 font-semibold">
                      <span className="inline-block w-2 h-2 rounded-full bg-destructive shrink-0"></span>
                      <span>No Party Selected (0)</span>
                    </span>
                  ) : selectedParties.length === 1 ? (
                    <span className="text-primary font-semibold truncate flex items-center gap-1.5">
                      <span className="inline-block w-2 h-2 rounded-full bg-primary shrink-0"></span>
                      <span className="truncate">{selectedParties[0]}</span>
                    </span>
                  ) : (
                    <span className="text-foreground truncate flex items-center gap-1.5">
                      <span className="inline-block w-2 h-2 rounded-full bg-blue-500 shrink-0"></span>
                      <span className="font-bold text-primary shrink-0">[{selectedParties.length}]</span>
                      <span className="truncate">
                        {selectedParties.slice(0, 2).join(', ')}
                        {selectedParties.length > 2 ? ` +${selectedParties.length - 2}` : ''}
                      </span>
                    </span>
                  )}
                </div>
                <ChevronDown
                  size={14}
                  className={`text-muted-foreground transition-transform duration-200 shrink-0 ${
                    partyDropdownOpen ? 'rotate-180 text-primary' : ''
                  }`}
                />
              </button>

              {/* Multi-Select Floating Popover Menu */}
              {partyDropdownOpen && (
                <div className="absolute left-0 top-[calc(100%+4px)] z-50 w-full min-w-[300px] sm:min-w-[360px] rounded-lg border border-border bg-popover text-popover-foreground shadow-xl animate-in fade-in-0 zoom-in-95 duration-150 flex flex-col max-h-[360px]">
                  {/* Popover Header with Search & Quick Actions */}
                  <div className="p-2 border-b border-border bg-muted/40 space-y-2">
                    <div className="relative">
                      <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                      <input
                        type="text"
                        placeholder="Search party name..."
                        value={partySearch}
                        onChange={(e) => setPartySearch(e.target.value)}
                        className="w-full pl-7 pr-7 py-1.5 text-xs rounded border border-input bg-background placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring text-foreground"
                        autoFocus
                      />
                      {partySearch && (
                        <button
                          type="button"
                          onClick={() => setPartySearch('')}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-1.5 pt-0.5">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handleSelectAllParties}
                          className="px-2 py-1 text-[11px] font-semibold rounded bg-primary/10 text-primary hover:bg-primary/20 transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          <CheckSquare size={12} />
                          <span>Select All</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleDeselectAllParties}
                          className="px-2 py-1 text-[11px] font-semibold rounded bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          <Square size={12} />
                          <span>Deselect All</span>
                        </button>
                      </div>
                      <span className="text-[11px] text-muted-foreground font-mono">
                        {selectedParties.length} of {allPartyList.length}
                      </span>
                    </div>
                  </div>

                  {/* Scrollable Party Options */}
                  <div className="overflow-y-auto p-1 flex-1 space-y-0.5">
                    {filteredPartyList.length === 0 ? (
                      <div className="py-6 text-center text-xs text-muted-foreground">
                        No party matches "{partySearch}"
                      </div>
                    ) : (
                      filteredPartyList.map((party) => {
                        const isSelected = selectedParties.includes(party);
                        const slipCount = partySlipCounts[party] || 0;

                        return (
                          <div
                            key={party}
                            onClick={() => handleToggleParty(party)}
                            className={`group flex items-center justify-between px-2.5 py-1.5 rounded text-xs cursor-pointer select-none transition-colors ${
                              isSelected
                                ? 'bg-primary/10 text-foreground font-medium'
                                : 'hover:bg-muted text-foreground'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0 pr-1">
                              <div
                                className={`w-4 h-4 rounded-xs flex items-center justify-center border transition-colors shrink-0 ${
                                  isSelected
                                    ? 'bg-primary border-primary text-primary-foreground'
                                    : 'border-muted-foreground/40 bg-background group-hover:border-foreground'
                                }`}
                              >
                                {isSelected && <Check size={11} strokeWidth={3} />}
                              </div>
                              <span className={`truncate text-xs ${isSelected ? 'font-semibold text-primary' : 'text-foreground'}`}>
                                {party}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0 ml-1">
                              <span
                                className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                                  slipCount > 0
                                    ? 'bg-muted text-muted-foreground font-semibold'
                                    : 'text-muted-foreground/40'
                                }`}
                              >
                                {slipCount} {slipCount === 1 ? 'slip' : 'slips'}
                              </span>

                              <button
                                type="button"
                                onClick={(e) => handleSelectOnlyParty(party, e)}
                                className="opacity-0 group-hover:opacity-100 text-[10px] text-primary hover:underline px-1 py-0.5 rounded transition-opacity cursor-pointer font-medium"
                                title={`Select only ${party}`}
                              >
                                Only
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Popover Footer */}
                  <div className="p-2 border-t border-border bg-muted/20 flex items-center justify-between text-xs">
                    <span className="text-[11px] text-muted-foreground truncate mr-2">
                      {isNoneSelected
                        ? '0 parties selected'
                        : isAllSelected
                        ? 'All parties included'
                        : `${selectedParties.length} parties selected`}
                    </span>
                    <Button
                      variant="default"
                      size="sm"
                      className="h-6 px-3 text-xs"
                      onClick={() => setPartyDropdownOpen(false)}
                    >
                      Done
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Department Filter */}
            <div className="lg:col-span-2">
              <Label className="text-xs font-semibold">Department</Label>
              <select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                className="w-full mt-1 text-xs border border-input rounded-md h-9 px-2 bg-background font-semibold"
              >
                <option value="all">All Departments</option>
                <option value="TR">TR</option>
                <option value="TB">TB</option>
              </select>
            </div>

            {/* Bill Status Filter */}
            <div className="lg:col-span-3">
              <Label className="text-xs font-semibold">Bill Status</Label>
              <select
                value={billTypeFilter}
                onChange={(e) => setBillTypeFilter(e.target.value)}
                className="w-full mt-1 text-xs border border-input rounded-md h-9 px-2 bg-background font-semibold"
              >
                <option value="all">All (Done & Pending)</option>
                <option value="Bill Done">Bill Done</option>
                <option value="Bill Pending">Bill Pending</option>
                <option value="Cash Payment">Cash Payment (نقدی)</option>
              </select>
            </div>

            {/* Printing Process Filter */}
            <div className="lg:col-span-3">
              <Label className="text-xs font-semibold">Printing Type</Label>
              <select
                value={processFilter}
                onChange={(e) => setProcessFilter(e.target.value)}
                className="w-full mt-1 text-xs border border-input rounded-md h-9 px-2 bg-background"
              >
                <option value="">All Printing Types</option>
                <option value="Printing Heat Transfer">Heat Transfer</option>
                <option value="Direct Print">Direct Print</option>
                <option value="Other / Sticker / Return">Other / Sticker</option>
              </select>
            </div>
          </div>

          {/* Date Filter Controls */}
          <div className="pt-2 border-t border-border/60 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Calendar size={13} className="text-muted-foreground" />
              <span className="text-xs font-semibold text-muted-foreground">Date Range:</span>
              <select
                value={datePreset}
                onChange={(e) => setDatePreset(e.target.value)}
                className="text-xs border border-input rounded-md h-8 px-2.5 bg-background font-medium"
              >
                <option value="all">All Dates</option>
                <option value="this-month">This Month</option>
                <option value="month">Specific Month (Year & Month)</option>
                <option value="this-week">This Week</option>
                <option value="today">Today</option>
                <option value="yesterday">Yesterday</option>
                <option value="custom">Custom Range</option>
              </select>
            </div>

            {datePreset === 'month' && (
              <div className="flex items-center gap-2 animate-in fade-in">
                <span className="text-xs text-muted-foreground">Year:</span>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="text-xs border border-input rounded-md h-8 px-2 bg-background font-mono font-semibold"
                >
                  {years.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>

                <span className="text-xs text-muted-foreground">Month:</span>
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="text-xs border border-input rounded-md h-8 px-2 bg-background font-semibold"
                >
                  {months.map((m) => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
              </div>
            )}

            {datePreset === 'custom' && (
              <div className="flex items-center gap-2 animate-in fade-in">
                <span className="text-xs text-muted-foreground">From:</span>
                <Input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="h-8 text-xs w-36"
                />
                <span className="text-xs text-muted-foreground">To:</span>
                <Input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="h-8 text-xs w-36"
                />
              </div>
            )}

            {/* Sort Order Selector */}
            <div className="ml-auto flex items-center gap-1.5 pt-1 sm:pt-0">
              <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                <ArrowUpDown size={12} className="text-primary" />
                <span>Sort by:</span>
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="text-xs border border-input rounded-md h-8 px-2 bg-background font-semibold text-foreground cursor-pointer"
                title="Sort table records by date or serial"
              >
                <option value="date-asc">Date: Oldest First (01 → 31)</option>
                <option value="date-desc">Date: Newest First (31 → 01)</option>
                <option value="serial-asc">Serial #: Low to High (001 → 999)</option>
                <option value="serial-desc">Serial #: High to Low (999 → 001)</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ========================================================= */}
      {/* PREVIEW SUMMARY TABLE                                     */}
      {/* ========================================================= */}
      <Card className="border border-border shadow-xs overflow-hidden">
        <div className="p-3 bg-muted/30 border-b border-border flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <span className="text-foreground">
              Statement Records ({filteredChallans.length} {filteredChallans.length === 1 ? 'Challan' : 'Challans'})
            </span>
            <span className="text-muted-foreground text-[11px] font-normal">
              · {isAllSelected
                  ? 'All Parties'
                  : isNoneSelected
                  ? '0 Parties'
                  : `${selectedParties.length} ${selectedParties.length === 1 ? 'Party' : 'Parties'}`}
            </span>
          </div>
          <span className="text-emerald-700 font-mono font-bold">
            Total Value: Rs. {formatNumber(metrics.totalAmount)}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-muted-foreground font-semibold text-[11px]">
                <th className="py-2.5 px-3 w-10 text-center">#</th>
                <th
                  className="py-2.5 px-3 w-24 cursor-pointer select-none hover:text-foreground hover:bg-muted/60 transition-colors"
                  onClick={() => setSortBy(sortBy === 'date-asc' ? 'date-desc' : 'date-asc')}
                  title="Click to toggle Date sort order"
                >
                  <div className="flex items-center gap-1">
                    <span>Date</span>
                    <span className="text-[10px] text-primary font-bold">
                      {sortBy === 'date-asc' ? '▲' : sortBy === 'date-desc' ? '▼' : '⇅'}
                    </span>
                  </div>
                </th>
                <th className="py-2.5 px-3 w-16">Serial #</th>
                <th className="py-2.5 px-2.5 w-14 text-center">Dept</th>
                <th className="py-2.5 px-3 w-20">Challan #</th>
                <th className="py-2.5 px-3 min-w-[130px]">Customer / Party</th>
                <th className="py-2.5 px-3 min-w-[120px]">Design & Style</th>
                <th className="py-2.5 px-3 min-w-[100px]">Item</th>
                <th className="py-2.5 px-3 min-w-[100px] text-center">Bill Status</th>
                <th className="py-2.5 px-3 min-w-[200px]">Breakdown / Details</th>
                <th className="py-2.5 px-3 w-24 text-right">Amount (Rs.)</th>
                <th className="py-2.5 px-3 w-16 text-center">Slip</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredChallans.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-12 text-center text-muted-foreground">
                    <FileText className="mx-auto h-8 w-8 text-muted-foreground/40 mb-2" />
                    <p className="text-sm font-medium text-foreground">
                      {isNoneSelected
                        ? 'No Parties Selected'
                        : 'No matching delivery challans found'}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {isNoneSelected
                        ? 'All parties are currently deselected. Select one or more parties from the dropdown above to view records.'
                        : 'No delivery challans match the active filter criteria.'}
                    </p>
                    {isNoneSelected && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-3 text-xs"
                        onClick={handleSelectAllParties}
                      >
                        <CheckSquare size={13} />
                        <span>Select All Parties</span>
                      </Button>
                    )}
                  </td>
                </tr>
              ) : (
                filteredChallans.map((c, idx) => {
                  const dept = c.department || 'TR';
                  const billType = c.billType || 'Bill Pending';
                  const isDone = billType === 'Bill Done';
                  const isCash = billType === 'Cash Payment';

                  return (
                    <tr key={c.id || idx} className="hover:bg-muted/30 transition-colors">
                      <td className="py-2 px-3 text-center text-muted-foreground font-mono text-[11px]">
                        {idx + 1}
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap text-muted-foreground">
                        <div>{formatDateDisplay(c.date)}</div>
                        {c.time && (
                          <div className="text-[10px] text-muted-foreground/75 font-mono">
                            {c.time}
                          </div>
                        )}
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap font-mono font-bold">
                        {c.serialNo || '-'}
                      </td>
                      <td className="py-2 px-2.5 text-center">
                        <Badge
                          variant={dept === 'TR' ? 'default' : 'secondary'}
                          className={`text-[9px] font-bold px-1.5 py-0.5 ${
                            dept === 'TR'
                              ? 'bg-blue-100 text-blue-800 border-blue-200'
                              : 'bg-purple-100 text-purple-800 border-purple-200'
                          }`}
                        >
                          {dept}
                        </Badge>
                      </td>
                      <td className="py-2 px-3 font-mono text-muted-foreground">
                        {c.challanNo || '-'}
                      </td>
                      <td className="py-2 px-3 font-semibold text-foreground">
                        {formatCustomerWithUnit(c.customer, c.unit) || '-'}
                      </td>
                      <td className="py-2 px-3">
                        <div className="font-semibold text-foreground">{c.design || '-'}</div>
                        {c.styleNo && (
                          <div className="text-[10px] font-mono text-muted-foreground">
                            Style: {c.styleNo}
                          </div>
                        )}
                      </td>
                      <td className="py-2 px-3 text-muted-foreground">
                        {c.item || '-'}
                      </td>
                      <td className="py-2 px-3 text-center">
                        {isCash ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-green-800 bg-green-100 border border-green-400 px-1.5 py-0.5 rounded">
                            <Banknote size={10} />
                            <span>Cash{c.amount ? ` Rs.${c.amount}` : ''}</span>
                          </span>
                        ) : isDone ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                            <CheckCircle2 size={10} />
                            <span>Done {c.billNo ? `#${c.billNo}` : ''}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                            <Clock size={10} />
                            <span>Pending</span>
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-3">
                        <div className="text-foreground line-clamp-2" title={c.quantityDetails}>
                          {c.quantityDetails || '-'}
                        </div>
                      </td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-emerald-700 whitespace-nowrap">
                        {c.amount ? `Rs. ${formatNumber(c.amount)}` : '-'}
                      </td>
                      <td className="py-2 px-3 text-center">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-foreground"
                          onClick={() => onViewSlip(c)}
                          title="View Slip"
                        >
                          <Printer size={13} />
                        </Button>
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
}
