import React, { useState, useMemo } from 'react';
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
  Calendar
} from 'lucide-react';
import { Button } from './ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from './ui/Card';
import { Badge } from './ui/Badge';
import { Label } from './ui/Label';
import { Input } from './ui/Input';
import ReportPrintPreview from './ReportPrintPreview';
import { formatCustomerWithUnit } from './lib/utils';

export default function Reports({
  challans,
  customers,
  settings,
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
          (c.quantityDetails || '').toLowerCase().includes(q);
        if (!match) return false;
      }

      if (selectedCustomer && c.customer !== selectedCustomer) return false;
      if (departmentFilter !== 'all' && (c.department || 'TR') !== departmentFilter) return false;
      if (billTypeFilter !== 'all') {
        const bType = c.billType || 'Bill Pending';
        if (bType !== billTypeFilter) return false;
      }
      if (processFilter && c.processType !== processFilter) return false;
      if (!isDateInRange(c.date)) return false;

      return true;
    });
  }, [
    challans,
    search,
    selectedCustomer,
    departmentFilter,
    billTypeFilter,
    processFilter,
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
      totalSlips: filteredChallans.length,
      totalAmount,
      trCount,
      tbCount,
      billDoneCount,
      billPendingCount
    };
  }, [filteredChallans]);

  const handleResetFilters = () => {
    setSearch('');
    onSelectCustomer('');
    setDepartmentFilter('all');
    setBillTypeFilter('all');
    setProcessFilter('');
    setDatePreset('all');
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
        selectedCustomer={selectedCustomer}
        departmentFilter={departmentFilter}
        billTypeFilter={billTypeFilter}
        datePreset={datePreset}
        fromDate={fromDate}
        toDate={toDate}
        selectedYear={selectedYear}
        selectedMonth={selectedMonth}
        processFilter={processFilter}
        settings={settings}
        onBack={handleClosePreview}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* ========================================================= */}
      {/* SUMMARY STATS TILES                                       */}
      {/* ========================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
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
            {/* Customer Filter */}
            <div className="lg:col-span-4">
              <Label className="text-xs font-semibold">Customer / Party</Label>
              <select
                value={selectedCustomer}
                onChange={(e) => onSelectCustomer(e.target.value)}
                className="w-full mt-1 text-xs border border-input rounded-md h-9 px-2.5 bg-background text-foreground"
              >
                <option value="">-- All Customers (Consolidated Statement) --</option>
                {customers.map((c, i) => (
                  <option key={i} value={c}>{c}</option>
                ))}
              </select>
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
          </div>
        </CardContent>
      </Card>

      {/* ========================================================= */}
      {/* PREVIEW SUMMARY TABLE                                     */}
      {/* ========================================================= */}
      <Card className="border border-border shadow-xs overflow-hidden">
        <div className="p-3 bg-muted/30 border-b border-border flex items-center justify-between text-xs font-semibold">
          <span className="text-foreground">
            Statement Records ({filteredChallans.length} {filteredChallans.length === 1 ? 'Challan' : 'Challans'})
          </span>
          <span className="text-emerald-700 font-mono font-bold">
            Total Value: Rs. {formatNumber(metrics.totalAmount)}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-muted-foreground font-semibold text-[11px]">
                <th className="py-2.5 px-3 w-10 text-center">#</th>
                <th className="py-2.5 px-3 w-20">Date</th>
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
                    No delivery challans match the selected report filter.
                  </td>
                </tr>
              ) : (
                filteredChallans.map((c, idx) => {
                  const dept = c.department || 'TR';
                  const isDone = (c.billType || 'Bill Pending') === 'Bill Done';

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
                        {isDone ? (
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
