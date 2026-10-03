import React, { useState } from 'react';
import { Search, Printer, Pencil, Trash2, RotateCcw } from 'lucide-react';
import { Button } from './ui/Button';

import { Select } from './ui/Select';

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
      {/* Filter and Search Bar */}
      <div className="filter-bar">
        <div className="search-input-box">
          <Search className="search-icon" size={16} />
          <input
            type="text"
            placeholder="Search Serial #, Challan #, Customer, Item, Design, Style..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex gap-2 items-center">
          <div style={{ width: '180px' }}>
            <Select
              options={customerOptions}
              value={filterCustomer}
              onChange={(val) => setFilterCustomer(val)}
              placeholder="All Customers"
            />
          </div>

          <div style={{ width: '180px' }}>
            <Select
              options={processOptions}
              value={filterProcess}
              onChange={(val) => setFilterProcess(val)}
              placeholder="All Printing Types"
            />
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setSearch('');
              setFilterCustomer('');
              setFilterProcess('');
            }}
          >
            <RotateCcw size={14} />
            <span>Reset</span>
          </Button>
        </div>
      </div>

      {/* Main Table */}
      <div className="data-table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: '85px' }}>Date</th>
              <th style={{ width: '75px' }}>Serial #</th>
              <th style={{ width: '75px' }}>Challan #</th>
              <th style={{ width: '140px' }}>Customer / To</th>
              <th style={{ width: '110px' }}>Item</th>
              <th style={{ width: '85px' }}>Style #</th>
              <th style={{ width: '120px' }}>Design</th>
              <th style={{ width: '130px' }}>Printing Type</th>
              <th className="col-qty-wide">Quantity & Breakdown</th>
              <th style={{ width: '95px', textAlign: 'right' }}>Amount (Rs.)</th>
              <th style={{ width: '120px' }}>Remarks</th>
              <th style={{ width: '100px', textAlign: 'center' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredChallans.length === 0 ? (
              <tr>
                <td colSpan={12} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                  No delivery challans found.
                </td>
              </tr>
            ) : (
              filteredChallans.map((c) => (
                <tr key={c.id}>
                  <td className="font-medium text-slate-700">{formatDateDisplay(c.date)}</td>
                  <td><span className="badge-serial">{c.serialNo || '---'}</span></td>
                  <td className="font-medium text-slate-700">{c.challanNo || '-'}</td>
                  <td><strong className="font-semibold text-slate-800">{c.customer || '-'}</strong></td>
                  <td className="text-slate-700">{c.item || '-'}</td>
                  <td className="font-mono text-xs text-slate-700">{c.styleNo || '-'}</td>
                  <td className="font-medium text-slate-800">{c.design || '-'}</td>
                  <td>
                    <span className="badge-tag">
                      {c.processType === 'Other / Sticker / Return' && c.otherProcess
                        ? `Other (${c.otherProcess})`
                        : (c.processType || '-')}
                    </span>
                  </td>
                  <td className="col-qty-wide">
                    <div className="text-slate-800">{c.quantityDetails || ''}</div>
                    <div className="text-xs font-semibold text-slate-700 mt-1">
                      Total: {formatNumber(c.totalQuantity)} {c.quantityUnit || 'Pcs'}
                    </div>
                  </td>
                  <td style={{ textAlign: 'right' }} className="font-semibold text-slate-800 font-mono">
                    {c.amount ? `Rs. ${formatNumber(c.amount)}` : '-'}
                  </td>
                  <td style={{ fontSize: '12px' }} className="text-slate-500" title={c.remarks || ''}>
                    {c.remarks || '-'}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <div style={{ display: 'inline-flex', gap: '4px' }}>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => onViewSlip(c)}
                        title="Print / View Slip"
                      >
                        <Printer size={13} />
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => onEdit(c)}
                        title="Edit Challan"
                      >
                        <Pencil size={13} />
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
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
    </div>
  );
}
