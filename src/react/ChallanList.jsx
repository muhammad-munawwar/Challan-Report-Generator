import React, { useState } from 'react';
import { Search, Printer, Pencil, Trash2, RotateCcw, Filter, FileText } from 'lucide-react';
import { Button } from './ui/Button';
import { Select } from './ui/Select';
import { Badge } from './ui/Badge';
import { Card, CardContent } from './ui/Card';

export default function ChallanList({
  challans,
  customers,
  onEdit,
  onDelete,
  onViewSlip
}) {
  const [search, setSearch] = useState('');
  const [filterCustomer, setFilterCustomer] = useState('');
  const [filterProcess, setFilterProcess] = useState('');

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

  const filteredChallans = challans.filter(c => {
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

    if (filterCustomer && c.customer !== filterCustomer) return false;
    if (filterProcess && c.processType !== filterProcess) return false;

    return true;
  });

  const customerOptions = [
    { value: '', label: 'All Customers' },
    ...customers.map(c => ({ value: c, label: c }))
  ];

  const processOptions = [
    { value: '', label: 'All Printing Types' },
    { value: 'Printing Heat Transfer', label: 'Heat Transfer' },
    { value: 'Direct Print', label: 'Direct Print' },
    { value: 'Other / Sticker / Return', label: 'Other / Sticker' }
  ];

  return (
    <div className="space-y-4">
      {/* Filter and Search Bar Card */}
      <Card className="shadow-xs border border-border">
        <CardContent className="p-3.5 flex flex-wrap gap-3 items-center justify-between">
          <div className="relative flex-1 min-w-[280px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={15} />
            <input
              type="text"
              placeholder="Search Serial #, Customer, Design, Style, Item..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-md border border-input bg-background placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>

          <div className="flex flex-wrap gap-2.5 items-center">
            <div className="w-44">
              <Select
                options={customerOptions}
                value={filterCustomer}
                onChange={(val) => setFilterCustomer(val)}
                placeholder="All Customers"
              />
            </div>

            <div className="w-44">
              <Select
                options={processOptions}
                value={filterProcess}
                onChange={(val) => setFilterProcess(val)}
                placeholder="All Printing Types"
              />
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearch('');
                setFilterCustomer('');
                setFilterProcess('');
              }}
              title="Reset Filters"
            >
              <RotateCcw size={13} />
              <span>Reset</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Main Table Card */}
      <Card className="shadow-xs border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-muted-foreground font-semibold">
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
                <th className="py-2.5 px-3 w-24 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredChallans.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-12 text-center text-muted-foreground">
                    <FileText className="mx-auto h-8 w-8 text-muted-foreground/40 mb-2" />
                    No delivery challans match your criteria.
                  </td>
                </tr>
              ) : (
                filteredChallans.map((c) => (
                  <tr key={c.id} className="hover:bg-muted/30 transition-colors">
                    <td className="py-2.5 px-3 whitespace-nowrap text-muted-foreground font-medium">
                      {formatDateDisplay(c.date)}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className="font-mono font-bold text-xs bg-muted px-2 py-0.5 rounded border border-border text-foreground">
                        {c.serialNo || '---'}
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
                      <div className="inline-flex items-center gap-1">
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
                          className="h-7 w-7 text-muted-foreground hover:text-destructive"
                          onClick={() => onDelete(c)}
                          title="Delete Challan"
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
  );
}
