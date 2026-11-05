import React, { useEffect } from 'react';
import { Printer, X } from 'lucide-react';
import { Button } from './ui/Button';
import { formatCustomerWithUnit } from './lib/utils';

export default function SlipModal({ challan, settings, onClose, onPrint }) {
  if (!challan) return null;

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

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

  const isHeat = challan.processType === 'Printing Heat Transfer';
  const isDirect = challan.processType === 'Direct Print';
  const isOther = challan.processType === 'Other' || challan.processType === 'Other / Sticker / Return';

  return (
    <div className="modal-overlay active fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="modal-container relative w-full max-w-2xl overflow-hidden rounded-xl border border-border bg-card shadow-2xl flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-200">
        <div className="modal-header flex items-center justify-between border-b border-border px-5 py-3.5 bg-muted/30">
          <h3 className="text-sm font-bold text-foreground">Delivery Challan Slip Preview</h3>
          <button
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        <div className="modal-body overflow-y-auto p-4 bg-slate-100/70">
          <div className="slip-container" id="printable-slip">
            {/* Header */}
            <div className="slip-header">
              <div className="slip-logo-box">
                <div className="slip-emblem">MP</div>
                <div className="slip-company-text">
                  <h2>{settings?.companyName || 'M.P. TEXTILE INDUSTRY'}</h2>
                  <p>{settings?.subtitle || 'SERVING THE TEXTILE INDUSTRY SINCE 1945'}</p>
                </div>
              </div>
              <div className="slip-title-box">
                <h1>{settings?.documentTitle || 'DELIVERY CHALLAN / GATE PASS'}</h1>
              </div>
            </div>

            {/* Serial & Date Row */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', paddingBottom: '6px', borderBottom: '2px solid #000' }}>
              <div style={{ fontSize: '14px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span>Serial No.</span>
                <span style={{ border: '2px solid #dc2626', color: '#dc2626', padding: '2px 8px', borderRadius: '4px', fontSize: '17px', fontFamily: 'monospace' }}>
                  {challan.serialNo || '---'}
                </span>
                {challan.challanNo && (
                  <span style={{ fontSize: '12px', fontWeight: 'normal', marginLeft: '8px' }}>
                    (Challan M.S: <b>{challan.challanNo}</b>)
                  </span>
                )}
              </div>

              <div style={{ fontSize: '12.5px', textAlign: 'right' }}>
                <div><b>Date:</b> <span style={{ borderBottom: '1px dotted #000', padding: '0 6px', fontWeight: 'bold' }}>{formatDateDisplay(challan.date)}</span></div>
                {challan.time && (
                  <div style={{ fontSize: '11px', color: '#333', marginTop: '2px' }}>
                    <b>Time:</b> {challan.time}
                  </div>
                )}
              </div>
            </div>

            {/* Customer / To */}
            <div style={{ display: 'flex', alignItems: 'flex-end', marginBottom: '10px', fontSize: '14px', borderBottom: '1.5px dotted #000', paddingBottom: '3px' }}>
              <span style={{ fontWeight: '800', width: '45px' }}>To:</span>
              <span style={{ fontWeight: '800', color: '#000', fontSize: '15px', flex: 1 }}>{formatCustomerWithUnit(challan.customer, challan.unit) || ''}</span>
            </div>

            <div style={{ fontSize: '10.5px', marginBottom: '6px', fontStyle: 'italic', color: '#333' }}>
              Kindly Receive the following goods in good condition:
            </div>

            {/* Checkboxes Row */}
            <div className="slip-checkboxes">
              <div className="slip-checkbox-item">
                <span className="slip-box-check">{isHeat ? '✔' : ''}</span>
                <span>Printing Heat Transfer</span>
              </div>
              <div className="slip-checkbox-item">
                <span className="slip-box-check">{isDirect ? '✔' : ''}</span>
                <span>Direct Print</span>
              </div>
              <div className="slip-checkbox-item">
                <span className="slip-box-check">{isOther ? '✔' : ''}</span>
                <span>Other {challan.otherProcess ? `(${challan.otherProcess})` : ''}</span>
              </div>
            </div>

            {/* Meta Grid */}
            <div className="slip-meta-grid">
              <div className="slip-field">
                <span className="slip-field-label">Department:</span>
                <span className="slip-field-value"><b>{challan.department || 'TR'}</b></span>
              </div>
              <div className="slip-field">
                <span className="slip-field-label">Bill Status:</span>
                <span className="slip-field-value">
                  {challan.billType === 'Cash Payment' ? (
                    <b style={{ color: '#065f46' }}>
                      Cash Payment{challan.amount ? ` (Rs. ${challan.amount})` : ''}
                    </b>
                  ) : (
                    <b>{challan.billType || 'Bill Pending'}</b>
                  )}
                  {challan.billNo ? ` (Inv: ${challan.billNo})` : ''}
                </span>
              </div>
              <div className="slip-field">
                <span className="slip-field-label">Your Challan No.:</span>
                <span className="slip-field-value">{challan.yourChallanNo || '-'}</span>
              </div>
              <div className="slip-field">
                <span className="slip-field-label">Style #:</span>
                <span className="slip-field-value">{challan.styleNo || '-'}</span>
              </div>
              <div className="slip-field">
                <span className="slip-field-label">Design:</span>
                <span className="slip-field-value"><b>{challan.design || '-'}</b></span>
              </div>
              <div className="slip-field">
                <span className="slip-field-label">Item:</span>
                <span className="slip-field-value">{challan.item || '-'}</span>
              </div>
              <div className="slip-field" style={{ gridColumn: '1 / -1' }}>
                <span className="slip-field-label">Body Colour:</span>
                <span className="slip-field-value">{challan.bodyColour || '-'}</span>
              </div>
            </div>

            {/* Quantity Box */}
            <div style={{ border: '1.5px solid #000', padding: '10px', margin: '12px 0', background: '#fafafa' }}>
              <div style={{ fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '4px', borderBottom: '1px dotted #999', paddingBottom: '2px' }}>
                Quantity & Items Breakdown:
              </div>
              <div style={{ fontSize: '13px', lineHeight: '1.4', whiteSpace: 'pre-wrap', marginBottom: '8px' }}>
                {challan.quantityDetails || '-'}
              </div>
              {challan.amount ? (
                <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', borderTop: '1px solid #000', paddingTop: '6px' }}>
                  <div style={{ fontSize: '13.5px', fontWeight: 'bold' }}>
                    Amount: <span style={{ fontSize: '15px' }}>Rs. {formatNumber(challan.amount)}</span>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Optional Remarks if present */}
            {challan.remarks ? (
              <div style={{ border: '1px dashed #000', padding: '6px 8px', margin: '10px 0', minHeight: '30px', fontSize: '12px' }}>
                <b>Remarks:</b> {challan.remarks}
              </div>
            ) : null}

            {/* Signatures Footer */}
            <div className="slip-signatures">
              <div className="slip-signature-box">
                <div>{challan.preparedBy || settings?.defaultPreparedBy || ''}</div>
                <div style={{ marginTop: '4px', borderTop: '1px solid #000', paddingTop: '4px' }}>Prepare By</div>
              </div>
              <div className="slip-signature-box">
                <div>{challan.vehicleNo || ''}</div>
                <div style={{ marginTop: '4px', borderTop: '1px solid #000', paddingTop: '4px' }}>Vehicle No.</div>
              </div>
              <div className="slip-signature-box">
                <div>{challan.receivedBy || ''}</div>
                <div style={{ marginTop: '4px', borderTop: '1px solid #000', paddingTop: '4px' }}>Received By</div>
              </div>
            </div>
          </div>
        </div>

        <div className="modal-footer flex items-center justify-end gap-2.5 border-t border-border px-5 py-3 bg-muted/20">
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
          <Button variant="default" size="sm" onClick={onPrint}>
            <Printer size={14} />
            <span>Print Slip</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
