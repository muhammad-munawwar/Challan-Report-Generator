import React, { useState, useMemo } from 'react';
import {
  FileText,
  Printer,
  RotateCcw,
  Package,
  Coins,
  Users,
  Search
} from 'lucide-react';
import { Button } from './ui/Button';
import { Select } from './ui/Select';
import { Card, CardHeader, CardTitle, CardContent } from './ui/Card';
import { Badge } from './ui/Badge';
import { Label } from './ui/Label';
import ReportPrintPreview from './ReportPrintPreview';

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

  const handleOpenPreview = () => {
    setIsPreviewOpen(true);
    if (onPreviewToggle) onPreviewToggle(true);
  };

  const handleClosePreview = () => {
    setIsPreviewOpen(false);
    if (onPreviewToggle) onPreviewToggle(false);
  };

  const [datePreset, setDatePreset] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [processFilter, setProcessFilter] = useState('');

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

    const targetDate = new Date(dateStr + 'T00:00:00');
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

  const filteredChallans = useMemo(() => {
    return challans.filter(c => {
      if (search.trim()) {
        const q = search.toLowerCase();
        const match =
          (c.serialNo || '').toLowerCase().includes(q) ||
          (c.challanNo || '').toLowerCase().includes(q) ||
          (c.customer || '').toLowerCase().includes(q) ||
          (c.item || '').toLowerCase().includes(q) ||
          (c.styleNo || '').toLowerCase().includes(q) ||
          (c.design || '').toLowerCase().includes(q) ||
          (c.quantityDetails || '').toLowerCase().includes(q) ||
          (c.remarks || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      if (selectedCustomer && c.customer !== selectedCustomer) return false;
      if (processFilter && c.processType !== processFilter) return false;
      if (!isDateInRange(c.date)) return false;
      return true;
    });
  }, [challans, search, selectedCustomer, processFilter, datePreset, fromDate, toDate]);

  const { totalQty, totalAmount, activePartiesCount } = useMemo(() => {
    let q = 0;
    let a = 0;
    const parties = new Set();
    filteredChallans.forEach(c => {
      q += (parseInt(c.totalQuantity, 10) || 0);
      a += (parseFloat(c.amount) || 0);
      if (c.customer) parties.add(c.customer);
    });
    return { totalQty: q, totalAmount: a, activePartiesCount: parties.size };
  }, [filteredChallans]);

  const customerSelectOptions = [
    { value: '', label: '-- All Customers (Consolidated Statement) --' },
    ...customers.map(c => ({ value: c, label: c }))
  ];

  const datePresetOptions = [
    { value: 'all', label: 'All Dates' },
    { value: 'today', label: 'Today' },
    { value: 'yesterday', label: 'Yesterday' },
    { value: 'this-week', label: 'This Week' },
    { value: 'this-month', label: 'This Month' },
    { value: 'custom', label: 'Custom Date Range' }
  ];

  const processOptions = [
    { value: '', label: 'All Printing Types' },
    { value: 'Printing Heat Transfer', label: 'Heat Transfer' },
    { value: 'Direct Print', label: 'Direct Print' },
    { value: 'Other / Sticker / Return', label: 'Other / Sticker' }
  ];

  // If user clicked Print, render dedicated A4 landscape print preview
  if (isPreviewOpen) {
    return (
      <ReportPrintPreview
        filteredChallans={filteredChallans}
        selectedCustomer={selectedCustomer}
        datePreset={datePreset}
        fromDate={fromDate}
        toDate={toDate}
        processFilter={processFilter}
        settings={settings}
        onBack={handleClosePreview}
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Stat Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border border-border p-4 flex items-center justify-between shadow-xs">
          <div>
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Total Slips</p>
            <p className="text-2xl font-bold text-foreground mt-1">{formatNumber(filteredChallans.length)}</p>
          </div>
          <div className="h-10 w-10 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-primary flex items-center justify-center">
            <FileText size={20} />
          </div>
        </Card>

        <Card className="border border-border p-4 flex items-center justify-between shadow-xs">
          <div>
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Total Quantity</p>
            <p className="text-2xl font-bold text-foreground mt-1">{formatNumber(totalQty)}</p>
          </div>
          <div className="h-10 w-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center">
            <Package size={20} />
          </div>
        </Card>

        <Card className="border border-border p-4 flex items-center justify-between shadow-xs">
          <div>
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Total Amount</p>
            <p className="text-2xl font-bold font-mono text-emerald-600 mt-1">Rs. {formatNumber(totalAmount)}</p>
          </div>
          <div className="h-10 w-10 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600 flex items-center justify-center">
            <Coins size={20} />
          </div>
        </Card>

        <Card className="border border-border p-4 flex items-center justify-between shadow-xs">
          <div>
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Active Parties</p>
            <p className="text-2xl font-bold text-foreground mt-1">{activePartiesCount}</p>
          </div>
          <div className="h-10 w-10 rounded-lg bg-purple-50 dark:bg-purple-950/40 text-purple-600 flex items-center justify-center">
            <Users size={20} />
          </div>
        </Card>
      </div>

      {/* Filter Controls Card */}
      <Card className="border border-border shadow-xs">
        <CardHeader className="pb-3 border-b border-border flex flex-row items-center justify-between">
          <CardTitle className="text-base font-bold text-foreground">Filter Reports & Statements</CardTitle>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearch('');
                onSelectCustomer('');
                setDatePreset('all');
                setFromDate('');
                setToDate('');
                setProcessFilter('');
              }}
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
              <span>Print Preview</span>
            </Button>
          </div>
        </CardHeader>

        <CardContent className="pt-4 space-y-3.5">
          {/* Keyword Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={15} />
            <input
              type="text"
              placeholder="Search reports by Challan #, Serial #, Customer, Style, Design, Item, Remarks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-md border border-input bg-background placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <Label htmlFor="report-customer-select">Filter by Customer / Party</Label>
              <Select
                id="report-customer-select"
                options={customerSelectOptions}
                value={selectedCustomer}
                onChange={(val) => onSelectCustomer(val)}
                placeholder="-- All Customers (Consolidated Statement) --"
              />
            </div>

            <div>
              <Label htmlFor="report-date-preset">Date Range Preset</Label>
              <Select
                id="report-date-preset"
                options={datePresetOptions}
                value={datePreset}
                onChange={(val) => setDatePreset(val)}
                placeholder="Select date range..."
              />
            </div>

            <div>
              <Label htmlFor="report-process-select">Printing Type</Label>
              <Select
                id="report-process-select"
                options={processOptions}
                value={processFilter}
                onChange={(val) => setProcessFilter(val)}
                placeholder="All Printing Types"
              />
            </div>

            {datePreset === 'custom' && (
              <>
                <div>
                  <Label htmlFor="report-from-date">From Date</Label>
                  <input
                    type="date"
                    id="report-from-date"
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="report-to-date">To Date</Label>
                  <input
                    type="date"
                    id="report-to-date"
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                  />
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Report Data Table Card */}
      <Card className="shadow-xs border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-muted-foreground font-semibold">
                <th className="py-2.5 px-3 w-10 text-center">#</th>
                <th className="py-2.5 px-3 w-20">Date</th>
                <th className="py-2.5 px-3 w-20">Serial #</th>
                <th className="py-2.5 px-3 w-20">Challan #</th>
                <th className="py-2.5 px-3 min-w-[130px]">Customer</th>
                <th className="py-2.5 px-3 w-24">Item</th>
                <th className="py-2.5 px-3 w-20 font-mono">Style #</th>
                <th className="py-2.5 px-3 min-w-[110px]">Design</th>
                <th className="py-2.5 px-3 min-w-[120px]">Printing Type</th>
                <th className="py-2.5 px-3 min-w-[220px]">Quantity & Breakdown</th>
                <th className="py-2.5 px-3 w-24 text-right">Amount</th>
                <th className="py-2.5 px-3 min-w-[120px]">Remarks</th>
                <th className="py-2.5 px-3 w-16 text-center">Slip</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredChallans.length === 0 ? (
                <tr>
                  <td colSpan={13} className="py-12 text-center text-muted-foreground">
                    <FileText className="mx-auto h-8 w-8 text-muted-foreground/40 mb-2" />
                    No delivery records match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredChallans.map((c, idx) => (
                  <tr key={c.id} className="hover:bg-muted/30 transition-colors">
                    <td className="py-2.5 px-3 text-center text-muted-foreground font-mono">{idx + 1}</td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-muted-foreground font-medium">
                      {formatDateDisplay(c.date)}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className="font-mono font-bold text-xs bg-muted px-2 py-0.5 rounded border border-border text-foreground">
                        {c.serialNo || '-'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-foreground font-medium">
                      {c.challanNo || '-'}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-foreground">
                      {c.customer || '-'}
                    </td>
                    <td className="py-2.5 px-3 text-muted-foreground">
                      {c.item || '-'}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-muted-foreground">
                      {c.styleNo || '-'}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-foreground">
                      {c.design || '-'}
                    </td>
                    <td className="py-2.5 px-3">
                      <Badge variant="secondary" className="font-normal text-[11px]">
                        {c.processType === 'Other / Sticker / Return' && c.otherProcess
                          ? `Other (${c.otherProcess})`
                          : (c.processType || '-')}
                      </Badge>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="text-foreground leading-snug">{c.quantityDetails || ''}</div>
                      <div className="text-[11px] font-bold text-primary mt-0.5">
                        Total: {formatNumber(c.totalQuantity)} {c.quantityUnit || 'Pcs'}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold whitespace-nowrap text-emerald-600">
                      {c.amount ? `Rs. ${formatNumber(c.amount)}` : '-'}
                    </td>
                    <td className="py-2.5 px-3 text-muted-foreground text-[11px]" title={c.remarks || ''}>
                      {c.remarks || '-'}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-foreground"
                        onClick={() => onViewSlip(c)}
                        title="Print / View Slip"
                      >
                        <Printer size={13} />
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {filteredChallans.length > 0 && (
              <tfoot>
                <tr className="border-t-2 border-border bg-muted/60 font-bold">
                  <td colSpan={9} className="py-3 px-3 text-right text-xs uppercase tracking-wider text-foreground">
                    Grand Totals:
                  </td>
                  <td className="py-3 px-3 text-xs text-primary font-bold">
                    Total Qty: {formatNumber(totalQty)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-xs text-emerald-600 font-bold whitespace-nowrap">
                    Rs. {formatNumber(totalAmount)}
                  </td>
                  <td colSpan={2}></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </Card>
    </div>
  );
}
