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
  Banknote
} from 'lucide-react';
import { Card } from './ui/Card';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Select } from './ui/Select';
import { Label } from './ui/Label';
import { Badge } from './ui/Badge';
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
  challans,
  customers,
  onEdit,
  onDelete,
  onViewSlip
}) {
  const [search, setSearch] = useState('');
  const [filterCustomer, setFilterCustomer] = useState('');
  const [filterDepartment, setFilterDepartment] = useState('all'); // 'all', 'TR', 'TB'
  const [filterBillType, setFilterBillType] = useState('all'); // 'all', 'Bill Done', 'Bill Pending'
  const [filterProcess, setFilterProcess] = useState('');

  // Date Range Filters (Exact identical state to SupplierModule)
  const [datePreset, setDatePreset] = useState('all'); // 'all', 'this-month', 'month', 'today', 'yesterday', 'this-week', 'custom'
  const [selectedYear, setSelectedYear] = useState(String(new Date().getFullYear()));
  const [selectedMonth, setSelectedMonth] = useState(String(new Date().getMonth() + 1));
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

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

  const filteredChallans = useMemo(() => {
    return challans.filter(c => {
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
          (c.yourChallanNo || '').toLowerCase().includes(q) ||
          (c.quantityDetails || '').toLowerCase().includes(q);
        if (!match) return false;
      }

      if (filterCustomer && c.customer !== filterCustomer) return false;
      if (filterDepartment !== 'all' && (c.department || 'TR') !== filterDepartment) return false;
      if (filterBillType !== 'all') {
        const bType = c.billType || 'Bill Pending';
        if (bType !== filterBillType) return false;
      }
      if (filterProcess && c.processType !== filterProcess) return false;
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

  // Summary Metrics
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
      {/* FILTERS BAR (Using UI components from SupplierModule)      */}
      {/* ========================================================= */}
      <Card className="p-4 bg-card shadow-xs border-border">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
          {/* Search Box */}
          <div className="md:col-span-3">
            <Label htmlFor="search-challans" className="text-xs font-semibold mb-1 block">
              Search Entries
            </Label>
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-2.5 text-muted-foreground pointer-events-none" />
              <Input
                id="search-challans"
                placeholder="Search serial, party, style, bill #..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 text-xs h-9 bg-background"
              />
            </div>
          </div>

          {/* Customer / Party */}
          <div className="md:col-span-3">
            <Label htmlFor="filter-customer" className="text-xs font-semibold mb-1 block">
              Customer / Party
            </Label>
            <Select
              id="filter-customer"
              value={filterCustomer}
              onChange={(val) => setFilterCustomer(val)}
              options={[
                { value: '', label: 'All Customers / Parties' },
                ...customers.map((c) => ({ value: c, label: c })),
              ]}
              placeholder="All Customers / Parties"
              searchable={true}
              className="text-xs"
            />
          </div>

          {/* Department (TR / TB) */}
          <div className="md:col-span-2">
            <Label htmlFor="filter-department" className="text-xs font-semibold mb-1 block">
              Department
            </Label>
            <Select
              id="filter-department"
              value={filterDepartment}
              onChange={(val) => setFilterDepartment(val)}
              options={[
                { value: 'all', label: 'All Departments' },
                { value: 'TR', label: 'TR Department' },
                { value: 'TB', label: 'TB Department' },
              ]}
              searchable={false}
              className="text-xs"
            />
          </div>

          {/* Bill Status */}
          <div className="md:col-span-2">
            <Label htmlFor="filter-bill-type" className="text-xs font-semibold mb-1 block">
              Bill Status
            </Label>
            <Select
              id="filter-bill-type"
              value={filterBillType}
              onChange={(val) => setFilterBillType(val)}
              options={[
                { value: 'all', label: 'All Bill Statuses' },
                { value: 'Bill Done', label: 'Bill Done' },
                { value: 'Bill Pending', label: 'Bill Pending' },
                { value: 'Cash Payment', label: 'Cash Payment (نقدی)' },
              ]}
              searchable={false}
              className="text-xs"
            />
          </div>

          {/* Date Range Preset */}
          <div className="md:col-span-2">
            <div className="flex items-center justify-between mb-1">
              <Label htmlFor="filter-date-preset" className="text-xs font-semibold block">
                Date Range
              </Label>
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-[11px] text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
                title="Reset Filters"
              >
                <RotateCcw size={10} />
                <span>Reset</span>
              </button>
            </div>
            <Select
              id="filter-date-preset"
              value={datePreset}
              onChange={(val) => setDatePreset(val)}
              options={[
                { value: 'all', label: 'All Recorded Dates' },
                { value: 'month', label: '📅 Specific Month (Year & Month)' },
                { value: 'this-month', label: 'This Month' },
                { value: 'this-week', label: 'This Week / Past 7 Days' },
                { value: 'today', label: 'Today' },
                { value: 'yesterday', label: 'Yesterday' },
                { value: 'custom', label: 'Custom Date Range' },
              ]}
              searchable={false}
              className="text-xs"
            />
          </div>
        </div>

        {/* Sub-Filter: Specific Month Selection (Identical to SupplierModule) */}
        {datePreset === 'month' && (
          <div className="mt-3.5 pt-3 border-t border-border flex flex-wrap items-center gap-4 bg-primary/5 p-3 rounded-lg border border-primary/20 animate-in fade-in">
            <div className="flex items-center gap-2">
              <Label htmlFor="filter-year" className="text-xs font-bold text-slate-800">
                Year:
              </Label>
              <div className="w-32">
                <Select
                  id="filter-year"
                  value={String(selectedYear)}
                  onChange={(val) => setSelectedYear(val)}
                  options={YEAR_OPTIONS}
                  searchable={false}
                  className="text-xs"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Label htmlFor="filter-month" className="text-xs font-bold text-slate-800">
                Month:
              </Label>
              <div className="w-48">
                <Select
                  id="filter-month"
                  value={String(selectedMonth)}
                  onChange={(val) => setSelectedMonth(val)}
                  options={MONTH_OPTIONS}
                  searchable={true}
                  className="text-xs"
                />
              </div>
            </div>

            <div className="text-xs text-slate-700 font-semibold flex items-center gap-1.5 ml-auto bg-white px-3 py-1.5 rounded-md border border-slate-200 shadow-2xs">
              <Calendar size={14} className="text-primary" />
              <span>
                Period Range:{' '}
                <strong>
                  01/{String(selectedMonth).padStart(2, '0')}/{selectedYear}
                </strong>{' '}
                to{' '}
                <strong>
                  {String(
                    new Date(
                      Number(selectedYear),
                      Number(selectedMonth),
                      0
                    ).getDate()
                  ).padStart(2, '0')}
                  /{String(selectedMonth).padStart(2, '0')}/{selectedYear}
                </strong>
              </span>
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
      {/* MAIN DATA TABLE                                           */}
      {/* ========================================================= */}
      <Card className="shadow-xs border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-muted-foreground font-semibold text-[11px]">
                <th className="py-2.5 px-3 w-10 text-center">#</th>
                <th className="py-2.5 px-3 w-20">Date</th>
                <th className="py-2.5 px-3 w-16">Serial #</th>
                <th className="py-2.5 px-2.5 w-14 text-center">Dept</th>
                <th className="py-2.5 px-3 w-20">Challan #</th>
                <th className="py-2.5 px-3 min-w-[130px]">Customer / Party</th>
                <th className="py-2.5 px-3 min-w-[120px]">Style & Design</th>
                <th className="py-2.5 px-3 min-w-[100px]">Item</th>
                <th className="py-2.5 px-3 min-w-[110px]">Printing Type</th>
                <th className="py-2.5 px-3 min-w-[110px] text-center">Bill Status</th>
                <th className="py-2.5 px-3 min-w-[200px]">Breakdown / Details</th>
                <th className="py-2.5 px-3 w-24 text-right">Amount (Rs.)</th>
                <th className="py-2.5 px-3 w-24 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredChallans.length === 0 ? (
                <tr>
                  <td colSpan={13} className="py-12 text-center text-muted-foreground">
                    <FileText className="mx-auto h-8 w-8 text-muted-foreground/40 mb-2" />
                    No delivery challans match your criteria.
                  </td>
                </tr>
              ) : (
                filteredChallans.map((c, idx) => {
                  const dept = c.department || 'TR';
                  const billType = c.billType || 'Bill Pending';
                  const isBilled = billType === 'Bill Done';
                  const isCash = billType === 'Cash Payment';

                  return (
                    <tr key={c.id || idx} className="hover:bg-muted/30 transition-colors">
                      <td className="py-2.5 px-3 text-center text-muted-foreground font-mono text-[11px]">
                        {idx + 1}
                      </td>

                      <td className="py-2.5 px-3 whitespace-nowrap text-muted-foreground font-medium">
                        <div>{formatDateDisplay(c.date)}</div>
                        {c.time && (
                          <div className="text-[10px] text-muted-foreground/75 font-mono">
                            {c.time}
                          </div>
                        )}
                      </td>

                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span className="font-mono font-bold text-xs bg-muted px-2 py-0.5 rounded border border-border text-foreground">
                          {c.serialNo || '---'}
                        </span>
                      </td>

                      <td className="py-2.5 px-2.5 text-center">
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
                      </td>

                      <td className="py-2.5 px-3 whitespace-nowrap text-foreground font-medium font-mono">
                        {c.challanNo || '-'}
                      </td>

                      <td className="py-2.5 px-3 font-semibold text-foreground">
                        {formatCustomerWithUnit(c.customer, c.unit) || '-'}
                      </td>

                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-foreground">{c.design || '-'}</div>
                        {c.styleNo && (
                          <div className="text-[10px] font-mono text-muted-foreground">
                            Style: {c.styleNo}
                          </div>
                        )}
                      </td>

                      <td className="py-2.5 px-3 text-muted-foreground">
                        <div>{c.item || '-'}</div>
                        {c.bodyColour && (
                          <div className="text-[10px] text-muted-foreground">
                            Color: {c.bodyColour}
                          </div>
                        )}
                      </td>

                      <td className="py-2.5 px-3">
                        <Badge variant="secondary" className="font-normal text-[10px]">
                          {c.processType === 'Other / Sticker / Return' && c.otherProcess
                            ? `Other (${c.otherProcess})`
                            : (c.processType || '-')}
                        </Badge>
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        {isCash ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-100 border border-emerald-400 px-2 py-0.5 rounded">
                            <Banknote size={11} />
                            <span>Cash{c.amount ? ` Rs.${c.amount}` : ''}{c.billNo ? ` (${c.billNo})` : ''}</span>
                          </span>
                        ) : isBilled ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                            <CheckCircle2 size={11} />
                            <span>Done {c.billNo ? `(#${c.billNo})` : ''}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                            <Clock size={11} />
                            <span>Pending</span>
                          </span>
                        )}
                      </td>

                      <td className="py-2.5 px-3">
                        <div className="text-foreground leading-snug line-clamp-2" title={c.quantityDetails}>
                          {c.quantityDetails || '-'}
                        </div>
                      </td>

                      <td className="py-2.5 px-3 text-right font-mono font-bold whitespace-nowrap text-emerald-700">
                        {c.amount ? `Rs. ${formatNumber(c.amount)}` : '-'}
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        <div className="inline-flex items-center justify-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-foreground"
                            onClick={() => onViewSlip(c)}
                            title="Print / View Slip"
                          >
                            <Printer size={13} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-foreground"
                            onClick={() => onEdit(c)}
                            title="Edit Challan"
                          >
                            <Pencil size={13} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            onClick={() => onDelete(c)}
                            title="Delete Challan"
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
      </Card>
    </div>
  );
}
