import React, { useState, useMemo } from "react";
import {
  ArrowLeft,
  Printer,
  FileDown,
  FileSpreadsheet,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  LayoutTemplate,
} from "lucide-react";
import { Button } from "./ui/Button";
import { formatCustomerWithUnit } from "./lib/utils";

export default function ReportPrintPreview({
  filteredChallans,
  selectedCustomer,
  departmentFilter = "all",
  billTypeFilter = "all",
  datePreset,
  fromDate,
  toDate,
  selectedYear,
  selectedMonth,
  processFilter,
  settings,
  onBack,
}) {
  const [orientation, setOrientation] = useState("landscape"); // 'landscape' or 'portrait'
  const [zoomLevel, setZoomLevel] = useState(1);
  const isPortrait = orientation === "portrait";

  const formatDateDisplay = (dateStr) => {
    if (!dateStr) return "";
    try {
      const parts = dateStr.split("-");
      if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    } catch (e) {}
    return dateStr;
  };

  const formatNumber = (num) => {
    if (num === null || num === undefined || isNaN(num)) return "0";
    return Number(num).toLocaleString("en-US");
  };

  const clampText = (str, maxChars = 80, fallback = "-") => {
    if (!str) return fallback;
    const trimmed = String(str).trim();
    if (!trimmed) return fallback;
    if (trimmed.length <= maxChars) return trimmed;
    return trimmed.substring(0, maxChars).trim() + "...";
  };

  // Grand totals & metrics
  const totals = useMemo(() => {
    let amount = 0;
    let trCount = 0;
    let tbCount = 0;
    let billedCount = 0;
    let pendingCount = 0;

    filteredChallans.forEach((c) => {
      amount += parseFloat(c.amount) || 0;
      const dept = c.department || "TR";
      if (dept === "TB") tbCount++;
      else trCount++;

      const bType = c.billType || "Bill Pending";
      if (bType === "Bill Done") billedCount++;
      else pendingCount++;
    });

    return {
      totalAmount: amount,
      totalCount: filteredChallans.length,
      trCount,
      tbCount,
      billedCount,
      pendingCount,
    };
  }, [filteredChallans]);

  // Exact mathematical page capacities matching SupplierLedgerReport:
  // Landscape: Page 1 = 14 rows, Page 2+ = 16 rows.
  // Portrait: Page 1 = 20 rows, Page 2+ = 25 rows.
  const pages = useMemo(() => {
    if (filteredChallans.length === 0) return [[]];

    const page1Capacity = isPortrait ? 20 : 14;
    const page2Capacity = isPortrait ? 25 : 16;

    const chunked = [];
    const p1 = filteredChallans.slice(0, page1Capacity);
    chunked.push(p1);

    let curr = page1Capacity;
    while (curr < filteredChallans.length) {
      const nextP = filteredChallans.slice(curr, curr + page2Capacity);
      chunked.push(nextP);
      curr += page2Capacity;
    }

    return chunked;
  }, [filteredChallans, isPortrait]);

  const todayStr = useMemo(() => {
    const d = new Date();
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    const time = d.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
    return `${day}/${month}/${year} ${time}`;
  }, []);

  const periodLabel = useMemo(() => {
    if (datePreset === "all") return "All Recorded Dates";
    if (datePreset === "today") return "Today";
    if (datePreset === "yesterday") return "Yesterday";
    if (datePreset === "this-week") return "This Week";
    if (datePreset === "this-month") return "This Month";
    if (datePreset === "month") {
      const months = [
        "January",
        "February",
        "March",
        "April",
        "May",
        "June",
        "July",
        "August",
        "September",
        "October",
        "November",
        "December",
      ];
      const mIdx = parseInt(selectedMonth, 10) - 1;
      return `${months[mIdx] || ""} ${selectedYear || ""}`;
    }
    if (datePreset === "custom") {
      const f = fromDate ? formatDateDisplay(fromDate) : "Start";
      const t = toDate ? formatDateDisplay(toDate) : "Present";
      return `${f} to ${t}`;
    }
    return "All Dates";
  }, [datePreset, fromDate, toDate, selectedYear, selectedMonth]);

  const handlePrint = () => {
    document.body.classList.remove("printing-slip");
    window.print();
  };

  const handleSavePDF = async () => {
    document.body.classList.remove("printing-slip");
    const safeTitle = selectedCustomer
      ? `${selectedCustomer.replace(/[^a-zA-Z0-9_-]/g, "_")}_Challan_Report_${new Date().toISOString().split("T")[0]}.pdf`
      : `Challan_Register_Report_${new Date().toISOString().split("T")[0]}.pdf`;

    try {
      if (window.api && window.api.exportPDF) {
        const res = await window.api.exportPDF({
          landscape: !isPortrait,
          fileName: safeTitle,
        });
        if (res.success) {
          alert("PDF document saved successfully: " + res.filePath);
        } else if (res.error) {
          alert("PDF export error: " + res.error);
        }
      } else {
        window.print();
      }
    } catch (err) {
      alert("Error exporting PDF: " + err.message);
    }
  };

  const handleExportExcel = async () => {
    if (filteredChallans.length === 0) {
      alert("No records available to export.");
      return;
    }

    const rows = filteredChallans.map((c, idx) => ({
      "#": idx + 1,
      Date: c.date || "",
      Time: c.time || "",
      "Serial No": c.serialNo || "",
      Department: c.department || "TR",
      "Challan No": c.challanNo || "",
      "Customer / Party": formatCustomerWithUnit(c.customer, c.unit),
      Unit: c.unit || "",
      "Style #": c.styleNo || "",
      Design: c.design || "",
      Item: c.item || "",
      "Printing Type":
        c.processType === "Other / Sticker / Return" && c.otherProcess
          ? `Other (${c.otherProcess})`
          : c.processType || "",
      "Breakdown / Details": c.quantityDetails || "",
      "Bill Status": c.billType || "Bill Pending",
      "Bill Number": c.billNo || "",
      "Amount (Rs.)": c.amount || 0,
      "Vehicle No": c.vehicleNo || "",
      "Prepared By": c.preparedBy || "",
    }));

    if (window.api && window.api.exportExcel) {
      const res = await window.api.exportExcel({
        title: selectedCustomer
          ? `${selectedCustomer}_Challan_Report`
          : "Challan_Register_Report",
        rows: rows,
      });
      if (res.success) {
        alert("Excel file saved: " + res.filePath);
      } else if (res.error) {
        alert("Excel export error: " + res.error);
      }
    }
  };

  const pageContainerClass = isPortrait
    ? "a4-portrait-page"
    : "a4-landscape-page";

  return (
    <>
      <style>{`
        @page {
          size: A4 ${orientation};
          margin: 0;
        }
        @media print {
          body {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .no-print {
            display: none !important;
          }
          .zoom-viewport {
            transform: none !important;
            zoom: 1 !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          .pages-canvas {
            display: block !important;
            gap: 0 !important;
          }
          .a4-landscape-page, .a4-portrait-page {
            box-shadow: none !important;
            margin: 0 !important;
            page-break-after: always !important;
            break-after: page !important;
          }
        }
      `}</style>

      <div className="report-preview-wrapper">
        {/* Sticky Action Toolbar on Screen */}
        <div className="preview-toolbar no-print">
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={onBack}>
              <ArrowLeft size={14} />
              <span>Back</span>
            </Button>

            <div className="h-5 w-px bg-slate-300 mx-1" />

            {/* Orientation Toggle */}
            <Button
              variant={isPortrait ? "default" : "outline"}
              size="sm"
              onClick={() => setOrientation("portrait")}
              className="text-xs h-8"
              title="Switch to Portrait"
            >
              <LayoutTemplate size={13} className="rotate-90" />
              <span>Portrait</span>
            </Button>
            <Button
              variant={!isPortrait ? "default" : "outline"}
              size="sm"
              onClick={() => setOrientation("landscape")}
              className="text-xs h-8"
              title="Switch to Landscape"
            >
              <LayoutTemplate size={13} />
              <span>Landscape</span>
            </Button>

            <div className="h-5 w-px bg-slate-300 mx-1" />

            {/* Zoom Controls */}
            <div className="flex items-center bg-slate-100 rounded-md border border-slate-300 p-0.5">
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.max(0.6, z - 0.1))}
                className="p-1 hover:bg-slate-200 rounded text-slate-700"
                title="Zoom Out"
              >
                <ZoomOut size={13} />
              </button>
              <span className="px-2 text-[11px] font-mono font-bold text-slate-700">
                {Math.round(zoomLevel * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.min(1.5, z + 0.1))}
                className="p-1 hover:bg-slate-200 rounded text-slate-700"
                title="Zoom In"
              >
                <ZoomIn size={13} />
              </button>
              <button
                type="button"
                onClick={() => setZoomLevel(1)}
                className="p-1 hover:bg-slate-200 rounded text-slate-700 border-l border-slate-300 ml-0.5"
                title="Reset Zoom"
              >
                <RotateCcw size={11} />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={handleExportExcel}>
              <FileSpreadsheet size={14} />
              <span>Export Excel</span>
            </Button>
            <Button variant="secondary" size="sm" onClick={handleSavePDF}>
              <FileDown size={14} />
              <span>Save PDF</span>
            </Button>
            <Button variant="default" size="sm" onClick={handlePrint}>
              <Printer size={14} />
              <span>Print ({isPortrait ? "Portrait" : "Landscape"})</span>
            </Button>
          </div>
        </div>

        {/* Viewport Canvas with Zoom */}
        <div className="zoom-viewport">
          <div
            className="pages-canvas"
            style={{
              transform: `scale(${zoomLevel})`,
              transformOrigin: "top center",
              transition: "transform 0.15s ease",
            }}
          >
            {pages.map((pageRows, pageIdx) => {
              const isFirstPage = pageIdx === 0;
              const isLastPage = pageIdx === pages.length - 1;

              // Calculate start index for numbering
              let startIdx = 0;
              const page1Capacity = isPortrait ? 20 : 14;
              const page2Capacity = isPortrait ? 25 : 16;
              if (pageIdx > 0) {
                startIdx = page1Capacity + (pageIdx - 1) * page2Capacity;
              }

              return (
                <div key={pageIdx} className={pageContainerClass}>
                  <div className="report-top-section">
                    {/* Header: Full on Page 1, Compact Continuation on Page 2+ */}
                    {isFirstPage ? (
                      <div className="ledger-header">
                        <span className="meta-top-left">
                          Print Date & Time : {todayStr}
                        </span>
                        <span className="meta-top-right">
                          Page No : Page 1 of {pages.length}
                        </span>

                        <h1>
                          {settings?.companyName || "M.P. TEXTILE INDUSTRY"}
                        </h1>
                        <div className="ledger-subtitle">
                          {settings?.subtitle ||
                            "SERVING THE TEXTILE INDUSTRY SINCE 1945"}{" "}
                          — DELIVERY CHALLAN STATEMENT
                        </div>

                        {/* Account & Filter Detail Bar */}
                        <div className="ledger-account-bar">
                          <div className="text-left">
                            <span className="text-[9px] uppercase font-bold text-slate-600">
                              Customer / Party:
                            </span>
                            <div className="text-xs font-bold text-slate-900 tracking-tight">
                              {selectedCustomer
                                ? selectedCustomer.toUpperCase()
                                : "ALL CUSTOMERS (CONSOLIDATED)"}
                            </div>
                          </div>

                          <div className="text-center">
                            <span className="text-[9px] uppercase font-bold text-slate-600">
                              Department / Filter:
                            </span>
                            <div className="text-xs font-bold text-slate-800">
                              Dept:{" "}
                              {departmentFilter === "all"
                                ? "All (TR & TB)"
                                : departmentFilter}{" "}
                              | Status:{" "}
                              {billTypeFilter === "all"
                                ? "All"
                                : billTypeFilter}
                            </div>
                          </div>

                          <div className="text-center">
                            <span className="text-[9px] uppercase font-bold text-slate-600">
                              Period Range:
                            </span>
                            <div className="text-xs font-semibold text-slate-800">
                              {periodLabel}
                            </div>
                          </div>

                          <div className="text-right">
                            <span className="text-[9px] uppercase font-bold text-slate-600">
                              Total Net Amount:
                            </span>
                            <div className="text-xs font-bold font-mono text-emerald-800">
                              Rs. {formatNumber(totals.totalAmount)}
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="ledger-continuation-header">
                        <div className="flex justify-between items-center text-[9px] font-semibold text-slate-700 pb-1 border-b border-slate-300">
                          <span>Print Date & Time : {todayStr}</span>
                          <span className="font-bold uppercase tracking-wider text-slate-900">
                            {settings?.companyName || "M.P. TEXTILE INDUSTRY"} -
                            DELIVERY CHALLAN REGISTER (CONTD.)
                          </span>
                          <span>
                            Page No : Page {pageIdx + 1} of {pages.length}
                          </span>
                        </div>
                        <div className="flex justify-between items-center py-1 px-1 bg-slate-50 border-b border-slate-400 text-[10px] font-bold text-slate-800">
                          <span>
                            Customer:{" "}
                            {selectedCustomer
                              ? selectedCustomer.toUpperCase()
                              : "ALL PARTIES"}{" "}
                            (Dept: {departmentFilter.toUpperCase()})
                          </span>
                          <span className="font-mono text-emerald-800">
                            Grand Total: Rs. {formatNumber(totals.totalAmount)}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Data Table */}
                    <table className="report-table">
                      <thead>
                        <tr>
                          <th style={{ width: "28px", textAlign: "center" }}>
                            #
                          </th>
                          <th style={{ width: "64px", textAlign: "center" }}>
                            Date
                          </th>
                          <th style={{ width: "48px", textAlign: "center" }}>
                            Serial #
                          </th>
                          <th style={{ width: "38px", textAlign: "center" }}>
                            Dept
                          </th>
                          <th style={{ width: isPortrait ? "60px" : "68px", textAlign: "center" }}>
                            Challan #
                          </th>
                          <th style={{ width: isPortrait ? "95px" : "110px" }}>
                            Customer / Party
                          </th>
                          <th style={{ width: isPortrait ? "110px" : "140px" }}>
                            Style & Design
                          </th>
                          <th style={{ width: isPortrait ? "70px" : "85px" }}>
                            Item
                          </th>
                          <th
                            style={{ minWidth: isPortrait ? "130px" : "170px" }}
                          >
                            Quantity & Breakdown
                          </th>
                          <th style={{ width: isPortrait ? "72px" : "80px", textAlign: "center" }}>
                            Bill Status
                          </th>
                          <th style={{ width: "76px", textAlign: "right" }}>
                            Amount
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {pageRows.length === 0 ? (
                          <tr>
                            <td
                              colSpan={11}
                              style={{
                                textAlign: "center",
                                padding: "30px",
                                color: "#64748b",
                              }}
                            >
                              No delivery challans recorded for the selected
                              criteria.
                            </td>
                          </tr>
                        ) : (
                          pageRows.map((c, rowIdx) => {
                            const dept = c.department || "TR";
                            const isDone =
                              (c.billType || "Bill Pending") === "Bill Done";

                            return (
                              <tr key={c.id || rowIdx}>
                                <td className="text-center font-mono whitespace-nowrap text-slate-500">
                                  {startIdx + rowIdx + 1}
                                </td>
                                <td className="text-center whitespace-nowrap font-medium text-slate-800">
                                  <div>{formatDateDisplay(c.date)}</div>
                                  {c.time && (
                                    <div className="text-[7.5px] font-mono text-slate-500 leading-tight mt-0.5">
                                      {c.time}
                                    </div>
                                  )}
                                </td>
                                <td className="text-center font-mono font-bold whitespace-nowrap text-slate-900">
                                  {c.serialNo || "-"}
                                </td>
                                <td className="text-center font-bold font-mono text-slate-900">
                                  {dept}
                                </td>
                                <td className="text-center font-mono whitespace-nowrap text-slate-800">
                                  {c.challanNo || "-"}
                                </td>
                                <td title={formatCustomerWithUnit(c.customer, c.unit)}>
                                  <div className="report-cell-2lines font-bold text-slate-900">
                                    {clampText(formatCustomerWithUnit(c.customer, c.unit), 50)}
                                  </div>
                                </td>
                                <td
                                  title={`${c.design || ""} ${c.styleNo ? "(Style: " + c.styleNo + ")" : ""}`}
                                >
                                  <div className="report-cell-2lines">
                                    <span className="font-bold text-slate-900">
                                      {clampText(c.design, 50)}
                                    </span>
                                    {c.styleNo && (
                                      <span className="text-[7.5px] font-mono text-slate-500 block">
                                        Style: {c.styleNo}
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td title={c.item}>
                                  <div className="report-cell-2lines text-slate-800">
                                    {clampText(c.item, 40)}
                                  </div>
                                </td>
                                <td
                                  className="col-breakdown font-medium text-slate-800"
                                  title={c.quantityDetails}
                                >
                                  <div className="report-cell-2lines">
                                    {c.quantityDetails || "-"}
                                  </div>
                                </td>
                                <td className="text-center whitespace-nowrap text-[8.5px] font-medium text-slate-900">
                                  {isDone ? (
                                    <span>Bill Done{c.billNo ? ` (#${c.billNo})` : ""}</span>
                                  ) : (
                                    <span>Bill Pending</span>
                                  )}
                                </td>
                                <td className="text-right font-mono font-bold whitespace-nowrap text-slate-900">
                                  {c.amount
                                    ? `Rs. ${formatNumber(c.amount)}`
                                    : "-"}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>

                      {/* Grand totals on last page */}
                      {isLastPage && (
                        <tfoot>
                          <tr className="tfoot-totals">
                            <td
                              colSpan={6}
                              style={{ textAlign: "right", fontWeight: "bold" }}
                            >
                              GRAND TOTALS: ({totals.totalCount} Slips | TR:{" "}
                              {totals.trCount} | TB: {totals.tbCount} | Billed:{" "}
                              {totals.billedCount} | Pending:{" "}
                              {totals.pendingCount})
                            </td>
                            <td
                              colSpan={4}
                              style={{ textAlign: "right", fontWeight: "bold" }}
                            >
                              TOTAL AMOUNT:
                            </td>
                            <td
                              style={{ textAlign: "right" }}
                              className="font-bold font-mono text-slate-900"
                            >
                              Rs. {formatNumber(totals.totalAmount)}
                            </td>
                          </tr>
                        </tfoot>
                      )}
                    </table>
                  </div>

                  {/* Bottom Section: Pinned cleanly at bottom, zero void, zero cut-off */}
                  <div className="report-bottom-section">
                    {!isLastPage && (
                      <div className="report-continuation-note">
                        * Continued on Page {pageIdx + 2}...
                      </div>
                    )}

                    <div className="report-page-footer">
                      <div>
                        {settings?.companyName || "M.P. TEXTILE INDUSTRY"} -
                        CONFIDENTIAL STATEMENT
                      </div>
                      <div>
                        Page {pageIdx + 1} of {pages.length}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
