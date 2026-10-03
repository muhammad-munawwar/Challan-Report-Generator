import React from 'react';

export default function SlipModal({ challan, settings, onClose, onPrint }) {
  if (!challan) return null;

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
    <div className="modal-overlay active" onClick={(e) => { if (e.target.className.includes('modal-overlay')) onClose(); }}>
      <div className="modal-container">
        <div className="modal-header">
          <h3 style={{ fontSize: '15px', fontWeight: '700' }}>Delivery Challan Slip Preview</h3>
          <button className="close-btn" onClick={onClose}>&times;</button>
        </div>

        <div className="modal-body">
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
              <span style={{ fontWeight: '800', color: '#000', fontSize: '15px', flex: 1 }}>{challan.customer || ''}</span>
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
                {challan.quantityDetails || `${formatNumber(challan.totalQuantity)} ${challan.quantityUnit || 'Pcs'}`}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #000', paddingTop: '6px' }}>
                <div style={{ fontSize: '13.5px', fontWeight: 'bold' }}>
                  Total Quantity: <span style={{ fontSize: '15px' }}>{formatNumber(challan.totalQuantity)} {challan.quantityUnit || 'Pcs'}</span>
                </div>
                {challan.amount ? (
                  <div style={{ fontSize: '13.5px', fontWeight: 'bold' }}>
                    Amount: <span style={{ fontSize: '15px' }}>Rs. {formatNumber(challan.amount)}</span>
                  </div>
                ) : null}
              </div>
            </div>

            {/* Remarks */}
            <div style={{ border: '1px dashed #000', padding: '6px 8px', margin: '10px 0', minHeight: '35px', fontSize: '12px' }}>
              <b>Remarks:</b> {challan.remarks || 'None'}
            </div>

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

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Close</button>
          <button className="btn btn-primary btn-lg" onClick={onPrint}>🖨️ Print Slip</button>
        </div>
      </div>
    </div>
  );
}
