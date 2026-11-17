import React, { useState, useMemo } from 'react';
import {
  Search,
  Printer,
  Pencil,
  Trash2,
  RotateCcw,
  Building2,
  Receipt,
  FileText,
  Calendar,
  Layers,
  CheckCircle2,
  Clock,
  Coins,
  Banknote,
  Plus
} from 'lucide-react';
import { Card } from './ui/Card';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Select } from './ui/Select';
import { Label } from './ui/Label';
import { Badge } from './ui/Badge';
import { Dialog } from './ui/Dialog';
import { DataTable } from './ui/DataTable';
import NewChallanForm from './NewChallanForm';
import { formatCustomerWithUnit } from './lib/utils';

const MONTH_OPTIONS = [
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
  { value: '12', label: 'December' },
];

const YEAR_OPTIONS = [
  { value: '2024', label: '2024' },
  { value: '2025', label: '2025' },
  { value: '2026', label: '2026' },
  { value: '2027', label: '2027' },
  { value: '2028', label: '2028' },
];

export default function ChallanList({
  challans = [],
  customers = [],
  settings = {},
  onSaveChallan,
  onEdit,
  onDelete,
  onViewSlip
}) {
  const [search, setSearch] = useState('');
  const [filterCustomer, setFilterCustomer] = useState('');
  const [filterDepartment, setFilterDepartment] = useState('all'); // 'all', 'TR', 'TB'
  const [filterBillType, setFilterBillType] = useState('all'); // 'all', 'Bill Done', 'Bill Pending', 'Cash Payment'
  const [filterProcess, setFilterProcess] = useState('');

  // Date Range Filters
  const [datePreset, setDatePreset] = useState('all');
  const [selectedYear, setSelectedYear] = useState(String(new Date().getFullYear()));
  const [selectedMonth, setSelectedMonth] = useState(String(new Date().getMonth() + 1));
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // In-page Modal State for Add / Edit Challan
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingChallanItem, setEditingChallanItem] = useState(null);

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
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      return targetDate.getTime() === yesterday.getTime();
    }
    if (datePreset === 'this-week') {
      const day = today.getDay();
      const diffToMonday = (day === 0 ? -6 : 1) - day;
      const monday = new Date(today);
      monday.setDate(today.getDate() + diffToMonday);
      return targetDate >= monday && targetDate <= today;
    }
    if (datePreset === 'this-month') {
      return (
        targetDate.getMonth() === today.getMonth() &&
        targetDate.getFullYear() === today.getFullYear()
      );
    }
    if (datePreset === 'month') {
      return (
        targetDate.getMonth() + 1 === parseInt(selectedMonth, 10) &&
        targetDate.getFullYear() === parseInt(selectedYear, 10)
      );
    }
    if (datePreset === 'custom') {
      if (fromDate && toDate) {
        return dateStr >= fromDate && dateStr <= toDate;
      }
      if (fromDate) return dateStr >= fromDate;
      if (toDate) return dateStr <= toDate;
    }

    return true;
  };

  const filteredChallans = useMemo(() => {
    return challans.filter(c => {
      // 1. Search Query
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesSearch =
          (c.serialNo && c.serialNo.toLowerCase().includes(q)) ||
          (c.challanNo && c.challanNo.toLowerCase().includes(q)) ||
          (c.customer && c.customer.toLowerCase().includes(q)) ||
          (c.item && c.item.toLowerCase().includes(q)) ||
          (c.design && c.design.toLowerCase().includes(q)) ||
          (c.styleNo && c.styleNo.toLowerCase().includes(q)) ||
          (c.billNo && c.billNo.toLowerCase().includes(q)) ||
          (c.quantityDetails && c.quantityDetails.toLowerCase().includes(q));
        if (!matchesSearch) return false;
      }

      // 2. Customer
      if (filterCustomer && c.customer !== filterCustomer) return false;

      // 3. Department
      if (filterDepartment !== 'all' && c.department !== filterDepartment) return false;

      // 4. Bill Status
      if (filterBillType !== 'all') {
        const bType = c.billType || 'Bill Pending';
        if (bType !== filterBillType) return false;
      }

      // 5. Printing Type
      if (filterProcess) {
        const pTypes = Array.isArray(c.processTypes)
          ? c.processTypes
          : (c.processType ? c.processType.split(', ') : []);
        if (!pTypes.some(t => t.includes(filterProcess))) return false;
      }

      // 6. Date Range
      if (!isDateInRange(c.date)) return false;

      return true;
    });
  }, [
    challans,
    search,
    filterCustomer,
    filterDepartment,
    filterBillType,
    filterProcess,
    datePreset,
    selectedYear,
    selectedMonth,
    fromDate,
    toDate
  ]);

  const metrics = useMemo(() => {
    let totalAmount = 0;
    let trCount = 0;
    let tbCount = 0;
    let billDoneCount = 0;
    let billPendingCount = 0;

    filteredChallans.forEach(c => {
      totalAmount += parseFloat(c.amount) || 0;
      const dept = c.department || 'TR';
      if (dept === 'TB') tbCount++;
      else trCount++;

      const bType = c.billType || 'Bill Pending';
      if (bType === 'Bill Done') billDoneCount++;
      else billPendingCount++;
    });

    return {
      totalChallans: filteredChallans.length,
      totalAmount,
      trCount,
      tbCount,
      billDoneCount,
      billPendingCount
    };
  }, [filteredChallans]);

  const handleResetFilters = () => {
    setSearch('');
    setFilterCustomer('');
    setFilterDepartment('all');
    setFilterBillType('all');
    setFilterProcess('');
    setDatePreset('all');
    setFromDate('');
    setToDate('');
  };

  // Open modal for new challan
  const handleOpenNewModal = () => {
    setEditingChallanItem(null);
    setFormModalOpen(true);
  };

  // Open modal for editing existing challan
  const handleOpenEditModal = (challan) => {
    setEditingChallanItem(challan);
    setFormModalOpen(true);
  };

  // Save handler from inside modal
  const handleModalSave = async (payload, shouldPrint = false) => {
    if (onSaveChallan) {
      await onSaveChallan(payload, shouldPrint);
    }
    setFormModalOpen(false);
    setEditingChallanItem(null);
  };

  // Table Columns Definition with Sticky Serial # and Sticky Actions
  const tableColumns = useMemo(() => [
    {
      key: 'serial',
      header: 'Serial #',
      minWidth: '85px',
      width: '85px',
      sticky: 'left',
      stickyOffset: '0px',
      align: 'center',
      render: (c) => (
        <span className="font-mono font-bold text-xs bg-muted px-2 py-0.5 rounded border border-border text-foreground shadow-2xs">
          {c.serialNo || '---'}
        </span>
      )
    },
    {
      key: 'date',
      header: 'Date',
      minWidth: '95px',
      width: '95px',
      render: (c) => (
        <div className="whitespace-nowrap text-muted-foreground font-medium">
          <div>{formatDateDisplay(c.date)}</div>
          {c.time && (
            <div className="text-[10px] text-muted-foreground/75 font-mono">
              {c.time}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'department',
      header: 'Dept',
      minWidth: '60px',
      width: '60px',
      align: 'center',
      render: (c) => {
        const dept = c.department || 'TR';
        return (
          <Badge
            variant={dept === 'TR' ? 'default' : 'secondary'}
            className={`text-[10px] font-bold px-1.5 py-0.5 ${
              dept === 'TR'
                ? 'bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-100'
                : 'bg-purple-100 text-purple-800 border-purple-200 hover:bg-purple-100'
            }`}
          >
            {dept}
          </Badge>
        );
      }
    },
    {
      key: 'challanNo',
      header: 'Challan #',
      minWidth: '85px',
      width: '85px',
      render: (c) => (
        <span className="whitespace-nowrap text-foreground font-medium font-mono">
          {c.challanNo || '-'}
        </span>
      )
    },
    {
      key: 'customer',
      header: 'Customer / Party',
      minWidth: '150px',
      render: (c) => (
        <span className="font-semibold text-foreground">
          {formatCustomerWithUnit(c.customer, c.unit) || '-'}
        </span>
      )
    },
    {
      key: 'design',
      header: 'Style & Design',
      minWidth: '140px',
      render: (c) => (
        <div>
          <div className="font-semibold text-foreground">{c.design || '-'}</div>
          {c.styleNo && (
            <div className="text-[10px] font-mono text-muted-foreground">
              Style: {c.styleNo}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'item',
      header: 'Item',
      minWidth: '120px',
      render: (c) => (
        <div className="text-muted-foreground">
          <div>{c.item || '-'}</div>
          {c.bodyColour && (
            <div className="text-[10px] text-muted-foreground">
              Color: {c.bodyColour}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'printingType',
      header: 'Printing Type',
      minWidth: '130px',
      render: (c) => (
        <Badge variant="secondary" className="font-normal text-[10px]">
          {c.processType === 'Other / Sticker / Return' && c.otherProcess
            ? `Other (${c.otherProcess})`
            : (c.processType || '-')}
        </Badge>
      )
    },
    {
      key: 'billStatus',
      header: 'Bill Status',
      minWidth: '125px',
      align: 'center',
      render: (c) => {
        const billType = c.billType || 'Bill Pending';
        const isBilled = billType === 'Bill Done';
        const isCash = billType === 'Cash Payment';

        if (isCash) {
          return (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-100 border border-emerald-400 px-2 py-0.5 rounded">
              <Banknote size={11} />
              <span>Cash{c.amount ? ` Rs.${c.amount}` : ''}{c.billNo ? ` (${c.billNo})` : ''}</span>
            </span>
          );
        }
        if (isBilled) {
          return (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
              <CheckCircle2 size={11} />
              <span>Done {c.billNo ? `(#${c.billNo})` : ''}</span>
            </span>
          );
        }
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
            <Clock size={11} />
            <span>Pending</span>
          </span>
        );
      }
    },
    {
      key: 'details',
      header: 'Breakdown / Details',
      minWidth: '220px',
      render: (c) => (
        <div className="text-foreground leading-snug line-clamp-2" title={c.quantityDetails}>
          {c.quantityDetails || '-'}
        </div>
      )
    },
    {
      key: 'amount',
      header: 'Amount (Rs.)',
      minWidth: '105px',
      width: '105px',
      align: 'right',
      render: (c) => (
        <span className="font-mono font-bold whitespace-nowrap text-emerald-700">
          {c.amount ? `Rs. ${formatNumber(c.amount)}` : '-'}
        </span>
      )
    },
    {
      key: 'actions',
      header: 'Actions',
      minWidth: '105px',
      width: '105px',
      sticky: 'right',
      stickyOffset: '0px',
      align: 'center',
      render: (c) => (
        <div className="inline-flex items-center justify-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground hover:text-foreground"
            onClick={(e) => {
              e.stopPropagation();
              onViewSlip?.(c);
            }}
            title="Print / View Slip"
          >
            <Printer size={13} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground hover:text-foreground"
            onClick={(e) => {
              e.stopPropagation();
              handleOpenEditModal(c);
            }}
            title="Edit Challan (Modal)"
          >
            <Pencil size={13} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
            onClick={(e) => {
              e.stopPropagation();
              onDelete?.(c);
            }}
            title="Delete Challan"
          >
            <Trash2 size={13} />
          </Button>
        </div>
      )
    }
  ], [onDelete, onViewSlip]);

  return (
    <div className="space-y-4">
      {/* ========================================================= */}
      {/* SUMMARY STATS TILES                                       */}
      {/* ========================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <Card className="p-3 border-border bg-card">
          <div className="flex items-center justify-between text-muted-foreground text-[11px] font-semibold">
            <span>Total Challans</span>
            <Layers size={14} className="text-primary" />
          </div>
          <div className="text-lg font-bold text-foreground mt-1 font-mono">
            {metrics.totalChallans}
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
            <span>Total Amount</span>
            <Coins size={14} className="text-emerald-600" />
          </div>
          <div className="text-base font-bold text-emerald-700 mt-1 font-mono truncate" title={`Rs. ${formatNumber(metrics.totalAmount)}`}>
            Rs. {formatNumber(metrics.totalAmount)}
          </div>
        </Card>
      </div>

      {/* ========================================================= */}
      {/* FILTERS & ACTION BAR                                      */}
      {/* ========================================================= */}
      <Card className="p-4 bg-card shadow-xs border-border">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
          {/* Search Box */}
          <div className="md:col-span-3">
            <Label htmlFor="search-challans" className="text-xs font-semibold mb-1 block">
              Search Entries
            </Label>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="search-challans"
                placeholder="Search serial, party, style, item..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 text-xs h-9 bg-background"
              />
            </div>
          </div>

          {/* Customer / Party */}
          <div className="md:col-span-2">
            <Label htmlFor="filter-cust" className="text-xs font-semibold mb-1 block">
              Customer / Party
            </Label>
            <Select
              id="filter-cust"
              value={filterCustomer}
              onChange={(val) => setFilterCustomer(val)}
              options={[{ value: '', label: 'All Customers' }, ...customers]}
              placeholder="All Customers"
              className="text-xs h-9"
            />
          </div>

          {/* Department */}
          <div className="md:col-span-1">
            <Label htmlFor="filter-dept" className="text-xs font-semibold mb-1 block">
              Dept
            </Label>
            <Select
              id="filter-dept"
              value={filterDepartment}
              onChange={(val) => setFilterDepartment(val)}
              options={[
                { value: 'all', label: 'All Dept' },
                { value: 'TR', label: 'TR' },
                { value: 'TB', label: 'TB' }
              ]}
              className="text-xs h-9"
            />
          </div>

          {/* Bill Status */}
          <div className="md:col-span-2">
            <Label htmlFor="filter-bill" className="text-xs font-semibold mb-1 block">
              Bill Status
            </Label>
            <Select
              id="filter-bill"
              value={filterBillType}
              onChange={(val) => setFilterBillType(val)}
              options={[
                { value: 'all', label: 'All Status' },
                { value: 'Bill Done', label: 'Bill Done' },
                { value: 'Bill Pending', label: 'Bill Pending' },
                { value: 'Cash Payment', label: 'Cash Payment (نقدی)' }
              ]}
              className="text-xs h-9"
            />
          </div>

          {/* Date Presets */}
          <div className="md:col-span-2">
            <Label htmlFor="filter-date-preset" className="text-xs font-semibold mb-1 block">
              Date Filter
            </Label>
            <Select
              id="filter-date-preset"
              value={datePreset}
              onChange={(val) => setDatePreset(val)}
              options={[
                { value: 'all', label: 'All Time' },
                { value: 'today', label: 'Today' },
                { value: 'yesterday', label: 'Yesterday' },
                { value: 'this-week', label: 'This Week' },
                { value: 'this-month', label: 'This Month' },
                { value: 'month', label: 'By Specific Month' },
                { value: 'custom', label: 'Custom Date Range' }
              ]}
              className="text-xs h-9"
            />
          </div>

          {/* Buttons: New Challan Modal + Reset */}
          <div className="md:col-span-2 flex items-center justify-end gap-2">
            <Button
              variant="default"
              size="sm"
              onClick={handleOpenNewModal}
              className="h-9 text-xs font-bold gap-1.5 shadow-sm bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              <Plus size={14} />
              <span>New Challan</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleResetFilters}
              className="h-9 text-xs gap-1.5"
              title="Reset all filters"
            >
              <RotateCcw size={13} />
              <span>Reset</span>
            </Button>
          </div>
        </div>

        {/* Sub-Filter: By Specific Month */}
        {datePreset === 'month' && (
          <div className="mt-3.5 pt-3 border-t border-border flex flex-wrap items-center gap-3 bg-muted/40 p-3 rounded-lg animate-in fade-in">
            <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
              <Calendar size={13} className="text-primary" /> Select Period:
            </span>
            <div className="w-36">
              <Select
                id="filter-month"
                value={selectedMonth}
                onChange={(val) => setSelectedMonth(val)}
                options={MONTH_OPTIONS}
                className="text-xs h-9"
              />
            </div>
            <div className="w-28">
              <Select
                id="filter-year"
                value={selectedYear}
                onChange={(val) => setSelectedYear(val)}
                options={YEAR_OPTIONS}
                className="text-xs h-9"
              />
            </div>
            <div className="text-xs text-muted-foreground ml-auto">
              Selected range:{' '}
              <strong className="text-foreground font-mono">
                01/{String(selectedMonth).padStart(2, '0')}/{selectedYear} to{' '}
                {String(
                  new Date(
                    Number(selectedYear),
                    Number(selectedMonth),
                    0
                  ).getDate()
                ).padStart(2, '0')}
                /{String(selectedMonth).padStart(2, '0')}/{selectedYear}
              </strong>
            </div>
          </div>
        )}

        {/* Sub-Filter: Custom Date Range */}
        {datePreset === 'custom' && (
          <div className="mt-3.5 pt-3 border-t border-border flex flex-wrap items-center gap-4 bg-muted/40 p-3 rounded-lg animate-in fade-in">
            <div className="flex items-center gap-2">
              <Label htmlFor="filter-from-date" className="text-xs font-semibold">
                From:
              </Label>
              <Input
                id="filter-from-date"
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-40 text-xs h-9 bg-background"
              />
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="filter-to-date" className="text-xs font-semibold">
                To:
              </Label>
              <Input
                id="filter-to-date"
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-40 text-xs h-9 bg-background"
              />
            </div>
          </div>
        )}
      </Card>

      {/* ========================================================= */}
      {/* MAIN DATA TABLE WITH PAGINATION & STICKY COLUMNS          */}
      {/* ========================================================= */}
      <Card className="shadow-xs border border-border overflow-hidden">
        <DataTable
          columns={tableColumns}
          data={filteredChallans}
          rowKey={(c) => c.id || c.serialNo}
          pagination={true}
          defaultPageSize={25}
          pageSizeOptions={[10, 25, 50, 100, 'all']}
          emptyMessage="No delivery challans match your criteria."
        />
      </Card>

      {/* ========================================================= */}
      {/* IN-PAGE DIALOG MODAL FOR NEW / EDIT CHALLAN               */}
      {/* ========================================================= */}
      <Dialog
        isOpen={formModalOpen}
        onClose={() => {
          setFormModalOpen(false);
          setEditingChallanItem(null);
        }}
        title={editingChallanItem ? `Edit Challan #${editingChallanItem.serialNo}` : 'New Delivery Challan / Gate Pass'}
        description={
          editingChallanItem
            ? 'Update challan information. Table will refresh automatically upon save.'
            : 'Fill details below to generate delivery challan slip. Updates in real-time.'
        }
        maxWidth="max-w-4xl"
        contentClassName="p-0 overflow-y-auto"
      >
        <NewChallanForm
          initialChallan={editingChallanItem}
          customers={customers}
          challans={challans}
          settings={settings}
          onSave={handleModalSave}
          onCancelEdit={() => {
            setFormModalOpen(false);
            setEditingChallanItem(null);
          }}
          isModal={true}
        />
      </Dialog>
    </div>
  );
}
