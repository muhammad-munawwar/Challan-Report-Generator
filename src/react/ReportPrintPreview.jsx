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
  SlidersHorizontal,
  X,
  Check,
  ArrowUpDown,
  Calendar,
  Banknote,
} from "lucide-react";
import { Button } from "./ui/Button";
import { formatCustomerWithUnit } from "./lib/utils";

export default function ReportPrintPreview({
  filteredChallans = [],
  selectedCustomer,
  selectedCustomers = [],
  departmentFilter = "all",
  billTypeFilter = "all",
  datePreset,
  fromDate,
  toDate,
  selectedYear,
  selectedMonth,
  processFilter,
  settings,
  defaultSortBy = "date-asc",
  onBack,
}) {
  const [orientation, setOrientation] = useState("landscape"); // 'landscape' or 'portrait'
  const [zoomLevel, setZoomLevel] = useState(1);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [sortBy, setSortBy] = useState(defaultSortBy); // 'date-asc' | 'date-desc' | 'serial-asc' | 'serial-desc'

  // Layout & Grouping preferences
  const [groupBy, setGroupBy] = useState("none"); // 'none' (consolidated) | 'customer' (by company)
  const [customerPageBreak, setCustomerPageBreak] = useState("continuous"); // 'continuous' | 'newPage'
  const [deptOrdering, setDeptOrdering] = useState("all"); // 'all' (chronological) | 'separate' (TR first, then TB)
  const [showSubtotals, setShowSubtotals] = useState(true);
  const [showAmountCol, setShowAmountCol] = useState(true);

  const isPortrait = orientation === "portrait";

  const parseDateToTimestamp = (dateStr) => {
    if (!dateStr) return 0;
    const trimmed = String(dateStr).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return new Date(trimmed + "T00:00:00").getTime();
    }
    const parts = trimmed.split(/[-/]/);
    if (parts.length === 3) {
      if (parts[0].length === 4) {
        return new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10)).getTime();
      } else {
        return new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10)).getTime();
      }
    }
    const parsed = Date.parse(trimmed);
    return isNaN(parsed) ? 0 : parsed;
  };

  const compareChallans = (a, b, sortKey) => {
    if (sortKey === "date-asc") {
      const tA = parseDateToTimestamp(a.date);
      const tB = parseDateToTimestamp(b.date);
      if (tA !== tB) return tA - tB;
      return (a.serialNo || "").localeCompare(b.serialNo || "", undefined, { numeric: true });
    }
    if (sortKey === "date-desc") {
      const tA = parseDateToTimestamp(a.date);
      const tB = parseDateToTimestamp(b.date);
      if (tA !== tB) return tB - tA;
      return (b.serialNo || "").localeCompare(a.serialNo || "", undefined, { numeric: true });
    }
    if (sortKey === "serial-asc") {
      return (a.serialNo || "").localeCompare(b.serialNo || "", undefined, { numeric: true });
    }
    if (sortKey === "serial-desc") {
      return (b.serialNo || "").localeCompare(a.serialNo || "", undefined, { numeric: true });
    }
    return 0;
  };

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
    let totalQty = 0;

    filteredChallans.forEach((c) => {
      amount += parseFloat(c.amount) || 0;
      totalQty += parseFloat(c.totalQuantity) || 0;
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
      totalQty,
      trCount,
      tbCount,
      billedCount,
      pendingCount,
    };
  }, [filteredChallans]);

  // Mathematical dynamic pagination engine
  // Accurately budgets vertical space in pixels for A4 pages to eliminate cut-offs and orphans
  const pages = useMemo(() => {
    if (!filteredChallans || filteredChallans.length === 0) {
      return [
        {
          pageIndex: 0,
          sections: [
            {
              companyName: selectedCustomer || "ALL CUSTOMERS",
              showBanner: groupBy === "customer",
              isContinuation: false,
              bannerStats: { count: 0, totalQty: 0, totalAmount: 0, units: [] },
              tableRows: [],
              showGrandTotals: true,
            },
          ],
        },
      ];
    }

    // Usable heights per page (in pixels)
    // A4 Landscape usable content: Page 1 = ~530px, Page 2+ = ~635px
    // A4 Portrait usable content: Page 1 = ~830px, Page 2+ = ~940px
    const USABLE_P1 = isPortrait ? 830 : 530;
    const USABLE_P2 = isPortrait ? 940 : 635;

    const ROW_HEIGHT = 31;
    const THEAD_HEIGHT = 28;
    const DEPT_DIVIDER_HEIGHT = 22;
    const SUBTOTAL_HEIGHT = 24;
    const COMPANY_BANNER_HEIGHT = 34;
    const COMPANY_BANNER_GAP = 10;

    // 0. Pre-sort challans according to selected sort order
    const sortedChallans = [...filteredChallans].sort((a, b) => compareChallans(a, b, sortBy));

    // 1. Group records
    let rawGroups = [];
    if (groupBy === "customer") {
      const map = {};
      sortedChallans.forEach((c) => {
        const name = (c.customer || "Unspecified Customer").trim();
        if (!map[name]) map[name] = [];
        map[name].push(c);
      });
      // Sort alphabetically by company name
      const sortedNames = Object.keys(map).sort((a, b) => a.localeCompare(b));
      rawGroups = sortedNames.map((name) => ({
        companyName: name,
        challans: map[name],
      }));
    } else {
      rawGroups = [
        {
          companyName: selectedCustomer || "ALL CUSTOMERS (CONSOLIDATED)",
          challans: sortedChallans,
        },
      ];
    }

    // 2. Prepare items with sub-stats & department ordering
    let globalCounter = 0;
    const preparedGroups = rawGroups.map((group) => {
      let totalAmount = 0;
      let totalQty = 0;
      const unitsSet = new Set();

      group.challans.forEach((c) => {
        totalAmount += parseFloat(c.amount) || 0;
        totalQty += parseFloat(c.totalQuantity) || 0;
        if (c.unit && String(c.unit).trim()) {
          unitsSet.add(String(c.unit).trim());
        }
      });

      const bannerStats = {
        count: group.challans.length,
        totalQty,
        totalAmount,
        units: Array.from(unitsSet).sort(),
      };

      const items = [];

      if (deptOrdering === "separate") {
        const trList = group.challans.filter((c) => (c.department || "TR") === "TR");
        const tbList = group.challans.filter((c) => (c.department || "TR") === "TB");
        const otherList = group.challans.filter(
          (c) => (c.department || "TR") !== "TR" && (c.department || "TR") !== "TB"
        );

        if (trList.length > 0) {
          let trAmt = 0;
          let trQty = 0;
          trList.forEach((c) => {
            trAmt += parseFloat(c.amount) || 0;
            trQty += parseFloat(c.totalQuantity) || 0;
          });
          items.push({
            type: "dept_divider",
            dept: "TR",
            count: trList.length,
            qty: trQty,
            amount: trAmt,
          });
          trList.forEach((c, idx) => {
            items.push({
              type: "data",
              challan: c,
              rowIdx: idx,
              globalIdx: globalCounter++,
            });
          });
        }

        if (tbList.length > 0) {
          let tbAmt = 0;
          let tbQty = 0;
          tbList.forEach((c) => {
            tbAmt += parseFloat(c.amount) || 0;
            tbQty += parseFloat(c.totalQuantity) || 0;
          });
          items.push({
            type: "dept_divider",
            dept: "TB",
            count: tbList.length,
            qty: tbQty,
            amount: tbAmt,
          });
          tbList.forEach((c, idx) => {
            items.push({
              type: "data",
              challan: c,
              rowIdx: idx,
              globalIdx: globalCounter++,
            });
          });
        }

        if (otherList.length > 0) {
          otherList.forEach((c, idx) => {
            items.push({
              type: "data",
              challan: c,
              rowIdx: idx,
              globalIdx: globalCounter++,
            });
          });
        }
      } else {
        // Chronological order
        group.challans.forEach((c, idx) => {
          items.push({
            type: "data",
            challan: c,
            rowIdx: idx,
            globalIdx: globalCounter++,
          });
        });
      }

      if (groupBy === "customer" && showSubtotals) {
        items.push({
          type: "subtotal",
          companyName: group.companyName,
          count: group.challans.length,
          qty: totalQty,
          amount: totalAmount,
        });
      }

      return {
        companyName: group.companyName,
        bannerStats,
        items,
      };
    });

    // 3. Assemble sections into pages mathematically
    const assembledPages = [];
    let currentSections = [];
    let remaining = USABLE_P1;

    const pushPage = () => {
      assembledPages.push({
        pageIndex: assembledPages.length,
        sections: currentSections,
      });
      currentSections = [];
      remaining = USABLE_P2;
    };

    preparedGroups.forEach((group) => {
      // Check customer page break preference
      if (groupBy === "customer" && customerPageBreak === "newPage") {
        if (currentSections.length > 0) {
          pushPage();
        }
      } else if (currentSections.length > 0) {
        // Continuous mode: ensure there is enough vertical space to start this company
        const minSpaceToStart =
          COMPANY_BANNER_HEIGHT +
          COMPANY_BANNER_GAP +
          THEAD_HEIGHT +
          ROW_HEIGHT +
          (deptOrdering === "separate" ? DEPT_DIVIDER_HEIGHT : 0);
        if (remaining < minSpaceToStart) {
          pushPage();
        }
      }

      // Start section
      const isSubsequentOnPage = currentSections.length > 0;
      let initialOverhead = THEAD_HEIGHT;
      if (groupBy === "customer") {
        initialOverhead +=
          COMPANY_BANNER_HEIGHT + (isSubsequentOnPage ? COMPANY_BANNER_GAP : 0);
      }
      remaining -= initialOverhead;

      let currentSection = {
        companyName: group.companyName,
        showBanner: groupBy === "customer",
        isContinuation: false,
        bannerStats: group.bannerStats,
        tableRows: [],
      };
      currentSections.push(currentSection);

      // Iterate items
      group.items.forEach((item) => {
        let itemHeight = ROW_HEIGHT;
        if (item.type === "dept_divider") itemHeight = DEPT_DIVIDER_HEIGHT;
        else if (item.type === "subtotal") itemHeight = SUBTOTAL_HEIGHT;

        const needed =
          item.type === "dept_divider" ? itemHeight + ROW_HEIGHT : itemHeight;

        if (remaining < needed) {
          // Push current page
          pushPage();

          // New continuation section on next page
          let contOverhead = THEAD_HEIGHT;
          if (groupBy === "customer") {
            contOverhead += COMPANY_BANNER_HEIGHT;
          }
          remaining -= contOverhead;

          currentSection = {
            companyName: group.companyName,
            showBanner: groupBy === "customer",
            isContinuation: true,
            bannerStats: group.bannerStats,
            tableRows: [],
          };
          currentSections.push(currentSection);
        }

        currentSection.tableRows.push(item);
        remaining -= itemHeight;
      });
    });

    if (currentSections.length > 0) {
      assembledPages.push({
        pageIndex: assembledPages.length,
        sections: currentSections,
      });
    }

    // Flag grand totals on the last section of the last page
    if (assembledPages.length > 0) {
      const lastPage = assembledPages[assembledPages.length - 1];
      if (lastPage.sections && lastPage.sections.length > 0) {
        lastPage.sections[lastPage.sections.length - 1].showGrandTotals = true;
      }
    }

    return assembledPages;
  }, [
    filteredChallans,
    selectedCustomer,
    isPortrait,
    groupBy,
    customerPageBreak,
    deptOrdering,
    showSubtotals,
    sortBy,
  ]);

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
      : groupBy === "customer"
      ? `Customer_Wise_Challan_Report_${new Date().toISOString().split("T")[0]}.pdf`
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

    // Sort matching current layout choices and selected sort order
    let exportList = [...filteredChallans].sort((a, b) => compareChallans(a, b, sortBy));
    if (groupBy === "customer") {
      exportList.sort((a, b) => {
        const cA = (a.customer || "").localeCompare(b.customer || "");
        if (cA !== 0) return cA;
        if (deptOrdering === "separate") {
          const deptA = a.department || "TR";
          const deptB = b.department || "TR";
          if (deptA !== deptB) return deptA.localeCompare(deptB);
        }
        return compareChallans(a, b, sortBy);
      });
    } else if (deptOrdering === "separate") {
      exportList.sort((a, b) => {
        const deptA = a.department || "TR";
        const deptB = b.department || "TR";
        if (deptA !== deptB) return deptA.localeCompare(deptB);
        return compareChallans(a, b, sortBy);
      });
    }

    const rows = exportList.map((c, idx) => ({
      "#": idx + 1,
      Date: c.date || "",
      Time: c.time || "",
      "Serial No": c.serialNo || "",
      Department: c.department || "TR",
      "Challan No": c.challanNo || "",
      "Customer / Party": formatCustomerWithUnit(c.customer, c.unit),
      Unit: c.unit
        ? c.unit.toLowerCase().startsWith("unit")
          ? c.unit
          : `Unit ${c.unit}`
        : "",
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
      const title = selectedCustomer
        ? `${selectedCustomer}_Challan_Report`
        : groupBy === "customer"
        ? "Customer_Wise_Challan_Report"
        : "Challan_Register_Report";
      const res = await window.api.exportExcel({
        title,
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
          .company-group-banner {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .dept-divider-row td {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .customer-subtotal-row td {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }

        /* Company Group Header Banner */
        .company-group-banner {
          background-color: #f1f5f9 !important;
          border: 1.5px solid #0f172a !important;
          border-bottom: 2px solid #0f172a !important;
          padding: 3px 6px !important;
          margin-top: 6px !important;
          margin-bottom: 2px !important;
          height: 32px !important;
          box-sizing: border-box !important;
          display: flex !important;
          align-items: center !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        .company-group-banner.continuation {
          background-color: #f8fafc !important;
          border-style: dashed !important;
          margin-top: 4px !important;
          height: 28px !important;
        }
        .company-group-banner .company-badge {
          font-size: 8px !important;
          font-weight: 800 !important;
          color: #475569 !important;
          text-transform: uppercase !important;
        }
        .company-group-banner .company-name {
          font-size: 11px !important;
          font-weight: 800 !important;
          color: #0f172a !important;
          letter-spacing: -0.2px !important;
        }
        .company-group-banner .company-units-tag {
          font-size: 8px !important;
          font-weight: 700 !important;
          background-color: #e2e8f0 !important;
          color: #1e293b !important;
          padding: 1px 5px !important;
          border-radius: 3px !important;
          font-family: monospace !important;
          border: 1px solid #cbd5e1 !important;
        }
        .company-group-banner .company-stats {
          font-size: 8.5px !important;
          font-weight: 600 !important;
          color: #1e293b !important;
          display: flex !important;
          align-items: center !important;
          gap: 6px !important;
        }
        .company-group-banner .stats-sep {
          color: #94a3b8 !important;
        }

        /* In-table Department Divider Row */
        .report-table tbody tr.dept-divider-row,
        .report-table tbody tr.dept-divider-row td {
          height: 22px !important;
          max-height: 22px !important;
          line-height: 20px !important;
          padding: 0 6px !important;
          background-color: #e2e8f0 !important;
          border-top: 1.5px solid #0f172a !important;
          border-bottom: 1.5px solid #0f172a !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }

        /* Customer Subtotal Row */
        .report-table tbody tr.customer-subtotal-row,
        .report-table tbody tr.customer-subtotal-row td {
          height: 24px !important;
          max-height: 24px !important;
          line-height: 22px !important;
          padding: 0 6px !important;
          background-color: #f8fafc !important;
          border-top: 1px solid #0f172a !important;
          border-bottom: 1.5px solid #0f172a !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
      `}</style>

      <div className="report-preview-wrapper">
        {/* Sticky Action Toolbar */}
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

            {/* Date & Record Sorting Selector */}
            <div className="flex items-center gap-1.5 bg-white border border-slate-300 rounded-md px-2 h-8 shadow-xs">
              <Calendar size={13} className="text-indigo-600 shrink-0" />
              <span className="text-[11px] font-bold text-slate-600 hidden md:inline">Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="text-xs bg-transparent font-semibold text-slate-800 border-none outline-none cursor-pointer pr-1"
                title="Sort report records by date or serial number"
              >
                <option value="date-asc">Date: Oldest First (Ascending 01 → 31)</option>
                <option value="date-desc">Date: Newest First (Descending 31 → 01)</option>
                <option value="serial-asc">Serial #: Low to High (001 → 999)</option>
                <option value="serial-desc">Serial #: High to Low (999 → 001)</option>
              </select>
            </div>

            <div className="h-5 w-px bg-slate-300 mx-1" />

            {/* Print & Layout Options Popover Button */}
            <div className="relative">
              <Button
                variant={isSettingsOpen ? "default" : "secondary"}
                size="sm"
                onClick={() => setIsSettingsOpen(!isSettingsOpen)}
                className="text-xs h-8 flex items-center gap-1.5 font-semibold"
                title="Configure Grouping, Unit Display, Department Ordering & Pagination"
              >
                <SlidersHorizontal size={13} />
                <span>Print Options</span>
                {(groupBy !== "none" ||
                  deptOrdering !== "all" ||
                  sortBy !== "date-asc" ||
                  customerPageBreak !== "continuous") && (
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                )}
              </Button>

              {/* Backdrop */}
              {isSettingsOpen && (
                <div
                  className="fixed inset-0 z-40 bg-black/10 backdrop-blur-[0.5px]"
                  onClick={() => setIsSettingsOpen(false)}
                />
              )}

              {/* Popover Panel */}
              {isSettingsOpen && (
                <div className="absolute left-0 mt-2 w-96 bg-white rounded-xl shadow-2xl border border-slate-300 p-4 z-50 text-slate-800 animate-in fade-in zoom-in-95 duration-150">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
                        <SlidersHorizontal size={15} />
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-slate-900 leading-none">
                          Print & Layout Options
                        </h3>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          Configure statement grouping, units & page flow
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsSettingsOpen(false)}
                      className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                    >
                      <X size={14} />
                    </button>
                  </div>

                  <div className="py-2 space-y-0 text-xs">
                  
                    {/* Setting Row: Table Organization */}
                    <div className="px-1 py-2.5 border-b border-slate-100">
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Layout</div>
                      
                      {/* Table Organization */}
                      <div className="flex items-center justify-between py-1.5">
                        <div>
                          <div className="text-[11.5px] font-semibold text-slate-800">Table Organization</div>
                          <div className="text-[9.5px] text-slate-400 mt-0.5">
                            {groupBy === 'none' ? 'Single consolidated table' : 'Grouped by customer/company'}
                          </div>
                        </div>
                        <div className="flex items-center bg-slate-100 rounded-md p-0.5 gap-0.5">
                          <button type="button" onClick={() => setGroupBy('none')}
                            className={`px-2.5 py-1 text-[10.5px] font-semibold rounded transition-all ${groupBy === 'none' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                            Consolidated
                          </button>
                          <button type="button" onClick={() => setGroupBy('customer')}
                            className={`px-2.5 py-1 text-[10.5px] font-semibold rounded transition-all ${groupBy === 'customer' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                            By Customer
                          </button>
                        </div>
                      </div>

                      {/* Company Page Flow — only if By Customer */}
                      {groupBy === 'customer' && (
                        <div className="flex items-center justify-between py-1.5 pl-3 border-l-2 border-indigo-200 ml-1 mt-1">
                          <div>
                            <div className="text-[11px] font-semibold text-slate-700">Company Page Flow</div>
                            <div className="text-[9px] text-slate-400 mt-0.5">
                              {customerPageBreak === 'continuous' ? 'Fit on same page' : 'Each company on new page'}
                            </div>
                          </div>
                          <div className="flex items-center bg-slate-100 rounded-md p-0.5 gap-0.5">
                            <button type="button" onClick={() => setCustomerPageBreak('continuous')}
                              className={`px-2 py-1 text-[10px] font-semibold rounded transition-all ${customerPageBreak === 'continuous' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>
                              Continuous
                            </button>
                            <button type="button" onClick={() => setCustomerPageBreak('newPage')}
                              className={`px-2 py-1 text-[10px] font-semibold rounded transition-all ${customerPageBreak === 'newPage' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>
                              New Page
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Setting Section: Data */}
                    <div className="px-1 py-2.5 border-b border-slate-100">
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Data</div>

                      {/* Department Ordering */}
                      <div className="flex items-center justify-between py-1.5">
                        <div>
                          <div className="text-[11.5px] font-semibold text-slate-800">Department Order</div>
                          <div className="text-[9.5px] text-slate-400 mt-0.5">
                            {deptOrdering === 'all' ? 'Chronological (mixed TR & TB)' : 'TR first, then TB'}
                          </div>
                        </div>
                        <div className="flex items-center bg-slate-100 rounded-md p-0.5 gap-0.5">
                          <button type="button" onClick={() => setDeptOrdering('all')}
                            className={`px-2.5 py-1 text-[10.5px] font-semibold rounded transition-all ${deptOrdering === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                            Chronological
                          </button>
                          <button type="button" onClick={() => setDeptOrdering('separate')}
                            className={`px-2.5 py-1 text-[10.5px] font-semibold rounded transition-all ${deptOrdering === 'separate' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                            TR → TB
                          </button>
                        </div>
                      </div>

                      {/* Sort Order */}
                      <div className="flex items-center justify-between py-1.5">
                        <div>
                          <div className="text-[11.5px] font-semibold text-slate-800">Sort Order</div>
                          <div className="text-[9.5px] text-slate-400 mt-0.5">
                            {sortBy === 'date-asc' ? 'Date: Oldest first' : sortBy === 'date-desc' ? 'Date: Newest first' : sortBy === 'serial-asc' ? 'Serial: Low → High' : 'Serial: High → Low'}
                          </div>
                        </div>
                        <select
                          value={sortBy}
                          onChange={(e) => setSortBy(e.target.value)}
                          className="text-[10.5px] font-semibold border border-slate-200 rounded-md px-2 py-1 bg-white text-slate-800 cursor-pointer outline-none"
                        >
                          <option value="date-asc">Date: Oldest First</option>
                          <option value="date-desc">Date: Newest First</option>
                          <option value="serial-asc">Serial: Low → High</option>
                          <option value="serial-desc">Serial: High → Low</option>
                        </select>
                      </div>
                    </div>

                    {/* Setting Section: Display */}
                    <div className="px-1 py-2.5">
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Display</div>

                      {/* Show Amount Column */}
                      <div className="flex items-center justify-between py-1.5">
                        <div>
                          <div className="text-[11.5px] font-semibold text-slate-800">Amount Column</div>
                          <div className="text-[9.5px] text-slate-400 mt-0.5">Show Rs. values in print table</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowAmountCol(v => !v)}
                          className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${showAmountCol ? 'bg-indigo-600' : 'bg-slate-300'}`}
                        >
                          <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${showAmountCol ? 'translate-x-4' : 'translate-x-1'}`} />
                        </button>
                      </div>

                      {/* Show Customer Subtotals — only if By Customer */}
                      {groupBy === 'customer' && (
                        <div className="flex items-center justify-between py-1.5">
                          <div>
                            <div className="text-[11.5px] font-semibold text-slate-800">Customer Subtotals</div>
                            <div className="text-[9.5px] text-slate-400 mt-0.5">Subtotal row per company</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowSubtotals(v => !v)}
                            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${showSubtotals ? 'bg-indigo-600' : 'bg-slate-300'}`}
                          >
                            <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${showSubtotals ? 'translate-x-4' : 'translate-x-1'}`} />
                          </button>
                        </div>
                      )}
                    </div>

                  </div>

                  {/* Popover Footer */}
                  <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        setGroupBy("none");
                        setCustomerPageBreak("continuous");
                        setDeptOrdering("all");
                        setShowSubtotals(true);
                        setShowAmountCol(true);
                        setSortBy("date-asc");
                      }}
                      className="text-[11px] text-slate-500 hover:text-slate-800 flex items-center gap-1 font-semibold"
                    >
                      <RotateCcw size={11} />
                      <span>Reset Defaults</span>
                    </button>
                    <Button
                      size="sm"
                      onClick={() => setIsSettingsOpen(false)}
                      className="text-xs h-7 px-3 bg-indigo-600 hover:bg-indigo-700 text-white"
                    >
                      <span>Apply & Close</span>
                    </Button>
                  </div>
                </div>
              )}
            </div>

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
            {pages.map((page, pageIdx) => {
              const isFirstPage = pageIdx === 0;
              const isLastPage = pageIdx === pages.length - 1;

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
                                : groupBy === "customer"
                                ? "GROUPED BY CUSTOMER / COMPANY"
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
                                ? deptOrdering === "separate"
                                  ? "All (TR & TB Separated)"
                                  : "All (TR & TB)"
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
                              : groupBy === "customer"
                              ? "BY CUSTOMER / COMPANY"
                              : "ALL PARTIES"}{" "}
                            (Dept: {departmentFilter.toUpperCase()})
                          </span>
                          <span className="font-mono text-emerald-800">
                            Grand Total: Rs. {formatNumber(totals.totalAmount)}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Render each section on this page */}
                    {page.sections.map((section, secIdx) => {
                      return (
                        <div
                          key={`${pageIdx}-sec-${secIdx}`}
                          className="report-section-block"
                          style={{
                            marginTop: secIdx > 0 ? "10px" : "0px",
                          }}
                        >
                          {/* Company Banner (shown if Group by Customer is enabled) */}
                          {section.showBanner && (
                            <div
                              className={`company-group-banner ${
                                section.isContinuation ? "continuation" : ""
                              }`}
                            >
                              <div className="flex items-center justify-between w-full">
                                <div className="flex items-center gap-2">
                                  <span className="company-badge">
                                    {section.isContinuation ? "CONT." : "M/S:"}
                                  </span>
                                  <span className="company-name">
                                    {section.companyName}
                                    {section.isContinuation && " (CONTD.)"}
                                  </span>
                                  {!section.isContinuation &&
                                    section.bannerStats?.units?.length > 0 && (
                                      <span className="company-units-tag">
                                        Unit
                                        {section.bannerStats.units.length > 1
                                          ? "s"
                                          : ""}
                                        : {section.bannerStats.units.join(", ")}
                                      </span>
                                    )}
                                </div>
                                <div className="company-stats">
                                  <span>
                                    <b>Slips:</b> {section.bannerStats.count}
                                  </span>
                                  <span className="stats-sep">|</span>
                                  <span>
                                    <b>Total Qty:</b>{" "}
                                    {formatNumber(section.bannerStats.totalQty)}
                                  </span>
                                  <span className="stats-sep">|</span>
                                  <span className="font-mono text-emerald-900 font-bold">
                                    <b>Net:</b> Rs.{" "}
                                    {formatNumber(section.bannerStats.totalAmount)}
                                  </span>
                                </div>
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
                                <th
                                  style={{
                                    width: isPortrait ? "60px" : "68px",
                                    textAlign: "center",
                                  }}
                                >
                                  Challan #
                                </th>

                                {/* Swap Customer column for Unit column when Group by Customer is active */}
                                {groupBy === "customer" ? (
                                  <th
                                    style={{
                                      width: isPortrait ? "55px" : "65px",
                                      textAlign: "center",
                                    }}
                                  >
                                    Unit
                                  </th>
                                ) : (
                                  <th style={{ width: isPortrait ? "95px" : "110px" }}>
                                    Customer / Party
                                  </th>
                                )}

                                <th
                                  style={{
                                    width: isPortrait
                                      ? groupBy === "customer"
                                        ? "130px"
                                        : "110px"
                                      : groupBy === "customer"
                                      ? "165px"
                                      : "140px",
                                  }}
                                >
                                  Style & Design
                                </th>
                                <th
                                  style={{
                                    width: isPortrait
                                      ? groupBy === "customer"
                                        ? "80px"
                                        : "70px"
                                      : groupBy === "customer"
                                      ? "95px"
                                      : "85px",
                                  }}
                                >
                                  Item
                                </th>
                                <th
                                  style={{
                                    minWidth: isPortrait
                                      ? groupBy === "customer"
                                        ? "150px"
                                        : "130px"
                                      : groupBy === "customer"
                                      ? "190px"
                                      : "170px",
                                  }}
                                >
                                  Quantity & Breakdown
                                </th>
                                <th
                                  style={{
                                    width: isPortrait ? "72px" : "80px",
                                    textAlign: "center",
                                  }}
                                >
                                  Bill Status
                                </th>
                                {showAmountCol && (
                                <th style={{ width: "76px", textAlign: "right" }}>
                                  Amount
                                </th>
                                )}
                              </tr>
                            </thead>
                            <tbody>
                              {section.tableRows.length === 0 ? (
                                <tr>
                                  <td
                                    colSpan={showAmountCol ? 11 : 10}
                                    style={{
                                      textAlign: "center",
                                      padding: "30px",
                                      color: "#64748b",
                                    }}
                                  >
                                    No delivery challans recorded for the selected criteria.
                                  </td>
                                </tr>
                              ) : (
                                section.tableRows.map((rowItem, rIdx) => {
                                  // Department Divider Sub-header Row
                                  if (rowItem.type === "dept_divider") {
                                    return (
                                      <tr
                                        key={`dept-${rowItem.dept}-${rIdx}`}
                                        className="dept-divider-row"
                                      >
                                        <td colSpan={showAmountCol ? 11 : 10}>
                                          <div className="flex items-center justify-between px-2">
                                            <span className="font-extrabold uppercase tracking-wider text-[9px] text-slate-900 flex items-center gap-1.5">
                                              <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 inline-block" />
                                              DEPARTMENT:{" "}
                                              {rowItem.dept === "TR"
                                                ? "TR (TOWEL / PRINTING)"
                                                : rowItem.dept === "TB"
                                                ? "TB (TOWEL BLEACHING)"
                                                : rowItem.dept}
                                            </span>
                                            <span className="text-[8.5px] font-mono font-bold text-slate-700">
                                              [{rowItem.count} Slips | Qty:{" "}
                                              {formatNumber(rowItem.qty)} | Rs.{" "}
                                              {formatNumber(rowItem.amount)}]
                                            </span>
                                          </div>
                                        </td>
                                      </tr>
                                    );
                                  }

                                  // Customer Subtotal Row
                                  if (rowItem.type === "subtotal") {
                                    return (
                                      <tr
                                        key={`subtotal-${rIdx}`}
                                        className="customer-subtotal-row"
                                      >
                                        <td
                                          colSpan={showAmountCol ? 5 : 6}
                                          className="text-right font-extrabold uppercase tracking-tight text-slate-800 pr-2"
                                        >
                                          TOTAL FOR {rowItem.companyName}:
                                        </td>
                                        <td
                                          colSpan={showAmountCol ? 4 : 5}
                                          className="font-bold text-slate-700"
                                        >
                                          {rowItem.count} Slips | Total Qty:{" "}
                                          {formatNumber(rowItem.qty)}
                                        </td>
                                        {showAmountCol && (
                                        <>
                                        <td className="text-right font-bold text-slate-700">
                                          Subtotal:
                                        </td>
                                        <td className="text-right font-bold font-mono text-emerald-900">
                                          Rs. {formatNumber(rowItem.amount)}
                                        </td>
                                        </>
                                        )}
                                      </tr>
                                    );
                                  }

                                  // Standard Data Row
                                  const c = rowItem.challan;
                                  const dept = c.department || "TR";
                                  const billTypeVal = c.billType || "Bill Pending";
                                  const isDone = billTypeVal === "Bill Done";
                                  const isCash = billTypeVal === "Cash Payment";
                                  const rowNumber =
                                    groupBy === "customer"
                                      ? rowItem.rowIdx + 1
                                      : (rowItem.globalIdx !== undefined
                                          ? rowItem.globalIdx + 1
                                          : rIdx + 1);

                                  return (
                                    <tr key={c.id || rIdx}>
                                      <td className="text-center font-mono whitespace-nowrap text-slate-500">
                                        {rowNumber}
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

                                      {/* Unit or Customer Column */}
                                      {groupBy === "customer" ? (
                                        <td className="text-center font-mono whitespace-nowrap text-slate-800">
                                          {c.unit ? (
                                            <span className="font-bold text-[8.5px] bg-slate-100 text-slate-800 px-1 py-0.5 rounded border border-slate-300">
                                              {c.unit.toLowerCase().startsWith("unit")
                                                ? c.unit
                                                : `Unit ${c.unit}`}
                                            </span>
                                          ) : (
                                            <span className="text-slate-400 font-medium">
                                              -
                                            </span>
                                          )}
                                        </td>
                                      ) : (
                                        <td
                                          title={formatCustomerWithUnit(
                                            c.customer,
                                            c.unit
                                          )}
                                        >
                                          <div className="report-cell-2lines font-bold text-slate-900">
                                            {clampText(
                                              formatCustomerWithUnit(
                                                c.customer,
                                                c.unit
                                              ),
                                              50
                                            )}
                                          </div>
                                        </td>
                                      )}

                                      <td
                                        title={`${c.design || ""} ${
                                          c.styleNo
                                            ? "(Style: " + c.styleNo + ")"
                                            : ""
                                        }`}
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
                                        {isCash ? (
                                          <span style={{ color: '#065f46', fontWeight: 'bold' }}>
                                            Cash Pay{c.amount ? ` Rs.${c.amount}` : ''}
                                          </span>
                                        ) : isDone ? (
                                          <span>
                                            Bill Done
                                            {c.billNo ? ` (#${c.billNo})` : ""}
                                          </span>
                                        ) : (
                                          <span>Bill Pending</span>
                                        )}
                                      </td>
                                      {showAmountCol && (
                                      <td className="text-right font-mono font-bold whitespace-nowrap text-slate-900">
                                        {c.amount
                                          ? `Rs. ${formatNumber(c.amount)}`
                                          : "-"}
                                      </td>
                                      )}
                                    </tr>
                                  );
                                })
                              )}
                            </tbody>

                            {/* Grand totals rendered on the very last section of the last page */}
                            {section.showGrandTotals && (
                              <tfoot>
                                <tr className="tfoot-totals">
                                  <td
                                    colSpan={showAmountCol ? 6 : 10}
                                    style={{
                                      textAlign: "right",
                                      fontWeight: "bold",
                                    }}
                                  >
                                    GRAND TOTALS: ({totals.totalCount} Slips |
                                    TR: {totals.trCount} | TB: {totals.tbCount}{" "}
                                    | Billed: {totals.billedCount} | Pending:{" "}
                                    {totals.pendingCount})
                                  </td>
                                  {showAmountCol && (
                                  <>
                                  <td
                                    colSpan={4}
                                    style={{
                                      textAlign: "right",
                                      fontWeight: "bold",
                                    }}
                                  >
                                    TOTAL NET AMOUNT:
                                  </td>
                                  <td
                                    style={{ textAlign: "right" }}
                                    className="font-bold font-mono text-slate-900"
                                  >
                                    Rs. {formatNumber(totals.totalAmount)}
                                  </td>
                                  </>
                                  )}
                                </tr>
                              </tfoot>
                            )}
                          </table>
                        </div>
                      );
                    })}
                  </div>

                  {/* Bottom Section: Clean minimal continuation indicator */}
                  <div className="report-bottom-section" style={{ minHeight: "14px", paddingTop: "2px" }}>
                    {!isLastPage && (
                      <div
                        className="report-continuation-note"
                        style={{
                          margin: 0,
                          fontSize: "8px",
                          fontStyle: "italic",
                          textAlign: "right",
                          color: "#64748b",
                        }}
                      >
                        * Continue...
                      </div>
                    )}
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
