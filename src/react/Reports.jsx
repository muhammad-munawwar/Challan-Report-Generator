import React, { useState, useMemo } from 'react';
import {
  FileText,
  Printer,
  RotateCcw,
  Package,
  Coins,
  Users
} from 'lucide-react';
import { Button } from './ui/Button';
import { Select } from './ui/Select';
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
      if (selectedCustomer && c.customer !== selectedCustomer) return false;
      if (processFilter && c.processType !== processFilter) return false;
      if (!isDateInRange(c.date)) return false;
      return true;
    });
  }, [challans, selectedCustomer, processFilter, datePreset, fromDate, toDate]);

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

  // If user clicked the single Print button, render the dedicated A4 print preview page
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
    <div className="space-y-4">
      {/* Stat Summary Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-info">
            <h4>Total Delivery Slips</h4>
            <div className="stat-number">{formatNumber(filteredChallans.length)}</div>
          </div>
          <div className="stat-icon blue"><FileText size={20} /></div>
        </div>
        <div className="stat-card">
          <div className="stat-info">
            <h4>Total Quantity Delivered</h4>
            <div className="stat-number">{formatNumber(totalQty)}</div>
          </div>
          <div className="stat-icon green"><Package size={20} /></div>
        </div>
        <div className="stat-card">
          <div className="stat-info">
            <h4>Total Amount (Rs.)</h4>
            <div className="stat-number">Rs. {formatNumber(totalAmount)}</div>
          </div>
          <div className="stat-icon orange"><Coins size={20} /></div>
        </div>
        <div className="stat-card">
          <div className="stat-info">
            <h4>Active Parties</h4>
            <div className="stat-number">{activePartiesCount}</div>
          </div>
          <div className="stat-icon purple"><Users size={20} /></div>
        </div>
      </div>

      {/* Filter Control Box */}
      <div className="card-ui">
        <div className="card-header-ui">
          <span className="card-title-ui">
            Filter Reports & Statements
          </span>
          <div style={{ display: 'flex', gap: '8px' }}>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                onSelectCustomer('');
                setDatePreset('all');
                setFromDate('');
                setToDate('');
                setProcessFilter('');
              }}
            >
              <RotateCcw size={13} />
              <span>Clear</span>
            </Button>
            {/* Single Print Button as requested: directs to exact preview page */}
            <Button
              variant="default"
              size="sm"
              onClick={handleOpenPreview}
              disabled={filteredChallans.length === 0}
            >
              <Printer size={14} />
              <span>Print</span>
            </Button>
          </div>
        </div>

        <div className="card-content-ui">
          <div className="form-grid">
            <div className="form-group col-span-2">
              <label className="label-ui" htmlFor="report-customer-select">
                Filter by Customer / Party
              </label>
              <Select
                id="report-customer-select"
                options={customerSelectOptions}
                value={selectedCustomer}
                onChange={(val) => onSelectCustomer(val)}
                placeholder="-- All Customers (Consolidated Statement) --"
              />
            </div>

            <div className="form-group">
              <label className="label-ui" htmlFor="report-date-preset">
                Date Range Preset
              </label>
              <Select
                id="report-date-preset"
                options={datePresetOptions}
                value={datePreset}
                onChange={(val) => setDatePreset(val)}
                placeholder="Select date range..."
              />
            </div>

            {datePreset === 'custom' && (
              <>
                <div className="form-group">
                  <label className="label-ui" htmlFor="report-from-date">
                    From Date
                  </label>
                  <input
                    type="date"
                    id="report-from-date"
                    className="input-ui"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="label-ui" htmlFor="report-to-date">
                    To Date
                  </label>
                  <input
                    type="date"
                    id="report-to-date"
                    className="input-ui"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                  />
                </div>
              </>
            )}

            <div className="form-group">
              <label className="label-ui" htmlFor="report-process-select">
                Printing Type
              </label>
              <Select
                id="report-process-select"
                options={processOptions}
                value={processFilter}
                onChange={(val) => setProcessFilter(val)}
                placeholder="All Printing Types"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Customer Header Banner Display */}
      <div
        id="report-header-banner"
        style={{
          background: '#ffffff',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-md)',
          padding: '14px 18px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}
      >
        <div>
          <div style={{ fontSize: '11px', textTransform: 'uppercase', fontWeight: 700, color: 'var(--text-muted)' }}>
            Customer Statement
          </div>
          <div style={{ fontSize: '17px', fontWeight: 800, color: '#0f172a' }}>
            {selectedCustomer ? selectedCustomer : 'All Customers (Consolidated Statement)'}
          </div>
        </div>
        <div style={{ textAlign: 'right', fontSize: '12px', color: 'var(--text-muted)' }}>
          <div>
            Period: <strong style={{ color: 'var(--text-main)' }}>
              {datePreset === 'all' ? 'All Recorded Dates' : datePreset}
            </strong>
          </div>
          <div style={{ marginTop: '2px' }}>Print Layout: <span className="badge-tag">Landscape A4</span></div>
        </div>
      </div>

      {/* Filtered Report Table (Landscape Scrollable) */}
      <div className="data-table-container">
        <table className="data-table" id="report-table">
          <thead>
            <tr>
              <th style={{ width: '35px' }}>#</th>
              <th style={{ width: '85px' }}>Date</th>
              <th style={{ width: '75px' }}>Serial #</th>
              <th style={{ width: '75px' }}>Challan #</th>
              <th style={{ width: '130px' }}>Customer</th>
              <th style={{ width: '100px' }}>Item</th>
              <th style={{ width: '80px' }}>Style #</th>
              <th style={{ width: '110px' }}>Design</th>
              <th style={{ width: '120px' }}>Printing Type</th>
              <th className="col-qty-wide">Quantity & Breakdown</th>
              <th style={{ width: '95px', textAlign: 'right' }}>Amount (Rs.)</th>
              <th style={{ width: '110px' }}>Remarks</th>
              <th style={{ width: '60px', textAlign: 'center' }}>Slip</th>
            </tr>
          </thead>
          <tbody>
            {filteredChallans.length === 0 ? (
              <tr>
                <td colSpan={13} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                  No delivery records match the selected filters.
                </td>
              </tr>
            ) : (
              filteredChallans.map((c, idx) => (
                <tr key={c.id}>
                  <td style={{ textAlign: 'center', color: '#64748b' }}>{idx + 1}</td>
                  <td className="font-medium text-slate-700">{formatDateDisplay(c.date)}</td>
                  <td><span className="badge-serial">{c.serialNo || '-'}</span></td>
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
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onViewSlip(c)}
                      title="Print Slip"
                    >
                      <Printer size={13} />
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
          <tfoot>
            <tr style={{ background: '#f8fafc', fontWeight: '700', borderTop: '2px solid #cbd5e1' }}>
              <td colSpan={9} style={{ textAlign: 'right', padding: '12px 14px', fontSize: '13px', color: '#1e293b' }}>
                GRAND TOTAL:
              </td>
              <td style={{ color: '#1e293b', fontSize: '13px', padding: '12px 14px' }}>
                Total Qty: {formatNumber(totalQty)}
              </td>
              <td style={{ textAlign: 'right', color: '#1e293b', fontSize: '13px', padding: '12px 14px' }} className="font-mono">
                Rs. {formatNumber(totalAmount)}
              </td>
              <td colSpan={2}></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
