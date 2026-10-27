import React, { useState, useMemo, useEffect } from "react";
import {
  Truck,
  PlusCircle,
  FileText,
  DollarSign,
  Printer,
  Trash2,
  Pencil,
  Search,
  RotateCcw,
  ArrowLeft,
  FileSpreadsheet,
  FileDown,
  Calendar,
  Building2,
  Receipt,
  Landmark,
  Wallet,
  CheckCircle2,
  X,
  CreditCard,
  Layers,
  FileCheck,
  ZoomIn,
  ZoomOut,
  Edit3,
  Check,
  Plus,
  ChevronDown,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "../ui/Card";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { Textarea } from "../ui/Textarea";
import { Label } from "../ui/Label";
import { Badge } from "../ui/Badge";
import { paginateReportEntries } from "./reports/ReportPaginationHelper";
import SupplierLedgerReport from "./reports/SupplierLedgerReport";
import InwardChallanBillReport from "./reports/InwardChallanBillReport";
import WeeklyRoznamchaReport from "./reports/WeeklyRoznamchaReport";
import VoucherRegisterReport from "./reports/VoucherRegisterReport";

const MONTH_OPTIONS = [
  { value: "1", label: "January" },
  { value: "2", label: "February" },
  { value: "3", label: "March" },
  { value: "4", label: "April" },
  { value: "5", label: "May" },
  { value: "6", label: "June" },
  { value: "7", label: "July" },
  { value: "8", label: "August" },
  { value: "9", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
];

const YEAR_OPTIONS = [
  { value: "2024", label: "2024" },
  { value: "2025", label: "2025" },
  { value: "2026", label: "2026" },
  { value: "2027", label: "2027" },
  { value: "2028", label: "2028" },
];

/**
 * Searchable Autocomplete Combobox for Supplier Selection
 * Allows typing to search existing suppliers, choosing from dropdown,
 * or typing / adding a brand new company/supplier seamlessly.
 */
function SupplierAutocomplete({
  value,
  onChange,
  suppliers = [],
  supplierProfiles = {},
  onAddSupplier,
  placeholder = "Type to search or enter Supplier / Company Name...",
  required = false,
  className = "",
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState(value || "");
  const wrapperRef = React.useRef(null);

  // Synchronize internal text if external value changes
  useEffect(() => {
    setSearchTerm(value || "");
  }, [value]);

  // Handle click outside to close dropdown
  useEffect(() => {
    function handleClickOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const trimmed = searchTerm.trim();
  const lowerSearch = trimmed.toLowerCase();

  // Filter existing registered suppliers
  const filteredSuppliers = useMemo(() => {
    if (!trimmed) return suppliers;
    return suppliers.filter((s) => s.toLowerCase().includes(lowerSearch));
  }, [suppliers, lowerSearch, trimmed]);

  // Check if current search matches an existing supplier exactly
  const exactMatchExists = suppliers.some(
    (s) => s.toLowerCase() === lowerSearch
  );

  const handleSelect = (name) => {
    setSearchTerm(name);
    onChange(name);
    setIsOpen(false);
  };

  const handleAddNew = (nameToAdd) => {
    const finalName = nameToAdd.trim();
    if (!finalName) return;
    if (onAddSupplier && !suppliers.includes(finalName)) {
      onAddSupplier(finalName);
    }
    setSearchTerm(finalName);
    onChange(finalName);
    setIsOpen(false);
  };

  const handleInputChange = (e) => {
    const newVal = e.target.value;
    setSearchTerm(newVal);
    onChange(newVal);
    if (!isOpen) setIsOpen(true);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      if (filteredSuppliers.length === 1) {
        e.preventDefault();
        handleSelect(filteredSuppliers[0]);
      } else if (trimmed && !exactMatchExists) {
        e.preventDefault();
        handleAddNew(trimmed);
      }
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  return (
    <div ref={wrapperRef} className={`relative w-full ${className}`}>
      <div className="relative flex items-center">
        <Building2
          size={15}
          className="absolute left-2.5 text-muted-foreground pointer-events-none"
        />
        <input
          type="text"
          value={searchTerm}
          onChange={handleInputChange}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          required={required}
          className="w-full pl-8 pr-16 text-xs border border-input rounded-md h-9 bg-background font-semibold focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
        />
        <div className="absolute right-1.5 flex items-center gap-0.5">
          {searchTerm && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                onChange("");
                setIsOpen(true);
              }}
              className="p-1 hover:bg-muted text-muted-foreground hover:text-foreground rounded-full transition-colors"
              title="Clear"
            >
              <X size={13} />
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className="p-1 hover:bg-muted text-muted-foreground hover:text-foreground rounded transition-colors"
            title="Toggle list"
          >
            <ChevronDown
              size={14}
              className={`transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
            />
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="absolute z-50 left-0 right-0 mt-1 max-h-60 overflow-y-auto bg-popover border border-border rounded-md shadow-lg py-1 text-xs animate-in fade-in-50 zoom-in-95">
          {/* Quick Create Prompt if typed name doesn't match existing */}
          {trimmed && !exactMatchExists && (
            <div
              onClick={() => handleAddNew(trimmed)}
              className="px-3 py-2 bg-primary/10 hover:bg-primary/20 text-primary cursor-pointer border-b border-border/50 flex items-center justify-between font-bold transition-colors"
            >
              <div className="flex items-center gap-1.5">
                <Plus size={14} className="text-primary shrink-0" />
                <span>Add "{trimmed}" as New Supplier</span>
              </div>
              <span className="text-[10px] bg-primary text-primary-foreground px-1.5 py-0.5 rounded font-mono uppercase">
                New
              </span>
            </div>
          )}

          {filteredSuppliers.length === 0 && !trimmed && (
            <div className="px-3 py-3 text-center text-muted-foreground italic">
              No registered suppliers found. Type to add a new supplier.
            </div>
          )}

          {filteredSuppliers.length === 0 && trimmed && exactMatchExists && (
            <div className="px-3 py-3 text-center text-muted-foreground italic">
              No matching suppliers found.
            </div>
          )}

          {filteredSuppliers.map((supp) => {
            const isSelected =
              supp.toLowerCase() === (value || "").toLowerCase();
            const prof = supplierProfiles[supp] || {};
            return (
              <div
                key={supp}
                onClick={() => handleSelect(supp)}
                className={`px-3 py-2 cursor-pointer flex items-center justify-between transition-colors ${
                  isSelected
                    ? "bg-primary/15 text-primary font-bold"
                    : "hover:bg-muted/70 text-foreground"
                }`}
              >
                <div className="flex flex-col">
                  <span className="font-semibold text-xs flex items-center gap-1.5">
                    {supp}
                    {isSelected && (
                      <Check size={13} className="text-primary shrink-0" />
                    )}
                  </span>
                  {(prof.phone || prof.contactPerson) && (
                    <span className="text-[10px] text-muted-foreground">
                      {[prof.contactPerson, prof.phone]
                        .filter(Boolean)
                        .join(" • ")}
                    </span>
                  )}
                </div>
                {prof.openingBalance ? (
                  <span className="text-[10px] font-mono font-medium text-muted-foreground">
                    Bal: Rs. {Number(prof.openingBalance).toLocaleString()}{" "}
                    {prof.openingBalanceType || "DR"}
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function SupplierModule({
  suppliers = [],
  supplierEntries = [],
  supplierProfiles = {},
  banks = [],
  settings = {},
  onSaveEntry,
  onDeleteEntry,
  onAddSupplier,
  onDeleteSupplier,
  onSaveSupplierProfile,
  onSaveBank,
  onDeleteBank,
  onPreviewToggle,
}) {
  // Navigation: 'list' (Roznamcha), 'inward' (New Purchase), 'payment' (Record Payment),
  // 'directory' (Suppliers & Opening Balances), 'banks' (Bank Accounts), 'preview' (Reports & Print)
  const [subTab, setSubTab] = useState("list");
  const [editingEntry, setEditingEntry] = useState(null);
  const [formError, setFormError] = useState("");

  // Selected Report Format in Print Center:
  // 'ledger' (Images 3,4,5,6,7), 'challan_summary' (Images 1,2,8), 'roznamcha' (Weekly/All), 'vouchers' (Credit/Debit Register)
  const [reportFormat, setReportFormat] = useState("ledger");

  // Page Orientation: 'portrait' (A4 Portrait - 210mm x 297mm) or 'landscape' (A4 Landscape - 297mm x 210mm)
  const [orientation, setOrientation] = useState("landscape");

  // Interactive Zoom Level (50% to 150%)
  const [zoom, setZoom] = useState(100);

  // In-place Report Editing Mode
  const [isEditMode, setIsEditMode] = useState(false);
  const [reportEdits, setReportEdits] = useState({});

  const handleClearEdits = () => {
    const count = Object.keys(reportEdits).length;
    if (count === 0) return;
    if (
      window.confirm(
        `Are you sure you want to reset and clear all ${count} edited field(s)? Original database data will be restored.`,
      )
    ) {
      setReportEdits({});
    }
  };

  const handleSelectReportFormat = (format) => {
    setReportFormat(format);
    if (format === "challan_summary") {
      setOrientation("portrait");
    } else {
      setOrientation("landscape");
    }
  };

  const changeSubTab = (newTab) => {
    setSubTab(newTab);
    if (onPreviewToggle) {
      onPreviewToggle(newTab === "preview");
    }
  };

  useEffect(() => {
    if (onPreviewToggle) {
      onPreviewToggle(subTab === "preview");
    }
    return () => {
      if (onPreviewToggle) {
        onPreviewToggle(false);
      }
    };
  }, [subTab, onPreviewToggle]);

  // -------------------------------------------------------------
  // FORMS STATE
  // -------------------------------------------------------------
  const createEmptyInwardItem = () => ({
    key: "item_" + Math.random().toString(36).substring(2, 9),
    id: "",
    itemId: "",
    productName: "",
    drumsBalty: "0",
    quantity: "",
    unit: "KG",
    customUnit: "",
    rate: "",
    totalAmount: "",
  });

  const getDefaultInwardForm = () => ({
    id: "",
    entryType: "inward",
    supplierName: "",
    date: new Date().toISOString().split("T")[0],
    billNo: "", // Invoice / Bill # e.g. CST0126-0015
    challanRef: "", // Challan No. REF e.g. C/73, C/75, C/82
    remarks: "",
    items: [createEmptyInwardItem()],
  });

  const defaultInwardForm = getDefaultInwardForm();

  const defaultPaymentForm = {
    id: "",
    entryType: "payment",
    supplierName: "",
    date: new Date().toISOString().split("T")[0],
    voucherNo: "", // e.g. V-000138
    paymentMode: "Cheque", // 'Cheque', 'Bank Transfer', 'Cash', 'Pay Order'
    bankId: "", // Selected bank ID
    bankShortCode: "", // e.g. BAHL, MEBL
    bankName: "", // e.g. Bank AL Habib Limited
    chequeNo: "", // e.g. 11605192
    chequeDate: new Date().toISOString().split("T")[0], // Clearing date
    paidAmount: "",
    narration: "",
    remarks: "",
  };

  const [inwardForm, setInwardForm] = useState(defaultInwardForm);
  const [paymentForm, setPaymentForm] = useState(defaultPaymentForm);

  // Supplier Profile / Opening Balance Modal State
  const [profileModalSupplier, setProfileModalSupplier] = useState(null);
  const [isCreatingNewSupplier, setIsCreatingNewSupplier] = useState(false);
  const [newSupplierName, setNewSupplierName] = useState("");
  const [profileFormData, setProfileFormData] = useState({
    openingBalance: "0",
    openingBalanceDate: "2025-01-01",
    openingBalanceType: "DR",
    phone: "",
    address: "",
    contactPerson: "",
    ntn: "",
  });

  // Bank Modal State
  const [bankModalOpen, setBankModalOpen] = useState(false);
  const [editingBank, setEditingBank] = useState(null);
  const [bankFormData, setBankFormData] = useState({
    id: "",
    name: "",
    shortCode: "",
    accountNo: "",
    branch: "",
  });

  // -------------------------------------------------------------
  // FILTERS STATE
  // -------------------------------------------------------------
  const [search, setSearch] = useState("");
  const [directorySearch, setDirectorySearch] = useState("");
  const [filterSupplier, setFilterSupplier] = useState("");
  const [filterType, setFilterType] = useState("all"); // 'all', 'inward', 'payment'
  const [filterBank, setFilterBank] = useState("all");
  const [datePreset, setDatePreset] = useState("all"); // 'all', 'month', 'this-month', 'single', 'today', 'yesterday', 'this-week', 'custom'
  const [selectedYear, setSelectedYear] = useState("2025");
  const [selectedMonth, setSelectedMonth] = useState("1"); // '1' = January
  const [singleDate, setSingleDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  // Helper: Format Number
  const formatNumber = (num) => {
    if (num === null || num === undefined || isNaN(num)) return "0";
    return Number(num).toLocaleString("en-US");
  };

  // Helper: Format Date
  const formatDateDisplay = (dateStr) => {
    if (!dateStr) return "";
    try {
      const parts = dateStr.split("-");
      if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    } catch (e) {}
    return dateStr;
  };

  // Helper: Verbose Date preview (e.g. 13-Feb-2025) to avoid day/month confusion
  const formatVerboseDate = (dateStr) => {
    if (!dateStr) return "";
    try {
      const parts = dateStr.split("-");
      if (parts.length === 3) {
        const months = [
          "Jan", "Feb", "Mar", "Apr", "May", "Jun",
          "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
        ];
        const mIdx = parseInt(parts[1], 10) - 1;
        const mName = months[mIdx] || parts[1];
        return `${parts[2]}-${mName}-${parts[0]} (${parts[2]}/${parts[1]}/${parts[0]})`;
      }
    } catch (e) {}
    return dateStr;
  };

  const clampText = (str, maxChars = 75, fallback = "-") => {
    if (!str) return fallback;
    const trimmed = String(str).trim();
    if (!trimmed) return fallback;
    if (trimmed.length <= maxChars) return trimmed;
    return trimmed.substring(0, maxChars).trim() + "...";
  };

  // -------------------------------------------------------------
  // OPENING BALANCE CALCULATION FOR SUPPLIERS
  // -------------------------------------------------------------
  // Calculates starting opening balance for any supplier on any given start date
  const getSupplierOpeningBalance = (supplierName, forDateStr = null) => {
    if (!supplierName) return 0;
    const profile = supplierProfiles[supplierName] || {};
    let bal = parseFloat(profile.openingBalance) || 0;
    if (profile.openingBalanceType === "CR") bal = -bal;

    // Roll forward all transactions of this supplier that happened BEFORE forDateStr
    if (forDateStr) {
      supplierEntries.forEach((e) => {
        if (e.supplierName !== supplierName) return;
        if (e.date && e.date < forDateStr) {
          const isPay =
            e.entryType === "payment" ||
            (!e.productName && (parseFloat(e.paidAmount) || 0) > 0);
          if (isPay) {
            bal -= parseFloat(e.paidAmount || e.totalAmount) || 0;
          } else {
            bal += parseFloat(e.totalAmount) || 0;
          }
        }
      });
    }
    return bal;
  };

  // -------------------------------------------------------------
  // DATE FILTER EVALUATION
  // -------------------------------------------------------------
  const isDateInRange = (dateStr) => {
    if (!dateStr) return false;
    if (datePreset === "all") return true;

    if (datePreset === "single") {
      return dateStr === singleDate;
    }

    const targetDate = new Date(dateStr + "T00:00:00");
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (datePreset === "month") {
      const y = targetDate.getFullYear();
      const m = targetDate.getMonth() + 1;
      return y === Number(selectedYear) && m === Number(selectedMonth);
    }
    if (datePreset === "today") return targetDate.getTime() === today.getTime();
    if (datePreset === "yesterday") {
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      return targetDate.getTime() === yesterday.getTime();
    }
    if (datePreset === "this-week") {
      const sevenDaysAgo = new Date(today);
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      return targetDate >= sevenDaysAgo && targetDate <= today;
    }
    if (datePreset === "this-month") {
      return (
        targetDate.getMonth() === today.getMonth() &&
        targetDate.getFullYear() === today.getFullYear()
      );
    }
    if (datePreset === "custom") {
      if (fromDate) {
        const from = new Date(fromDate + "T00:00:00");
        if (targetDate < from) return false;
      }
      if (toDate) {
        const to = new Date(toDate + "T23:59:59");
        if (targetDate > to) return false;
      }
      return true;
    }
    return true;
  };

  // Determine starting date of current filter period for opening balance label
  const periodStartDate = useMemo(() => {
    if (datePreset === "month") {
      return `${selectedYear}-${String(selectedMonth).padStart(2, "0")}-01`;
    }
    if (datePreset === "custom" && fromDate) return fromDate;
    if (datePreset === "single") return singleDate;
    if (datePreset === "today") return new Date().toISOString().split("T")[0];
    if (datePreset === "yesterday") {
      const d = new Date();
      d.setDate(d.getDate() - 1);
      return d.toISOString().split("T")[0];
    }
    if (datePreset === "this-week") {
      const d = new Date();
      d.setDate(d.getDate() - 7);
      return d.toISOString().split("T")[0];
    }
    if (datePreset === "this-month") {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
    }
    // Default or 'all'
    const profile = filterSupplier ? supplierProfiles[filterSupplier] : null;
    return profile?.openingBalanceDate || "2025-01-01";
  }, [
    datePreset,
    selectedYear,
    selectedMonth,
    fromDate,
    singleDate,
    filterSupplier,
    supplierProfiles,
  ]);

  // Determine end date of current filter period for report header
  const effectiveToDate = useMemo(() => {
    if (datePreset === "month") {
      const lastDay = new Date(
        Number(selectedYear),
        Number(selectedMonth),
        0,
      ).getDate();
      return `${selectedYear}-${String(selectedMonth).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
    }
    if (datePreset === "this-month") {
      const d = new Date();
      const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
    }
    if (datePreset === "single") return singleDate;
    if (datePreset === "today") return new Date().toISOString().split("T")[0];
    if (datePreset === "yesterday") {
      const d = new Date();
      d.setDate(d.getDate() - 1);
      return d.toISOString().split("T")[0];
    }
    if (datePreset === "this-week") {
      return new Date().toISOString().split("T")[0];
    }
    if (datePreset === "custom" && toDate) return toDate;
    return toDate || new Date().toISOString().split("T")[0];
  }, [datePreset, selectedYear, selectedMonth, singleDate, toDate]);

  // -------------------------------------------------------------
  // DATA FILTERING & LEDGER BALANCE ENGINE
  // -------------------------------------------------------------
  const { filteredEntries, stats, supplierSummaryList } = useMemo(() => {
    // 1. Filter entries
    const list = supplierEntries.filter((entry) => {
      const isPayment =
        entry.entryType === "payment" ||
        (!entry.productName && (parseFloat(entry.paidAmount) || 0) > 0);
      const eType = isPayment ? "payment" : "inward";

      if (filterType !== "all" && filterType !== eType) return false;
      if (filterSupplier && entry.supplierName !== filterSupplier) return false;
      if (filterBank !== "all") {
        const entryBank = entry.bankShortCode || entry.bankName || "";
        if (entryBank !== filterBank) return false;
      }
      if (!isDateInRange(entry.date)) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const match =
          (entry.supplierName || "").toLowerCase().includes(q) ||
          (entry.productName || "").toLowerCase().includes(q) ||
          (entry.billNo || "").toLowerCase().includes(q) ||
          (entry.voucherNo || "").toLowerCase().includes(q) ||
          (entry.receiptNo || "").toLowerCase().includes(q) ||
          (entry.challanRef || "").toLowerCase().includes(q) ||
          (entry.chequeNo || "").toLowerCase().includes(q) ||
          (entry.bankShortCode || "").toLowerCase().includes(q) ||
          (entry.bankName || "").toLowerCase().includes(q) ||
          (entry.paymentMode || "").toLowerCase().includes(q) ||
          (entry.remarks || "").toLowerCase().includes(q) ||
          (entry.narration || "").toLowerCase().includes(q);
        if (!match) return false;
      }

      return true;
    });

    // 2. Sort chronologically for ledger
    const sorted = [...list].sort(
      (a, b) => new Date(a.date) - new Date(b.date),
    );

    // Calculate effective opening balance for the selected supplier
    const openingBal = filterSupplier
      ? getSupplierOpeningBalance(
          filterSupplier,
          datePreset === "all" ? null : periodStartDate,
        )
      : 0;

    let running = openingBal;
    let totalPurchases = 0;
    let totalPaid = 0;

    const withBalance = sorted.map((e, idx) => {
      const isPayment =
        e.entryType === "payment" ||
        (!e.productName && (parseFloat(e.paidAmount) || 0) > 0);
      const inwardVal = isPayment ? 0 : parseFloat(e.totalAmount) || 0;
      const paidVal = isPayment
        ? parseFloat(e.paidAmount || e.totalAmount) || 0
        : parseFloat(e.paidAmount) || 0;

      totalPurchases += inwardVal;
      totalPaid += paidVal;
      running += inwardVal - paidVal;

      // Extract cheque & bank details for narration / details column
      const bankCode =
        e.bankShortCode ||
        (e.bankName ? e.bankName.substring(0, 4).toUpperCase() : "");
      const chq = e.chequeNo || e.receiptNo || "";
      const clrDate = e.chequeDate ? formatDateDisplay(e.chequeDate) : "";

      let detailsCol = "";
      if (isPayment) {
        if (e.details) {
          detailsCol = e.details;
        } else if (chq || bankCode) {
          detailsCol =
            `${chq ? chq + " " : ""}${bankCode}${clrDate ? "-" + clrDate : ""}`.trim();
        } else {
          detailsCol = e.paymentMode || "Cash";
        }
      } else {
        if (e.challanRef) {
          detailsCol = e.challanRef.toLowerCase().includes("challan")
            ? e.challanRef
            : `M.Challan No. ${e.challanRef}`;
        } else if (e.details) {
          detailsCol = e.details;
        } else if (e.billNo) {
          detailsCol = `Bill: ${e.billNo}`;
        } else {
          detailsCol = "-";
        }
      }

      let narrationCol = e.narration || "";
      if (!narrationCol) {
        if (isPayment) {
          narrationCol = `CHQ RCVD/ISSUED FROM MODERN (${e.paymentMode || "Cheque"}${chq ? " #: " + chq : ""}${bankCode ? " " + bankCode : ""})`;
        } else {
          narrationCol = `SALES INVOICE NO ${e.billNo || "REF"}, CLIENT: MODERN SCREEN PRINT`;
        }
      }

      const voucherDisplay =
        e.voucherNo ||
        e.billNo ||
        (isPayment
          ? `V-${String(1000 + idx).padStart(6, "0")}`
          : `INV-${String(2000 + idx).padStart(6, "0")}`);

      return {
        ...e,
        postingNo: e.postingNo || idx + 1,
        isPayment,
        inwardVal,
        paidVal,
        runningBalance: running,
        detailsCol,
        narrationCol,
        voucherDisplay,
      };
    });

    // 3. Compute per-supplier summary directory metrics
    const suppMap = {};
    suppliers.forEach((s) => {
      const prof = supplierProfiles[s] || {};
      const initialOpBal = parseFloat(prof.openingBalance) || 0;
      suppMap[s] = {
        name: s,
        openingBalance: initialOpBal,
        openingBalanceDate: prof.openingBalanceDate || "2025-01-01",
        openingBalanceType: prof.openingBalanceType || "DR",
        phone: prof.phone || "",
        address: prof.address || "",
        contactPerson: prof.contactPerson || "",
        totalPurchases: 0,
        totalPaid: 0,
        currentBalance:
          initialOpBal * (prof.openingBalanceType === "CR" ? -1 : 1),
      };
    });

    supplierEntries.forEach((e) => {
      if (!suppMap[e.supplierName]) {
        suppMap[e.supplierName] = {
          name: e.supplierName,
          openingBalance: 0,
          openingBalanceDate: "2025-01-01",
          openingBalanceType: "DR",
          phone: "",
          address: "",
          contactPerson: "",
          totalPurchases: 0,
          totalPaid: 0,
          currentBalance: 0,
        };
      }
      const isPay =
        e.entryType === "payment" ||
        (!e.productName && (parseFloat(e.paidAmount) || 0) > 0);
      const inVal = isPay ? 0 : parseFloat(e.totalAmount) || 0;
      const pdVal = isPay
        ? parseFloat(e.paidAmount || e.totalAmount) || 0
        : parseFloat(e.paidAmount) || 0;

      suppMap[e.supplierName].totalPurchases += inVal;
      suppMap[e.supplierName].totalPaid += pdVal;
      suppMap[e.supplierName].currentBalance += inVal - pdVal;
    });

    return {
      filteredEntries: withBalance,
      stats: {
        openingBalance: openingBal,
        totalPurchases,
        totalPaid,
        netBalance: openingBal + totalPurchases - totalPaid,
      },
      supplierSummaryList: Object.values(suppMap),
    };
  }, [
    supplierEntries,
    suppliers,
    supplierProfiles,
    search,
    filterSupplier,
    filterType,
    filterBank,
    datePreset,
    singleDate,
    fromDate,
    toDate,
    periodStartDate,
  ]);

  // -------------------------------------------------------------
  // LEDGER REPORT AGGREGATION (FORMAT 1)
  // -------------------------------------------------------------
  // Combines individual delivery challans of the same bill / date into a single ledger transaction row
  // with auto-generated Details listing all challans and total debit sum, exactly as requested.
  const ledgerGroupedEntries = useMemo(() => {
    if (filteredEntries.length === 0) return [];

    const openingBal = stats.openingBalance || 0;
    const groups = [];
    let currentInwardGroup = null;

    for (const e of filteredEntries) {
      if (e.isPayment) {
        if (currentInwardGroup) {
          groups.push(currentInwardGroup);
          currentInwardGroup = null;
        }
        groups.push({
          ...e,
          isGroup: false,
        });
      } else {
        // Group transactions by date (and same bill/voucher) so each day appears as its own distinct row
        const groupKey = `${e.supplierName}_${e.date}_${e.billNo || e.voucherNo || ""}`;
        if (currentInwardGroup && currentInwardGroup.groupKey === groupKey) {
          currentInwardGroup.inwardVal += e.inwardVal;
          if (
            e.challanRef &&
            !currentInwardGroup.challanRefs.includes(e.challanRef)
          ) {
            currentInwardGroup.challanRefs.push(e.challanRef);
          }
          currentInwardGroup.subItems.push(e);
        } else {
          if (currentInwardGroup) {
            groups.push(currentInwardGroup);
          }
          currentInwardGroup = {
            id: `grp_${e.date}_${e.billNo || e.voucherNo || e.id}`,
            groupKey,
            supplierName: e.supplierName,
            date: e.date,
            billNo: e.billNo,
            voucherNo: e.voucherNo || e.billNo,
            postingNo: e.postingNo,
            isPayment: false,
            voucherDisplay: e.voucherDisplay || e.voucherNo || e.billNo,
            inwardVal: e.inwardVal,
            paidVal: 0,
            challanRefs: e.challanRef ? [e.challanRef] : [],
            subItems: [e],
          };
        }
      }
    }
    if (currentInwardGroup) {
      groups.push(currentInwardGroup);
    }

    let running = openingBal;
    return groups.map((g, idx) => {
      running += g.inwardVal - g.paidVal;
      let detailsCol = g.detailsCol || "";
      if (!g.isPayment) {
        if (g.challanRefs && g.challanRefs.length > 0) {
          const formatted = g.challanRefs.map((c) =>
            c.startsWith("C/") || c.startsWith("SR") ? c : `C/${c}`,
          );
          detailsCol = `M.Challan No. ${formatted.join(", ")}`;
        } else {
          detailsCol = g.billNo ? `Bill: ${g.billNo}` : "-";
        }
      }
      return {
        ...g,
        postingNo: g.postingNo || idx + 1,
        runningBalance: running,
        detailsCol,
      };
    });
  }, [filteredEntries, stats.openingBalance]);

  // -------------------------------------------------------------
  // PAGINATION ENGINE FOR MULTI-PAGE PRINT (PORTRAIT & LANDSCAPE)
  // -------------------------------------------------------------
  const isPortrait = orientation === "portrait";

  // Smart Page Budget calculated with exact row height and header allocations
  const pages = useMemo(() => {
    const targetList =
      reportFormat === "ledger" ? ledgerGroupedEntries : filteredEntries;
    return paginateReportEntries({
      reportFormat,
      entries: targetList,
      isPortrait,
    });
  }, [filteredEntries, ledgerGroupedEntries, reportFormat, isPortrait]);

  // -------------------------------------------------------------
  // FORM HANDLERS (INWARD & PAYMENT)
  // -------------------------------------------------------------
  const handleStartEdit = (entry) => {
    setEditingEntry(entry);
    const isPayment =
      entry.entryType === "payment" ||
      (!entry.productName && (parseFloat(entry.paidAmount) || 0) > 0);

    if (isPayment) {
      setPaymentForm({
        id: entry.id,
        entryType: "payment",
        supplierName: entry.supplierName || "",
        date: entry.date || new Date().toISOString().split("T")[0],
        voucherNo: entry.voucherNo || entry.billNo || "",
        paymentMode: entry.paymentMode || "Cheque",
        bankId: entry.bankId || "",
        bankShortCode: entry.bankShortCode || "",
        bankName: entry.bankName || "",
        chequeNo: entry.chequeNo || entry.receiptNo || "",
        chequeDate:
          entry.chequeDate ||
          entry.date ||
          new Date().toISOString().split("T")[0],
        paidAmount: entry.paidAmount || entry.totalAmount || "",
        narration: entry.narration || "",
        remarks: entry.remarks || "",
      });
      changeSubTab("payment");
    } else {
      const standardUnits = [
        "KG",
        "Meters",
        "Rolls",
        "Bags",
        "Cartons",
        "Pcs",
        "Liters",
      ];
      const isStandard = standardUnits.includes(entry.unit);
      setInwardForm({
        id: entry.id,
        entryType: "inward",
        supplierName: entry.supplierName || "",
        date: entry.date || new Date().toISOString().split("T")[0],
        billNo: entry.billNo || "",
        challanRef: entry.challanRef || "",
        remarks: entry.remarks || "",
        items: [
          {
            key: "item_edit_" + (entry.id || "1"),
            id: entry.id,
            itemId: entry.itemId || "",
            productName: entry.productName || "",
            drumsBalty: entry.drumsBalty !== undefined && entry.drumsBalty !== null ? String(entry.drumsBalty) : "0",
            quantity: entry.quantity !== undefined && entry.quantity !== null ? String(entry.quantity) : "",
            unit: isStandard ? entry.unit || "KG" : "Custom",
            customUnit: isStandard ? "" : entry.unit || "",
            rate: entry.rate !== undefined && entry.rate !== null ? String(entry.rate) : "",
            totalAmount: entry.totalAmount !== undefined && entry.totalAmount !== null ? String(entry.totalAmount) : "",
          },
        ],
      });
      changeSubTab("inward");
    }
  };

  // Dynamic Product Suggestions based on past inward entries
  const suggestedProducts = useMemo(() => {
    const supplier = inwardForm.supplierName?.trim();
    const productsMap = new Map();

    supplierEntries.forEach((e) => {
      const pName = e.productName?.trim();
      if (!pName || e.entryType === "payment" || pName.toLowerCase().startsWith("payment (")) {
        return;
      }

      const isCurrentSupplier =
        supplier && e.supplierName?.trim().toLowerCase() === supplier.toLowerCase();

      if (!productsMap.has(pName)) {
        productsMap.set(pName, {
          name: pName,
          isCurrentSupplier,
          itemId: e.itemId || "",
          unit: e.unit || "",
          rate: e.rate || "",
          count: 1,
        });
      } else {
        const existing = productsMap.get(pName);
        existing.count += 1;
        if (isCurrentSupplier) existing.isCurrentSupplier = true;
        if (!existing.itemId && e.itemId) existing.itemId = e.itemId;
        if (!existing.rate && e.rate) existing.rate = e.rate;
        if (!existing.unit && e.unit) existing.unit = e.unit;
      }
    });

    const list = Array.from(productsMap.values());

    // Sort: current supplier's products first, then by frequency, then alphabetically
    list.sort((a, b) => {
      if (a.isCurrentSupplier && !b.isCurrentSupplier) return -1;
      if (!a.isCurrentSupplier && b.isCurrentSupplier) return 1;
      if (b.count !== a.count) return b.count - a.count;
      return a.name.localeCompare(b.name);
    });

    return list;
  }, [supplierEntries, inwardForm.supplierName]);

  const handleSelectProduct = (index, productName) => {
    const found = suggestedProducts.find(
      (p) => p.name.toLowerCase() === (productName || "").trim().toLowerCase(),
    );

    setInwardForm((prev) => {
      const nextItems = [...(prev.items || [])];
      const item = { ...(nextItems[index] || createEmptyInwardItem()), productName };
      if (found) {
        if (!item.itemId && found.itemId) {
          item.itemId = found.itemId;
        }
        if ((!item.unit || item.unit === "KG") && found.unit) {
          item.unit = found.unit;
        }
        if (!item.rate && found.rate) {
          item.rate = String(found.rate);
          const q = parseFloat(item.quantity) || 0;
          const r = parseFloat(found.rate) || 0;
          if (q > 0 && r > 0) {
            item.totalAmount = String(Math.round(q * r));
          }
        }
      }
      nextItems[index] = item;
      return { ...prev, items: nextItems };
    });
  };

  const handleUpdateInwardItem = (index, patch) => {
    setInwardForm((prev) => {
      const nextItems = [...(prev.items || [])];
      nextItems[index] = { ...nextItems[index], ...patch };
      return { ...prev, items: nextItems };
    });
  };

  const handleAddInwardItem = () => {
    setInwardForm((prev) => ({
      ...prev,
      items: [...(prev.items || []), createEmptyInwardItem()],
    }));
  };

  const handleRemoveInwardItem = (index) => {
    setInwardForm((prev) => {
      if ((prev.items || []).length <= 1) return prev;
      return {
        ...prev,
        items: prev.items.filter((_, i) => i !== index),
      };
    });
  };

  const inwardItemsTotals = useMemo(() => {
    const items = inwardForm.items || [];
    let totalQty = 0;
    let totalAmount = 0;
    let totalDrums = 0;
    items.forEach((it) => {
      totalQty += parseFloat(it.quantity) || 0;
      totalAmount += parseFloat(it.totalAmount) || 0;
      totalDrums += parseFloat(it.drumsBalty) || 0;
    });
    return {
      count: items.length,
      totalQty,
      totalAmount,
      totalDrums,
    };
  }, [inwardForm.items]);

  // Dynamic Challan and Bill Suggestions based on past entries for selected supplier
  const suggestedChallans = useMemo(() => {
    const supplier = inwardForm.supplierName?.trim().toLowerCase();
    if (!supplier) return [];
    const map = new Map();
    supplierEntries.forEach((e) => {
      if (
        e.supplierName?.trim().toLowerCase() === supplier &&
        e.challanRef?.trim()
      ) {
        const c = e.challanRef.trim();
        if (!map.has(c)) {
          map.set(c, {
            challanRef: c,
            billNo: e.billNo || "",
            date: e.date || "",
          });
        }
      }
    });
    return Array.from(map.values());
  }, [supplierEntries, inwardForm.supplierName]);

  const suggestedBills = useMemo(() => {
    const supplier = inwardForm.supplierName?.trim().toLowerCase();
    if (!supplier) return [];
    const map = new Map();
    supplierEntries.forEach((e) => {
      if (
        e.supplierName?.trim().toLowerCase() === supplier &&
        e.billNo?.trim()
      ) {
        const b = e.billNo.trim();
        if (!map.has(b)) {
          map.set(b, {
            billNo: b,
            date: e.date || "",
          });
        }
      }
    });
    return Array.from(map.values());
  }, [supplierEntries, inwardForm.supplierName]);

  const handleSelectChallan = (challanVal) => {
    const match = suggestedChallans.find(
      (c) => c.challanRef.toLowerCase() === challanVal.trim().toLowerCase(),
    );
    const next = { ...inwardForm, challanRef: challanVal };
    if (match) {
      if (!inwardForm.billNo && match.billNo) {
        next.billNo = match.billNo;
      }
      if (
        match.date &&
        (!inwardForm.date ||
          inwardForm.date === new Date().toISOString().split("T")[0])
      ) {
        next.date = match.date;
      }
    }
    setInwardForm(next);
  };

  const handleSelectBill = (billVal) => {
    const match = suggestedBills.find(
      (b) => b.billNo.toLowerCase() === billVal.trim().toLowerCase(),
    );
    const next = { ...inwardForm, billNo: billVal };
    if (match) {
      if (
        match.date &&
        (!inwardForm.date ||
          inwardForm.date === new Date().toISOString().split("T")[0])
      ) {
        next.date = match.date;
      }
    }
    setInwardForm(next);
  };

  const handleSubmitInward = (e) => {
    e.preventDefault();
    const sName = inwardForm.supplierName?.trim();
    if (!sName) {
      setFormError("Please select or enter Supplier / Company Name");
      return;
    }
    if (!inwardForm.date) {
      setFormError("Please select Inward Date");
      return;
    }

    const items = inwardForm.items || [];
    if (items.length === 0) {
      setFormError("Please add at least one item");
      return;
    }

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (!it.productName || !it.productName.trim()) {
        setFormError(
          `Item #${i + 1}: Please enter Product Description (e.g. SUPER WHITE, FLOCK GELL)`
        );
        return;
      }
      if (!it.quantity || parseFloat(it.quantity) <= 0) {
        setFormError(
          `Item #${i + 1} (${it.productName}): Please enter valid Quantity`
        );
        return;
      }
    }

    // Auto-register new supplier if not already in registered list
    if (onAddSupplier && !suppliers.includes(sName)) {
      onAddSupplier(sName);
    }

    const detailsStr = inwardForm.challanRef
      ? inwardForm.challanRef.toLowerCase().includes("challan")
        ? inwardForm.challanRef
        : `M.Challan No. ${inwardForm.challanRef}`
      : "";

    const payloads = items.map((it) => {
      const finalUnit =
        it.unit === "Custom"
          ? (it.customUnit || "").trim() || "Unit"
          : it.unit || "KG";

      const q = parseFloat(it.quantity) || 0;
      const r = parseFloat(it.rate) || 0;
      const total = parseFloat(it.totalAmount) || q * r;

      return {
        id: editingEntry && it.id ? it.id : undefined,
        supplierName: sName,
        entryType: "inward",
        date: inwardForm.date,
        billNo: inwardForm.billNo ? inwardForm.billNo.trim() : "",
        challanRef: inwardForm.challanRef ? inwardForm.challanRef.trim() : "",
        remarks: inwardForm.remarks ? inwardForm.remarks.trim() : "",
        itemId: it.itemId ? it.itemId.trim() : "",
        productName: it.productName.trim(),
        drumsBalty: it.drumsBalty || "0",
        quantity: q,
        unit: finalUnit,
        rate: r,
        totalAmount: total,
        paidAmount: 0,
        details: detailsStr,
      };
    });

    if (editingEntry) {
      onSaveEntry(payloads[0]);
    } else {
      onSaveEntry(payloads);
    }

    setInwardForm(getDefaultInwardForm());
    setEditingEntry(null);
    setFormError("");
    changeSubTab("list");
  };

  const handleSubmitPayment = (e) => {
    e.preventDefault();
    const sName = paymentForm.supplierName.trim();
    if (!sName) {
      setFormError("Please select or enter Supplier / Company Name");
      return;
    }
    if (!paymentForm.paidAmount || parseFloat(paymentForm.paidAmount) <= 0) {
      setFormError("Please enter valid Paid Amount");
      return;
    }

    // Auto-register new supplier if not already in registered list
    if (onAddSupplier && !suppliers.includes(sName)) {
      onAddSupplier(sName);
    }

    const paid = parseFloat(paymentForm.paidAmount) || 0;
    const bankObj = banks.find((b) => b.id === paymentForm.bankId) || {};
    const shortCode = paymentForm.bankShortCode || bankObj.shortCode || "";
    const bName = paymentForm.bankName || bankObj.name || "";

    // Auto-generate standard narration if left empty
    let narr = paymentForm.narration.trim();
    if (!narr) {
      if (paymentForm.paymentMode === "Cheque") {
        narr = `CHQ RCVD/ISSUED FROM MODERN (Cheque # ${paymentForm.chequeNo || "N/A"}${shortCode ? " " + shortCode : ""})`;
      } else if (paymentForm.paymentMode === "Bank Transfer") {
        narr = `BANK TRANSFER VIA ${shortCode || bName || "ONLINE"}${paymentForm.chequeNo ? " REF: " + paymentForm.chequeNo : ""}`;
      } else {
        narr = `CASH RCVD/PAID TO ${paymentForm.supplierName}`;
      }
    }

    const payload = {
      ...paymentForm,
      supplierName: sName,
      entryType: "payment",
      bankShortCode: shortCode,
      bankName: bName,
      productName: `Payment (${paymentForm.paymentMode || "Cash"})`,
      quantity: 0,
      rate: 0,
      totalAmount: 0,
      paidAmount: paid,
      unit: "",
      narration: narr,
      billNo: paymentForm.voucherNo || paymentForm.chequeNo || "",
    };

    onSaveEntry(payload);
    setPaymentForm(defaultPaymentForm);
    setEditingEntry(null);
    setFormError("");
    changeSubTab("list");
  };

  // -------------------------------------------------------------
  // SUPPLIER PROFILE & OPENING BALANCE HANDLERS
  // -------------------------------------------------------------
  const handleOpenProfileModal = (supplierName) => {
    setIsCreatingNewSupplier(false);
    setNewSupplierName("");
    setProfileModalSupplier(supplierName);
    const existing = supplierProfiles[supplierName] || {};
    setProfileFormData({
      openingBalance:
        existing.openingBalance !== undefined
          ? String(existing.openingBalance)
          : "0",
      openingBalanceDate: existing.openingBalanceDate || "2025-01-01",
      openingBalanceType: existing.openingBalanceType || "DR",
      phone: existing.phone || "",
      address: existing.address || "",
      contactPerson: existing.contactPerson || "",
      ntn: existing.ntn || "",
    });
  };

  const handleOpenNewSupplierModal = () => {
    setIsCreatingNewSupplier(true);
    setNewSupplierName("");
    setProfileModalSupplier("NEW");
    setProfileFormData({
      openingBalance: "0",
      openingBalanceDate: new Date().toISOString().split("T")[0],
      openingBalanceType: "DR",
      phone: "",
      address: "",
      contactPerson: "",
      ntn: "",
    });
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    if (isCreatingNewSupplier) {
      const sName = newSupplierName.trim();
      if (!sName) {
        alert("Please enter Supplier / Company Name");
        return;
      }
      if (onAddSupplier && !suppliers.includes(sName)) {
        onAddSupplier(sName);
      }
      if (onSaveSupplierProfile) {
        onSaveSupplierProfile(sName, {
          ...profileFormData,
          openingBalance: parseFloat(profileFormData.openingBalance) || 0,
        });
      }
    } else {
      if (!profileModalSupplier) return;
      if (onSaveSupplierProfile) {
        onSaveSupplierProfile(profileModalSupplier, {
          ...profileFormData,
          openingBalance: parseFloat(profileFormData.openingBalance) || 0,
        });
      }
    }
    setProfileModalSupplier(null);
    setIsCreatingNewSupplier(false);
    setNewSupplierName("");
  };

  // -------------------------------------------------------------
  // BANK ACCOUNTS HANDLERS
  // -------------------------------------------------------------
  const handleOpenBankModal = (bank = null) => {
    if (bank) {
      setEditingBank(bank);
      setBankFormData({
        id: bank.id,
        name: bank.name || "",
        shortCode: bank.shortCode || "",
        accountNo: bank.accountNo || "",
        branch: bank.branch || "",
      });
    } else {
      setEditingBank(null);
      setBankFormData({
        id: "",
        name: "",
        shortCode: "",
        accountNo: "",
        branch: "",
      });
    }
    setBankModalOpen(true);
  };

  const handleSaveBankForm = (e) => {
    e.preventDefault();
    if (!bankFormData.name.trim()) return;
    if (onSaveBank) {
      onSaveBank({
        ...bankFormData,
        shortCode: (bankFormData.shortCode || bankFormData.name.substring(0, 4))
          .toUpperCase()
          .trim(),
      });
    }
    setBankModalOpen(false);
  };

  // -------------------------------------------------------------
  // PRINT & EXPORT HANDLERS (PORTRAIT & LANDSCAPE AWARE)
  // -------------------------------------------------------------
  const handlePrint = () => {
    document.body.classList.remove("printing-slip");
    if (isPortrait) {
      document.body.classList.add("print-portrait");
    } else {
      document.body.classList.remove("print-portrait");
    }
    if (window.api && window.api.printPage) {
      window.api.printPage({ landscape: !isPortrait, pageSize: "A4" });
    } else {
      window.print();
    }
  };

  const handleSavePDF = async () => {
    document.body.classList.remove("printing-slip");
    if (isPortrait) {
      document.body.classList.add("print-portrait");
    } else {
      document.body.classList.remove("print-portrait");
    }

    let titlePrefix = "Supplier";
    if (reportFormat === "ledger") {
      titlePrefix = filterSupplier
        ? `Ledger_${filterSupplier.replace(/[^a-zA-Z0-9_-]/g, "_")}`
        : "Suppliers_Ledger";
    } else if (reportFormat === "challan_summary") {
      titlePrefix = `Challan_Summary_${filterSupplier ? filterSupplier.replace(/[^a-zA-Z0-9_-]/g, "_") : "Bill"}`;
    } else if (reportFormat === "roznamcha") {
      titlePrefix = "Suppliers_Weekly_Roznamcha";
    } else {
      titlePrefix = "Suppliers_Voucher_Register";
    }
    const safeTitle = `${titlePrefix}_${new Date().toISOString().split("T")[0]}.pdf`;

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
    } finally {
      document.body.classList.remove("print-portrait");
    }
  };

  const handleExportExcel = async () => {
    if (filteredEntries.length === 0) {
      alert("No records available to export.");
      return;
    }

    const sourceList =
      reportFormat === "ledger" ? ledgerGroupedEntries : filteredEntries;
    const rows = sourceList.map((e, idx) => {
      if (reportFormat === "challan_summary") {
        const pName =
          reportEdits[`${e.id}_productName`] ??
          (e.productName || (e.isPayment ? "Payment Cleared" : "-"));
        const cRef =
          reportEdits[`${e.id}_challanRef`] ??
          (e.challanRef || e.billNo || "-");
        const rVal =
          reportEdits[`${e.id}_rate`] ??
          (e.isPayment || !e.rate ? "-" : formatNumber(e.rate));
        const dVal = reportEdits[`${e.id}_drumsBalty`] ?? (e.drumsBalty || "0");
        const qVal =
          reportEdits[`${e.id}_quantity`] ??
          (e.isPayment ? "-" : formatNumber(e.quantity));
        const amt =
          reportEdits[`${e.id}_amount`] ??
          (e.inwardVal
            ? formatNumber(e.inwardVal)
            : e.isPayment
              ? `(Rs. ${formatNumber(e.paidVal)})`
              : "-");

        return {
          "S.No": idx + 1,
          Date: e.date || "",
          "Item ID": reportEdits[`${e.id}_itemId`] ?? (e.itemId || ""),
          Description: pName,
          "Challan No(s).": cRef,
          "Price Per KG": rVal,
          "Drums / Balty": dVal,
          "Total KGs": qVal,
          "Net Amount": amt,
        };
      }

      const det = reportEdits[`${e.id}_details`] ?? (e.detailsCol || "");
      const deb = reportEdits[`${e.id}_debit`] ?? (e.inwardVal || 0);
      const crd = reportEdits[`${e.id}_credit`] ?? (e.paidVal || 0);
      const bal =
        reportEdits[`${e.id}_balance`] ??
        (e.runningBalance !== undefined ? `${e.runningBalance} DR` : "");

      return {
        "Posting #": reportEdits[`${e.id}_postingNo`] ?? e.postingNo,
        "Voucher #": reportEdits[`${e.id}_voucherDisplay`] ?? e.voucherDisplay,
        Date: e.date || "",
        Type: e.isPayment ? "Credit Note (Payment)" : "Debit Note (Inward)",
        "Supplier / Party": e.supplierName || "",
        Details: det,
        "Debit (Inward Rs.)": deb,
        "Credit (Paid Rs.)": crd,
        "Running Balance (Rs.)": bal,
      };
    });

    if (window.api && window.api.exportExcel) {
      const res = await window.api.exportExcel({
        title: filterSupplier
          ? `${filterSupplier}_${reportFormat === "challan_summary" ? "Challan_Bill" : "Statement"}`
          : "Suppliers_Statement",
        rows,
      });
      if (res.success) {
        alert("Excel file saved: " + res.filePath);
      }
    }
  };

  const periodLabel = useMemo(() => {
    if (datePreset === "all") return "All Recorded Dates";
    if (datePreset === "month") {
      const monthObj = MONTH_OPTIONS.find(
        (m) => m.value === String(selectedMonth),
      );
      const mName = monthObj ? monthObj.label : `Month ${selectedMonth}`;
      const lastDay = new Date(
        Number(selectedYear),
        Number(selectedMonth),
        0,
      ).getDate();
      const sDate = `01/${String(selectedMonth).padStart(2, "0")}/${selectedYear}`;
      const eDate = `${String(lastDay).padStart(2, "0")}/${String(selectedMonth).padStart(2, "0")}/${selectedYear}`;
      return `${mName} ${selectedYear} (${sDate} To ${eDate})`;
    }
    if (datePreset === "this-month") return "This Month";
    if (datePreset === "single")
      return `Date: ${formatDateDisplay(singleDate)}`;
    if (datePreset === "today") return "Today";
    if (datePreset === "yesterday") return "Yesterday";
    if (datePreset === "this-week") return "This Week / Past 7 Days";
    if (datePreset === "custom") {
      const f = fromDate ? formatDateDisplay(fromDate) : "Start";
      const t = toDate ? formatDateDisplay(toDate) : "Present";
      return `${f} to ${t}`;
    }
    return "All Dates";
  }, [datePreset, selectedYear, selectedMonth, singleDate, fromDate, toDate]);

  // Timestamp for report header
  const todayStr = useMemo(() => {
    const d = new Date();
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    const time = d.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    return `${day}/${month}/${year} ${time}`;
  }, []);

  // -------------------------------------------------------------
  // IN-PLACE EDITABLE TEXT HELPER
  // -------------------------------------------------------------
  const EditableText = ({
    editKey,
    value,
    className = "",
    style = {},
    as: Comp = "span",
  }) => {
    const currentVal =
      reportEdits[editKey] !== undefined
        ? reportEdits[editKey]
        : value !== null && value !== undefined
          ? String(value)
          : "";

    if (!isEditMode) {
      return (
        <Comp className={className} style={style}>
          {currentVal}
        </Comp>
      );
    }

    const isEdited = reportEdits[editKey] !== undefined;

    return (
      <Comp
        contentEditable
        suppressContentEditableWarning
        className={`${className} cursor-text transition-colors duration-150 ${
          isEdited
            ? "bg-amber-100/80 text-slate-950 font-bold rounded px-0.5"
            : "hover:bg-slate-100/90 focus:bg-amber-50/70 rounded px-0.5"
        }`}
        style={{
          ...style,
          outline: "none",
          border: "none",
          display: Comp === "span" ? "inline-block" : undefined,
        }}
        onBlur={(e) => {
          const newVal = e.currentTarget.innerText;
          if (newVal !== String(value || "")) {
            setReportEdits((prev) => ({ ...prev, [editKey]: newVal }));
          } else if (reportEdits[editKey] !== undefined) {
            setReportEdits((prev) => {
              const copy = { ...prev };
              delete copy[editKey];
              return copy;
            });
          }
        }}
        title="Directly editable text"
      >
        {currentVal}
      </Comp>
    );
  };

  // -------------------------------------------------------------
  // RENDER REPORT PREVIEW SCREEN (4 FORMATS)
  // -------------------------------------------------------------
  if (subTab === "preview") {
    return (
      <>
        <style>{`
          @page { size: ${isPortrait ? "A4 portrait" : "A4 landscape"}; margin: 0; }
          @media print {
            body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          }
        `}</style>

        <div className="report-preview-wrapper">
          {/* Action Toolbar on Screen (Hidden During Print) */}
          <div className="preview-toolbar no-print">
            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => changeSubTab("list")}
              >
                <ArrowLeft size={15} />
                <span>Back to Entries</span>
              </Button>

              {/* Report Format Switcher */}
              <div className="flex items-center gap-2 border-l border-slate-300 pl-3">
                <span className="text-xs font-bold text-slate-700 whitespace-nowrap">
                  Report Format:
                </span>
                <div className="w-80">
                  <Select
                    value={reportFormat}
                    onChange={(val) => handleSelectReportFormat(val)}
                    options={[
                      {
                        value: "ledger",
                        label: "1. Supplier Ledger Statement (Khata)",
                      },
                      {
                        value: "challan_summary",
                        label: "2. Inward Challan Summary (Purchase Bill)",
                      },
                      {
                        value: "roznamcha",
                        label:
                          "3. Weekly Consolidated Roznamcha (All Suppliers)",
                      },
                      {
                        value: "vouchers",
                        label: "4. Voucher Register (Credit & Debit Notes)",
                      },
                    ]}
                    searchable={false}
                    className="text-xs"
                  />
                </div>
              </div>

              {/* Page Orientation Selector */}
              <div className="flex items-center bg-slate-100 p-0.5 rounded border border-slate-300">
                <button
                  type="button"
                  onClick={() => setOrientation("portrait")}
                  className={`px-2.5 py-1 text-xs font-bold rounded transition-colors ${
                    isPortrait
                      ? "bg-primary text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                  title="A4 Portrait (Vertical 210mm x 297mm) - Recommended for Inward Challan Bill"
                >
                  Portrait (A4)
                </button>
                <button
                  type="button"
                  onClick={() => setOrientation("landscape")}
                  className={`px-2.5 py-1 text-xs font-bold rounded transition-colors ${
                    !isPortrait
                      ? "bg-primary text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                  title="A4 Landscape (Horizontal 297mm x 210mm) - Recommended for Accounting Ledgers"
                >
                  Landscape (A4)
                </button>
              </div>

              {/* Interactive Zoom Controls */}
              <div className="flex items-center bg-slate-100 p-0.5 rounded border border-slate-300">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(50, z - 10))}
                  className="p-1 text-xs font-black text-slate-700 hover:text-slate-900 rounded hover:bg-slate-200 transition-colors"
                  title="Zoom Out"
                >
                  <ZoomOut size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom(100)}
                  className="px-2 py-0.5 text-xs font-mono font-bold text-slate-700 hover:text-slate-900 min-w-[46px] text-center"
                  title="Reset Zoom to 100%"
                >
                  {zoom}%
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(150, z + 10))}
                  className="p-1 text-xs font-black text-slate-700 hover:text-slate-900 rounded hover:bg-slate-200 transition-colors"
                  title="Zoom In"
                >
                  <ZoomIn size={13} />
                </button>
              </div>

              {/* In-place Editable Toggle */}
              <div className="flex items-center gap-1.5 border-l border-slate-300 pl-3">
                <Button
                  variant={isEditMode ? "default" : "outline"}
                  size="sm"
                  onClick={() => setIsEditMode((prev) => !prev)}
                  className={
                    isEditMode
                      ? "bg-amber-600 hover:bg-amber-700 text-white shadow-xs"
                      : "text-slate-700 font-semibold"
                  }
                  title="Click to edit text, items or amounts directly on the report"
                >
                  <Edit3 size={14} />
                  <span>{isEditMode ? "✓ Editing Mode" : "Edit Report"}</span>
                </Button>

                {Object.keys(reportEdits).length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleClearEdits}
                    className="text-red-600 hover:text-red-700 border-red-200 hover:bg-red-50 text-xs"
                    title="Clear all edits and restore original values"
                  >
                    <RotateCcw size={13} />
                    <span>Clear Edits ({Object.keys(reportEdits).length})</span>
                  </Button>
                )}
              </div>

              <div className="text-xs text-slate-600 pl-2">
                <strong>
                  {filterSupplier ? filterSupplier : "All Suppliers"}
                </strong>{" "}
                (
                {reportFormat === "ledger"
                  ? ledgerGroupedEntries.length
                  : filteredEntries.length}{" "}
                {reportFormat === "ledger" ? "Vouchers" : "Records"},{" "}
                {pages.length} {pages.length === 1 ? "Page" : "Pages"})
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={handleExportExcel}>
                <FileSpreadsheet size={15} />
                <span>Export Excel</span>
              </Button>
              <Button variant="secondary" size="sm" onClick={handleSavePDF}>
                <FileDown size={15} />
                <span>Save PDF ({isPortrait ? "Portrait" : "Landscape"})</span>
              </Button>
              <Button variant="default" size="sm" onClick={handlePrint}>
                <Printer size={15} />
                <span>Print ({isPortrait ? "Portrait" : "Landscape"})</span>
              </Button>
            </div>
          </div>

          {/* Edit Mode Notification Banner */}
          {isEditMode && (
            <div className="bg-amber-500/10 border-b border-amber-500/30 px-6 py-2 flex items-center justify-between text-xs text-amber-950 no-print">
              <div className="flex items-center gap-2">
                <span className="font-extrabold bg-amber-600 text-white px-1.5 py-0.5 rounded text-[10px] uppercase tracking-wide">
                  Edit Mode Active
                </span>
                <span>
                  Click any cell, title, item, or amount on the report to edit
                  it directly. Your edits will be included in{" "}
                  <strong>Print</strong>, <strong>PDF Export</strong>, and{" "}
                  <strong>Excel</strong>.
                </span>
              </div>
              {Object.keys(reportEdits).length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="font-bold text-amber-900">
                    {Object.keys(reportEdits).length} field(s) edited
                  </span>
                  <button
                    onClick={handleClearEdits}
                    className="text-[11px] bg-red-600 hover:bg-red-700 text-white px-2 py-0.5 rounded font-bold transition-colors"
                  >
                    Restore Original
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Printable Pages Canvas Viewport with Zoom */}
          <div className="zoom-viewport">
            <div
              className="pages-canvas"
              style={{
                transform: zoom !== 100 ? `scale(${zoom / 100})` : "none",
                transformOrigin: "top center",
                transition: "transform 0.15s ease-out",
                marginBottom:
                  zoom > 100
                    ? `${Math.max(40, Math.round(((zoom - 100) / 100) * (pages.length * (isPortrait ? 1122 : 794) + 120)))}px`
                    : "40px",
              }}
            >
              {pages.map((pageRows, pageIdx) => {
                const startIdx = pages
                  .slice(0, pageIdx)
                  .reduce((acc, p) => acc + p.length, 0);

                return (
                  <div
                    key={pageIdx}
                    className={
                      isPortrait ? "a4-portrait-page" : "a4-landscape-page"
                    }
                  >
                    {reportFormat === "ledger" && (
                      <SupplierLedgerReport
                        pageRows={pageRows}
                        pageIdx={pageIdx}
                        totalPages={pages.length}
                        isPortrait={isPortrait}
                        startIdx={startIdx}
                        stats={stats}
                        filterSupplier={filterSupplier}
                        periodStartDate={periodStartDate}
                        toDate={effectiveToDate}
                        todayStr={todayStr}
                        settings={settings}
                        EditableText={EditableText}
                        formatDateDisplay={formatDateDisplay}
                        formatNumber={formatNumber}
                      />
                    )}

                    {reportFormat === "challan_summary" && (
                      <InwardChallanBillReport
                        pageRows={pageRows}
                        pageIdx={pageIdx}
                        totalPages={pages.length}
                        isPortrait={isPortrait}
                        startIdx={startIdx}
                        stats={stats}
                        filterSupplier={filterSupplier}
                        supplierProfiles={supplierProfiles}
                        todayStr={todayStr}
                        settings={settings}
                        EditableText={EditableText}
                        formatDateDisplay={formatDateDisplay}
                        formatNumber={formatNumber}
                        filteredEntries={filteredEntries}
                      />
                    )}

                    {reportFormat === "roznamcha" && (
                      <WeeklyRoznamchaReport
                        pageRows={pageRows}
                        pageIdx={pageIdx}
                        totalPages={pages.length}
                        isPortrait={isPortrait}
                        startIdx={startIdx}
                        stats={stats}
                        filterSupplier={filterSupplier}
                        periodLabel={periodLabel}
                        todayStr={todayStr}
                        settings={settings}
                        EditableText={EditableText}
                        formatDateDisplay={formatDateDisplay}
                        formatNumber={formatNumber}
                        clampText={clampText}
                      />
                    )}

                    {reportFormat === "vouchers" && (
                      <VoucherRegisterReport
                        pageRows={pageRows}
                        pageIdx={pageIdx}
                        totalPages={pages.length}
                        isPortrait={isPortrait}
                        startIdx={startIdx}
                        stats={stats}
                        filterBank={filterBank}
                        periodLabel={periodLabel}
                        todayStr={todayStr}
                        settings={settings}
                        EditableText={EditableText}
                        formatDateDisplay={formatDateDisplay}
                        formatNumber={formatNumber}
                        clampText={clampText}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </>
    );
  }

  // -------------------------------------------------------------
  // MAIN DASHBOARD VIEW (LIST, INWARD, PAYMENT, DIRECTORY, BANKS)
  // -------------------------------------------------------------
  return (
    <div className="space-y-4">
      {/* Top Header & Navigation Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between border-b border-border pb-3 gap-3">
        <div className="flex flex-wrap gap-2">
          <Button
            variant={subTab === "list" ? "default" : "outline"}
            size="sm"
            onClick={() => changeSubTab("list")}
          >
            <FileText size={14} />
            <span>Roznamcha / All Entries ({supplierEntries.length})</span>
          </Button>

          <Button
            variant={subTab === "inward" ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setEditingEntry(null);
              setInwardForm(getDefaultInwardForm());
              setFormError("");
              changeSubTab("inward");
            }}
          >
            <PlusCircle size={14} />
            <span>+ New Inward / Purchase (Maal Aaya)</span>
          </Button>

          <Button
            variant={subTab === "payment" ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setEditingEntry(null);
              setPaymentForm(defaultPaymentForm);
              setFormError("");
              changeSubTab("payment");
            }}
          >
            <DollarSign size={14} />
            <span>+ Record Payment (Paise Diye)</span>
          </Button>

          <Button
            variant={subTab === "directory" ? "default" : "outline"}
            size="sm"
            onClick={() => changeSubTab("directory")}
          >
            <Building2 size={14} />
            <span>Suppliers & Opening Balances ({suppliers.length})</span>
          </Button>

          <Button
            variant={subTab === "banks" ? "default" : "outline"}
            size="sm"
            onClick={() => changeSubTab("banks")}
          >
            <Landmark size={14} />
            <span>Bank Accounts ({banks.length})</span>
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="default"
            size="sm"
            onClick={() => changeSubTab("preview")}
            className="shadow-sm"
          >
            <Printer size={14} />
            <span>Reports & Print Center</span>
          </Button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* TAB 1: ALL ENTRIES & ROZNAMCHA LIST                       */}
      {/* ========================================================= */}
      {subTab === "list" && (
        <div className="space-y-4">
          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Card className="p-3 bg-gradient-to-br from-card to-muted/20 border-border">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase">
                    Total Inward Purchases
                  </p>
                  <p className="text-xl font-bold font-mono text-foreground mt-0.5">
                    Rs. {formatNumber(stats.totalPurchases)}
                  </p>
                </div>
                <div className="h-9 w-9 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                  <Truck size={18} />
                </div>
              </div>
            </Card>

            <Card className="p-3 bg-gradient-to-br from-card to-muted/20 border-border">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase">
                    Total Payments Made
                  </p>
                  <p className="text-xl font-bold font-mono text-emerald-700 mt-0.5">
                    Rs. {formatNumber(stats.totalPaid)}
                  </p>
                </div>
                <div className="h-9 w-9 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <DollarSign size={18} />
                </div>
              </div>
            </Card>

            <Card className="p-3 bg-gradient-to-br from-card to-muted/20 border-border">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase">
                    {filterSupplier
                      ? `${filterSupplier} Net Balance`
                      : "Consolidated Net Payable"}
                  </p>
                  <p
                    className={`text-xl font-bold font-mono mt-0.5 ${stats.netBalance > 0 ? "text-red-600" : "text-foreground"}`}
                  >
                    Rs. {formatNumber(Math.abs(stats.netBalance))}{" "}
                    {stats.netBalance >= 0 ? "DR" : "CR"}
                  </p>
                </div>
                <div className="h-9 w-9 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                  <Wallet size={18} />
                </div>
              </div>
            </Card>

            <Card className="p-3 bg-gradient-to-br from-card to-muted/20 border-border">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase">
                    Filtered Records
                  </p>
                  <p className="text-xl font-bold font-mono text-foreground mt-0.5">
                    {filteredEntries.length} Transactions
                  </p>
                </div>
                <div className="h-9 w-9 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center">
                  <Receipt size={18} />
                </div>
              </div>
            </Card>
          </div>

          {/* Filters Bar */}
          <Card className="p-4 bg-card shadow-xs border-border">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
              <div className="md:col-span-3">
                <Label
                  htmlFor="search-entries"
                  className="text-xs font-semibold mb-1 block"
                >
                  Search Entries
                </Label>
                <div className="relative">
                  <Search
                    size={14}
                    className="absolute left-2.5 top-2.5 text-muted-foreground pointer-events-none"
                  />
                  <Input
                    id="search-entries"
                    placeholder="Search supplier, item, bill #, cheque #..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-8 text-xs h-9 bg-background"
                  />
                </div>
              </div>

              <div className="md:col-span-3">
                <Label
                  htmlFor="filter-supplier"
                  className="text-xs font-semibold mb-1 block"
                >
                  Filter Supplier
                </Label>
                <Select
                  id="filter-supplier"
                  value={filterSupplier}
                  onChange={(val) => setFilterSupplier(val)}
                  options={[
                    { value: "", label: "All Registered Suppliers" },
                    ...suppliers.map((s) => ({ value: s, label: s })),
                  ]}
                  placeholder="All Registered Suppliers"
                  searchable={true}
                  className="text-xs"
                />
              </div>

              <div className="md:col-span-3">
                <Label
                  htmlFor="filter-type"
                  className="text-xs font-semibold mb-1 block"
                >
                  Transaction Type
                </Label>
                <Select
                  id="filter-type"
                  value={filterType}
                  onChange={(val) => setFilterType(val)}
                  options={[
                    { value: "all", label: "All Types (Inward & Payments)" },
                    { value: "inward", label: "Inward (Maal Aaya)" },
                    { value: "payment", label: "Payment (Paise Diye)" },
                  ]}
                  searchable={false}
                  className="text-xs"
                />
              </div>

              <div className="md:col-span-3">
                <Label
                  htmlFor="filter-date-preset"
                  className="text-xs font-semibold mb-1 block"
                >
                  Date Range
                </Label>
                <Select
                  id="filter-date-preset"
                  value={datePreset}
                  onChange={(val) => setDatePreset(val)}
                  options={[
                    { value: "all", label: "All Recorded Dates" },
                    {
                      value: "month",
                      label: "📅 Specific Month (Year & Month)",
                    },
                    { value: "this-month", label: "This Month" },
                    { value: "single", label: "Single Specific Day" },
                    { value: "today", label: "Today" },
                    { value: "yesterday", label: "Yesterday" },
                    { value: "this-week", label: "This Week / Past 7 Days" },
                    { value: "custom", label: "Custom Date Range" },
                  ]}
                  searchable={false}
                  className="text-xs"
                />
              </div>
            </div>

            {/* Sub-Filter: Specific Month Selection (Year & Month Dropdowns) */}
            {datePreset === "month" && (
              <div className="mt-3.5 pt-3 border-t border-border flex flex-wrap items-center gap-4 bg-primary/5 p-3 rounded-lg border border-primary/20">
                <div className="flex items-center gap-2">
                  <Label
                    htmlFor="filter-year"
                    className="text-xs font-bold text-slate-800"
                  >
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
                  <Label
                    htmlFor="filter-month"
                    className="text-xs font-bold text-slate-800"
                  >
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
                    Period Range:{" "}
                    <strong>
                      01/{String(selectedMonth).padStart(2, "0")}/{selectedYear}
                    </strong>{" "}
                    to{" "}
                    <strong>
                      {String(
                        new Date(
                          Number(selectedYear),
                          Number(selectedMonth),
                          0,
                        ).getDate(),
                      ).padStart(2, "0")}
                      /{String(selectedMonth).padStart(2, "0")}/{selectedYear}
                    </strong>
                  </span>
                </div>
              </div>
            )}

            {/* Sub-Filter: Single Specific Day */}
            {datePreset === "single" && (
              <div className="mt-3.5 pt-3 border-t border-border flex items-center gap-3 bg-muted/20 p-2.5 rounded-md">
                <Label
                  htmlFor="filter-single-date"
                  className="text-xs font-semibold"
                >
                  Select Day:
                </Label>
                <Input
                  id="filter-single-date"
                  type="date"
                  value={singleDate}
                  onChange={(e) => setSingleDate(e.target.value)}
                  className="w-48 text-xs h-9 bg-background"
                />
              </div>
            )}

            {/* Sub-Filter: Custom Date Range */}
            {datePreset === "custom" && (
              <div className="mt-3.5 pt-3 border-t border-border flex items-center gap-4 bg-muted/20 p-2.5 rounded-md">
                <div className="flex items-center gap-2">
                  <Label
                    htmlFor="filter-from-date"
                    className="text-xs font-semibold"
                  >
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
                  <Label
                    htmlFor="filter-to-date"
                    className="text-xs font-semibold"
                  >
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

          {/* Transactions Table */}
          <Card className="overflow-hidden border-border">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/50 border-b border-border text-muted-foreground uppercase text-[10px] font-bold">
                  <tr>
                    <th className="p-2.5 text-center">#</th>
                    <th className="p-2.5">Date</th>
                    <th className="p-2.5 text-center">Type</th>
                    <th className="p-2.5">Supplier Name</th>
                    <th className="p-2.5">Particulars / Details</th>
                    <th className="p-2.5">Voucher / Bill #</th>
                    <th className="p-2.5 text-right">Debit (Inward)</th>
                    <th className="p-2.5 text-right">Credit (Paid)</th>
                    <th className="p-2.5 text-right">Running Bal</th>
                    <th className="p-2.5 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredEntries.length === 0 ? (
                    <tr>
                      <td
                        colSpan={10}
                        className="p-8 text-center text-muted-foreground"
                      >
                        No transactions found for the selected criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredEntries.map((e, idx) => (
                      <tr
                        key={e.id || idx}
                        className="hover:bg-muted/30 transition-colors"
                      >
                        <td className="p-2.5 text-center font-mono text-muted-foreground">
                          {idx + 1}
                        </td>
                        <td className="p-2.5 font-medium whitespace-nowrap">
                          {formatDateDisplay(e.date)}
                        </td>
                        <td className="p-2.5 text-center">
                          <Badge
                            variant={e.isPayment ? "success" : "default"}
                            className="text-[10px]"
                          >
                            {e.isPayment ? "Payment" : "Inward"}
                          </Badge>
                        </td>
                        <td className="p-2.5 font-bold text-foreground">
                          {e.supplierName}
                        </td>
                        <td
                          className="p-2.5 max-w-xs truncate"
                          title={e.narrationCol || e.productName}
                        >
                          <div className="font-medium text-foreground">
                            {e.productName || e.narrationCol}
                          </div>
                          {e.detailsCol && (
                            <div className="text-[10px] text-muted-foreground font-mono">
                              {e.detailsCol}
                            </div>
                          )}
                        </td>
                        <td className="p-2.5 font-mono text-xs">
                          {e.voucherDisplay}
                        </td>
                        <td className="p-2.5 text-right font-mono font-bold text-foreground">
                          {e.inwardVal
                            ? `Rs. ${formatNumber(e.inwardVal)}`
                            : "-"}
                        </td>
                        <td className="p-2.5 text-right font-mono font-bold text-emerald-700">
                          {e.paidVal ? `Rs. ${formatNumber(e.paidVal)}` : "-"}
                        </td>
                        <td className="p-2.5 text-right font-mono font-bold text-foreground">
                          Rs. {formatNumber(Math.abs(e.runningBalance))}{" "}
                          {e.runningBalance >= 0 ? "DR" : "CR"}
                        </td>
                        <td className="p-2.5 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleStartEdit(e)}
                              className="h-7 w-7 p-0"
                            >
                              <Pencil size={13} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onDeleteEntry(e)}
                              className="h-7 w-7 p-0 text-destructive hover:bg-destructive/10"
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
      )}

      {/* ========================================================= */}
      {/* TAB 2: NEW INWARD / PURCHASE ENTRY (MAAL AAYA)            */}
      {/* ========================================================= */}
      {subTab === "inward" && (
        <Card className="max-w-4xl mx-auto p-6 border-border shadow-xs">
          <div className="flex items-center justify-between pb-4 border-b border-border">
            <div>
              <h2 className="text-base font-bold text-foreground">
                {editingEntry
                  ? "Edit Inward / Purchase Entry"
                  : "Record New Inward Entry (Maal Aaya)"}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Record raw materials, inks, chemicals, fabrics, or paper received from suppliers
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => changeSubTab("list")}
            >
              <X size={16} />
            </Button>
          </div>

          {formError && (
            <div className="mt-4 p-2.5 bg-destructive/10 border border-destructive/20 text-destructive text-xs rounded-md">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmitInward} className="mt-5 space-y-4">
            {/* Header Information: Supplier, Date */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label required>Supplier / Company Name</Label>
                <SupplierAutocomplete
                  value={inwardForm.supplierName}
                  onChange={(val) =>
                    setInwardForm({
                      ...inwardForm,
                      supplierName: val,
                    })
                  }
                  suppliers={suppliers}
                  supplierProfiles={supplierProfiles}
                  onAddSupplier={onAddSupplier}
                  placeholder="Type to search or enter Supplier / Company Name..."
                  required
                  className="mt-1"
                />
              </div>

              <div>
                <Label required>Inward Date</Label>
                <Input
                  type="date"
                  value={inwardForm.date}
                  onChange={(e) =>
                    setInwardForm({ ...inwardForm, date: e.target.value })
                  }
                  required
                  className="mt-1 font-medium"
                />
                {inwardForm.date && (
                  <p className="mt-1 text-[11px] font-semibold text-primary">
                    Selected: {formatVerboseDate(inwardForm.date)}
                  </p>
                )}
              </div>
            </div>

            {/* Bill / Invoice # and Challan No. REF */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Bill / Invoice #</Label>
                <Input
                  list="supplier-bill-suggestions"
                  placeholder="e.g. CST0126-0015, 612"
                  value={inwardForm.billNo}
                  onChange={(e) => handleSelectBill(e.target.value)}
                  className="mt-1 font-mono"
                  autoComplete="off"
                />
                <datalist id="supplier-bill-suggestions">
                  {suggestedBills.map((b, idx) => (
                    <option key={idx} value={b.billNo}>
                      {b.date ? `Date: ${formatDateDisplay(b.date)}` : ""}
                    </option>
                  ))}
                </datalist>
              </div>

              <div>
                <Label>Challan No. REF</Label>
                <Input
                  list="supplier-challan-suggestions"
                  placeholder="e.g. C/73, C/75, C/82, C/612"
                  value={inwardForm.challanRef}
                  onChange={(e) => handleSelectChallan(e.target.value)}
                  className="mt-1 font-mono"
                  autoComplete="off"
                />
                <datalist id="supplier-challan-suggestions">
                  {suggestedChallans.map((c, idx) => (
                    <option key={idx} value={c.challanRef}>
                      {c.billNo ? `Bill: ${c.billNo}` : ""}{" "}
                      {c.date ? `(${formatDateDisplay(c.date)})` : ""}
                    </option>
                  ))}
                </datalist>
              </div>
            </div>

            {/* ======================================================= */}
            {/* DYNAMIC ITEMS / PRODUCTS SECTION                        */}
            {/* ======================================================= */}
            <div className="pt-2">
              <div className="flex items-center justify-between pb-2 mb-3 border-b border-border">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                    Items & Quantities Received
                  </span>
                  <span className="bg-primary/10 text-primary font-bold text-[11px] px-2 py-0.5 rounded-full">
                    {inwardForm.items.length}{" "}
                    {inwardForm.items.length === 1 ? "Item" : "Items"}
                  </span>
                </div>
                {!editingEntry && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddInwardItem}
                    className="h-8 px-3 text-xs text-primary border-primary/30 hover:bg-primary/10 gap-1.5 font-semibold"
                  >
                    <Plus size={14} />
                    Add Another Item
                  </Button>
                )}
              </div>

              <div className="space-y-3">
                {inwardForm.items.map((item, idx) => (
                  <div
                    key={item.key || idx}
                    className="p-4 rounded-lg border border-border bg-slate-50/70 dark:bg-slate-900/40 relative space-y-3 shadow-xs"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-border/60">
                      <div className="flex items-center gap-2">
                        <span className="bg-primary text-white text-[11px] font-bold px-2 py-0.5 rounded shadow-2xs">
                          Item #{idx + 1}
                        </span>
                        {item.productName && (
                          <span className="text-xs font-semibold text-foreground truncate max-w-[280px]">
                            {item.productName}
                          </span>
                        )}
                      </div>
                      {!editingEntry && inwardForm.items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveInwardItem(idx)}
                          className="text-muted-foreground hover:text-destructive p-1 rounded hover:bg-destructive/10 transition-colors"
                          title="Remove this item"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>

                    {/* Row 1: Product Name, Item ID, Drums/Balty */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-7">
                        <Label required>Product / Particulars Description</Label>
                        <Input
                          list={`supplier-product-suggestions-${idx}`}
                          placeholder="e.g. SUPER WHITE, FLOCK GELL, RED PHF, SINGLE JERSEY"
                          value={item.productName}
                          onChange={(e) =>
                            handleSelectProduct(idx, e.target.value)
                          }
                          className="mt-1 font-semibold"
                          autoComplete="off"
                          required
                        />
                        <datalist id={`supplier-product-suggestions-${idx}`}>
                          {suggestedProducts.map((p, pIdx) => (
                            <option key={pIdx} value={p.name}>
                              {p.isCurrentSupplier && inwardForm.supplierName
                                ? `(${inwardForm.supplierName})`
                                : ""}
                            </option>
                          ))}
                        </datalist>

                        {/* Past items chips for this supplier */}
                        {suggestedProducts.filter((p) => p.isCurrentSupplier).length > 0 && (
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mr-0.5">
                              Past:
                            </span>
                            {suggestedProducts
                              .filter((p) => p.isCurrentSupplier)
                              .slice(0, 6)
                              .map((p, pIdx) => (
                                <button
                                  key={pIdx}
                                  type="button"
                                  onClick={() =>
                                    handleSelectProduct(idx, p.name)
                                  }
                                  className={`text-[10px] px-2 py-0.5 rounded border transition-colors ${
                                    item.productName === p.name
                                      ? "bg-primary text-white border-primary font-bold shadow-2xs"
                                      : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300 font-medium hover:border-slate-400"
                                  }`}
                                  title={`Click to fill ${p.name}`}
                                >
                                  {p.name}
                                </button>
                              ))}
                          </div>
                        )}
                      </div>

                      <div className="sm:col-span-3">
                        <Label>Item ID / Code</Label>
                        <Input
                          placeholder="e.g. 0054, 0190"
                          value={item.itemId}
                          onChange={(e) =>
                            handleUpdateInwardItem(idx, {
                              itemId: e.target.value,
                            })
                          }
                          className="mt-1 font-mono"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <Label>Drums / Balty</Label>
                        <Input
                          type="number"
                          placeholder="0"
                          value={item.drumsBalty}
                          onChange={(e) =>
                            handleUpdateInwardItem(idx, {
                              drumsBalty: e.target.value,
                            })
                          }
                          className="mt-1"
                        />
                      </div>
                    </div>

                    {/* Row 2: Quantity, Unit, Rate, Total Net Amount */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                      <div>
                        <Label required>Quantity</Label>
                        <Input
                          type="number"
                          step="any"
                          placeholder="0.00"
                          value={item.quantity}
                          onChange={(e) => {
                            const q = e.target.value;
                            const r = item.rate;
                            const tot =
                              (parseFloat(q) || 0) * (parseFloat(r) || 0);
                            handleUpdateInwardItem(idx, {
                              quantity: q,
                              totalAmount: tot
                                ? String(Math.round(tot))
                                : item.totalAmount,
                            });
                          }}
                          className="mt-1 font-mono font-bold"
                          required
                        />
                      </div>

                      <div>
                        <Label>Unit</Label>
                        <Select
                          value={item.unit || "KG"}
                          onChange={(val) =>
                            handleUpdateInwardItem(idx, {
                              unit: val,
                            })
                          }
                          options={[
                            { value: "KG", label: "KG (Kilograms)" },
                            { value: "Meters", label: "Meters" },
                            { value: "Rolls", label: "Rolls" },
                            { value: "Bags", label: "Bags" },
                            { value: "Cartons", label: "Cartons" },
                            { value: "Pcs", label: "Pcs (Pieces)" },
                            { value: "Liters", label: "Liters" },
                            { value: "Custom", label: "Custom Unit..." },
                          ]}
                          placeholder="Select Unit..."
                          searchable={false}
                          className="mt-1"
                        />
                        {item.unit === "Custom" && (
                          <Input
                            placeholder="e.g. Drum, Bundle"
                            value={item.customUnit || ""}
                            onChange={(e) =>
                              handleUpdateInwardItem(idx, {
                                customUnit: e.target.value,
                              })
                            }
                            className="mt-1.5 text-xs"
                          />
                        )}
                      </div>

                      <div>
                        <Label>Rate / Price (Rs.)</Label>
                        <Input
                          type="number"
                          step="any"
                          placeholder="0.00"
                          value={item.rate}
                          onChange={(e) => {
                            const r = e.target.value;
                            const q = item.quantity;
                            const tot =
                              (parseFloat(q) || 0) * (parseFloat(r) || 0);
                            handleUpdateInwardItem(idx, {
                              rate: r,
                              totalAmount: tot
                                ? String(Math.round(tot))
                                : item.totalAmount,
                            });
                          }}
                          className="mt-1 font-mono font-medium"
                        />
                      </div>

                      <div>
                        <Label required>Total Amount (Rs.)</Label>
                        <Input
                          type="number"
                          placeholder="0"
                          value={item.totalAmount}
                          onChange={(e) =>
                            handleUpdateInwardItem(idx, {
                              totalAmount: e.target.value,
                            })
                          }
                          className="mt-1 font-mono font-bold text-primary bg-primary/5 border-primary/30"
                          required
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Add item button */}
              {!editingEntry && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleAddInwardItem}
                  className="w-full mt-3 py-2.5 border-dashed border-2 border-primary/30 text-primary hover:bg-primary/5 hover:border-primary flex items-center justify-center gap-2 font-semibold text-xs"
                >
                  <Plus size={15} />
                  + Add Another Item (Same Date, Bill & Challan)
                </Button>
              )}

              {/* Totals Summary Card */}
              <div className="mt-4 p-3.5 bg-primary/5 border border-primary/20 rounded-lg flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-4 text-muted-foreground">
                  <div>
                    <span className="font-semibold text-foreground">Items:</span>{" "}
                    <span className="font-bold text-foreground font-mono">
                      {inwardItemsTotals.count}
                    </span>
                  </div>
                  {inwardItemsTotals.totalDrums > 0 && (
                    <div>
                      <span className="font-semibold text-foreground">
                        Drums/Balty:
                      </span>{" "}
                      <span className="font-bold text-foreground font-mono">
                        {inwardItemsTotals.totalDrums}
                      </span>
                    </div>
                  )}
                  <div>
                    <span className="font-semibold text-foreground">
                      Total Qty:
                    </span>{" "}
                    <span className="font-bold text-foreground font-mono">
                      {inwardItemsTotals.totalQty.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground font-semibold">
                    Grand Total Amount:
                  </span>
                  <span className="text-sm font-extrabold text-primary font-mono">
                    Rs. {Math.round(inwardItemsTotals.totalAmount).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <Label>Remarks / Gate Pass Inward Reference</Label>
              <Textarea
                placeholder="Gate Pass GP-955, quality checks, lot remarks..."
                value={inwardForm.remarks}
                onChange={(e) =>
                  setInwardForm({ ...inwardForm, remarks: e.target.value })
                }
                className="mt-1"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => changeSubTab("list")}
              >
                Cancel
              </Button>
              <Button type="submit" variant="default" size="sm">
                {editingEntry
                  ? "Update Inward Entry"
                  : inwardForm.items.length > 1
                  ? `Save All ${inwardForm.items.length} Inward Entries`
                  : "Save Inward Entry"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* ========================================================= */}
      {/* TAB 3: RECORD PAYMENT FORM (PAISE DIYE / VOUCHER)          */}
      {/* ========================================================= */}
      {subTab === "payment" && (
        <Card className="max-w-3xl mx-auto p-6 border-border">
          <div className="flex items-center justify-between pb-4 border-b border-border">
            <div>
              <h2 className="text-base font-bold text-foreground">
                {editingEntry
                  ? "Edit Payment Voucher"
                  : "Record Supplier Payment Voucher (Paise Diye)"}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Issue cheque, bank online transfer, or cash payment to clear
                supplier khata
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => changeSubTab("list")}
            >
              <X size={16} />
            </Button>
          </div>

          {formError && (
            <div className="mt-4 p-2.5 bg-destructive/10 border border-destructive/20 text-destructive text-xs rounded-md">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmitPayment} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-semibold">
                  Supplier / Company Name *
                </Label>
                <SupplierAutocomplete
                  value={paymentForm.supplierName}
                  onChange={(val) =>
                    setPaymentForm({
                      ...paymentForm,
                      supplierName: val,
                    })
                  }
                  suppliers={suppliers}
                  supplierProfiles={supplierProfiles}
                  onAddSupplier={onAddSupplier}
                  placeholder="Type to search or enter Supplier / Company Name..."
                  required
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label className="text-xs font-semibold">
                  Payment Voucher Date *
                </Label>
                <Input
                  type="date"
                  value={paymentForm.date}
                  onChange={(e) =>
                    setPaymentForm({ ...paymentForm, date: e.target.value })
                  }
                  className="mt-1.5 text-xs h-9"
                  required
                />
                {paymentForm.date && (
                  <p className="mt-1 text-[11px] font-semibold text-primary">
                    Selected: {formatVerboseDate(paymentForm.date)}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-semibold">
                  Voucher # (e.g. V-000138)
                </Label>
                <Input
                  placeholder="V-000138"
                  value={paymentForm.voucherNo}
                  onChange={(e) =>
                    setPaymentForm({
                      ...paymentForm,
                      voucherNo: e.target.value,
                    })
                  }
                  className="mt-1.5 text-xs h-9 font-mono"
                />
              </div>

              <div>
                <Label required>Payment Mode</Label>
                <Select
                  value={paymentForm.paymentMode}
                  onChange={(val) =>
                    setPaymentForm({
                      ...paymentForm,
                      paymentMode: val,
                    })
                  }
                  options={[
                    { value: "Cheque", label: "Cheque (Cross Cheque)" },
                    {
                      value: "Bank Transfer",
                      label: "Bank Transfer / Online (Raast/IBFT)",
                    },
                    { value: "Cash", label: "Cash Payment" },
                    { value: "Pay Order", label: "Pay Order / Demand Draft" },
                  ]}
                  searchable={false}
                  className="mt-1"
                />
              </div>
            </div>

            {/* Bank details shown when payment is via Cheque or Bank Transfer */}
            {(paymentForm.paymentMode === "Cheque" ||
              paymentForm.paymentMode === "Bank Transfer" ||
              paymentForm.paymentMode === "Pay Order") && (
              <div className="p-3.5 bg-muted/20 border border-border rounded-lg space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-primary">
                  <Landmark size={15} />
                  <span>Bank & Cheque Details</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <Label>Select Bank</Label>
                    <Select
                      value={paymentForm.bankId}
                      onChange={(bId) => {
                        const b = banks.find((item) => item.id === bId);
                        setPaymentForm({
                          ...paymentForm,
                          bankId: bId,
                          bankShortCode: b?.shortCode || "",
                          bankName: b?.name || "",
                        });
                      }}
                      options={[
                        { value: "", label: "-- Choose Bank --" },
                        ...banks.map((b) => ({
                          value: b.id,
                          label: `${b.name} (${b.shortCode})`,
                        })),
                      ]}
                      placeholder="-- Choose Bank --"
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label className="text-[11px] font-semibold">
                      Cheque # / Ref # (e.g. 11605192)
                    </Label>
                    <Input
                      placeholder="Cheque # 11689664"
                      value={paymentForm.chequeNo}
                      onChange={(e) =>
                        setPaymentForm({
                          ...paymentForm,
                          chequeNo: e.target.value,
                        })
                      }
                      className="mt-1 text-xs h-8 font-mono"
                    />
                  </div>

                  <div>
                    <Label className="text-[11px] font-semibold">
                      Cheque / Clearing Date
                    </Label>
                    <Input
                      type="date"
                      value={paymentForm.chequeDate}
                      onChange={(e) =>
                        setPaymentForm({
                          ...paymentForm,
                          chequeDate: e.target.value,
                        })
                      }
                      className="mt-1 text-xs h-8"
                    />
                    {paymentForm.chequeDate && (
                      <p className="mt-0.5 text-[10px] font-semibold text-primary">
                        Selected: {formatVerboseDate(paymentForm.chequeDate)}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div>
              <Label className="text-xs font-semibold">
                Paid Amount (Rs.) *
              </Label>
              <Input
                type="number"
                placeholder="Amount in Rupees"
                value={paymentForm.paidAmount}
                onChange={(e) =>
                  setPaymentForm({ ...paymentForm, paidAmount: e.target.value })
                }
                className="mt-1.5 text-sm h-10 font-mono font-bold text-emerald-700"
                required
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">
                Narration / Description (Shows on Ledger Statement)
              </Label>
              <Input
                placeholder="e.g. CHQ RCVD/ISSUED FROM MODERN (Cheque # 11689664 BAHL)"
                value={paymentForm.narration}
                onChange={(e) =>
                  setPaymentForm({ ...paymentForm, narration: e.target.value })
                }
                className="mt-1.5 text-xs h-9"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">
                Internal Remarks / Notes
              </Label>
              <Textarea
                placeholder="Cheque cleared by bank, payment memo reference..."
                value={paymentForm.remarks}
                onChange={(e) =>
                  setPaymentForm({ ...paymentForm, remarks: e.target.value })
                }
                className="mt-1.5 text-xs h-16 resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => changeSubTab("list")}
              >
                Cancel
              </Button>
              <Button type="submit" variant="default" size="sm">
                {editingEntry ? "Update Payment" : "Save Payment Voucher"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* ========================================================= */}
      {/* TAB 4: SUPPLIERS DIRECTORY & OPENING BALANCES             */}
      {/* ========================================================= */}
      {subTab === "directory" && (
        <div className="space-y-4">
          <Card className="p-4 border-border">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-foreground">
                  Registered Suppliers & Opening Balances
                </h3>
                <p className="text-xs text-muted-foreground">
                  Set prior year opening balances, phone, and view live payable
                  net positions
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search
                    size={14}
                    className="absolute left-2.5 top-2.5 text-muted-foreground"
                  />
                  <Input
                    placeholder="Search supplier..."
                    value={directorySearch}
                    onChange={(e) => setDirectorySearch(e.target.value)}
                    className="pl-8 text-xs h-8 w-60"
                  />
                </div>
                <Button
                  size="sm"
                  onClick={handleOpenNewSupplierModal}
                  className="h-8 gap-1.5 text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs"
                >
                  <Plus size={14} />
                  <span>Add New Supplier</span>
                </Button>
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {supplierSummaryList
              .filter(
                (s) =>
                  !directorySearch.trim() ||
                  s.name.toLowerCase().includes(directorySearch.toLowerCase()),
              )
              .map((s) => (
                <Card
                  key={s.name}
                  className="p-4 border-border flex flex-col justify-between hover:shadow-md transition-shadow"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                          {s.name.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-foreground leading-snug">
                            {s.name}
                          </h4>
                          <p className="text-[11px] text-muted-foreground">
                            {s.contactPerson || s.phone || "Supplier Account"}
                          </p>
                        </div>
                      </div>

                      <Badge
                        variant={
                          s.currentBalance > 0 ? "destructive" : "secondary"
                        }
                        className="font-mono text-[10px]"
                      >
                        Rs. {formatNumber(Math.abs(s.currentBalance))}{" "}
                        {s.currentBalance >= 0 ? "DR" : "CR"}
                      </Badge>
                    </div>

                    <div className="p-2.5 bg-muted/30 rounded-lg space-y-1.5 text-xs font-mono">
                      <div className="flex justify-between text-muted-foreground">
                        <span>Opening Balance:</span>
                        <span className="font-bold text-foreground">
                          Rs. {formatNumber(s.openingBalance)}{" "}
                          {s.openingBalanceType} (
                          {formatDateDisplay(s.openingBalanceDate)})
                        </span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>Total Inwards:</span>
                        <span className="font-bold text-blue-700">
                          Rs. {formatNumber(s.totalPurchases)}
                        </span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>Total Paid:</span>
                        <span className="font-bold text-emerald-700">
                          Rs. {formatNumber(s.totalPaid)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 mt-3 border-t border-border flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenProfileModal(s.name)}
                        className="text-xs h-7 gap-1"
                      >
                        <Pencil size={12} />
                        <span>Opening Bal & Info</span>
                      </Button>
                      {onDeleteSupplier && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            if (
                              window.confirm(
                                `Are you sure you want to remove supplier "${s.name}" from registered suppliers?`
                              )
                            ) {
                              onDeleteSupplier(s.name);
                            }
                          }}
                          className="text-xs h-7 w-7 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          title="Remove Supplier"
                        >
                          <Trash2 size={13} />
                        </Button>
                      )}
                    </div>

                    <Button
                      variant="default"
                      size="sm"
                      onClick={() => {
                        setFilterSupplier(s.name);
                        setReportFormat("ledger");
                        changeSubTab("preview");
                      }}
                      className="text-xs h-7 gap-1"
                    >
                      <FileCheck size={12} />
                      <span>View Khata</span>
                    </Button>
                  </div>
                </Card>
              ))}
          </div>

          {/* Modal for Supplier Profile & Opening Balance */}
          {profileModalSupplier && (
            <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
              <Card className="w-full max-w-md p-6 bg-card border-border shadow-2xl">
                <div className="flex items-center justify-between pb-3 border-b border-border">
                  <h3 className="text-sm font-bold text-foreground">
                    {isCreatingNewSupplier
                      ? "Register New Supplier / Company"
                      : `Supplier Profile & Opening Balance: ${profileModalSupplier}`}
                  </h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setProfileModalSupplier(null);
                      setIsCreatingNewSupplier(false);
                      setNewSupplierName("");
                    }}
                    className="h-7 w-7 p-0"
                  >
                    <X size={15} />
                  </Button>
                </div>

                <form onSubmit={handleSaveProfile} className="mt-4 space-y-3.5">
                  {isCreatingNewSupplier && (
                    <div>
                      <Label className="text-xs font-bold text-foreground">
                        Supplier / Company Name *
                      </Label>
                      <Input
                        type="text"
                        required
                        value={newSupplierName}
                        onChange={(e) => setNewSupplierName(e.target.value)}
                        placeholder="e.g. Crescent Dyes & Chemicals"
                        className="mt-1 text-xs h-9 font-semibold"
                        autoFocus
                      />
                    </div>
                  )}

                  <div className="p-3 bg-muted/20 border border-border rounded-lg space-y-2">
                    <Label className="text-xs font-bold text-primary">
                      Opening Balance Setting
                    </Label>
                    <p className="text-[11px] text-muted-foreground">
                      Balance from 2024 or earlier before system recorded
                      transactions
                    </p>

                    <div className="grid grid-cols-2 gap-2 mt-2">
                      <div>
                        <Label className="text-[11px] font-semibold">
                          Amount (Rs.)
                        </Label>
                        <Input
                          type="number"
                          value={profileFormData.openingBalance}
                          onChange={(e) =>
                            setProfileFormData({
                              ...profileFormData,
                              openingBalance: e.target.value,
                            })
                          }
                          className="mt-1 text-xs h-8 font-mono font-bold"
                          placeholder="0"
                        />
                      </div>

                      <div>
                        <Label>Balance Type</Label>
                        <Select
                          value={profileFormData.openingBalanceType}
                          onChange={(val) =>
                            setProfileFormData({
                              ...profileFormData,
                              openingBalanceType: val,
                            })
                          }
                          options={[
                            { value: "DR", label: "DR (Payable - We Owe)" },
                            { value: "CR", label: "CR (Advance Paid)" },
                          ]}
                          searchable={false}
                          className="mt-1"
                        />
                      </div>
                    </div>

                    <div>
                      <Label className="text-[11px] font-semibold">
                        Opening Balance Date
                      </Label>
                      <Input
                        type="date"
                        value={profileFormData.openingBalanceDate}
                        onChange={(e) =>
                          setProfileFormData({
                            ...profileFormData,
                            openingBalanceDate: e.target.value,
                          })
                        }
                        className="mt-1 text-xs h-8"
                      />
                    </div>
                  </div>

                  <div>
                    <Label className="text-xs font-semibold">
                      Contact Person
                    </Label>
                    <Input
                      placeholder="e.g. Imran Bhai, Tariq Sahab"
                      value={profileFormData.contactPerson}
                      onChange={(e) =>
                        setProfileFormData({
                          ...profileFormData,
                          contactPerson: e.target.value,
                        })
                      }
                      className="mt-1 text-xs h-8"
                    />
                  </div>

                  <div>
                    <Label className="text-xs font-semibold">Phone #</Label>
                    <Input
                      placeholder="0300-XXXXXXX"
                      value={profileFormData.phone}
                      onChange={(e) =>
                        setProfileFormData({
                          ...profileFormData,
                          phone: e.target.value,
                        })
                      }
                      className="mt-1 text-xs h-8"
                    />
                  </div>

                  <div>
                    <Label className="text-xs font-semibold">
                      Address / Location
                    </Label>
                    <Input
                      placeholder="New Karachi Industrial Area"
                      value={profileFormData.address}
                      onChange={(e) =>
                        setProfileFormData({
                          ...profileFormData,
                          address: e.target.value,
                        })
                      }
                      className="mt-1 text-xs h-8"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setProfileModalSupplier(null);
                        setIsCreatingNewSupplier(false);
                        setNewSupplierName("");
                      }}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" variant="default" size="sm">
                      {isCreatingNewSupplier
                        ? "Register Supplier"
                        : "Save Profile & Balance"}
                    </Button>
                  </div>
                </form>
              </Card>
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 5: BANK ACCOUNTS DIRECTORY                            */}
      {/* ========================================================= */}
      {subTab === "banks" && (
        <div className="space-y-4">
          <Card className="p-4 border-border">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-foreground">
                  Registered Bank Accounts
                </h3>
                <p className="text-xs text-muted-foreground">
                  Banks and short codes used in cheques, vouchers, and payment
                  records (e.g. BAHL, MEBL, HBL)
                </p>
              </div>

              <Button
                variant="default"
                size="sm"
                onClick={() => handleOpenBankModal(null)}
              >
                <PlusCircle size={14} />
                <span>+ Add Bank Account</span>
              </Button>
            </div>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {banks.map((b) => {
              // Calculate volume routed through this bank
              const bankPayments = supplierEntries.filter(
                (e) =>
                  (e.bankShortCode && e.bankShortCode === b.shortCode) ||
                  (e.bankId && e.bankId === b.id),
              );
              const totalCleared = bankPayments.reduce(
                (acc, e) =>
                  acc + (parseFloat(e.paidAmount || e.totalAmount) || 0),
                0,
              );

              return (
                <Card
                  key={b.id}
                  className="p-4 border-border flex flex-col justify-between hover:shadow-md transition-shadow"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-black text-xs font-mono">
                          {b.shortCode || b.name.substring(0, 4).toUpperCase()}
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-foreground leading-snug">
                            {b.name}
                          </h4>
                          <Badge
                            variant="outline"
                            className="font-mono text-[10px] mt-0.5"
                          >
                            Code: {b.shortCode}
                          </Badge>
                        </div>
                      </div>
                    </div>

                    <div className="p-2.5 bg-muted/30 rounded-lg space-y-1 text-xs">
                      <div className="flex justify-between text-muted-foreground">
                        <span>Account #:</span>
                        <span className="font-mono font-semibold text-foreground">
                          {b.accountNo || "Not Specified"}
                        </span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>Branch:</span>
                        <span className="font-medium text-foreground">
                          {b.branch || "Karachi Branch"}
                        </span>
                      </div>
                      <div className="flex justify-between text-muted-foreground pt-1 border-t border-border/50">
                        <span>Total Paid Through Bank:</span>
                        <span className="font-mono font-bold text-emerald-700">
                          Rs. {formatNumber(totalCleared)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 mt-3 border-t border-border flex items-center justify-between">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenBankModal(b)}
                      className="text-xs h-7 gap-1"
                    >
                      <Pencil size={12} />
                      <span>Edit Bank</span>
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onDeleteBank(b)}
                      className="text-xs h-7 text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 size={12} />
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Modal for Adding / Editing Bank */}
          {bankModalOpen && (
            <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
              <Card className="w-full max-w-md p-6 bg-card border-border shadow-2xl">
                <div className="flex items-center justify-between pb-3 border-b border-border">
                  <h3 className="text-sm font-bold text-foreground">
                    {editingBank ? "Edit Bank Account" : "Add New Bank Account"}
                  </h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setBankModalOpen(false)}
                    className="h-7 w-7 p-0"
                  >
                    <X size={15} />
                  </Button>
                </div>

                <form
                  onSubmit={handleSaveBankForm}
                  className="mt-4 space-y-3.5"
                >
                  <div>
                    <Label className="text-xs font-semibold">
                      Bank Full Name * (e.g. Bank AL Habib Limited)
                    </Label>
                    <Input
                      placeholder="Bank AL Habib Limited"
                      value={bankFormData.name}
                      onChange={(e) =>
                        setBankFormData({
                          ...bankFormData,
                          name: e.target.value,
                        })
                      }
                      className="mt-1 text-xs h-8 font-semibold"
                      required
                    />
                  </div>

                  <div>
                    <Label className="text-xs font-semibold">
                      Short Code / Abbreviation * (e.g. BAHL, MEBL, HBL)
                    </Label>
                    <Input
                      placeholder="BAHL"
                      value={bankFormData.shortCode}
                      onChange={(e) =>
                        setBankFormData({
                          ...bankFormData,
                          shortCode: e.target.value.toUpperCase(),
                        })
                      }
                      className="mt-1 text-xs h-8 font-mono font-bold"
                      required
                    />
                  </div>

                  <div>
                    <Label className="text-xs font-semibold">
                      Account Number (Optional)
                    </Label>
                    <Input
                      placeholder="1002-0081-002931-01"
                      value={bankFormData.accountNo}
                      onChange={(e) =>
                        setBankFormData({
                          ...bankFormData,
                          accountNo: e.target.value,
                        })
                      }
                      className="mt-1 text-xs h-8 font-mono"
                    />
                  </div>

                  <div>
                    <Label className="text-xs font-semibold">
                      Branch Name / Location (Optional)
                    </Label>
                    <Input
                      placeholder="New Karachi Industrial Branch"
                      value={bankFormData.branch}
                      onChange={(e) =>
                        setBankFormData({
                          ...bankFormData,
                          branch: e.target.value,
                        })
                      }
                      className="mt-1 text-xs h-8"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setBankModalOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" variant="default" size="sm">
                      {editingBank ? "Update Bank" : "Save Bank"}
                    </Button>
                  </div>
                </form>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
