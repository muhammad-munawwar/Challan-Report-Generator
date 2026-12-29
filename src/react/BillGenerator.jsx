import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  FileText,
  Plus,
  Trash2,
  Printer,
  FileDown,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Building2,
  Receipt,
  Search,
  Sparkles,
  Eye,
  ArrowLeft,
  Calendar,
  Layers,
  Edit3,
  Check,
  ChevronRight,
  ExternalLink,
  ZoomIn,
  ZoomOut,
  Settings,
  X,
  Clock,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Filter,
  Archive,
  FileArchive,
  Loader2,
  FileSpreadsheet,
} from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
} from "./ui/Card";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";
import { Textarea } from "./ui/Textarea";
import { Label } from "./ui/Label";
import { Badge } from "./ui/Badge";
import {
  findUnitOwner,
  suggestUnitFromCustomerName,
  getNextInvoiceNoForCustomer,
  checkDuplicateInvoiceNo,
} from "./lib/utils";

export default function BillGenerator({
  customers = [],
  customerProfiles = {},
  challans = [],
  savedBills = [],
  settings = {},
  onSaveBill,
  onSaveBills,
  onDeleteBill,
  onSaveCustomerProfile,
  onPreviewToggle,
}) {
  const [activeTab, setActiveTab] = useState("create"); // 'create', 'history', 'preview'
  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [invoiceDate, setInvoiceDate] = useState(
    () => new Date().toISOString().split("T")[0],
  );
  const [terms, setTerms] = useState("Net 90");
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 90);
    return d.toISOString().split("T")[0];
  });
  const [departmentSubject, setDepartmentSubject] = useState("TR"); // 'TR', 'TB', or custom
  const [isCustomSubject, setIsCustomSubject] = useState(false);
  const [formError, setFormError] = useState("");
  const [editingBillId, setEditingBillId] = useState(null);
  const [historySearch, setHistorySearch] = useState("");

  // Helper: Normalize items from bill object (backward compatible with old single-item bills)
  const getBillItems = (bill) => {
    if (!bill) return [];
    if (Array.isArray(bill.items) && bill.items.length > 0) {
      return bill.items.map((it, idx) => ({
        id: it.id || `item_${idx + 1}`,
        itemDescription: it.itemDescription || "",
        quantity:
          it.quantity !== undefined && it.quantity !== "" ? it.quantity : "",
        unit: it.unit || "PCS",
        rate: it.rate !== undefined && it.rate !== "" ? it.rate : "",
        amount: parseFloat(it.amount) || 0,
        selectedChallans: Array.isArray(it.selectedChallans)
          ? it.selectedChallans
          : [],
      }));
    }
    // Backward compatibility for legacy single-item invoices
    if (bill.itemDescription !== undefined || bill.quantity !== undefined) {
      return [
        {
          id: "item_1",
          itemDescription: bill.itemDescription || "",
          quantity:
            bill.quantity !== undefined && bill.quantity !== ""
              ? bill.quantity
              : "",
          unit: bill.unit || "PCS",
          rate: bill.rate !== undefined && bill.rate !== "" ? bill.rate : "",
          amount: parseFloat(bill.amount) || 0,
          selectedChallans: Array.isArray(bill.selectedChallans)
            ? bill.selectedChallans
            : [],
        },
      ];
    }
    return [
      {
        id: "item_1",
        itemDescription: "",
        quantity: "",
        unit: "PCS",
        rate: "",
        amount: 0,
        selectedChallans: [],
      },
    ];
  };

  // Helper: Calculate aggregate totals from items
  const calculateBillTotals = (items) => {
    const list = Array.isArray(items) ? items : [];
    let totalQty = 0;
    let totalAmount = 0;
    list.forEach((it) => {
      const q = parseFloat(it.quantity) || 0;
      const r = parseFloat(it.rate) || 0;
      const hasQty =
        it.quantity !== "" &&
        it.quantity !== null &&
        it.quantity !== undefined &&
        q > 0;
      const a =
        parseFloat(it.amount) || Math.round((hasQty ? q * r : r) * 100) / 100;
      totalQty += q;
      totalAmount += a;
    });
    return {
      totalQty: Math.round(totalQty * 100) / 100,
      totalAmount: Math.round(totalAmount * 100) / 100,
    };
  };

  const createNewItem = (id) => ({
    id:
      id || `item_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    itemDescription: "",
    quantity: "",
    unit: "PCS",
    rate: "",
    amount: 0,
    selectedChallans: [],
  });

  const createNewBill = (
    invNo = settings?.nextInvoiceNo || "INV-001083",
    id = null,
  ) => ({
    id:
      id ||
      "temp_" + Date.now() + "_" + Math.random().toString(36).substring(2, 5),
    invoiceNo: invNo,
    isManual: false,
    items: [createNewItem("item_1")],
    quantity: 0,
    amount: 0,
    unit: "PCS",
    notes: "Thanks for your business.\nChallan Number: ",
    selectedChallans: [],
  });

  // Queue of bills (can create 1, 2, 3, 4+ at once!)
  const [billsQueue, setBillsQueue] = useState(() => [
    createNewBill(settings?.nextInvoiceNo || "INV-001083"),
  ]);

  // Modal for picking recorded challans for a bill item
  const [challanPickerModal, setChallanPickerModal] = useState({
    isOpen: false,
    billIndex: null,
    itemIndex: null,
    selectedIds: [],
  });

  // Modal for editing customer address profile and unique invoice unit
  const [customerProfileModal, setCustomerProfileModal] = useState({
    isOpen: false,
    customer: "",
    address: "",
    phone: "",
    contactPerson: "",
    unit: "",
    error: "",
  });

  // Modal for showing duplicate invoice number validation error
  const [duplicateModalInfo, setDuplicateModalInfo] = useState({
    isOpen: false,
    invoiceNo: "",
    existingCustomer: "",
    existingDate: "",
    message: "",
  });

  // Preview State & Interactive Calculations
  const [previewBills, setPreviewBills] = useState([]);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [editablePreviewData, setEditablePreviewData] = useState({});
  const [zoom, setZoom] = useState(90); // Default 90% zoom for perfect screen fit
  const [isEditMode, setIsEditMode] = useState(false);
  const [showDuplicate, setShowDuplicate] = useState(true);
  const [reportEdits, setReportEdits] = useState({});

  // Batch Multi-Bill Selection & 3-Mode Print States
  const [selectedBillIds, setSelectedBillIds] = useState([]);
  const [lastSelectedId, setLastSelectedId] = useState(null);
  const [isDraggingSelect, setIsDraggingSelect] = useState(false);
  const dragSelectModeRef = useRef(true); // true = selecting, false = deselecting
  const dragVisitedIdsRef = useRef(new Set());
  const historyTableScrollRef = useRef(null);
  const autoScrollIntervalRef = useRef(null);
  const lastMousePosRef = useRef({ x: 0, y: 0 });
  const [printMode, setPrintMode] = useState("both"); // 'both' (Real + Duplicate), 'original' (Real only), 'duplicate' (Duplicate only)
  const [previewSource, setPreviewSource] = useState("create"); // 'create' or 'history'

  // Sorting States for History List & Summary Report
  const [historySortBy, setHistorySortBy] = useState("invoice_desc"); // Default strictly by Invoice Number (Highest first)
  const [summarySortBy, setSummarySortBy] = useState("invoice_asc"); // Default Invoice Number wise as requested

  // Date Range & Date Type Filtering States (Invoice Date vs Created Date)
  const [dateFilterType, setDateFilterType] = useState("invoiceDate"); // 'invoiceDate' | 'createdAt'
  const [datePreset, setDatePreset] = useState("all"); // 'all', 'today', 'this_month', 'last_month', 'custom'
  const [filterFromDate, setFilterFromDate] = useState("");
  const [filterToDate, setFilterToDate] = useState("");

  // Separate PDFs ZIP Export states
  const [exportSeparateZip, setExportSeparateZip] = useState(false);
  const [isExportingZip, setIsExportingZip] = useState(false);

  // Modal for Invoice Preview Settings (Due Date, Terms, Bulk Party Bill To)
  const INVOICE_PRINT_DEFAULTS_KEY = "challan_bill_print_defaults";
  const getSavedInvoicePrintDefaults = () => {
    try {
      const raw = localStorage.getItem(INVOICE_PRINT_DEFAULTS_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return {
      showDueDate: true,
      dueDateOption: "days",
      dueDays: 90,
      fixedDueDate: "",
      showTerms: true,
      termsValue: "Net 90",
    };
  };

  const [previewSettingsModal, setPreviewSettingsModal] = useState(() => {
    const defs = getSavedInvoicePrintDefaults();
    return {
      isOpen: false,
      showDueDate: defs.showDueDate !== false,
      dueDateOption: defs.dueDateOption || "days", // 'days' | 'fixed'
      dueDays: defs.dueDays ?? 90,
      fixedDueDate: defs.fixedDueDate || "",
      showTerms: defs.showTerms !== false,
      termsValue: defs.termsValue || "Net 90",
      departmentSubject: "TR",
      billToCustomer: "",
      billToAddress: "",
      saveToCustomerProfile: true,
    };
  });

  // In-place editable text helper component (same as SupplierLedgerReport)
  const EditableText = ({
    editKey,
    value,
    className = "",
    style = {},
    as: Comp = "span",
    onValueChange,
  }) => {
    const rawKey = editKey.includes("_")
      ? editKey.split("_").slice(1).join("_")
      : editKey;
    const currentVal =
      reportEdits[editKey] !== undefined
        ? reportEdits[editKey]
        : reportEdits[rawKey] !== undefined
          ? reportEdits[rawKey]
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

    const isEdited =
      reportEdits[editKey] !== undefined || reportEdits[rawKey] !== undefined;

    return (
      <Comp
        contentEditable
        suppressContentEditableWarning
        className={`${className} cursor-text transition-colors duration-150 ${
          isEdited
            ? "bg-amber-100/90 text-slate-950 font-bold rounded px-1 ring-1 ring-amber-400"
            : "hover:bg-amber-50/80 focus:bg-amber-50 focus:ring-1 focus:ring-amber-500 rounded px-0.5"
        }`}
        style={{
          ...style,
          outline: "none",
          display: Comp === "span" ? "inline-block" : undefined,
        }}
        onBlur={(e) => {
          const newVal = e.currentTarget.innerText;
          if (newVal !== String(value || "")) {
            setReportEdits((prev) => ({ ...prev, [editKey]: newVal }));
            if (onValueChange) onValueChange(newVal);
          } else if (reportEdits[editKey] !== undefined) {
            setReportEdits((prev) => {
              const copy = { ...prev };
              delete copy[editKey];
              return copy;
            });
            if (onValueChange) onValueChange(value);
          }
        }}
        title="Directly editable text"
      >
        {currentVal}
      </Comp>
    );
  };

  // Updaters for live bill modifications in Preview mode
  const handleUpdateBillField = (bIdx, field, val) => {
    setPreviewBills((prev) => {
      const next = [...prev];
      if (next[bIdx]) {
        next[bIdx] = { ...next[bIdx], [field]: val };
      }
      return next;
    });
    if (bIdx === 0 && previewBills.length <= 1) {
      setEditablePreviewData((prev) => ({ ...prev, [field]: val }));
    }
  };

  const handleUpdateItemField = (bIdx, itemIdx, field, val) => {
    setPreviewBills((prev) => {
      const next = [...prev];
      if (!next[bIdx]) return prev;
      const target = { ...next[bIdx] };
      const items = [...getBillItems(target)];
      if (!items[itemIdx]) return prev;
      items[itemIdx] = { ...items[itemIdx], [field]: val };
      if (field === "quantity" || field === "rate") {
        const qtyVal = items[itemIdx].quantity;
        const q = parseFloat(qtyVal) || 0;
        const r = parseFloat(items[itemIdx].rate) || 0;
        const hasQty =
          qtyVal !== "" && qtyVal !== null && qtyVal !== undefined && q > 0;
        items[itemIdx].amount = Math.round((hasQty ? q * r : r) * 100) / 100;
      }
      const { totalQty, totalAmount } = calculateBillTotals(items);
      target.items = items;
      target.quantity = totalQty;
      target.amount = totalAmount;
      next[bIdx] = target;
      return next;
    });
    if (bIdx === 0 && previewBills.length <= 1) {
      const currentItems = [...getBillItems(editablePreviewData)];
      if (currentItems[itemIdx]) {
        currentItems[itemIdx] = { ...currentItems[itemIdx], [field]: val };
        if (field === "quantity" || field === "rate") {
          const qtyVal = currentItems[itemIdx].quantity;
          const q = parseFloat(qtyVal) || 0;
          const r = parseFloat(currentItems[itemIdx].rate) || 0;
          const hasQty =
            qtyVal !== "" && qtyVal !== null && qtyVal !== undefined && q > 0;
          currentItems[itemIdx].amount =
            Math.round((hasQty ? q * r : r) * 100) / 100;
        }
        const { totalQty, totalAmount } = calculateBillTotals(currentItems);
        setEditablePreviewData((prev) => ({
          ...prev,
          items: currentItems,
          quantity: totalQty,
          amount: totalAmount,
        }));
      }
    }
  };

  // Open Preview Settings modal with currently previewed bill defaults
  const handleOpenPreviewSettings = () => {
    const currentBill = previewBills[0] || editablePreviewData || {};
    const currentTerms =
      currentBill.terms !== undefined ? currentBill.terms : terms || "Net 90";
    const currentDueDate = currentBill.dueDate || dueDate || "";
    const currentCust = currentBill.customer || selectedCustomer || "";
    const currentAddr =
      currentBill.customerAddress ||
      customerProfiles[currentCust]?.address ||
      "";

    let initialDays = 90;
    if (currentBill.invoiceDate && currentDueDate) {
      try {
        const d1 = new Date(currentBill.invoiceDate);
        const d2 = new Date(currentDueDate);
        const diffTime = d2.getTime() - d1.getTime();
        const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
        if (!isNaN(diffDays) && diffDays > 0) initialDays = diffDays;
      } catch (e) {}
    } else if (currentTerms && currentTerms.includes("30")) {
      initialDays = 30;
    } else if (currentTerms && currentTerms.includes("60")) {
      initialDays = 60;
    } else if (currentTerms && currentTerms.includes("90")) {
      initialDays = 90;
    }

    const currentDept =
      currentBill.departmentSubject || departmentSubject || "TR";

    setPreviewSettingsModal({
      isOpen: true,
      showDueDate: currentBill.showDueDate !== false,
      dueDateOption: "days",
      dueDays: initialDays,
      fixedDueDate: currentDueDate || new Date().toISOString().split("T")[0],
      showTerms: currentBill.showTerms !== false,
      termsValue: currentTerms,
      departmentSubject: currentDept,
      billToCustomer: currentCust,
      billToAddress: currentAddr,
      saveToCustomerProfile: true,
    });
  };

  // Apply settings across all previewed bills
  const handleApplyPreviewSettings = async () => {
    const {
      showDueDate,
      dueDateOption,
      dueDays,
      fixedDueDate,
      showTerms,
      termsValue,
      departmentSubject: modalDept,
      billToCustomer,
      billToAddress,
      saveToCustomerProfile,
    } = previewSettingsModal;

    const computeDueDateForBill = (billInvDate) => {
      if (dueDateOption === "fixed" && fixedDueDate) {
        return fixedDueDate;
      }
      const days = parseInt(dueDays, 10) || 0;
      try {
        const d = billInvDate ? new Date(billInvDate) : new Date();
        d.setDate(d.getDate() + days);
        return d.toISOString().split("T")[0];
      } catch (e) {
        return fixedDueDate || "";
      }
    };

    const finalDept = modalDept ? modalDept.trim() : "TR";

    // Save print defaults (showDueDate, showTerms, termsValue, dueDateOption, dueDays, fixedDueDate)
    try {
      localStorage.setItem(
        INVOICE_PRINT_DEFAULTS_KEY,
        JSON.stringify({
          showDueDate,
          dueDateOption,
          dueDays,
          fixedDueDate,
          showTerms,
          termsValue,
        }),
      );
    } catch (e) {}

    // Update all bills in preview
    setPreviewBills((prev) => {
      return prev.map((b) => {
        const nextDueDate = showDueDate
          ? computeDueDateForBill(b.invoiceDate)
          : b.dueDate;
        return {
          ...b,
          showDueDate,
          showTerms,
          dueDate: showDueDate ? nextDueDate : b.dueDate,
          terms: showTerms ? termsValue : b.terms,
          departmentSubject: finalDept,
          customer: billToCustomer.trim() ? billToCustomer.trim() : b.customer,
          customerAddress:
            billToAddress !== undefined ? billToAddress : b.customerAddress,
        };
      });
    });

    setEditablePreviewData((prev) => {
      const nextDueDate = showDueDate
        ? computeDueDateForBill(prev?.invoiceDate)
        : prev?.dueDate;
      return {
        ...prev,
        showDueDate,
        showTerms,
        dueDate: showDueDate ? nextDueDate : prev?.dueDate,
        terms: showTerms ? termsValue : prev?.terms,
        departmentSubject: finalDept,
        customer: billToCustomer.trim()
          ? billToCustomer.trim()
          : prev?.customer,
        customerAddress:
          billToAddress !== undefined ? billToAddress : prev?.customerAddress,
      };
    });

    // Clear stale in-place text edits that would conflict with newly applied settings
    setReportEdits((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => {
        if (
          k.endsWith("_customer") ||
          k === "customer" ||
          k.endsWith("_customerAddress") ||
          k === "customerAddress" ||
          k.endsWith("_dueDate") ||
          k === "dueDate" ||
          k.endsWith("_terms") ||
          k === "terms" ||
          k.endsWith("_departmentSubject") ||
          k === "departmentSubject"
        ) {
          delete next[k];
        }
      });
      return next;
    });

    // Also update parent state so if user navigates back to create tab, changes are kept
    if (billToCustomer.trim()) {
      setSelectedCustomer(billToCustomer.trim());
    }
    if (showTerms && termsValue) {
      setTerms(termsValue);
    }
    if (finalDept) {
      setDepartmentSubject(finalDept);
      setIsCustomSubject(finalDept !== "TR" && finalDept !== "TB");
    }

    // Save to customer address profile if requested
    const targetCustForProfile =
      billToCustomer.trim() ||
      previewBills[0]?.customer ||
      editablePreviewData?.customer ||
      "";
    if (
      saveToCustomerProfile &&
      targetCustForProfile &&
      onSaveCustomerProfile
    ) {
      const existingProf = customerProfiles[targetCustForProfile] || {};
      try {
        await onSaveCustomerProfile(targetCustForProfile, {
          ...existingProf,
          name: targetCustForProfile,
          address: billToAddress,
        });
      } catch (err) {
        console.error("Failed to update customer profile:", err);
      }
    }

    // Also persist updated address/settings to already-saved bills in database
    const savedInPreview = previewBills.filter(
      (b) => b.id && !String(b.id).startsWith("temp_"),
    );
    if (savedInPreview.length > 0) {
      const updatedSaved = savedInPreview.map((b) => ({
        ...b,
        showDueDate,
        showTerms,
        dueDate: showDueDate ? computeDueDateForBill(b.invoiceDate) : b.dueDate,
        terms: showTerms ? termsValue : b.terms,
        departmentSubject: finalDept,
        customer: billToCustomer.trim() ? billToCustomer.trim() : b.customer,
        customerAddress:
          billToAddress !== undefined ? billToAddress : b.customerAddress,
      }));
      try {
        if (onSaveBills) {
          await onSaveBills(updatedSaved);
        } else if (onSaveBill) {
          for (const ub of updatedSaved) {
            await onSaveBill(ub);
          }
        }
      } catch (err) {
        console.error("Failed to persist updated bill address:", err);
      }
    }

    setPreviewSettingsModal((prev) => ({ ...prev, isOpen: false }));
  };

  // Auto calculate due date when invoice date or terms change
  useEffect(() => {
    if (invoiceDate) {
      try {
        const d = new Date(invoiceDate);
        let days = 90;
        if (terms && terms.includes("30")) days = 30;
        else if (terms && terms.includes("60")) days = 60;
        else if (terms && terms.includes("90")) days = 90;
        d.setDate(d.getDate() + days);
        setDueDate(d.toISOString().split("T")[0]);
      } catch (e) {}
    }
  }, [invoiceDate, terms]);

  // When customer changes, if address profile exists, inform user
  const currentCustomerProfile = useMemo(() => {
    if (!selectedCustomer) return null;
    return customerProfiles[selectedCustomer] || null;
  }, [selectedCustomer, customerProfiles]);

  // Previous items from this customer's challans for instant autofill
  const customerPreviousItems = useMemo(() => {
    if (!selectedCustomer || !challans.length) return [];
    const custLower = selectedCustomer.trim().toLowerCase();
    const matched = challans.filter(
      (c) => (c.customer || "").trim().toLowerCase() === custLower,
    );
    const map = new Map();
    matched.forEach((c) => {
      const it = (c.item || "").trim();
      const st = (c.styleNo || "").trim();
      const ds = (c.design || "").trim();
      if (it && !map.has(it.toLowerCase())) {
        map.set(it.toLowerCase(), {
          item: it,
          styleNo: st,
          design: ds,
          sampleFormatted: `${ds ? ds + "\n" : ""}${it}${st ? "\nSTY#" + st : ""}`,
        });
      }
    });
    return Array.from(map.values());
  }, [selectedCustomer, challans]);

  // Candidate challans for this customer
  const customerChallans = useMemo(() => {
    if (!selectedCustomer || !challans.length) return [];
    const custLower = selectedCustomer.trim().toLowerCase();
    return challans.filter(
      (c) => (c.customer || "").trim().toLowerCase() === custLower,
    );
  }, [selectedCustomer, challans]);

  // Date Extraction Helpers for Invoices & System Creation Timestamps
  const getBillCreatedDate = (bill) => {
    if (!bill) return "";
    if (bill.createdAt) {
      try {
        const d = new Date(bill.createdAt);
        if (!isNaN(d.getTime())) return d.toISOString().split("T")[0];
      } catch (e) {}
    }
    if (bill.id && typeof bill.id === "string" && bill.id.startsWith("inv_")) {
      const parts = bill.id.split("_");
      const ts = parseInt(parts[1], 10);
      if (!isNaN(ts) && ts > 1000000000000) {
        try {
          return new Date(ts).toISOString().split("T")[0];
        } catch (e) {}
      }
    }
    return bill.invoiceDate || "";
  };

  const getBillInvoiceDate = (bill) => {
    if (!bill || !bill.invoiceDate) return "";
    const match = String(bill.invoiceDate).match(/^\d{4}-\d{2}-\d{2}/);
    if (match) return match[0];
    try {
      const d = new Date(bill.invoiceDate);
      if (!isNaN(d.getTime())) return d.toISOString().split("T")[0];
    } catch (e) {}
    return String(bill.invoiceDate);
  };

  // Extract trailing numeric value from invoice number (e.g. INV-SI-1111 -> 1111, INV-2000 -> 2000)
  const extractTrailingInvoiceNum = (invNo) => {
    const match = String(invNo || "").trim().match(/(\d+)$/);
    return match ? parseInt(match[1], 10) : 0;
  };

  // Robust multi-criteria sorter for bills (Invoice #, Dates, Amount, Customer)
  const sortBills = (billsList, sortBy) => {
    if (!Array.isArray(billsList)) return [];
    const list = [...billsList];
    const compareInvAsc = (a, b) => {
      const diff = extractTrailingInvoiceNum(a.invoiceNo) - extractTrailingInvoiceNum(b.invoiceNo);
      if (diff !== 0) return diff;
      return String(a.invoiceNo || "").localeCompare(
        String(b.invoiceNo || ""),
        undefined,
        { numeric: true, sensitivity: "base" },
      );
    };
    const compareInvDesc = (a, b) => -compareInvAsc(a, b);

    return list.sort((a, b) => {
      switch (sortBy) {
        case "invoice_asc":
          return compareInvAsc(a, b);
        case "invoice_desc":
          return compareInvDesc(a, b);
        case "date_desc": {
          const da = new Date(a.invoiceDate || 0).getTime() || 0;
          const db = new Date(b.invoiceDate || 0).getTime() || 0;
          if (db !== da) return db - da;
          return compareInvDesc(a, b);
        }
        case "date_asc": {
          const da = new Date(a.invoiceDate || 0).getTime() || 0;
          const db = new Date(b.invoiceDate || 0).getTime() || 0;
          if (da !== db) return da - db;
          return compareInvAsc(a, b);
        }
        case "created_desc": {
          const da = new Date(a.createdAt || a.invoiceDate || 0).getTime() || 0;
          const db = new Date(b.createdAt || b.invoiceDate || 0).getTime() || 0;
          if (db !== da) return db - da;
          return compareInvDesc(a, b);
        }
        case "created_asc": {
          const da = new Date(a.createdAt || a.invoiceDate || 0).getTime() || 0;
          const db = new Date(b.createdAt || b.invoiceDate || 0).getTime() || 0;
          if (da !== db) return da - db;
          return compareInvAsc(a, b);
        }
        case "amount_desc": {
          const diff =
            (parseFloat(b.amount) || 0) - (parseFloat(a.amount) || 0);
          if (diff !== 0) return diff;
          return compareInvDesc(a, b);
        }
        case "amount_asc": {
          const diff =
            (parseFloat(a.amount) || 0) - (parseFloat(b.amount) || 0);
          if (diff !== 0) return diff;
          return compareInvAsc(a, b);
        }
        case "customer_asc":
          return String(a.customer || "").localeCompare(
            String(b.customer || ""),
          );
        case "customer_desc":
          return String(b.customer || "").localeCompare(
            String(a.customer || ""),
          );
        default:
          return 0;
      }
    });
  };

  // Quick Preset Date Ranges Handlers
  const handleDatePresetChange = (preset) => {
    setDatePreset(preset);
    const now = new Date();
    if (preset === "all") {
      setFilterFromDate("");
      setFilterToDate("");
    } else if (preset === "today") {
      const todayStr = now.toISOString().split("T")[0];
      setFilterFromDate(todayStr);
      setFilterToDate(todayStr);
    } else if (preset === "this_month") {
      const year = now.getFullYear();
      const month = now.getMonth();
      const firstDay = new Date(year, month, 1);
      const lastDay = new Date(year, month + 1, 0);
      setFilterFromDate(firstDay.toISOString().split("T")[0]);
      setFilterToDate(lastDay.toISOString().split("T")[0]);
    } else if (preset === "last_month") {
      const year = now.getFullYear();
      const month = now.getMonth();
      const firstDay = new Date(year, month - 1, 1);
      const lastDay = new Date(year, month, 0);
      setFilterFromDate(firstDay.toISOString().split("T")[0]);
      setFilterToDate(lastDay.toISOString().split("T")[0]);
    }
  };

  const handleClearDateFilter = () => {
    setDatePreset("all");
    setFilterFromDate("");
    setFilterToDate("");
  };

  // Filtered & sorted saved bills for history search & date range
  const filteredSavedBills = useMemo(() => {
    let result = savedBills;

    // 1. Text Search Filter (Invoice #, Customer, Description, Items)
    if (historySearch.trim()) {
      const q = historySearch.trim().toLowerCase();
      result = result.filter((b) => {
        const inv = String(b.invoiceNo || "").toLowerCase();
        const cust = String(b.customer || "").toLowerCase();
        const desc = String(b.itemDescription || "").toLowerCase();
        const itemsText = (b.items || [])
          .map((it) => it.itemDescription || "")
          .join(" ")
          .toLowerCase();
        return (
          inv.includes(q) ||
          cust.includes(q) ||
          desc.includes(q) ||
          itemsText.includes(q)
        );
      });
    }

    // 2. Date Filter (Invoice Date or Created Date)
    if (filterFromDate || filterToDate) {
      result = result.filter((b) => {
        const dStr =
          dateFilterType === "createdAt"
            ? getBillCreatedDate(b)
            : getBillInvoiceDate(b);
        if (!dStr) return false;
        if (filterFromDate && dStr < filterFromDate) return false;
        if (filterToDate && dStr > filterToDate) return false;
        return true;
      });
    }

    return sortBills(result, historySortBy);
  }, [
    savedBills,
    historySearch,
    dateFilterType,
    filterFromDate,
    filterToDate,
    historySortBy,
  ]);

  const handleHistoryHeaderSort = (field) => {
    if (field === "invoice") {
      setHistorySortBy((prev) =>
        prev === "invoice_asc" ? "invoice_desc" : "invoice_asc",
      );
    } else if (field === "date") {
      if (dateFilterType === "createdAt") {
        setHistorySortBy((prev) =>
          prev === "created_desc" ? "created_asc" : "created_desc",
        );
      } else {
        setHistorySortBy((prev) =>
          prev === "date_desc" ? "date_asc" : "date_desc",
        );
      }
    } else if (field === "customer") {
      setHistorySortBy((prev) =>
        prev === "customer_asc" ? "customer_desc" : "customer_asc",
      );
    } else if (field === "amount") {
      setHistorySortBy((prev) =>
        prev === "amount_desc" ? "amount_asc" : "amount_desc",
      );
    }
  };

  // Batch Multi-Bill Print Pages Calculation (supports Real + Duplicate, Real Only, Duplicate Only)
  const previewPages = useMemo(() => {
    if (!previewBills || previewBills.length === 0) {
      if (editablePreviewData && Object.keys(editablePreviewData).length > 0) {
        if (printMode === "both") {
          return [
            {
              bill: editablePreviewData,
              billIndex: 0,
              isDuplicate: false,
              key: "single_real",
              typeLabel: "Original (Real)",
            },
            {
              bill: editablePreviewData,
              billIndex: 0,
              isDuplicate: true,
              key: "single_dupl",
              typeLabel: "Duplicate",
            },
          ];
        } else if (printMode === "original") {
          return [
            {
              bill: editablePreviewData,
              billIndex: 0,
              isDuplicate: false,
              key: "single_real",
              typeLabel: "Original (Real)",
            },
          ];
        } else {
          return [
            {
              bill: editablePreviewData,
              billIndex: 0,
              isDuplicate: true,
              key: "single_dupl",
              typeLabel: "Duplicate",
            },
          ];
        }
      }
      return [];
    }

    const pages = [];
    previewBills.forEach((bill, bIdx) => {
      const effectiveBill =
        previewBills.length === 1 && editablePreviewData?.id === bill?.id
          ? { ...bill, ...editablePreviewData }
          : bill;

      if (printMode === "both") {
        // Real sheet first, followed immediately by its Duplicate sheet
        pages.push({
          bill: effectiveBill,
          billIndex: bIdx,
          isDuplicate: false,
          key: `${effectiveBill.id || bIdx}_real`,
          typeLabel: "Original (Real)",
        });
        pages.push({
          bill: effectiveBill,
          billIndex: bIdx,
          isDuplicate: true,
          key: `${effectiveBill.id || bIdx}_dupl`,
          typeLabel: "Duplicate",
        });
      } else if (printMode === "original") {
        // Real sheet only
        pages.push({
          bill: effectiveBill,
          billIndex: bIdx,
          isDuplicate: false,
          key: `${effectiveBill.id || bIdx}_real`,
          typeLabel: "Original (Real)",
        });
      } else if (printMode === "duplicate") {
        // Duplicate sheet only
        pages.push({
          bill: effectiveBill,
          billIndex: bIdx,
          isDuplicate: true,
          key: `${effectiveBill.id || bIdx}_dupl`,
          typeLabel: "Duplicate",
        });
      }
    });

    return pages;
  }, [previewBills, printMode, editablePreviewData]);

  // Batch Selection Handlers with Explorer-like Shift / Ctrl / Click & Drag support
  const handleSelectBillWithModifiers = (id, e) => {
    const isShift = e.shiftKey;
    const isCtrl = e.ctrlKey || e.metaKey;

    if (isShift && lastSelectedId) {
      const idxA = filteredSavedBills.findIndex((b) => b.id === lastSelectedId);
      const idxB = filteredSavedBills.findIndex((b) => b.id === id);
      if (idxA !== -1 && idxB !== -1) {
        const start = Math.min(idxA, idxB);
        const end = Math.max(idxA, idxB);
        const rangeIds = filteredSavedBills
          .slice(start, end + 1)
          .map((b) => b.id);
        setSelectedBillIds((prev) =>
          Array.from(new Set([...prev, ...rangeIds])),
        );
        return;
      }
    }

    if (isCtrl) {
      setSelectedBillIds((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
      );
      setLastSelectedId(id);
      return;
    }

    // Normal Click on checkbox or row
    setSelectedBillIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
    setLastSelectedId(id);
  };

  const handleToggleSelectBill = (id, e) => {
    if (e) {
      handleSelectBillWithModifiers(id, e);
    } else {
      setSelectedBillIds((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
      );
      setLastSelectedId(id);
    }
  };

  // Mouse Drag Selection Handlers
  const handleRowMouseDown = (id, e) => {
    // Ignore clicks on buttons/inputs/links
    if (e.target.closest("button") || e.target.closest("a")) return;
    // Right click ignore
    if (e.button !== 0) return;

    if (e.shiftKey || e.ctrlKey || e.metaKey) {
      handleSelectBillWithModifiers(id, e);
      return;
    }

    setIsDraggingSelect(true);
    const willSelect = !selectedBillIds.includes(id);
    dragSelectModeRef.current = willSelect;
    dragVisitedIdsRef.current = new Set([id]);

    setSelectedBillIds((prev) => {
      if (willSelect) {
        return prev.includes(id) ? prev : [...prev, id];
      } else {
        return prev.filter((x) => x !== id);
      }
    });
    setLastSelectedId(id);
  };

  const handleRowMouseEnter = (id) => {
    if (!isDraggingSelect) return;
    if (dragVisitedIdsRef.current.has(id)) return;
    dragVisitedIdsRef.current.add(id);

    const willSelect = dragSelectModeRef.current;
    setSelectedBillIds((prev) => {
      if (willSelect) {
        return prev.includes(id) ? prev : [...prev, id];
      } else {
        return prev.filter((x) => x !== id);
      }
    });
    setLastSelectedId(id);
  };

  // Global mouse up & auto-scroll while dragging
  useEffect(() => {
    const handleGlobalMouseUp = () => {
      if (isDraggingSelect) {
        setIsDraggingSelect(false);
        dragVisitedIdsRef.current = new Set();
        if (autoScrollIntervalRef.current) {
          clearInterval(autoScrollIntervalRef.current);
          autoScrollIntervalRef.current = null;
        }
      }
    };

    const handleGlobalMouseMove = (e) => {
      if (!isDraggingSelect) return;
      lastMousePosRef.current = { x: e.clientX, y: e.clientY };
      const container = historyTableScrollRef.current;
      if (!container) return;

      const rect = container.getBoundingClientRect();
      const edgeThreshold = 45;
      let scrollSpeed = 0;

      if (e.clientY < rect.top + edgeThreshold) {
        const dist = rect.top + edgeThreshold - e.clientY;
        scrollSpeed = -Math.min(30, Math.max(8, Math.floor(dist / 3)));
      } else if (e.clientY > rect.bottom - edgeThreshold) {
        const dist = e.clientY - (rect.bottom - edgeThreshold);
        scrollSpeed = Math.min(30, Math.max(8, Math.floor(dist / 3)));
      }

      if (scrollSpeed !== 0) {
        if (!autoScrollIntervalRef.current) {
          autoScrollIntervalRef.current = setInterval(() => {
            if (historyTableScrollRef.current) {
              historyTableScrollRef.current.scrollTop += scrollSpeed;

              // Dynamically select rows as they scroll past under the cursor
              try {
                const el = document.elementFromPoint(
                  lastMousePosRef.current.x,
                  lastMousePosRef.current.y,
                );
                const row = el?.closest("tr[data-bill-id]");
                if (row) {
                  const rId = row.getAttribute("data-bill-id");
                  if (rId && !dragVisitedIdsRef.current.has(rId)) {
                    dragVisitedIdsRef.current.add(rId);
                    const willSelect = dragSelectModeRef.current;
                    setSelectedBillIds((prev) =>
                      willSelect
                        ? prev.includes(rId)
                          ? prev
                          : [...prev, rId]
                        : prev.filter((x) => x !== rId),
                    );
                    setLastSelectedId(rId);
                  }
                }
              } catch (err) {}
            }
          }, 20);
        }
      } else {
        if (autoScrollIntervalRef.current) {
          clearInterval(autoScrollIntervalRef.current);
          autoScrollIntervalRef.current = null;
        }
      }
    };

    window.addEventListener("mouseup", handleGlobalMouseUp);
    window.addEventListener("mousemove", handleGlobalMouseMove);

    return () => {
      window.removeEventListener("mouseup", handleGlobalMouseUp);
      window.removeEventListener("mousemove", handleGlobalMouseMove);
      if (autoScrollIntervalRef.current) {
        clearInterval(autoScrollIntervalRef.current);
        autoScrollIntervalRef.current = null;
      }
    };
  }, [isDraggingSelect]);

  const handleToggleSelectAll = () => {
    if (filteredSavedBills.length === 0) return;
    const allFilteredIds = filteredSavedBills.map((b) => b.id);
    const allSelected = allFilteredIds.every((id) =>
      selectedBillIds.includes(id),
    );
    if (allSelected) {
      setSelectedBillIds((prev) =>
        prev.filter((id) => !allFilteredIds.includes(id)),
      );
    } else {
      setSelectedBillIds((prev) =>
        Array.from(new Set([...prev, ...allFilteredIds])),
      );
    }
  };

  const handleBatchPreviewSelected = () => {
    if (selectedBillIds.length === 0) return;
    const selected = savedBills.filter((b) => selectedBillIds.includes(b.id));
    if (selected.length === 0) return;
    const sortedSelected = sortBills(selected, historySortBy);
    const defs = getSavedInvoicePrintDefaults();
    const preparedSelected = sortedSelected.map((b) => ({
      ...b,
      showDueDate:
        b.showDueDate !== undefined
          ? b.showDueDate
          : defs.showDueDate !== false,
      showTerms:
        b.showTerms !== undefined ? b.showTerms : defs.showTerms !== false,
      terms: b.terms !== undefined ? b.terms : defs.termsValue || "Net 90",
    }));
    setPreviewBills(preparedSelected);
    setPreviewIndex(0);
    setEditablePreviewData({ ...preparedSelected[0] });
    setReportEdits({});
    setIsEditMode(false);
    setPreviewSource("history");
    setActiveTab("preview");
    if (onPreviewToggle) onPreviewToggle(true);
  };

  const handleGenerateSummaryReport = () => {
    if (selectedBillIds.length === 0) return;
    setSummarySortBy("invoice_asc"); // Default strictly to Invoice Number wise as requested
    setActiveTab("summary");
    if (onPreviewToggle) onPreviewToggle(true);
  };

  // Add another bill to queue
  const handleAddMoreBill = () => {
    const lastBill = billsQueue[billsQueue.length - 1];
    let nextInv = "";
    if (lastBill && lastBill.invoiceNo) {
      const matchUnit = String(lastBill.invoiceNo).match(
        /^(INV-[A-Z0-9]+-)(\d+)$/i,
      );
      const matchSimple = String(lastBill.invoiceNo).match(/^(INV-?)(\d+)$/i);
      if (matchUnit) {
        const nextNum = parseInt(matchUnit[2], 10) + 1;
        nextInv = `${matchUnit[1]}${nextNum}`;
      } else if (matchSimple) {
        const nextNum = (parseInt(matchSimple[2], 10) + 1)
          .toString()
          .padStart(matchSimple[2].length, "0");
        nextInv = `${matchSimple[1]}${nextNum}`;
      } else {
        nextInv = `${lastBill.invoiceNo}-1`;
      }
    } else {
      nextInv = getNextInvoiceNoForCustomer(
        selectedCustomer,
        customerProfiles,
        savedBills,
      );
    }
    setBillsQueue((prev) => [...prev, createNewBill(nextInv)]);
  };

  // Remove a bill from queue
  const handleRemoveBill = (index) => {
    if (billsQueue.length <= 1) return;
    setBillsQueue((prev) => prev.filter((_, i) => i !== index));
  };

  // Update specific bill top-level fields (invoiceNo, notes)
  const handleBillChange = (index, field, value) => {
    setBillsQueue((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
    if (formError) setFormError("");
  };

  // Add an item row to a specific bill
  const handleAddItemToBill = (billIndex) => {
    setBillsQueue((prev) => {
      const updated = [...prev];
      const targetBill = { ...updated[billIndex] };
      const currentItems = getBillItems(targetBill);
      const nextItems = [...currentItems, createNewItem()];
      const { totalQty, totalAmount } = calculateBillTotals(nextItems);
      targetBill.items = nextItems;
      targetBill.quantity = totalQty;
      targetBill.amount = totalAmount;
      updated[billIndex] = targetBill;
      return updated;
    });
  };

  // Remove an item row from a specific bill
  const handleRemoveItemFromBill = (billIndex, itemIndex) => {
    setBillsQueue((prev) => {
      const updated = [...prev];
      const targetBill = { ...updated[billIndex] };
      const currentItems = getBillItems(targetBill);
      if (currentItems.length <= 1) return prev;
      const nextItems = currentItems.filter((_, idx) => idx !== itemIndex);
      const { totalQty, totalAmount } = calculateBillTotals(nextItems);
      targetBill.items = nextItems;
      targetBill.quantity = totalQty;
      targetBill.amount = totalAmount;
      updated[billIndex] = targetBill;
      return updated;
    });
  };

  // Update a specific item in a bill
  const handleBillItemChange = (billIndex, itemIndex, field, value) => {
    setBillsQueue((prev) => {
      const updated = [...prev];
      const targetBill = { ...updated[billIndex] };
      const currentItems = getBillItems(targetBill).map((it) => ({ ...it }));
      const targetItem = { ...currentItems[itemIndex], [field]: value };

      if (field === "quantity" || field === "rate") {
        const qtyVal = field === "quantity" ? value : targetItem.quantity;
        const rateVal = field === "rate" ? value : targetItem.rate;
        const q = parseFloat(qtyVal) || 0;
        const r = parseFloat(rateVal) || 0;
        const hasQty =
          qtyVal !== "" && qtyVal !== null && qtyVal !== undefined && q > 0;
        targetItem.amount = Math.round((hasQty ? q * r : r) * 100) / 100;
      }

      currentItems[itemIndex] = targetItem;
      const { totalQty, totalAmount } = calculateBillTotals(currentItems);
      targetBill.items = currentItems;
      targetBill.quantity = totalQty;
      targetBill.amount = totalAmount;
      updated[billIndex] = targetBill;
      return updated;
    });
    if (formError) setFormError("");
  };

  // Helper to open Challan picker for a specific bill and item
  const handleOpenChallanPicker = (billIndex, itemIndex = 0) => {
    if (!selectedCustomer) {
      setFormError("Please select a Customer first!");
      return;
    }
    const targetBill = billsQueue[billIndex];
    const items = getBillItems(targetBill);
    const targetItem = items[itemIndex] || {};
    const currentSelected = targetItem.selectedChallans || [];
    setChallanPickerModal({
      isOpen: true,
      billIndex,
      itemIndex,
      selectedIds: currentSelected,
    });
  };

  // Confirm Challans picked
  const handleApplyPickedChallans = () => {
    const { billIndex, itemIndex, selectedIds } = challanPickerModal;
    if (billIndex === null || itemIndex === null) return;

    const picked = customerChallans.filter((c) => selectedIds.includes(c.id));
    const totalQty = picked.reduce(
      (sum, c) => sum + (parseFloat(c.totalQuantity) || 0),
      0,
    );
    const challanNumbers = picked
      .map((c) => c.serialNo || c.challanNo || "")
      .filter(Boolean)
      .join(", ");

    setBillsQueue((prev) => {
      const updated = [...prev];
      const targetBill = { ...updated[billIndex] };
      const currentItems = getBillItems(targetBill).map((it) => ({ ...it }));
      const targetItem = { ...currentItems[itemIndex] };

      targetItem.selectedChallans = selectedIds;
      if (totalQty > 0) {
        targetItem.quantity = totalQty;
        const rate = parseFloat(targetItem.rate) || 0;
        targetItem.amount = Math.round(totalQty * rate * 100) / 100;
      }
      if (challanNumbers) {
        const existingNotes =
          targetBill.notes || "Thanks for your business.\nChallan Number: ";
        if (existingNotes.includes("Challan Number:")) {
          targetBill.notes = existingNotes.replace(
            /(Challan Number:\s*)(.*)/i,
            `$1${challanNumbers}`,
          );
        } else {
          targetBill.notes =
            `${existingNotes}\nChallan Number: ${challanNumbers}`.trim();
        }
      }

      // If item description is empty, auto-fill from first picked challan
      if (!targetItem.itemDescription.trim() && picked.length > 0) {
        const first = picked[0];
        const lines = [];
        if (first.design) lines.push(first.design);
        if (first.item) lines.push(first.item);
        if (first.styleNo) lines.push(`STY# ${first.styleNo}`);
        targetItem.itemDescription = lines.join("\n");
      }

      currentItems[itemIndex] = targetItem;
      const { totalQty: billTotalQty, totalAmount: billTotalAmt } =
        calculateBillTotals(currentItems);
      targetBill.items = currentItems;
      targetBill.quantity = billTotalQty;
      targetBill.amount = billTotalAmt;

      updated[billIndex] = targetBill;
      return updated;
    });

    setChallanPickerModal({
      isOpen: false,
      billIndex: null,
      itemIndex: null,
      selectedIds: [],
    });
  };

  // Handle customer selection change
  const handleSelectCustomer = (newCustomer) => {
    setSelectedCustomer(newCustomer);
    if (formError) setFormError("");
    // If creating a new bill, automatically set sequential invoice number starting at 1151 for this company
    if (!editingBillId && newCustomer && newCustomer.trim()) {
      const nextInv = getNextInvoiceNoForCustomer(
        newCustomer,
        customerProfiles,
        savedBills,
      );
      setBillsQueue((prev) => {
        if (!prev || prev.length === 0) return [createNewBill(nextInv)];
        return prev.map((b, i) => {
          if (i === 0) return { ...b, invoiceNo: nextInv };
          const matchUnit = nextInv.match(/^(INV-[A-Z0-9]+-)(\d+)$/i);
          const matchSimple = nextInv.match(/^(INV-)(\d+)$/i);
          if (matchUnit) {
            const nextNum = parseInt(matchUnit[2], 10) + i;
            return { ...b, invoiceNo: `${matchUnit[1]}${nextNum}` };
          } else if (matchSimple) {
            const nextNum = (parseInt(matchSimple[2], 10) + i)
              .toString()
              .padStart(matchSimple[2].length, "0");
            return { ...b, invoiceNo: `${matchSimple[1]}${nextNum}` };
          }
          return b;
        });
      });
    }
  };

  // Open Customer Profile Editor
  const handleOpenProfileEditor = () => {
    if (!selectedCustomer) return;
    const prof = customerProfiles[selectedCustomer] || {};
    const currentUnit = (prof.unit || prof.invoiceUnit || "")
      .trim()
      .toUpperCase();
    const suggested =
      currentUnit || suggestUnitFromCustomerName(selectedCustomer);
    setCustomerProfileModal({
      isOpen: true,
      customer: selectedCustomer,
      address:
        prof.address ||
        "Plot # 20 Sector 12 - B NKIA, Karachi Pakistan\nKarachi\nSind\nPakistan",
      phone: prof.phone || "",
      contactPerson: prof.contactPerson || "",
      unit: suggested,
      error: "",
    });
  };

  // Save Customer Profile
  const handleSaveProfile = async () => {
    if (!customerProfileModal.customer) return;
    const cleanUnit = (customerProfileModal.unit || "").trim().toUpperCase();
    if (cleanUnit) {
      const conflictingOwner = findUnitOwner(
        cleanUnit,
        customerProfileModal.customer,
        customerProfiles,
      );
      if (conflictingOwner) {
        setCustomerProfileModal((prev) => ({
          ...prev,
          error: `Unit Code "${cleanUnit}" is already assigned to "${conflictingOwner}". Each company must have a unique Unit code!`,
        }));
        return;
      }
    }

    const updatedProfile = {
      name: customerProfileModal.customer,
      address: customerProfileModal.address,
      phone: customerProfileModal.phone,
      contactPerson: customerProfileModal.contactPerson,
      unit: cleanUnit,
      invoiceUnit: cleanUnit,
    };

    const res = await onSaveCustomerProfile(
      customerProfileModal.customer,
      updatedProfile,
    );
    if (res && res.success === false) {
      setCustomerProfileModal((prev) => ({
        ...prev,
        error: res.error || "Failed to save customer profile",
      }));
      return;
    }

    // If currently creating a new bill, refresh invoice numbers with this company's unit starting at 1151
    if (!editingBillId) {
      const updatedProfiles = {
        ...customerProfiles,
        [customerProfileModal.customer]: updatedProfile,
      };
      const nextInv = getNextInvoiceNoForCustomer(
        customerProfileModal.customer,
        updatedProfiles,
        savedBills,
      );
      setBillsQueue((prev) =>
        prev.map((b, idx) => {
          if (idx === 0) return { ...b, invoiceNo: nextInv };
          const matchUnit = nextInv.match(/^(INV-[A-Z0-9]+-)(\d+)$/i);
          const matchSimple = nextInv.match(/^(INV-)(\d+)$/i);
          if (matchUnit) {
            return {
              ...b,
              invoiceNo: `${matchUnit[1]}${parseInt(matchUnit[2], 10) + idx}`,
            };
          } else if (matchSimple) {
            return {
              ...b,
              invoiceNo: `${matchSimple[1]}${(parseInt(matchSimple[2], 10) + idx).toString().padStart(matchSimple[2].length, "0")}`,
            };
          }
          return b;
        }),
      );
    }

    setCustomerProfileModal((prev) => ({ ...prev, isOpen: false, error: "" }));
  };

  // Edit an existing saved bill from history
  const handleEditSavedBill = (bill) => {
    if (!bill) return;
    setEditingBillId(bill.id);
    setSelectedCustomer(bill.customer || "");
    setInvoiceDate(bill.invoiceDate || new Date().toISOString().split("T")[0]);
    setTerms(bill.terms || "Net 90");
    setDueDate(bill.dueDate || "");
    const dept = bill.departmentSubject || "TR";
    setDepartmentSubject(dept);
    setIsCustomSubject(Boolean(dept && dept !== "TR" && dept !== "TB"));

    const items = getBillItems(bill);
    const { totalQty, totalAmount } = calculateBillTotals(items);

    setBillsQueue([
      {
        id: bill.id,
        invoiceNo: bill.invoiceNo || "INV-001083",
        isManual: Boolean(bill.isManual),
        notes: bill.notes || "Thanks for your business.\nChallan Number: ",
        items: items.map((it, idx) => ({
          ...it,
          id: it.id || `item_${idx + 1}`,
        })),
        quantity: totalQty,
        amount: totalAmount,
        unit: items[0]?.unit || bill.unit || "PCS",
      },
    ]);

    setFormError("");
    setActiveTab("create");
    if (onPreviewToggle) onPreviewToggle(false);
  };

  // Cancel edit mode and reset to fresh bill
  const handleCancelEdit = () => {
    setEditingBillId(null);
    setDepartmentSubject("TR");
    setIsCustomSubject(false);
    const nextInv = getNextInvoiceNoForCustomer(
      selectedCustomer,
      customerProfiles,
      savedBills,
    );
    setBillsQueue([createNewBill(nextInv)]);
    setFormError("");
  };

  // Launch Live Preview
  const handleLaunchPreview = () => {
    if (!selectedCustomer.trim()) {
      setFormError("Customer / Party Name is required!");
      return;
    }

    for (let i = 0; i < billsQueue.length; i++) {
      const b = billsQueue[i];
      const items = getBillItems(b);
      if (!items || items.length === 0) {
        setFormError(`Bill #${i + 1}: At least one item row is required!`);
        return;
      }
      for (let j = 0; j < items.length; j++) {
        const it = items[j];
        if (!it.itemDescription.trim()) {
          setFormError(
            `Bill #${i + 1}, Item #${j + 1}: Item Description is required!`,
          );
          return;
        }
        if (!it.rate || parseFloat(it.rate) <= 0) {
          setFormError(
            `Bill #${i + 1}, Item #${j + 1}: Please enter a valid Price / Rate!`,
          );
          return;
        }
      }
    }

    const companyInfo = settings?.companyBilling || {
      name: "Modern Screen Printing",
      companyId: "MSP",
      address:
        "Plot No 58 Sector 12D North Karachi Industrial Area\nKarachi Sind\nPakistan",
      phone: "03323158939\n202modrenprint@gmail.com",
    };

    const prof = customerProfiles[selectedCustomer] || {};
    const fullCustomerAddress =
      prof.address ||
      "Plot # 20 Sector 12 - B NKIA, Karachi Pakistan\nKarachi\nSind\nPakistan";

    const preparedBills = billsQueue.map((b, idx) => {
      const items = getBillItems(b);
      const { totalQty, totalAmount } = calculateBillTotals(items);
      const finalId =
        editingBillId ||
        (b.id && !String(b.id).startsWith("temp_")
          ? b.id
          : `inv_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 6)}`);

      return {
        ...b,
        id: finalId,
        items,
        quantity: totalQty,
        amount: totalAmount,
        unit: items[0]?.unit || "PCS",
        itemDescription: items
          .map((it) => it.itemDescription)
          .filter(Boolean)
          .join("\n---\n"),
        rate: items.length === 1 ? items[0].rate : "Multiple",
        customer: selectedCustomer,
        customerAddress: fullCustomerAddress,
        invoiceDate: invoiceDate,
        terms: terms,
        dueDate: dueDate,
        showDueDate: getSavedInvoicePrintDefaults().showDueDate !== false,
        showTerms: getSavedInvoicePrintDefaults().showTerms !== false,
        departmentSubject: departmentSubject,
        companyInfo: companyInfo,
      };
    });

    setPreviewBills(preparedBills);
    setPreviewIndex(0);
    setEditablePreviewData({ ...preparedBills[0] });
    setReportEdits({});
    setIsEditMode(false);
    setPreviewSource("create");
    setActiveTab("preview");
    if (onPreviewToggle) onPreviewToggle(true);
  };

  // Direct save from form without entering preview
  const handleDirectSaveFromForm = async () => {
    if (!selectedCustomer.trim()) {
      setFormError("Customer / Party Name is required!");
      return;
    }

    for (let i = 0; i < billsQueue.length; i++) {
      const b = billsQueue[i];
      const items = getBillItems(b);
      if (!items || items.length === 0) {
        setFormError(`Bill #${i + 1}: At least one item row is required!`);
        return;
      }
      for (let j = 0; j < items.length; j++) {
        const it = items[j];
        if (!it.itemDescription.trim()) {
          setFormError(
            `Bill #${i + 1}, Item #${j + 1}: Item Description is required!`,
          );
          return;
        }
        if (!it.rate || parseFloat(it.rate) <= 0) {
          setFormError(
            `Bill #${i + 1}, Item #${j + 1}: Please enter a valid Price / Rate!`,
          );
          return;
        }
      }
    }

    const companyInfo = settings?.companyBilling || {
      name: "Modern Screen Printing",
      companyId: "MSP",
      address:
        "Plot No 58 Sector 12D North Karachi Industrial Area\nKarachi Sind\nPakistan",
      phone: "03323158939\n202modrenprint@gmail.com",
    };

    const prof = customerProfiles[selectedCustomer] || {};
    const fullCustomerAddress =
      prof.address ||
      "Plot # 20 Sector 12 - B NKIA, Karachi Pakistan\nKarachi\nSind\nPakistan";

    const preparedBills = billsQueue.map((b, idx) => {
      const items = getBillItems(b);
      const { totalQty, totalAmount } = calculateBillTotals(items);
      const finalId =
        editingBillId ||
        (b.id && !String(b.id).startsWith("temp_")
          ? b.id
          : `inv_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 6)}`);

      return {
        ...b,
        id: finalId,
        items,
        quantity: totalQty,
        amount: totalAmount,
        unit: items[0]?.unit || "PCS",
        itemDescription: items
          .map((it) => it.itemDescription)
          .filter(Boolean)
          .join("\n---\n"),
        rate: items.length === 1 ? items[0].rate : "Multiple",
        customer: selectedCustomer,
        customerAddress: fullCustomerAddress,
        invoiceDate: invoiceDate,
        terms: terms,
        dueDate: dueDate,
        showDueDate: getSavedInvoicePrintDefaults().showDueDate !== false,
        showTerms: getSavedInvoicePrintDefaults().showTerms !== false,
        departmentSubject: departmentSubject,
        companyInfo: companyInfo,
      };
    });

    // Check for duplicate invoice numbers before saving
    for (let i = 0; i < preparedBills.length; i++) {
      const b = preparedBills[i];
      const invNo = String(b.invoiceNo || "").trim();
      if (!invNo) {
        setFormError(`Bill #${i + 1}: Invoice Number is required!`);
        return;
      }
      // Check duplicate within the batch
      const dupBatch = preparedBills.find(
        (ob, oidx) =>
          oidx !== i &&
          String(ob.invoiceNo || "")
            .trim()
            .toUpperCase() === invNo.toUpperCase(),
      );
      if (dupBatch) {
        setDuplicateModalInfo({
          isOpen: true,
          invoiceNo: invNo,
          existingCustomer: dupBatch.customer || "Current Batch",
          existingDate: dupBatch.invoiceDate || "Today",
          message: `Invoice number "${invNo}" is duplicated within the current batch!`,
        });
        return;
      }
      // Check against saved bills in database
      const existing = checkDuplicateInvoiceNo(invNo, b.id, savedBills);
      if (existing) {
        setDuplicateModalInfo({
          isOpen: true,
          invoiceNo: invNo,
          existingCustomer: existing.customer || "Unknown Customer",
          existingDate: existing.invoiceDate || "",
          message: `Invoice number "${invNo}" already exists in the database!`,
        });
        return;
      }
    }

    if (onSaveBills) {
      const res = await onSaveBills(preparedBills);
      if (res && res.success === false) {
        setDuplicateModalInfo({
          isOpen: true,
          invoiceNo: preparedBills[0]?.invoiceNo || "",
          existingCustomer: "",
          existingDate: "",
          message:
            res.error ||
            "Failed to save bill. Duplicate invoice number detected!",
        });
        return;
      }
    } else if (onSaveBill) {
      for (const bill of preparedBills) {
        const res = await onSaveBill(bill);
        if (res && res.success === false) {
          setDuplicateModalInfo({
            isOpen: true,
            invoiceNo: bill.invoiceNo || "",
            existingCustomer: "",
            existingDate: "",
            message:
              res.error ||
              "Failed to save bill. Duplicate invoice number detected!",
          });
          return;
        }
      }
    }

    // Auto calculate next sequential invoice number for this customer starting at 1151
    const nextInv = getNextInvoiceNoForCustomer(
      selectedCustomer,
      customerProfiles,
      [...savedBills, ...preparedBills],
    );

    setEditingBillId(null);
    setBillsQueue([createNewBill(nextInv)]);
    setActiveTab("history");
    if (onPreviewToggle) onPreviewToggle(false);
  };

  // Save generated bills to database from preview
  const handleSaveGeneratedBills = async () => {
    let toSave = [];
    if (previewBills.length > 0) {
      toSave = previewBills.map((b, idx) => {
        const editPrefix = `b_${b.id || idx}`;
        const merged = { ...b };
        if (
          reportEdits[`${editPrefix}_invoiceNo`] ||
          reportEdits["invoiceNo"]
        ) {
          merged.invoiceNo =
            reportEdits[`${editPrefix}_invoiceNo`] || reportEdits["invoiceNo"];
        }
        if (reportEdits[`${editPrefix}_customer`] || reportEdits["customer"]) {
          merged.customer =
            reportEdits[`${editPrefix}_customer`] || reportEdits["customer"];
        }
        if (
          reportEdits[`${editPrefix}_customerAddress`] ||
          reportEdits["customerAddress"]
        ) {
          merged.customerAddress =
            reportEdits[`${editPrefix}_customerAddress`] ||
            reportEdits["customerAddress"];
        }
        if (
          reportEdits[`${editPrefix}_departmentSubject`] ||
          reportEdits["departmentSubject"]
        ) {
          merged.departmentSubject =
            reportEdits[`${editPrefix}_departmentSubject`] ||
            reportEdits["departmentSubject"];
        }
        if (reportEdits[`${editPrefix}_notes`] || reportEdits["notes"]) {
          merged.notes =
            reportEdits[`${editPrefix}_notes`] || reportEdits["notes"];
        }
        if (reportEdits[`${editPrefix}_terms`] || reportEdits["terms"]) {
          merged.terms =
            reportEdits[`${editPrefix}_terms`] || reportEdits["terms"];
        }
        if (
          reportEdits[`${editPrefix}_invoiceDate`] ||
          reportEdits["invoiceDate"]
        ) {
          merged.invoiceDate =
            reportEdits[`${editPrefix}_invoiceDate`] ||
            reportEdits["invoiceDate"];
        }
        if (reportEdits[`${editPrefix}_dueDate`] || reportEdits["dueDate"]) {
          merged.dueDate =
            reportEdits[`${editPrefix}_dueDate`] || reportEdits["dueDate"];
        }
        if (reportEdits["companyName"])
          merged.companyName = reportEdits["companyName"];

        const currentItems = getBillItems(merged);
        const { totalQty, totalAmount } = calculateBillTotals(currentItems);
        merged.items = currentItems;
        merged.quantity = totalQty;
        merged.amount = totalAmount;
        merged.itemDescription = currentItems
          .map((it) => it.itemDescription)
          .filter(Boolean)
          .join("\n---\n");
        merged.rate =
          currentItems.length === 1 ? currentItems[0].rate : "Multiple";
        merged.showDueDate = b.showDueDate !== false;
        merged.showTerms = b.showTerms !== false;
        return merged;
      });
    } else {
      toSave = billsQueue.map((b) => {
        const items = getBillItems(b);
        const { totalQty, totalAmount } = calculateBillTotals(items);
        return {
          ...b,
          items,
          quantity: totalQty,
          amount: totalAmount,
          itemDescription: items
            .map((it) => it.itemDescription)
            .filter(Boolean)
            .join("\n---\n"),
          rate: items.length === 1 ? items[0].rate : "Multiple",
          customer: selectedCustomer,
          customerAddress: customerProfiles[selectedCustomer]?.address || "",
          invoiceDate,
          terms,
          dueDate,
          showDueDate: getSavedInvoicePrintDefaults().showDueDate !== false,
          showTerms: getSavedInvoicePrintDefaults().showTerms !== false,
          departmentSubject,
          companyInfo: settings?.companyBilling || {},
        };
      });
    }

    toSave = toSave.map((b, idx) => ({
      ...b,
      id:
        !b.id || String(b.id).startsWith("temp_")
          ? editingBillId ||
            `inv_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 6)}`
          : b.id,
    }));

    // Check duplicate invoice numbers before saving from preview
    for (let i = 0; i < toSave.length; i++) {
      const b = toSave[i];
      const invNo = String(b.invoiceNo || "").trim();
      if (!invNo) continue;
      const dupBatch = toSave.find(
        (ob, oidx) =>
          oidx !== i &&
          String(ob.invoiceNo || "")
            .trim()
            .toUpperCase() === invNo.toUpperCase(),
      );
      if (dupBatch) {
        setDuplicateModalInfo({
          isOpen: true,
          invoiceNo: invNo,
          existingCustomer: dupBatch.customer || "Current Batch",
          existingDate: dupBatch.invoiceDate || "Today",
          message: `Invoice number "${invNo}" is duplicated in this batch!`,
        });
        return;
      }
      const existing = checkDuplicateInvoiceNo(invNo, b.id, savedBills);
      if (existing) {
        setDuplicateModalInfo({
          isOpen: true,
          invoiceNo: invNo,
          existingCustomer: existing.customer || "Unknown Customer",
          existingDate: existing.invoiceDate || "",
          message: `Invoice number "${invNo}" already exists in the database!`,
        });
        return;
      }
    }

    if (onSaveBills) {
      const res = await onSaveBills(toSave);
      if (res && res.success === false) {
        setDuplicateModalInfo({
          isOpen: true,
          invoiceNo: toSave[0]?.invoiceNo || "",
          existingCustomer: "",
          existingDate: "",
          message:
            res.error ||
            "Failed to save bill. Duplicate invoice number detected!",
        });
        return;
      }
    } else if (onSaveBill) {
      for (const bill of toSave) {
        const res = await onSaveBill(bill);
        if (res && res.success === false) {
          setDuplicateModalInfo({
            isOpen: true,
            invoiceNo: bill.invoiceNo || "",
            existingCustomer: "",
            existingDate: "",
            message:
              res.error ||
              "Failed to save bill. Duplicate invoice number detected!",
          });
          return;
        }
      }
    }

    setEditingBillId(null);
    setReportEdits({});
    setIsEditMode(false);
    setActiveTab("history");
    if (onPreviewToggle) onPreviewToggle(false);
  };

  const handlePrintWindow = () => {
    document.body.classList.add("exporting-pdf");
    document.body.classList.add("print-portrait");
    if (window.api && window.api.printPage) {
      window.api.printPage({ landscape: false, pageSize: "A4" });
    } else {
      window.print();
    }
    setTimeout(() => {
      document.body.classList.remove("exporting-pdf");
      document.body.classList.remove("print-portrait");
    }, 1500);
  };

  const sanitizeForFile = (str) => {
    if (!str) return "Unknown";
    return String(str)
      .trim()
      .replace(/[\\/:*?"<>|#]/g, "_")
      .replace(/\s+/g, "_");
  };

  const sanitizeForFolder = (str) => {
    if (!str) return "Unknown";
    return String(str)
      .trim()
      .replace(/[\\/:*?"<>|]/g, "_")
      .replace(/\s+/g, " ");
  };

  const formatBillCreatedDateTime = (bill) => {
    let dateObj = null;
    if (bill?.createdAt) {
      const d = new Date(bill.createdAt);
      if (!isNaN(d.getTime())) dateObj = d;
    }
    if (
      !dateObj &&
      bill?.id &&
      typeof bill.id === "string" &&
      bill.id.startsWith("inv_")
    ) {
      const parts = bill.id.split("_");
      const ts = parseInt(parts[1], 10);
      if (!isNaN(ts) && ts > 0) {
        const d = new Date(ts);
        if (!isNaN(d.getTime())) dateObj = d;
      }
    }
    if (!dateObj && bill?.invoiceDate) {
      const d = new Date(bill.invoiceDate);
      if (!isNaN(d.getTime())) dateObj = d;
    }
    if (!dateObj) {
      dateObj = new Date();
    }

    const day = String(dateObj.getDate()).padStart(2, "0");
    const months = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    const month = months[dateObj.getMonth()] || "Jan";
    const year = dateObj.getFullYear();
    let hours = dateObj.getHours();
    const minutes = String(dateObj.getMinutes()).padStart(2, "0");
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12;
    hours = hours ? hours : 12;
    const hourStr = String(hours).padStart(2, "0");

    return `${day}-${month}-${year}_${hourStr}-${minutes}${ampm}`;
  };

  const handleExportPDF = async () => {
    if (exportSeparateZip) {
      if (!window.api || !window.api.exportBillsZip) {
        alert("ZIP Export is not available in this environment.");
        return;
      }
      setIsExportingZip(true);
      try {
        const files = previewPages.map((pageInfo, idx) => {
          const { bill, isDuplicate } = pageInfo;
          const rawParty =
            bill.customer || editablePreviewData?.customer || "Party";
          const cleanPartyFolder = sanitizeForFolder(rawParty);
          const cleanPartyFile = sanitizeForFile(rawParty);
          const rawInv =
            bill.invoiceNo ||
            editablePreviewData?.invoiceNo ||
            `INV-${idx + 1}`;
          const cleanInvFolder = sanitizeForFolder(rawInv);
          const cleanInvFile = sanitizeForFile(rawInv);
          const dateTimeStr = formatBillCreatedDateTime(bill);
          const copySuffix = isDuplicate ? "Duplicate" : "Original";
          const fileName = `${cleanPartyFile}_${cleanInvFile}_${dateTimeStr}_${copySuffix}.pdf`;

          return {
            sheetIndex: idx,
            customerFolder: cleanPartyFolder,
            invoiceFolder: cleanInvFolder,
            fileName,
          };
        });

        const count = previewBills.length || 1;
        const totalSheets = previewPages.length;
        const dateStr = new Date().toISOString().split("T")[0];
        let defaultZipName = `Invoices_Export_${dateStr}.zip`;
        if (previewBills.length === 1) {
          const inv = sanitizeForFile(
            previewBills[0]?.invoiceNo ||
              editablePreviewData?.invoiceNo ||
              "Invoice",
          );
          const cust = sanitizeForFile(
            previewBills[0]?.customer ||
              editablePreviewData?.customer ||
              "Party",
          );
          defaultZipName = `${cust}_${inv}_Separate_PDFs.zip`;
        } else {
          defaultZipName = `Batch_Invoices_${count}_Bills_${totalSheets}_Sheets_${dateStr}.zip`;
        }

        const res = await window.api.exportBillsZip({
          defaultZipName,
          files,
        });

        if (res && res.success) {
          alert(
            `ZIP File Saved Successfully!\n\nLocation: ${res.filePath}\nTotal separate PDFs generated: ${res.count}`,
          );
        } else if (res && res.error) {
          alert(`ZIP Export Error: ${res.error}`);
        }
      } catch (err) {
        console.error("Error during ZIP export:", err);
        alert(`Error during ZIP export: ${err.message}`);
      } finally {
        setIsExportingZip(false);
      }
      return;
    }

    if (window.api && window.api.exportPDF) {
      let fileName = "Invoices.pdf";
      if (previewBills.length === 1) {
        const invNo =
          previewBills[0]?.invoiceNo ||
          editablePreviewData?.invoiceNo ||
          "INV-001081";
        const custClean = (
          previewBills[0]?.customer ||
          editablePreviewData?.customer ||
          "Invoice"
        ).replace(/[^a-zA-Z0-9_-]/g, "_");
        const modeSuffix =
          printMode === "duplicate"
            ? "_Duplicate"
            : printMode === "original"
              ? "_Original"
              : "_Real_Duplicate";
        fileName = `Invoice_${invNo}_${custClean}${modeSuffix}.pdf`;
      } else {
        const count = previewBills.length;
        const totalSheets = previewPages.length;
        const dateStr = new Date().toISOString().split("T")[0];
        const modeSuffix =
          printMode === "duplicate"
            ? "_Duplicate"
            : printMode === "original"
              ? "_Original"
              : "_Real_Duplicate";
        fileName = `Batch_Invoices_${count}_Bills_${totalSheets}_Sheets_${modeSuffix}_${dateStr}.pdf`;
      }
      await window.api.exportPDF({
        landscape: false,
        pageSize: "A4",
        fileName,
      });
    }
  };

  const formatNumber = (num) => {
    if (num === null || num === undefined || isNaN(num)) return "0.00";
    return Number(num).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const formatVerboseDateDisplay = (dateStr) => {
    if (!dateStr) return "";
    try {
      const parts = dateStr.split("-");
      if (parts.length === 3) {
        const months = [
          "Jan",
          "Feb",
          "Mar",
          "Apr",
          "May",
          "Jun",
          "Jul",
          "Aug",
          "Sep",
          "Oct",
          "Nov",
          "Dec",
        ];
        const mIdx = parseInt(parts[1], 10) - 1;
        return `${parts[2]} ${months[mIdx] || parts[1]} ${parts[0]}`;
      }
    } catch (e) {}
    return dateStr;
  };

  // Summary Report Generation for Selected Invoices (Direct Compact Table View & Printing)
  const summarySelectedBills = useMemo(() => {
    if (selectedBillIds.length === 0) return [];
    const selected = savedBills.filter((b) => selectedBillIds.includes(b.id));
    return sortBills(selected, summarySortBy);
  }, [selectedBillIds, savedBills, summarySortBy]);

  const summaryTotalAmount = useMemo(() => {
    return summarySelectedBills.reduce(
      (acc, b) => acc + (parseFloat(b.amount) || 0),
      0,
    );
  }, [summarySelectedBills]);

  // Dynamic pagination calculation for Summary Report
  // Standard A4 Portrait with fixed row heights (30px/row)
  // Page 1 has header (approx 200px) + table header (32px) + footer on last page
  // Fits ~24 rows on Page 1, ~28 rows on subsequent pages.
  const summaryPages = useMemo(() => {
    if (summarySelectedBills.length === 0) return [];
    const ROWS_P1 = 23;
    const ROWS_SUBSEQUENT = 27;

    const pages = [];
    let currentIdx = 0;
    let pageNum = 1;

    while (currentIdx < summarySelectedBills.length) {
      const limit = pageNum === 1 ? ROWS_P1 : ROWS_SUBSEQUENT;
      const slice = summarySelectedBills.slice(currentIdx, currentIdx + limit);
      const isLastPage = currentIdx + limit >= summarySelectedBills.length;
      pages.push({
        pageNumber: pageNum,
        rows: slice,
        startIndex: currentIdx,
        isLastPage,
      });
      currentIdx += limit;
      pageNum++;
    }

    return pages;
  }, [summarySelectedBills]);

  const handlePrintSummary = () => {
    document.body.classList.add("exporting-pdf");
    document.body.classList.add("print-portrait");
    if (window.api && window.api.printPage) {
      window.api.printPage({ landscape: false, pageSize: "A4" });
    } else {
      window.print();
    }
    setTimeout(() => {
      document.body.classList.remove("exporting-pdf");
      document.body.classList.remove("print-portrait");
    }, 1500);
  };

  const handleExportSummaryPDF = async () => {
    if (window.api && window.api.exportPDF) {
      const dateStr = new Date().toISOString().split("T")[0];
      const fileName = `Invoice_Summary_Report_${summarySelectedBills.length}_Bills_${dateStr}.pdf`;
      await window.api.exportPDF({
        landscape: false,
        pageSize: "A4",
        fileName,
      });
    } else {
      handlePrintSummary();
    }
  };

  if (activeTab === "summary" && summarySelectedBills.length > 0) {
    return (
      <div className="report-preview-wrapper h-full flex flex-col">
        <style>{`
          @page {
            size: A4 portrait !important;
            margin: 0 !important;
          }
          @media print {
            body {
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            .no-print {
              display: none !important;
            }
            .report-preview-wrapper {
              background: transparent !important;
              padding: 0 !important;
              margin: 0 !important;
              height: auto !important;
              width: 210mm !important;
            }
            .zoom-viewport {
              padding: 0 !important;
              margin: 0 !important;
              background: transparent !important;
              overflow: visible !important;
              height: auto !important;
              width: 210mm !important;
            }
            .pages-canvas {
              transform: none !important;
              width: 210mm !important;
              margin: 0 auto !important;
              padding: 0 !important;
              display: block !important;
            }
            .summary-a4-page {
              box-shadow: none !important;
              border: none !important;
              margin: 0 auto !important;
              break-inside: avoid !important;
              page-break-inside: avoid !important;
              width: 210mm !important;
              height: 297mm !important;
              min-height: 297mm !important;
              max-height: 297mm !important;
              background: #ffffff !important;
              page-break-after: always !important;
              break-after: page !important;
            }
            .summary-a4-page:last-child {
              page-break-after: auto !important;
              break-after: auto !important;
            }
          }

          .summary-a4-page {
            width: 210mm;
            min-height: 297mm;
            height: 297mm;
            box-sizing: border-box;
            background: #ffffff;
            padding: 12mm 14mm 12mm 14mm;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            position: relative;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            overflow: hidden;
          }

          .summary-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 11px;
          }

          .summary-table th {
            background-color: #f1f5f9;
            border-top: 1.5px solid #0f172a;
            border-bottom: 1.5px solid #0f172a;
            padding: 7px 8px;
            font-weight: 700;
            color: #0f172a;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            font-size: 10px;
          }

          .summary-table td {
            padding: 6px 8px;
            border-bottom: 1px solid #e2e8f0;
            color: #1e293b;
            vertical-align: middle;
            height: 30px;
            box-sizing: border-box;
          }

          .summary-table tr.total-row td {
            background-color: #f8fafc;
            border-top: 2px solid #0f172a;
            border-bottom: 2.5px solid #0f172a;
            font-weight: 800;
            padding: 8px 8px;
          }
        `}</style>

        {/* Toolbar (Hidden in Print) */}
        <div className="preview-toolbar no-print flex flex-wrap items-center justify-between border-b border-border bg-card px-4 py-2.5 shrink-0 gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setActiveTab("history");
                if (onPreviewToggle) onPreviewToggle(false);
              }}
              className="text-xs gap-1.5 cursor-pointer font-bold"
            >
              <ArrowLeft size={14} />
              <span>Back to Invoices</span>
            </Button>
            <div className="h-5 w-px bg-border mx-1" />
            <Badge
              variant="secondary"
              className="font-mono text-xs px-2.5 py-0.5"
            >
              {summarySelectedBills.length} Invoices ({summaryPages.length}{" "}
              {summaryPages.length === 1 ? "Page" : "Pages"})
            </Badge>

            {/* Sort Selector in Summary Report */}
            <div className="flex items-center gap-1.5 bg-slate-100 border border-slate-300 rounded-md px-2.5 py-1 text-xs">
              <ArrowUpDown size={13} className="text-slate-700 shrink-0" />
              <span className="text-slate-600 font-bold text-[11px] whitespace-nowrap">
                Sort Report:
              </span>
              <select
                value={summarySortBy}
                onChange={(e) => setSummarySortBy(e.target.value)}
                className="bg-white font-bold text-slate-900 border border-slate-300 rounded px-2 py-0.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer shadow-2xs"
                title="Sort summary report items"
              >
                <option value="invoice_desc">
                  Invoice # (001 → 999 Low to High)
                </option>
                <option value="invoice_asc">
                  Invoice # (999 → 001 High to Low)
                </option>
                <option value="date_desc">Date (Newest First)</option>
                <option value="date_asc">Date (Oldest First)</option>
                <option value="amount_desc">Amount (High to Low)</option>
                <option value="amount_asc">Amount (Low to High)</option>
                <option value="customer_asc">Customer Name (A to Z)</option>
                <option value="customer_desc">Customer Name (Z to A)</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="default"
              size="sm"
              onClick={handlePrintSummary}
              className="text-xs gap-1.5 bg-primary hover:bg-primary/90 text-white font-bold cursor-pointer shadow-xs"
            >
              <Printer size={14} />
              <span>Print Summary Report</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportSummaryPDF}
              className="text-xs gap-1.5 cursor-pointer text-slate-700 hover:text-slate-900 border-slate-300"
            >
              <FileDown size={14} />
              <span>Export PDF</span>
            </Button>
          </div>
        </div>

        {/* Viewport for Pages */}
        <div className="zoom-viewport flex-1 py-6 overflow-y-auto bg-slate-100/70">
          <div className="pages-canvas flex flex-col items-center gap-8">
            {summaryPages.map((page) => (
              <div key={page.pageNumber} className="summary-a4-page shadow-2xl">
                <div>
                  {/* Header only on page 1 */}
                  {page.pageNumber === 1 ? (
                    <div className="border-b-2 border-slate-900 pb-3 mb-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h1 className="text-xl font-black text-slate-900 tracking-tight">
                            CUSTOMER INVOICES SUMMARY REPORT
                          </h1>
                          <p className="text-xs text-slate-500 font-medium mt-0.5">
                            Summary Statement of Selected Invoices
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="text-xs font-mono font-bold text-slate-700">
                            Date:{" "}
                            {formatVerboseDateDisplay(
                              new Date().toISOString().split("T")[0],
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 font-medium">
                            Total Records: {summarySelectedBills.length}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between border-b border-slate-300 pb-2 mb-3 text-xs text-slate-500 font-medium">
                      <span>CUSTOMER INVOICES SUMMARY REPORT (CONTINUED)</span>
                      <span>
                        Page {page.pageNumber} of {summaryPages.length}
                      </span>
                    </div>
                  )}

                  {/* Pure Direct Data Table */}
                  <table className="summary-table">
                    <thead>
                      <tr>
                        <th style={{ width: "45px", textAlign: "center" }}>
                          #
                        </th>
                        <th
                          onClick={() =>
                            setSummarySortBy((s) =>
                              s === "date_desc" ? "date_asc" : "date_desc",
                            )
                          }
                          className="cursor-pointer select-none hover:bg-slate-200"
                          style={{ width: "100px", textAlign: "center" }}
                          title="Click to sort by Date"
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              gap: "3px",
                            }}
                          >
                            <span>Date</span>
                            <span
                              className="no-print"
                              style={{ fontSize: "9px", color: "#2563eb" }}
                            >
                              {summarySortBy === "date_desc"
                                ? "▼"
                                : summarySortBy === "date_asc"
                                  ? "▲"
                                  : ""}
                            </span>
                          </div>
                        </th>
                        <th
                          onClick={() =>
                            setSummarySortBy((s) =>
                              s === "invoice_asc"
                                ? "invoice_desc"
                                : "invoice_asc",
                            )
                          }
                          className="cursor-pointer select-none hover:bg-slate-200"
                          style={{ width: "120px", textAlign: "center" }}
                          title="Click to sort by Invoice #"
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              gap: "3px",
                            }}
                          >
                            <span>Invoice #</span>
                            <span
                              className="no-print"
                              style={{ fontSize: "9px", color: "#2563eb" }}
                            >
                              {summarySortBy === "invoice_asc"
                                ? "▲"
                                : summarySortBy === "invoice_desc"
                                  ? "▼"
                                  : ""}
                            </span>
                          </div>
                        </th>
                        <th
                          onClick={() =>
                            setSummarySortBy((s) =>
                              s === "customer_asc"
                                ? "customer_desc"
                                : "customer_asc",
                            )
                          }
                          className="cursor-pointer select-none hover:bg-slate-200"
                          style={{ textAlign: "left" }}
                          title="Click to sort by Customer"
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "3px",
                            }}
                          >
                            <span>Customer / Party Name</span>
                            <span
                              className="no-print"
                              style={{ fontSize: "9px", color: "#2563eb" }}
                            >
                              {summarySortBy === "customer_asc"
                                ? "▲"
                                : summarySortBy === "customer_desc"
                                  ? "▼"
                                  : ""}
                            </span>
                          </div>
                        </th>
                        <th
                          onClick={() =>
                            setSummarySortBy((s) =>
                              s === "amount_desc"
                                ? "amount_asc"
                                : "amount_desc",
                            )
                          }
                          className="cursor-pointer select-none hover:bg-slate-200"
                          style={{ width: "130px", textAlign: "right" }}
                          title="Click to sort by Amount"
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "flex-end",
                              gap: "3px",
                            }}
                          >
                            <span>Amount (Rs.)</span>
                            <span
                              className="no-print"
                              style={{ fontSize: "9px", color: "#2563eb" }}
                            >
                              {summarySortBy === "amount_desc"
                                ? "▼"
                                : summarySortBy === "amount_asc"
                                  ? "▲"
                                  : ""}
                            </span>
                          </div>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {page.rows.map((bill, rIdx) => {
                        const globalIdx = page.startIndex + rIdx + 1;
                        return (
                          <tr key={bill.id || rIdx}>
                            <td
                              style={{
                                textAlign: "center",
                                fontFamily: "monospace",
                                color: "#64748b",
                              }}
                            >
                              {globalIdx}
                            </td>
                            <td
                              style={{
                                textAlign: "center",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {formatVerboseDateDisplay(bill.invoiceDate)}
                            </td>
                            <td
                              style={{
                                textAlign: "center",
                                fontFamily: "monospace",
                                fontWeight: "bold",
                                color: "#0f172a",
                              }}
                            >
                              {bill.invoiceNo || "-"}
                            </td>
                            <td style={{ fontWeight: "600", color: "#0f172a" }}>
                              {bill.customer || "-"}
                            </td>
                            <td
                              style={{
                                textAlign: "right",
                                fontFamily: "monospace",
                                fontWeight: "bold",
                                color: "#065f46",
                                whiteSpace: "nowrap",
                              }}
                            >
                              Rs. {formatNumber(bill.amount)}
                            </td>
                          </tr>
                        );
                      })}

                      {/* Total row rendered strictly at the end of the last page */}
                      {page.isLastPage && (
                        <tr className="total-row">
                          <td
                            colSpan={4}
                            style={{
                              textAlign: "right",
                              textTransform: "uppercase",
                              letterSpacing: "0.5px",
                            }}
                          >
                            GRAND TOTAL AMOUNT ({summarySelectedBills.length}{" "}
                            INVOICES):
                          </td>
                          <td
                            style={{
                              textAlign: "right",
                              fontFamily: "monospace",
                              fontSize: "13px",
                              color: "#047857",
                              whiteSpace: "nowrap",
                            }}
                          >
                            Rs. {formatNumber(summaryTotalAmount)}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Footer Page Number */}
                <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-500 font-mono">
                  <span>Challan Report Generator - Invoice Register</span>
                  <span>
                    Page {page.pageNumber} of {summaryPages.length}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (
    activeTab === "preview" &&
    (previewPages.length > 0 || editablePreviewData)
  ) {
    return (
      <div className="report-preview-wrapper h-full flex flex-col">
        {/* Dynamic Portrait Page Style */}
        <style>{`
          @page {
            size: A4 portrait !important;
            margin: 0 !important;
          }
          @media print {
            body {
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            .no-print {
              display: none !important;
            }
            .report-preview-wrapper {
              background: transparent !important;
              padding: 0 !important;
              margin: 0 !important;
              height: auto !important;
              width: 210mm !important;
            }
            .zoom-viewport {
              padding: 0 !important;
              margin: 0 !important;
              background: transparent !important;
              overflow: visible !important;
              height: auto !important;
              width: 210mm !important;
            }
            .pages-canvas {
              transform: none !important;
              width: 210mm !important;
              margin: 0 auto !important;
              padding: 0 !important;
              display: block !important;
            }
            .invoice-sheet-container {
              margin: 0 !important;
              padding: 0 !important;
            }
            .invoice-a4-page {
              box-shadow: none !important;
              border: none !important;
              margin: 0 auto !important;
              break-inside: avoid !important;
              page-break-inside: avoid !important;
              width: 210mm !important;
              height: 297mm !important;
              min-height: 297mm !important;
              max-height: 297mm !important;
              background: #ffffff !important;
            }
            .invoice-sheet-container:not(:last-child) .invoice-a4-page,
            .invoice-a4-page:not(:last-child) {
              page-break-after: always !important;
              break-after: page !important;
            }

            /* Single Sheet Isolation for ZIP Export */
            body.exporting-single-sheet .invoice-sheet-container:not(.sheet-active-export) {
              display: none !important;
            }
            body.exporting-single-sheet .sheet-active-export,
            body.exporting-single-sheet .sheet-active-export .invoice-a4-page {
              page-break-after: auto !important;
              page-break-before: auto !important;
              break-after: auto !important;
              break-before: auto !important;
            }
          }
          body.exporting-single-sheet .invoice-sheet-container:not(.sheet-active-export) {
            display: none !important;
          }
        `}</style>

        {/* Action Toolbar on Screen (Hidden during print) */}
        <div className="preview-toolbar no-print flex flex-wrap items-center justify-between border-b border-border bg-card px-4 py-2 shrink-0 gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setActiveTab(
                  previewSource === "history" ? "history" : "create",
                );
                if (onPreviewToggle) onPreviewToggle(false);
              }}
              className="text-xs gap-1 cursor-pointer"
            >
              <ArrowLeft size={13} />
              <span>
                Back to{" "}
                {previewSource === "history" ? "Saved Invoices" : "Form"}
              </span>
            </Button>

            {/* Print Mode Selector Dropdown (Original + Duplicate, Original Only, Duplicate Only) */}
            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-md border border-slate-300">
              <span className="text-[11px] font-bold text-slate-700 pl-1 uppercase tracking-wider">
                Print Mode:
              </span>
              <select
                value={printMode}
                onChange={(e) => setPrintMode(e.target.value)}
                className="bg-white text-xs font-bold text-slate-900 border border-slate-300 rounded px-2.5 py-1 focus:ring-1 focus:ring-primary focus:outline-none cursor-pointer shadow-2xs"
                title="Select copies to display and print"
              >
                <option value="both">Original + Duplicate (Dono)</option>
                <option value="original">
                  Original / Real Only (Sirf Real)
                </option>
                <option value="duplicate">
                  Duplicate Only (Sirf Duplicate)
                </option>
              </select>
            </div>

            {previewBills.length > 1 && (
              <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 bg-primary/10 text-primary border border-primary/20 rounded-md text-xs font-bold">
                <span>{previewBills.length} Invoices</span>
                <span className="text-muted-foreground">•</span>
                <span>{previewPages.length} Printable Sheets</span>
              </div>
            )}

            {/* In-place Editable Toggle */}
            <Button
              variant={isEditMode ? "default" : "outline"}
              size="sm"
              onClick={() => setIsEditMode((prev) => !prev)}
              className={
                isEditMode
                  ? "bg-amber-600 hover:bg-amber-700 text-white shadow-xs text-xs gap-1 cursor-pointer"
                  : "text-slate-700 font-semibold text-xs gap-1 cursor-pointer"
              }
              title="Click to edit text, party, dates, rate or items directly on the invoice"
            >
              <Edit3 size={13} />
              <span>{isEditMode ? "✓ Editing Mode" : "Edit Report"}</span>
            </Button>

            {/* Invoice Preview Settings Button */}
            <Button
              variant="default"
              size="sm"
              onClick={handleOpenPreviewSettings}
              className="bg-slate-900 hover:bg-slate-800 text-white text-xs gap-1.5 cursor-pointer font-semibold shadow-xs"
              title="Invoice Settings (Due Date, Payment Terms & Bill To Party Details)"
            >
              <Settings size={13} className="text-amber-400" />
              <span>Invoice Settings</span>
            </Button>

            {Object.keys(reportEdits).length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setReportEdits({})}
                className="text-red-600 hover:text-red-700 border-red-200 hover:bg-red-50 text-xs gap-1 cursor-pointer"
                title="Clear all edits and restore original values"
              >
                <RotateCcw size={12} />
                <span>Clear Edits ({Object.keys(reportEdits).length})</span>
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Zoom Controls */}
            <div className="flex items-center bg-slate-100 p-0.5 rounded border border-slate-300">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(50, z - 10))}
                className="p-1 text-xs font-black text-slate-700 hover:text-slate-900 rounded hover:bg-slate-200 transition-colors cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut size={13} />
              </button>
              <button
                type="button"
                onClick={() => setZoom(90)}
                className="px-2 py-0.5 text-xs font-mono font-bold text-slate-700 hover:text-slate-900 min-w-[42px] text-center cursor-pointer"
                title="Reset Zoom to 90%"
              >
                {zoom}%
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(150, z + 10))}
                className="p-1 text-xs font-black text-slate-700 hover:text-slate-900 rounded hover:bg-slate-200 transition-colors cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn size={13} />
              </button>
            </div>

            {/* Separate PDFs (ZIP) Option Toggle */}
            <label
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded border text-xs cursor-pointer transition-all shadow-2xs select-none ${
                exportSeparateZip
                  ? "bg-indigo-50 border-indigo-300 text-indigo-900 font-bold"
                  : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50 font-medium"
              }`}
              title="Har Invoice alag folder aur alag PDF me Customer-wise ZIP file me export karein"
            >
              <input
                type="checkbox"
                checked={exportSeparateZip}
                onChange={(e) => setExportSeparateZip(e.target.checked)}
                className="w-3.5 h-3.5 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer accent-indigo-600"
              />
              <Archive
                size={13}
                className={
                  exportSeparateZip ? "text-indigo-600" : "text-slate-500"
                }
              />
              <span>Separate PDFs (ZIP)</span>
            </label>

            <Button
              variant={exportSeparateZip ? "default" : "outline"}
              size="sm"
              onClick={handleExportPDF}
              disabled={isExportingZip}
              className={`text-xs gap-1 cursor-pointer font-bold ${
                exportSeparateZip
                  ? "bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs"
                  : ""
              }`}
              title={
                exportSeparateZip
                  ? "Export each invoice in its own folder and PDF inside a single ZIP file"
                  : "Export all sheets to a single combined PDF file"
              }
            >
              {isExportingZip ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  <span>Exporting ZIP...</span>
                </>
              ) : (
                <>
                  {exportSeparateZip ? (
                    <FileArchive size={13} />
                  ) : (
                    <FileDown size={13} />
                  )}
                  <span>{exportSeparateZip ? "Export ZIP" : "Save PDF"}</span>
                </>
              )}
            </Button>
            <Button
              variant="default"
              size="sm"
              onClick={handlePrintWindow}
              className="text-xs gap-1 cursor-pointer font-bold"
              title="Print all sheets directly to printer or system print dialog"
            >
              <Printer size={13} />
              <span>
                Print ({previewPages.length} Sheet
                {previewPages.length > 1 ? "s" : ""})
              </span>
            </Button>
            <Button
              variant="default"
              size="sm"
              onClick={handleSaveGeneratedBills}
              className="text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
            >
              <CheckCircle2 size={13} />
              <span>Save to History</span>
            </Button>
          </div>
        </div>

        {/* ZIP Export Progress Banner */}
        {isExportingZip && (
          <div className="bg-indigo-50 border-b border-indigo-200 px-4 py-2 flex items-center justify-between text-xs text-indigo-900 font-medium shrink-0 no-print animate-pulse">
            <div className="flex items-center gap-2">
              <Loader2 size={14} className="animate-spin text-indigo-600" />
              <span className="font-bold">
                Exporting separate PDFs into customer & invoice folders (ZIP)...
                Please wait.
              </span>
            </div>
          </div>
        )}

        {/* Edit Mode Notification Banner */}
        {isEditMode && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 flex items-center justify-between text-xs text-amber-900 font-medium shrink-0 no-print">
            <div className="flex items-center gap-2">
              <span className="font-extrabold bg-amber-600 text-white px-1.5 py-0.5 rounded text-[10px] uppercase tracking-wide">
                Edit Mode Active
              </span>
              <span>
                Click any text on the invoice (Company, Party, Dates, Rates,
                Quantities, Notes) to edit directly. Your edits apply to both
                original and duplicate copies.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsEditMode(false)}
              className="font-bold underline text-amber-900 hover:text-amber-950 cursor-pointer text-xs"
            >
              Finish Editing
            </button>
          </div>
        )}

        {/* Scrollable Viewport with A4 Sheet(s) */}
        <div className="zoom-viewport flex-1 py-4 overflow-y-auto">
          <div
            className="pages-canvas flex flex-col items-center gap-8"
            style={{
              transform: zoom !== 100 ? `scale(${zoom / 100})` : "none",
              transformOrigin: "top center",
              transition: "transform 0.15s ease-out",
              marginBottom:
                zoom > 100
                  ? `${Math.max(40, Math.round(((zoom - 100) / 100) * (previewPages.length * 1122) + 80))}px`
                  : "40px",
            }}
          >
            {previewPages.map((pageInfo, pageIdx) => {
              const { bill, isDuplicate, key, billIndex } = pageInfo;
              const currentItems = getBillItems(bill);
              const editPrefix = `b_${bill.id || billIndex}`;

              return (
                <div
                  key={key}
                  id={`sheet_${pageIdx}`}
                  className="invoice-sheet-container flex flex-col items-center"
                >
                  {/* On-Screen Sheet Badge (Hidden in Print) */}
                  <div className="no-print flex items-center justify-between w-[210mm] px-2.5 py-1.5 mb-2 text-xs text-slate-600 font-mono bg-slate-100/90 rounded border border-slate-200 shadow-2xs">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-300">
                        Sheet #{pageIdx + 1} of {previewPages.length}
                      </span>
                      <span className="text-slate-300">•</span>
                      <span className="font-mono font-bold text-primary">
                        {bill.invoiceNo || "INV-001081"}
                      </span>
                      <span className="text-slate-300">•</span>
                      <span className="font-semibold text-slate-800 truncate max-w-sm">
                        {bill.customer}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-widest ${
                          isDuplicate
                            ? "bg-amber-100 text-amber-900 border border-amber-300"
                            : "bg-emerald-100 text-emerald-900 border border-emerald-300"
                        }`}
                      >
                        {isDuplicate ? "DUPLICATE COPY" : "ORIGINAL (REAL)"}
                      </span>
                    </div>
                  </div>

                  {/* THE PHYSICAL A4 INVOICE SHEET (Matching User Image) */}
                  <div className="invoice-a4-page shadow-2xl">
                    {/* Calculated Top Section: Header + Table + Totals */}
                    <div className="report-top-section">
                      {/* Header Row: Left (Logo + Company + Bill To + Subject) & Right (Badge + Invoice # + Balance + Dates) */}
                      <div className="flex justify-between items-start pb-2">
                        {/* Left Column */}
                        <div className="flex flex-col items-start w-[52%]">
                          {/* Official MSP Round Logo in Grayscale / Black & White */}
                          <img
                            src="assets/logo.png"
                            alt="MSP Logo"
                            className="object-contain filter grayscale contrast-125 mb-5"
                            style={{
                              filter: "grayscale(100%)",
                              width: "200px",
                              height: "200px",
                            }}
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = "../assets/logo.png";
                            }}
                          />

                          {/* Company Details */}
                          <div className="text-left space-y-0.5 text-slate-700">
                            <EditableText
                              editKey="companyName"
                              value={
                                bill.companyInfo?.name ||
                                "Modern Screen Printing"
                              }
                              as="h2"
                              className="font-bold tracking-wider text-[16px] text-slate-900 leading-tight"
                            />
                            <div className="text-sm text-slate-600 leading-snug space-y-0.5">
                              <EditableText
                                editKey="companyId"
                                value="Company ID : MSP"
                                as="p"
                              />
                              <EditableText
                                editKey="companyAddress1"
                                value="Plot No 58 Sector 12D North Karachi Industrial Area"
                                as="p"
                              />
                              <EditableText
                                editKey="companyCity"
                                value="Karachi Sindh"
                                as="p"
                              />
                              <EditableText
                                editKey="companyCountry"
                                value="Pakistan"
                                as="p"
                              />
                              <EditableText
                                editKey="companyPhone"
                                value="03323158939"
                                as="p"
                              />
                              <EditableText
                                editKey="companyEmail"
                                value="202modrenprint@gmail.com"
                                as="p"
                              />
                            </div>
                          </div>

                          {/* Bill To Section */}
                          <div className="mt-5 text-left space-y-0.5">
                            <span className="text-[15px] font-medium text-slate-500 uppercase tracking-wider block">
                              Bill To
                            </span>
                            <EditableText
                              editKey={`${editPrefix}_customer`}
                              value={
                                bill.customer || selectedCustomer || "SEDIMPEX"
                              }
                              as="h3"
                              className="font-bold text-[16px] text-slate-900 uppercase tracking-tight"
                              onValueChange={(val) =>
                                handleUpdateBillField(
                                  billIndex,
                                  "customer",
                                  val,
                                )
                              }
                            />
                            <EditableText
                              editKey={`${editPrefix}_customerAddress`}
                              value={
                                bill.customerAddress ||
                                "Plot # 20 Sector 12 - B NKIA, Karachi Pakistan\nKarachi\nSind\nPakistan"
                              }
                              as="div"
                              className="text-sm text-slate-600 leading-normal whitespace-pre-line mt-0.5"
                              onValueChange={(val) =>
                                handleUpdateBillField(
                                  billIndex,
                                  "customerAddress",
                                  val,
                                )
                              }
                            />
                          </div>

                          {/* Subject Section */}
                          <div className="mt-4 text-sm flex items-center gap-1.5 text-slate-700">
                            <span className="font-medium text-slate-600">
                              Department :
                            </span>
                            <EditableText
                              editKey={`${editPrefix}_departmentSubject`}
                              value={bill.departmentSubject || "TR"}
                              className="font-medium text-slate-900"
                              onValueChange={(val) =>
                                handleUpdateBillField(
                                  billIndex,
                                  "departmentSubject",
                                  val,
                                )
                              }
                            />
                          </div>
                        </div>

                        {/* Right Column: DUPLICATE badge, INVOICE, Number, Balance Due, Dates */}
                        <div className="text-right flex flex-col items-end w-[46%] h-full">
                          {isDuplicate ? (
                            <div className="border border-slate-300 rounded px-2.5 py-0.5 inline-block">
                              <EditableText
                                editKey={`${editPrefix}_duplicateBadge`}
                                value="DUPLICATE"
                                className="text-[9px] font-bold text-slate-500 uppercase tracking-widest"
                              />
                            </div>
                          ) : (
                            <div className="border border-slate-300 rounded px-2.5 py-0.5 inline-block">
                              <EditableText
                                editKey={`${editPrefix}_originalBadge`}
                                value="ORIGINAL"
                                className="text-[9px] font-bold text-slate-500 uppercase tracking-widest"
                              />
                            </div>
                          )}
                          <EditableText
                            editKey="invoiceTitle"
                            value="INVOICE"
                            as="h2"
                            className="text-5xl font-semibold tracking-tight text-slate-900 mt-2"
                          />
                          <div className="text-sm font-semibold text-slate-600 mt-0.5">
                            #{" "}
                            <EditableText
                              editKey={`${editPrefix}_invoiceNo`}
                              value={bill.invoiceNo || "INV-001082"}
                              className="font-bold text-slate-800"
                              onValueChange={(val) =>
                                handleUpdateBillField(
                                  billIndex,
                                  "invoiceNo",
                                  val,
                                )
                              }
                            />
                          </div>
                          {Boolean(bill.isManual) && (
                            <div className="mt-1.5 inline-block border border-slate-900 bg-slate-800 rounded px-2.5">
                              <EditableText
                                editKey={`${editPrefix}_manualTag`}
                                value={bill.manualLabel || "MANUAL"}
                                className="text-[12px] font-bold text-slate-50 uppercase tracking-widest"
                                onValueChange={(val) =>
                                  handleUpdateBillField(
                                    billIndex,
                                    "manualLabel",
                                    val,
                                  )
                                }
                              />
                            </div>
                          )}

                          <div className="mt-4 text-right">
                            <span className="text-xs font-medium text-slate-500 block">
                              Balance Due
                            </span>
                            <div className="text-xl font-semibold text-slate-950 mt-0.5">
                              PKR{" "}
                              <EditableText
                                editKey={`${editPrefix}_topBalanceDue`}
                                value={formatNumber(bill.amount)}
                              />
                            </div>
                          </div>

                          {/* Aligned Dates & Terms Block */}
                          <div className="mt-auto mb-10 space-y-1.5 text-right w-full max-w-[400px]">
                            <div className="flex justify-end items-center text-sm">
                              <span className="text-slate-500 font-medium">
                                Invoice Date :
                              </span>
                              <EditableText
                                editKey={`${editPrefix}_invoiceDate`}
                                value={
                                  formatVerboseDateDisplay(bill.invoiceDate) ||
                                  "10 Oct 2026"
                                }
                                className="font-semibold w-[160px] text-slate-900 text-right"
                                onValueChange={(val) =>
                                  handleUpdateBillField(
                                    billIndex,
                                    "invoiceDate",
                                    val,
                                  )
                                }
                              />
                            </div>
                            {bill.showTerms !== false && (
                              <div className="flex justify-end items-center text-sm">
                                <span className="text-slate-500 font-medium">
                                  Terms :
                                </span>
                                <EditableText
                                  editKey={`${editPrefix}_terms`}
                                  value={
                                    bill.terms !== undefined
                                      ? bill.terms
                                      : "Net 90"
                                  }
                                  className="font-semibold w-[160px] text-slate-900 text-right"
                                  onValueChange={(val) =>
                                    handleUpdateBillField(
                                      billIndex,
                                      "terms",
                                      val,
                                    )
                                  }
                                />
                              </div>
                            )}
                            {bill.showDueDate !== false && (
                              <div className="flex justify-end items-center text-sm">
                                <span className="text-slate-500 font-medium">
                                  Due Date :
                                </span>
                                <EditableText
                                  editKey={`${editPrefix}_dueDate`}
                                  value={
                                    formatVerboseDateDisplay(bill.dueDate) ||
                                    "08 Jan 2027"
                                  }
                                  className="font-semibold w-[160px] text-slate-900 text-right"
                                  onValueChange={(val) =>
                                    handleUpdateBillField(
                                      billIndex,
                                      "dueDate",
                                      val,
                                    )
                                  }
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Main Data Table */}
                      <div className="mt-1">
                        <table className="invoice-table">
                          <thead>
                            <tr>
                              <th
                                style={{ width: "50px", textAlign: "center" }}
                              >
                                #
                              </th>
                              <th style={{ textAlign: "left" }}>
                                Item & Description
                              </th>
                              <th
                                style={{ width: "120px", textAlign: "right" }}
                              >
                                Qty
                              </th>
                              <th style={{ width: "85px", textAlign: "right" }}>
                                Rate
                              </th>
                              <th
                                style={{ width: "120px", textAlign: "right" }}
                              >
                                Amount
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {currentItems.map((item, itemIdx) => {
                              return (
                                <tr key={item.id || itemIdx}>
                                  <td
                                    style={{
                                      textAlign: "center",
                                      fontWeight: "bold",
                                      borderRight: "1px solid #bcbec1",
                                      borderLeft: "1px solid #bcbec1",
                                    }}
                                  >
                                    <EditableText
                                      editKey={`${editPrefix}_rowNo_${itemIdx}`}
                                      value={itemIdx + 1}
                                    />
                                  </td>
                                  <td className="border-r border-[#bcbec1]">
                                    <EditableText
                                      editKey={`${editPrefix}_itemDesc_${itemIdx}`}
                                      value={item.itemDescription || ""}
                                      as="div"
                                      className="font-mono text-xs font-semibold text-slate-900 whitespace-pre-line "
                                      onValueChange={(val) => {
                                        handleUpdateItemField(
                                          billIndex,
                                          itemIdx,
                                          "itemDescription",
                                          val,
                                        );
                                      }}
                                    />
                                  </td>
                                  <td className="qty-col border-r border-[#bcbec1]">
                                    <EditableText
                                      editKey={`${editPrefix}_itemQty_${itemIdx}`}
                                      value={
                                        item.quantity !== "" &&
                                        item.quantity !== null &&
                                        item.quantity !== undefined &&
                                        parseFloat(item.quantity) > 0
                                          ? formatNumber(item.quantity)
                                          : "-"
                                      }
                                      className="font-mono font-bold text-slate-900"
                                      onValueChange={(val) => {
                                        const cleaned = String(val)
                                          .replace(/,/g, "")
                                          .trim();
                                        const q =
                                          cleaned === "" || cleaned === "-"
                                            ? ""
                                            : parseFloat(cleaned) || 0;
                                        handleUpdateItemField(
                                          billIndex,
                                          itemIdx,
                                          "quantity",
                                          q,
                                        );
                                      }}
                                    />
                                  </td>
                                  <td className="rate-col border-r border-[#bcbec1]">
                                    <EditableText
                                      editKey={`${editPrefix}_itemRate_${itemIdx}`}
                                      value={
                                        parseFloat(item.quantity) > 0
                                          ? formatNumber(item.rate)
                                          : "-"
                                      }
                                      className="font-mono font-bold text-slate-900"
                                      onValueChange={(val) => {
                                        const r =
                                          parseFloat(
                                            String(val).replace(/,/g, ""),
                                          ) || 0;
                                        handleUpdateItemField(
                                          billIndex,
                                          itemIdx,
                                          "rate",
                                          r,
                                        );
                                      }}
                                    />
                                  </td>
                                  <td className="amount-col border-r border-[#bcbec1]">
                                    <EditableText
                                      editKey={`${editPrefix}_itemAmount_${itemIdx}`}
                                      value={formatNumber(item.amount)}
                                      className="font-mono font-bold text-slate-950"
                                      onValueChange={(val) => {
                                        const a =
                                          parseFloat(
                                            String(val).replace(/,/g, ""),
                                          ) || 0;
                                        handleUpdateItemField(
                                          billIndex,
                                          itemIdx,
                                          "amount",
                                          a,
                                        );
                                      }}
                                    />
                                  </td>
                                </tr>
                              );
                            })}
                            {isEditMode && (
                              <tr className="no-print">
                                <td
                                  colSpan={5}
                                  className="py-2 text-center bg-amber-50/50 border-t border-dashed border-amber-300"
                                >
                                  <div className="flex items-center justify-center gap-3">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setPreviewBills((prev) => {
                                          const next = [...prev];
                                          const target = { ...next[billIndex] };
                                          const itms = [
                                            ...getBillItems(target),
                                            createNewItem(),
                                          ];
                                          target.items = itms;
                                          next[billIndex] = target;
                                          return next;
                                        });
                                      }}
                                      className="text-xs font-bold text-amber-800 hover:text-amber-950 hover:underline inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <Plus size={13} />
                                      <span>Add Another Item Row</span>
                                    </button>
                                    {currentItems.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setPreviewBills((prev) => {
                                            const next = [...prev];
                                            const target = {
                                              ...next[billIndex],
                                            };
                                            const itms = getBillItems(
                                              target,
                                            ).slice(0, -1);
                                            const { totalQty, totalAmount } =
                                              calculateBillTotals(itms);
                                            target.items = itms;
                                            target.quantity = totalQty;
                                            target.amount = totalAmount;
                                            next[billIndex] = target;
                                            return next;
                                          });
                                        }}
                                        className="text-xs font-bold text-red-600 hover:text-red-800 hover:underline inline-flex items-center gap-1 cursor-pointer"
                                      >
                                        <Trash2 size={12} />
                                        <span>Remove Last Row</span>
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>

                        {/* Totals Box */}
                        <div className="flex justify-end mt-4">
                          <div className="w-[400px] text-xs">
                            <div className="invoice-due-highlight-no-bg">
                              <span className="font-semibold text-slate-600">
                                Sub Total
                              </span>
                              <span className="w-[180px] text-right font-semibold text-slate-900">
                                <EditableText
                                  editKey={`${editPrefix}_subTotal`}
                                  value={formatNumber(bill.amount)}
                                />
                              </span>
                            </div>
                            <div className="invoice-due-highlight-no-bg">
                              <span className="font-semibold text-slate-600">
                                Total
                              </span>
                              <span className="w-[180px] text-right font-semibold text-slate-900">
                                PKR
                                <EditableText
                                  editKey={`${editPrefix}_totalAmount`}
                                  value={formatNumber(bill.amount)}
                                />
                              </span>
                            </div>
                            <div className="invoice-due-highlight">
                              <span>Balance Due</span>
                              <span className="w-[180px] text-right font-semibold text-slate-950">
                                PKR
                                <EditableText
                                  editKey={`${editPrefix}_bottomBalanceDue`}
                                  value={formatNumber(bill.amount)}
                                />
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Calculated Bottom Section: Notes & Signatures */}
                    <div className="report-bottom-section pt-5 mt-auto">
                      <div className="grid grid-cols-2 gap-6 items-end">
                        {/* Notes & Challan Numbers */}
                        <div>
                          <span className="text-[12px] font-semibold text-slate-800 block mb-1">
                            Notes
                          </span>
                          <EditableText
                            editKey={`${editPrefix}_notes`}
                            value={
                              bill.notes ||
                              "Thanks for your business.\nChallan Number: 3706, 3708, 3700, 3721, 3723, 3725, 3728, 3729"
                            }
                            as="div"
                            className="text-[11px] text-slate-700 whitespace-pre-line"
                            onValueChange={(val) =>
                              handleUpdateBillField(billIndex, "notes", val)
                            }
                          />
                        </div>
                      </div>

                      {/* Clean Footer Page Number */}
                      <div className="flex justify-end text-[10px] pt-1 border-t border-slate-800 font-mono text-slate-500 mt-4">
                        <EditableText
                          editKey={`${editPrefix}_pageNo_${isDuplicate ? "dupl" : "orig"}`}
                          value="1"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Invoice Preview Settings Modal */}
        {previewSettingsModal.isOpen && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150 no-print">
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-300 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden text-slate-800">
              {/* Modal Header */}
              <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-blue-600/30 text-blue-400 border border-blue-500/30">
                    <Settings size={20} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <span>Invoice Settings & Customization</span>
                      {previewBills.length > 1 && (
                        <span className="text-[11px] bg-blue-600/40 text-blue-200 px-2 py-0.5 rounded-full border border-blue-400/30 font-medium">
                          {previewBills.length} Invoices Active
                        </span>
                      )}
                    </h3>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Configure Due Date, Payment Terms, and Bill To party
                      details
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setPreviewSettingsModal((prev) => ({
                      ...prev,
                      isOpen: false,
                    }))
                  }
                  className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                  title="Close Settings"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Modal Scrollable Body */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6 text-sm">
                {/* 1. DUE DATE SECTION */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4.5 space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                    <div className="flex items-center gap-2.5">
                      <div className="p-1.5 rounded-lg bg-emerald-100 text-emerald-700">
                        <Calendar size={16} />
                      </div>
                      <div>
                        <span className="font-bold text-slate-900 text-sm block">
                          Due Date (آخری تاریخ)
                        </span>
                        <span className="text-xs text-slate-500">
                          Invoice me Due Date shamil karni he ya nahi
                        </span>
                      </div>
                    </div>
                    {/* Toggle Switch */}
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={previewSettingsModal.showDueDate}
                        onChange={(e) =>
                          setPreviewSettingsModal((prev) => ({
                            ...prev,
                            showDueDate: e.target.checked,
                          }))
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                      <span className="ml-2.5 text-xs font-bold text-slate-700">
                        {previewSettingsModal.showDueDate
                          ? "Show Due Date"
                          : "Hide Due Date"}
                      </span>
                    </label>
                  </div>

                  {previewSettingsModal.showDueDate ? (
                    <div className="space-y-3.5 pt-1">
                      {/* Option Tabs: Days vs Fixed */}
                      <div className="flex items-center gap-2 bg-slate-200/80 p-1 rounded-lg">
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewSettingsModal((prev) => ({
                              ...prev,
                              dueDateOption: "days",
                            }))
                          }
                          className={`flex-1 py-1.5 px-3 rounded-md text-xs font-bold transition-all cursor-pointer ${
                            previewSettingsModal.dueDateOption === "days"
                              ? "bg-white text-slate-900 shadow-xs"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          🕒 Kitne Time Ke Baad (After X Days)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewSettingsModal((prev) => ({
                              ...prev,
                              dueDateOption: "fixed",
                            }))
                          }
                          className={`flex-1 py-1.5 px-3 rounded-md text-xs font-bold transition-all cursor-pointer ${
                            previewSettingsModal.dueDateOption === "fixed"
                              ? "bg-white text-slate-900 shadow-xs"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          📅 Fixed Specific Date (مخصوص تاریخ)
                        </button>
                      </div>

                      {/* Relative Days Mode */}
                      {previewSettingsModal.dueDateOption === "days" ? (
                        <div className="space-y-3 bg-white p-3.5 rounded-lg border border-slate-200">
                          <div>
                            <span className="text-xs font-bold text-slate-700 block mb-1.5">
                              Quick Presets (Jaldi Se Select Karein):
                            </span>
                            <div className="flex flex-wrap gap-2">
                              {[15, 30, 45, 60, 90, 120].map((days) => (
                                <button
                                  key={days}
                                  type="button"
                                  onClick={() =>
                                    setPreviewSettingsModal((prev) => ({
                                      ...prev,
                                      dueDays: days,
                                    }))
                                  }
                                  className={`px-3 py-1 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                                    parseInt(
                                      previewSettingsModal.dueDays,
                                      10,
                                    ) === days
                                      ? "bg-emerald-600 text-white border-emerald-600 shadow-2xs"
                                      : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-300"
                                  }`}
                                >
                                  {days} Days{" "}
                                  {days === 90 ? "(MSP Standard)" : ""}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="flex items-center gap-3 pt-1">
                            <div className="w-44">
                              <label className="text-[11px] font-bold text-slate-600 block mb-1">
                                Custom Number of Days:
                              </label>
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  min="0"
                                  max="365"
                                  value={previewSettingsModal.dueDays}
                                  onChange={(e) =>
                                    setPreviewSettingsModal((prev) => ({
                                      ...prev,
                                      dueDays: e.target.value,
                                    }))
                                  }
                                  className="w-full text-xs font-bold border border-slate-300 rounded px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                />
                                <span className="text-xs font-semibold text-slate-500">
                                  Days
                                </span>
                              </div>
                            </div>

                            <div className="flex-1 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5 text-xs text-emerald-950">
                              <span className="font-semibold block text-[11px] text-emerald-800">
                                Resulting Due Date Preview:
                              </span>
                              <span className="font-bold text-sm font-mono text-emerald-900">
                                {(() => {
                                  const base = previewBills[0]?.invoiceDate
                                    ? new Date(previewBills[0].invoiceDate)
                                    : new Date();
                                  const d = new Date(base.getTime());
                                  d.setDate(
                                    d.getDate() +
                                      (parseInt(
                                        previewSettingsModal.dueDays,
                                        10,
                                      ) || 0),
                                  );
                                  return formatVerboseDateDisplay(
                                    d.toISOString().split("T")[0],
                                  );
                                })()}
                              </span>
                              <span className="text-[10px] text-emerald-700 block mt-0.5">
                                (Calculated automatically from each invoice's
                                issue date)
                              </span>
                            </div>
                          </div>
                        </div>
                      ) : (
                        /* Fixed Specific Date Mode */
                        <div className="space-y-3 bg-white p-3.5 rounded-lg border border-slate-200">
                          <div>
                            <label className="text-xs font-bold text-slate-700 block mb-1.5">
                              Pick Fixed Due Date (تمام بلز کے لیے ایک ہی
                              تاریخ):
                            </label>
                            <input
                              type="date"
                              value={previewSettingsModal.fixedDueDate}
                              onChange={(e) =>
                                setPreviewSettingsModal((prev) => ({
                                  ...prev,
                                  fixedDueDate: e.target.value,
                                }))
                              }
                              className="w-full sm:w-64 text-xs font-bold border border-slate-300 rounded px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
                            />
                          </div>

                          <div className="flex flex-wrap gap-2 pt-1">
                            {[15, 30, 60, 90].map((days) => (
                              <button
                                key={days}
                                type="button"
                                onClick={() => {
                                  const base = previewBills[0]?.invoiceDate
                                    ? new Date(previewBills[0].invoiceDate)
                                    : new Date();
                                  const d = new Date(base.getTime());
                                  d.setDate(d.getDate() + days);
                                  setPreviewSettingsModal((prev) => ({
                                    ...prev,
                                    fixedDueDate: d.toISOString().split("T")[0],
                                  }));
                                }}
                                className="px-2.5 py-1 text-xs font-medium rounded border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer"
                              >
                                +{days} Days from Invoice Date
                              </button>
                            ))}
                          </div>

                          <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-700">
                            <span className="text-[11px] font-semibold text-slate-500 block">
                              Formatted Display on Invoice:
                            </span>
                            <span className="font-bold text-sm text-slate-900 font-mono">
                              {formatVerboseDateDisplay(
                                previewSettingsModal.fixedDueDate,
                              ) || "No date selected"}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-900 flex items-center gap-2">
                      <AlertCircle
                        size={15}
                        className="text-amber-600 shrink-0"
                      />
                      <span>
                        Due Date row will be completely hidden from all invoice
                        previews, prints, and PDFs.
                      </span>
                    </div>
                  )}
                </div>

                {/* 2. PAYMENT TERMS SECTION */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4.5 space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                    <div className="flex items-center gap-2.5">
                      <div className="p-1.5 rounded-lg bg-blue-100 text-blue-700">
                        <Clock size={16} />
                      </div>
                      <div>
                        <span className="font-bold text-slate-900 text-sm block">
                          Payment Terms (شرائط ادائیگی)
                        </span>
                        <span className="text-xs text-slate-500">
                          Invoice me Terms shamil karni he ya hatani he
                        </span>
                      </div>
                    </div>
                    {/* Toggle Switch */}
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={previewSettingsModal.showTerms}
                        onChange={(e) =>
                          setPreviewSettingsModal((prev) => ({
                            ...prev,
                            showTerms: e.target.checked,
                          }))
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                      <span className="ml-2.5 text-xs font-bold text-slate-700">
                        {previewSettingsModal.showTerms
                          ? "Show Terms"
                          : "Hide Terms"}
                      </span>
                    </label>
                  </div>

                  {previewSettingsModal.showTerms ? (
                    <div className="space-y-3 bg-white p-3.5 rounded-lg border border-slate-200">
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-xs font-bold text-slate-700">
                            Terms Text (تحریر):
                          </label>
                          {previewSettingsModal.termsValue && (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewSettingsModal((prev) => ({
                                  ...prev,
                                  termsValue: "",
                                }))
                              }
                              className="text-xs font-bold text-red-600 hover:text-red-800 hover:underline inline-flex items-center gap-1 cursor-pointer"
                              title="Clear / Remove Terms text"
                            >
                              <Trash2 size={12} />
                              <span>Clear / Remove (ختم کریں)</span>
                            </button>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={previewSettingsModal.termsValue}
                            onChange={(e) =>
                              setPreviewSettingsModal((prev) => ({
                                ...prev,
                                termsValue: e.target.value,
                              }))
                            }
                            placeholder="e.g. Net 90, Net 30, Due on Receipt, etc."
                            className="flex-1 text-xs font-bold border border-slate-300 rounded px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewSettingsModal((prev) => ({
                                ...prev,
                                termsValue: "Net 90",
                              }))
                            }
                            className="px-2.5 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded text-slate-700 cursor-pointer"
                            title="Reset to default Net 90"
                          >
                            Reset Net 90
                          </button>
                        </div>
                      </div>

                      <div>
                        <span className="text-[11px] font-bold text-slate-600 block mb-1.5">
                          Quick Presets:
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {[
                            "Net 90",
                            "Net 60",
                            "Net 30",
                            "Due on Receipt",
                            "Immediate Payment",
                            "50% Advance",
                          ].map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() =>
                                setPreviewSettingsModal((prev) => ({
                                  ...prev,
                                  termsValue: preset,
                                }))
                              }
                              className={`px-2.5 py-1 text-xs font-semibold rounded border transition-colors cursor-pointer ${
                                previewSettingsModal.termsValue === preset
                                  ? "bg-blue-600 text-white border-blue-600 shadow-2xs"
                                  : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-300"
                              }`}
                            >
                              {preset}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-900 flex items-center gap-2">
                      <AlertCircle
                        size={15}
                        className="text-amber-600 shrink-0"
                      />
                      <span>
                        Terms row will be completely hidden from all invoice
                        previews, prints, and PDFs.
                      </span>
                    </div>
                  )}
                </div>

                {/* 3. SUBJECT / DEPARTMENT SECTION */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4.5 space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                    <div className="flex items-center gap-2.5">
                      <div className="p-1.5 rounded-lg bg-purple-100 text-purple-700">
                        <Layers size={16} />
                      </div>
                      <div>
                        <span className="font-bold text-slate-900 text-sm block">
                          Subject / Department (شعبہ)
                        </span>
                        <span className="text-xs text-slate-500">
                          TR, TB ya apni marzi ka Custom Department likhein
                        </span>
                      </div>
                    </div>
                    {previewSettingsModal.departmentSubject && (
                      <span className="text-xs font-mono font-bold text-purple-900 bg-purple-100 px-2 py-0.5 rounded border border-purple-200">
                        {previewSettingsModal.departmentSubject}
                      </span>
                    )}
                  </div>

                  <div className="bg-white p-3.5 rounded-lg border border-slate-200 space-y-2.5">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewSettingsModal((prev) => ({
                            ...prev,
                            departmentSubject: "TR",
                          }))
                        }
                        className={`flex-1 py-1.5 px-3 rounded text-xs font-bold border transition-colors cursor-pointer ${
                          previewSettingsModal.departmentSubject === "TR"
                            ? "bg-purple-600 text-white border-purple-600 shadow-2xs"
                            : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-300"
                        }`}
                      >
                        TR
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewSettingsModal((prev) => ({
                            ...prev,
                            departmentSubject: "TB",
                          }))
                        }
                        className={`flex-1 py-1.5 px-3 rounded text-xs font-bold border transition-colors cursor-pointer ${
                          previewSettingsModal.departmentSubject === "TB"
                            ? "bg-purple-600 text-white border-purple-600 shadow-2xs"
                            : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-300"
                        }`}
                      >
                        TB
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (
                            previewSettingsModal.departmentSubject === "TR" ||
                            previewSettingsModal.departmentSubject === "TB"
                          ) {
                            setPreviewSettingsModal((prev) => ({
                              ...prev,
                              departmentSubject: "",
                            }));
                          }
                        }}
                        className={`flex-1 py-1.5 px-3 rounded text-xs font-bold border transition-colors cursor-pointer ${
                          previewSettingsModal.departmentSubject !== "TR" &&
                          previewSettingsModal.departmentSubject !== "TB"
                            ? "bg-purple-600 text-white border-purple-600 shadow-2xs"
                            : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-300"
                        }`}
                      >
                        Custom
                      </button>
                    </div>

                    <div className="pt-1">
                      <label className="text-[11px] font-bold text-slate-600 block mb-1">
                        Subject / Department Text:
                      </label>
                      <input
                        type="text"
                        value={previewSettingsModal.departmentSubject}
                        onChange={(e) =>
                          setPreviewSettingsModal((prev) => ({
                            ...prev,
                            departmentSubject: e.target.value,
                          }))
                        }
                        placeholder="e.g. TR, TB, Sampling, Screen Printing, Embroidery..."
                        className="w-full text-xs font-bold border border-slate-300 rounded px-3 py-1.5 uppercase focus:outline-none focus:ring-1 focus:ring-purple-500"
                      />
                    </div>
                  </div>
                </div>

                {/* 4. BILL TO (CUSTOMER DETAILS) BULK EDIT SECTION */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4.5 space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                    <div className="flex items-center gap-2.5">
                      <div className="p-1.5 rounded-lg bg-indigo-100 text-indigo-700">
                        <Building2 size={16} />
                      </div>
                      <div>
                        <span className="font-bold text-slate-900 text-sm block">
                          Bill To (Party / Customer Details)
                        </span>
                        <span className="text-xs text-slate-500">
                          Sabh Invoices me Party ka Name aur Address aik sath
                          tabdeel karein
                        </span>
                      </div>
                    </div>
                    {previewBills.length > 1 && (
                      <span className="text-[10px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-200 px-2 py-0.5 rounded-full">
                        Updates All {previewBills.length} Invoices
                      </span>
                    )}
                  </div>

                  <div className="space-y-3.5 bg-white p-3.5 rounded-lg border border-slate-200">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-bold text-slate-700">
                          Customer / Party Name:
                        </label>
                        {customers && customers.length > 0 && (
                          <span className="text-[10px] text-slate-500 font-medium">
                            Or select from recorded list
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={previewSettingsModal.billToCustomer}
                          onChange={(e) =>
                            setPreviewSettingsModal((prev) => ({
                              ...prev,
                              billToCustomer: e.target.value,
                            }))
                          }
                          placeholder="e.g. SEDIMPEX"
                          className="flex-1 text-xs font-bold border border-slate-300 rounded px-3 py-1.5 uppercase focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                        {customers && customers.length > 0 && (
                          <select
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val) {
                                const prof = customerProfiles[val] || {};
                                setPreviewSettingsModal((prev) => ({
                                  ...prev,
                                  billToCustomer: val,
                                  billToAddress:
                                    prof.address || prev.billToAddress,
                                }));
                              }
                            }}
                            className="text-xs font-semibold border border-slate-300 rounded px-2 py-1.5 bg-slate-50 text-slate-700 cursor-pointer max-w-[140px]"
                            defaultValue=""
                          >
                            <option value="" disabled>
                              Choose...
                            </option>
                            {customers.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        Customer Address & Details (Multi-line):
                      </label>
                      <textarea
                        rows={4}
                        value={previewSettingsModal.billToAddress}
                        onChange={(e) =>
                          setPreviewSettingsModal((prev) => ({
                            ...prev,
                            billToAddress: e.target.value,
                          }))
                        }
                        placeholder={
                          "Plot # 20 Sector 12 - B NKIA, Karachi Pakistan\nKarachi\nSind\nPakistan"
                        }
                        className="w-full text-xs font-normal text-slate-800 border border-slate-300 rounded p-2.5 leading-relaxed focus:outline-none focus:ring-1 focus:ring-indigo-500 font-sans"
                      />
                      <span className="text-[10px] text-slate-500 mt-0.5 block">
                        Tip: Har line alag row me print hogi (e.g. Plot No,
                        Area, City, Country).
                      </span>
                    </div>

                    <div className="pt-1 border-t border-slate-100 flex items-center justify-between">
                      <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700">
                        <input
                          type="checkbox"
                          checked={previewSettingsModal.saveToCustomerProfile}
                          onChange={(e) =>
                            setPreviewSettingsModal((prev) => ({
                              ...prev,
                              saveToCustomerProfile: e.target.checked,
                            }))
                          }
                          className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
                        />
                        <span>
                          Save address to Customer Profile for future invoices
                          too
                        </span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
                <div className="text-xs text-slate-600 font-medium">
                  Applying will update{" "}
                  <span className="font-bold text-slate-900">
                    {previewBills.length}
                  </span>{" "}
                  invoice{previewBills.length > 1 ? "s" : ""} in this preview.
                </div>
                <div className="flex items-center gap-2.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setPreviewSettingsModal((prev) => ({
                        ...prev,
                        isOpen: false,
                      }))
                    }
                    className="text-xs cursor-pointer"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    onClick={handleApplyPreviewSettings}
                    className="text-xs gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer shadow-xs"
                  >
                    <Check size={14} />
                    <span>Apply Settings (تبدیلیاں لاگو کریں)</span>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full space-y-4">
      {/* Top Navigation Bar */}
      <div className="flex items-center justify-between border-b border-border pb-3 shrink-0 no-print">
        <div className="flex items-center gap-2">
          <Button
            variant={activeTab === "create" ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setActiveTab("create");
              if (onPreviewToggle) onPreviewToggle(false);
            }}
            className="text-xs gap-1.5"
          >
            <Plus size={14} />
            <span>Create Bill(s)</span>
          </Button>

          <Button
            variant={activeTab === "history" ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setActiveTab("history");
              if (onPreviewToggle) onPreviewToggle(false);
            }}
            className="text-xs gap-1.5"
          >
            <Receipt size={14} />
            <span>Saved Invoices</span>
            {savedBills && savedBills.length > 0 && (
              <Badge
                variant="secondary"
                className="ml-1 text-[10px] px-1.5 py-0 font-mono"
              >
                {savedBills.length}
              </Badge>
            )}
          </Button>
        </div>
      </div>

      {/* TAB 1: CREATE BILL / BATCH BILLS */}
      {activeTab === "create" && (
        <div className="flex-1 overflow-y-auto space-y-5 pb-10">
          <Card className="shadow-xs border border-border">
            <CardHeader className="pb-3 border-b border-border bg-muted/20">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base font-bold text-foreground">
                    Customer Bill & Invoice Generation
                  </CardTitle>
                  <CardDescription>
                    Configure party, invoice dates, and add one or multiple bill
                    items for A4 invoice printing
                  </CardDescription>
                </div>
                {selectedCustomer && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleOpenProfileEditor}
                    className="text-xs gap-1"
                  >
                    <Building2 size={13} />
                    <span>Customer Address Profile</span>
                  </Button>
                )}
              </div>
            </CardHeader>

            <CardContent className="pt-4 space-y-5">
              {/* Editing Banner */}
              {editingBillId && (
                <div className="flex items-center justify-between p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-900 animate-in fade-in">
                  <div className="flex items-center gap-2.5">
                    <Edit3 size={18} className="text-amber-600 shrink-0" />
                    <div className="text-xs">
                      <span className="font-extrabold text-sm">
                        Editing Saved Invoice:
                      </span>{" "}
                      <span className="font-mono font-bold text-amber-950 bg-amber-200/70 px-2 py-0.5 rounded text-xs">
                        {billsQueue[0]?.invoiceNo}
                      </span>{" "}
                      <span className="text-amber-800 font-bold">
                        ({selectedCustomer})
                      </span>
                      <p className="text-[11px] text-amber-700 font-medium mt-0.5">
                        Saving will update this invoice record directly in the
                        database without generating duplicates.
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleCancelEdit}
                    className="h-8 text-xs border-amber-300 text-amber-900 hover:bg-amber-100 font-bold shrink-0 cursor-pointer"
                  >
                    Cancel Edit
                  </Button>
                </div>
              )}

              {formError && (
                <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs font-semibold text-destructive animate-in fade-in">
                  <AlertCircle size={15} />
                  <span>{formError}</span>
                </div>
              )}

              {/* Master Header Fields: Customer, Dates, Subject */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="md:col-span-2">
                  <Label htmlFor="bill-customer" required className="font-bold">
                    Select Customer / Party Name *
                  </Label>
                  <Input
                    id="bill-customer"
                    list="bill-customer-datalist"
                    value={selectedCustomer}
                    onChange={(e) => handleSelectCustomer(e.target.value)}
                    placeholder="e.g. SELIMPEX, Sedimpex International, A.M. MER (PVT) LTD..."
                    className="mt-1 font-semibold"
                    autoComplete="off"
                    required
                  />
                  <datalist id="bill-customer-datalist">
                    {customers.map((c, i) => (
                      <option key={i} value={c} />
                    ))}
                  </datalist>

                  {/* Customer Address & Unit Preview Bar */}
                  {selectedCustomer && (
                    <div className="mt-2 p-2.5 rounded-lg bg-white border border-slate-200 text-[11px] text-slate-600 space-y-1.5 shadow-xs">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-slate-900">
                            Company Unit:
                          </span>
                          {currentCustomerProfile?.unit ||
                          currentCustomerProfile?.invoiceUnit ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded font-mono font-bold text-xs bg-emerald-100 text-emerald-800 border border-emerald-300">
                              Unit:{" "}
                              {(
                                currentCustomerProfile.unit ||
                                currentCustomerProfile.invoiceUnit
                              ).toUpperCase()}{" "}
                              (Prefix: INV-
                              {(
                                currentCustomerProfile.unit ||
                                currentCustomerProfile.invoiceUnit
                              ).toUpperCase()}
                              -1151+)
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={handleOpenProfileEditor}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-300 hover:bg-amber-100 transition-colors cursor-pointer"
                            >
                              <span>
                                ⚠️ No Unit Set (+ Set Unit e.g.{" "}
                                {suggestUnitFromCustomerName(selectedCustomer)})
                              </span>
                            </button>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={handleOpenProfileEditor}
                          className="text-primary hover:underline font-bold text-[11px] shrink-0 cursor-pointer ml-auto"
                        >
                          Edit Profile
                        </button>
                      </div>
                      <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-100 truncate">
                        <span className="font-bold text-slate-700">
                          Bill To:{" "}
                        </span>
                        <span>
                          {currentCustomerProfile?.address
                            ? currentCustomerProfile.address.replace(
                                /\n/g,
                                ", ",
                              )
                            : "Plot # 20 Sector 12 - B NKIA, Karachi Pakistan"}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <Label htmlFor="bill-date" required>
                    Invoice Date
                  </Label>
                  <Input
                    type="date"
                    id="bill-date"
                    value={invoiceDate}
                    onChange={(e) => setInvoiceDate(e.target.value)}
                    className="mt-1"
                  />
                  <p className="mt-1 text-[10px] text-muted-foreground font-semibold">
                    {formatVerboseDateDisplay(invoiceDate)}
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="bill-subject">Subject / Dept</Label>
                    {(isCustomSubject ||
                      (departmentSubject !== "TR" &&
                        departmentSubject !== "TB")) && (
                      <span className="text-[10px] font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded">
                        Custom
                      </span>
                    )}
                  </div>
                  <div className="mt-1 grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setIsCustomSubject(false);
                        setDepartmentSubject("TR");
                      }}
                      className={`h-9 px-1.5 text-xs font-bold rounded border transition-all cursor-pointer ${
                        !isCustomSubject && departmentSubject === "TR"
                          ? "bg-primary text-primary-foreground border-primary shadow-xs"
                          : "bg-white text-muted-foreground border-input hover:bg-slate-100"
                      }`}
                    >
                      TR
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsCustomSubject(false);
                        setDepartmentSubject("TB");
                      }}
                      className={`h-9 px-1.5 text-xs font-bold rounded border transition-all cursor-pointer ${
                        !isCustomSubject && departmentSubject === "TB"
                          ? "bg-primary text-primary-foreground border-primary shadow-xs"
                          : "bg-white text-muted-foreground border-input hover:bg-slate-100"
                      }`}
                    >
                      TB
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsCustomSubject(true);
                        if (
                          departmentSubject === "TR" ||
                          departmentSubject === "TB"
                        ) {
                          setDepartmentSubject("");
                        }
                      }}
                      className={`h-9 px-1.5 text-xs font-bold rounded border transition-all cursor-pointer ${
                        isCustomSubject ||
                        (departmentSubject !== "TR" &&
                          departmentSubject !== "TB")
                          ? "bg-primary text-primary-foreground border-primary shadow-xs"
                          : "bg-white text-muted-foreground border-input hover:bg-slate-100"
                      }`}
                    >
                      Custom
                    </button>
                  </div>
                  {(isCustomSubject ||
                    (departmentSubject !== "TR" &&
                      departmentSubject !== "TB")) && (
                    <div className="mt-1.5 animate-in fade-in duration-150">
                      <Input
                        type="text"
                        value={departmentSubject}
                        onChange={(e) => setDepartmentSubject(e.target.value)}
                        placeholder="Enter custom department (e.g. Sampling, Embroidery)..."
                        className="h-8 text-xs font-semibold uppercase"
                        autoFocus
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Bills Cards Queue (1, 2, 3, 4+ at once!) */}
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                    <Receipt size={16} className="text-primary" />
                    <span>
                      Invoices & Items to Generate ({billsQueue.length})
                    </span>
                  </h3>
                  {!editingBillId && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleAddMoreBill}
                      className="text-xs gap-1 border-primary/30 text-primary hover:bg-primary/5 cursor-pointer font-bold"
                    >
                      <Plus size={14} />
                      <span>Add Another Bill / Invoice</span>
                    </Button>
                  )}
                </div>

                {billsQueue.map((bill, index) => {
                  const billItems = getBillItems(bill);
                  return (
                    <div
                      key={bill.id || index}
                      className="p-4 rounded-xl border border-border bg-card shadow-xs space-y-4 relative group"
                    >
                      {/* Bill Header Row */}
                      <div className="flex items-center justify-between border-b border-border/70 pb-3">
                        <div className="flex items-center gap-3">
                          <Badge
                            variant="default"
                            className="text-xs font-mono font-bold px-2 py-0.5"
                          >
                            Bill #{index + 1}
                          </Badge>
                          <div className="flex items-center gap-2">
                            <Label
                              htmlFor={`inv-${index}`}
                              className="text-xs font-semibold text-muted-foreground"
                            >
                              Invoice No:
                            </Label>
                            <Input
                              id={`inv-${index}`}
                              value={bill.invoiceNo}
                              onChange={(e) =>
                                handleBillChange(
                                  index,
                                  "invoiceNo",
                                  e.target.value,
                                )
                              }
                              className="h-7 w-36 text-xs font-mono font-bold bg-primary/5 border-primary/20 text-primary"
                            />
                            <label
                              htmlFor={`manual-${index}`}
                              className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded border text-xs cursor-pointer transition-colors select-none ${
                                bill.isManual
                                  ? "bg-slate-100 border-slate-400 text-slate-900 font-bold"
                                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50 font-medium"
                              }`}
                              title="Optional: Invoice Preview/Print me Invoice Number ke niche Manual box show karein"
                            >
                              <input
                                id={`manual-${index}`}
                                type="checkbox"
                                checked={Boolean(bill.isManual)}
                                onChange={(e) =>
                                  handleBillChange(
                                    index,
                                    "isManual",
                                    e.target.checked,
                                  )
                                }
                                className="w-3.5 h-3.5 rounded cursor-pointer accent-slate-800"
                              />
                              <span>Manual</span>
                            </label>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {!editingBillId && billsQueue.length > 1 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => handleRemoveBill(index)}
                              className="h-7 w-7 text-muted-foreground hover:text-destructive cursor-pointer"
                              title="Remove Bill"
                            >
                              <Trash2 size={13} />
                            </Button>
                          )}
                        </div>
                      </div>

                      {/* ITEMS SECTION FOR THIS BILL */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Layers size={14} className="text-primary" />
                            <span className="text-xs font-bold text-foreground">
                              Invoice Line Items ({billItems.length})
                            </span>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleAddItemToBill(index)}
                            className="h-7 text-xs gap-1 border-primary/30 text-primary hover:bg-primary/5 font-semibold cursor-pointer"
                          >
                            <Plus size={13} />
                            <span>Add Item Row</span>
                          </Button>
                        </div>

                        {/* List of Item Rows */}
                        <div className="space-y-3">
                          {billItems.map((item, itemIdx) => (
                            <div
                              key={item.id || itemIdx}
                              className="p-3 rounded-lg border border-border/80 bg-slate-50/70 space-y-2.5 relative"
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <span className="text-[11px] font-bold font-mono px-2 py-0.5 rounded bg-slate-200 text-slate-800">
                                    Item #{itemIdx + 1}
                                  </span>
                                  {customerPreviousItems.length > 0 && (
                                    <div className="hidden sm:flex flex-wrap items-center gap-1">
                                      <span className="text-[10px] text-muted-foreground font-semibold flex items-center gap-0.5">
                                        <Sparkles
                                          size={10}
                                          className="text-amber-500"
                                        />{" "}
                                        Autofill:
                                      </span>
                                      {customerPreviousItems
                                        .slice(0, 3)
                                        .map((sug, sIdx) => (
                                          <button
                                            key={sIdx}
                                            type="button"
                                            onClick={() =>
                                              handleBillItemChange(
                                                index,
                                                itemIdx,
                                                "itemDescription",
                                                sug.sampleFormatted,
                                              )
                                            }
                                            className="text-[9.5px] px-1.5 py-0.5 rounded bg-white hover:bg-primary hover:text-white transition-all font-medium border border-border cursor-pointer"
                                            title="Click to fill description"
                                          >
                                            {sug.item}
                                          </button>
                                        ))}
                                    </div>
                                  )}
                                </div>

                                <div className="flex items-center gap-1.5">
                                  {customerChallans.length > 0 && (
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() =>
                                        handleOpenChallanPicker(index, itemIdx)
                                      }
                                      className="h-6 text-[10.5px] px-2 gap-1 text-primary border-primary/30 hover:bg-primary/5 cursor-pointer font-medium"
                                      title="Select challans to auto-calculate quantity"
                                    >
                                      <ExternalLink size={11} />
                                      <span>
                                        Challans{" "}
                                        {item.selectedChallans?.length > 0
                                          ? `(${item.selectedChallans.length})`
                                          : ""}
                                      </span>
                                    </Button>
                                  )}
                                  {billItems.length > 1 && (
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      onClick={() =>
                                        handleRemoveItemFromBill(index, itemIdx)
                                      }
                                      className="h-6 w-6 text-muted-foreground hover:text-destructive cursor-pointer"
                                      title="Remove this item row"
                                    >
                                      <Trash2 size={12} />
                                    </Button>
                                  )}
                                </div>
                              </div>

                              {/* Grid of Item inputs */}
                              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                                <div className="md:col-span-5">
                                  <Label
                                    htmlFor={`desc-${index}-${itemIdx}`}
                                    required
                                    className="text-[11px] font-semibold"
                                  >
                                    Item & Description (Multilines for Invoice)
                                    *
                                  </Label>
                                  <Textarea
                                    id={`desc-${index}-${itemIdx}`}
                                    rows={2}
                                    value={item.itemDescription}
                                    onChange={(e) =>
                                      handleBillItemChange(
                                        index,
                                        itemIdx,
                                        "itemDescription",
                                        e.target.value,
                                      )
                                    }
                                    placeholder="e.g.&#10;PETROL (STY#TSR-001)&#10;LABLE DSN PETROL"
                                    className="mt-1 font-mono text-xs"
                                    required
                                  />
                                </div>

                                <div className="md:col-span-2">
                                  <Label
                                    htmlFor={`qty-${index}-${itemIdx}`}
                                    className="text-[11px] font-semibold"
                                  >
                                    Quantity (Optional)
                                  </Label>
                                  <Input
                                    type="number"
                                    id={`qty-${index}-${itemIdx}`}
                                    value={item.quantity}
                                    onChange={(e) =>
                                      handleBillItemChange(
                                        index,
                                        itemIdx,
                                        "quantity",
                                        e.target.value,
                                      )
                                    }
                                    placeholder="Optional"
                                    min="0"
                                    step="any"
                                    className="mt-1 font-mono font-bold text-xs"
                                  />
                                </div>

                                <div className="md:col-span-1">
                                  <Label
                                    htmlFor={`unit-${index}-${itemIdx}`}
                                    className="text-[11px] font-semibold"
                                  >
                                    Unit
                                  </Label>
                                  <select
                                    id={`unit-${index}-${itemIdx}`}
                                    value={item.unit || "PCS"}
                                    onChange={(e) =>
                                      handleBillItemChange(
                                        index,
                                        itemIdx,
                                        "unit",
                                        e.target.value,
                                      )
                                    }
                                    className="w-full mt-1 text-xs font-semibold border border-input rounded-md h-9 px-1.5 bg-background text-foreground"
                                  >
                                    <option value="PCS">PCS</option>
                                    <option value="KG">KG</option>
                                    <option value="SET">SET</option>
                                    <option value="MTR">MTR</option>
                                    <option value="ROLL">ROLL</option>
                                  </select>
                                </div>

                                <div className="md:col-span-2">
                                  <Label
                                    htmlFor={`rate-${index}-${itemIdx}`}
                                    required
                                    className="text-[11px] font-semibold"
                                  >
                                    Rate / Price (Rs.) *
                                  </Label>
                                  <Input
                                    type="number"
                                    id={`rate-${index}-${itemIdx}`}
                                    value={item.rate}
                                    onChange={(e) =>
                                      handleBillItemChange(
                                        index,
                                        itemIdx,
                                        "rate",
                                        e.target.value,
                                      )
                                    }
                                    placeholder="e.g. 4.50"
                                    min="0"
                                    step="any"
                                    className="mt-1 font-mono font-bold text-xs text-primary"
                                    required
                                  />
                                </div>

                                <div className="md:col-span-2">
                                  <Label className="text-[11px] font-bold text-emerald-800">
                                    Amount (PKR)
                                  </Label>
                                  <div className="mt-1 h-9 px-3 flex items-center font-mono font-black text-xs text-emerald-700 bg-emerald-50 rounded-md border border-emerald-200">
                                    Rs. {formatNumber(item.amount)}
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Bill Total Summary Bar */}
                        <div className="flex items-center justify-between p-2.5 rounded-lg bg-primary/5 border border-primary/20 text-xs font-semibold">
                          <span className="text-muted-foreground">
                            Items in Bill:{" "}
                            <strong className="text-foreground">
                              {billItems.length}
                            </strong>
                          </span>
                          <div className="flex items-center gap-4">
                            <span>
                              Total Qty:{" "}
                              <strong className="font-mono text-foreground">
                                {formatNumber(bill.quantity)}{" "}
                                {bill.unit || "PCS"}
                              </strong>
                            </span>
                            <span>
                              Total Amount:{" "}
                              <strong className="font-mono text-emerald-600 text-sm font-extrabold">
                                Rs. {formatNumber(bill.amount)}
                              </strong>
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Notes & Challan Numbers Row */}
                      <div>
                        <Label htmlFor={`notes-${index}`} className="text-xs">
                          Notes & Challan Numbers (Appears at bottom of Invoice)
                        </Label>
                        <Input
                          id={`notes-${index}`}
                          value={bill.notes}
                          onChange={(e) =>
                            handleBillChange(index, "notes", e.target.value)
                          }
                          placeholder="e.g. Thanks for your business. Challan Number: 3706, 3708, 3700..."
                          className="mt-1 text-xs font-mono"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Action Buttons Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border">
                <div>
                  {!editingBillId && (
                    <Button
                      type="button"
                      variant="outline"
                      size="default"
                      onClick={handleAddMoreBill}
                      className="gap-1.5 font-bold cursor-pointer"
                    >
                      <Plus size={15} />
                      <span>Add Another Bill / Invoice</span>
                    </Button>
                  )}
                  {editingBillId && (
                    <Button
                      type="button"
                      variant="outline"
                      size="default"
                      onClick={handleCancelEdit}
                      className="gap-1.5 font-bold text-amber-900 border-amber-300 hover:bg-amber-50 cursor-pointer"
                    >
                      <RotateCcw size={14} />
                      <span>Cancel Edit</span>
                    </Button>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  {!editingBillId && (
                    <Button
                      type="button"
                      variant="outline"
                      size="default"
                      onClick={() => {
                        const nextInv = getNextInvoiceNoForCustomer(
                          selectedCustomer,
                          customerProfiles,
                          savedBills,
                        );
                        setBillsQueue([createNewBill(nextInv)]);
                        setFormError("");
                      }}
                      className="cursor-pointer"
                    >
                      <RotateCcw size={14} />
                      <span>Reset</span>
                    </Button>
                  )}

                  <Button
                    type="button"
                    variant="default"
                    size="default"
                    onClick={handleLaunchPreview}
                    className="gap-2 font-bold px-5 bg-primary hover:bg-primary/90 cursor-pointer"
                  >
                    <Eye size={15} />
                    <span>Preview & Edit A4 Invoice ({billsQueue.length})</span>
                  </Button>

                  <Button
                    type="button"
                    variant="default"
                    size="default"
                    onClick={handleDirectSaveFromForm}
                    className="gap-2 font-bold px-5 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                  >
                    <CheckCircle2 size={15} />
                    <span>
                      {editingBillId
                        ? "Update Saved Invoice"
                        : `Save Bill to History (${billsQueue.length})`}
                    </span>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 3: SAVED INVOICES REGISTER */}
      {activeTab === "history" && (
        <Card className="border border-border shadow-xs overflow-hidden flex-1 min-h-0 flex flex-col">
          <CardHeader className="pb-3 border-b border-border bg-muted/20 shrink-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base font-bold text-foreground">
                  Saved Customer Invoices ({savedBills.length})
                </CardTitle>
                <CardDescription>
                  View, edit, reprint, or manage all generated customer bills
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-56 sm:w-64">
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    placeholder="Search invoice #, customer, item..."
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    className="h-8 pl-8 text-xs bg-card"
                  />
                </div>

                {/* Sort Selector Dropdown */}
                <div className="flex items-center gap-1.5 bg-card border border-border rounded-md px-2.5 h-8 text-xs shadow-2xs">
                  <ArrowUpDown size={13} className="text-primary shrink-0" />
                  <span className="text-muted-foreground font-semibold text-[11px] whitespace-nowrap">
                    Sort:
                  </span>
                  <select
                    value={historySortBy}
                    onChange={(e) => setHistorySortBy(e.target.value)}
                    className="bg-transparent font-bold text-foreground text-xs focus:outline-none cursor-pointer pr-1"
                    title="Change invoice list sorting"
                  >
                    <option value="date_desc">
                      Invoice Date: Latest First
                    </option>
                    <option value="date_asc">Invoice Date: Oldest First</option>
                    <option value="created_desc">
                      Created Date: Latest First (تازہ اینٹری)
                    </option>
                    <option value="created_asc">
                      Created Date: Oldest First (پرانی اینٹری)
                    </option>
                    <option value="invoice_asc">Invoice # (001 → 999)</option>
                    <option value="invoice_desc">Invoice # (999 → 001)</option>
                    <option value="amount_desc">Amount (High to Low)</option>
                    <option value="amount_asc">Amount (Low to High)</option>
                    <option value="customer_asc">Customer (A → Z)</option>
                    <option value="customer_desc">Customer (Z → A)</option>
                  </select>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    const targetBills =
                      selectedBillIds.length > 0
                        ? filteredSavedBills.filter((b) =>
                            selectedBillIds.includes(b.id),
                          )
                        : filteredSavedBills;
                    if (!targetBills || targetBills.length === 0) {
                      alert("No bills to export!");
                      return;
                    }
                    if (window.api && window.api.exportBillsExcel) {
                      const res = await window.api.exportBillsExcel({
                        bills: targetBills,
                      });
                      if (res && res.success) {
                        alert(
                          `Excel file saved!\nLocation: ${res.filePath}\nTotal Bills: ${res.count}`,
                        );
                      } else if (res && res.error) {
                        alert(`Excel export error: ${res.error}`);
                      }
                    }
                  }}
                  className="h-8 text-xs gap-1 cursor-pointer font-bold shrink-0 border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                  title="Export all bills (or selected bills) to interactive Excel workbook"
                >
                  <FileSpreadsheet size={14} className="text-emerald-600" />
                  <span>Export Excel</span>
                </Button>

                <Button
                  variant="default"
                  size="sm"
                  onClick={() => {
                    handleCancelEdit();
                    setActiveTab("create");
                  }}
                  className="h-8 text-xs gap-1 cursor-pointer font-bold shrink-0"
                >
                  <Plus size={14} />
                  <span>New Invoice</span>
                </Button>
              </div>
            </div>
          </CardHeader>

          {/* Date Filter Bar (Filter by Invoice Date vs Created Date) */}
          <div className="bg-muted/15 border-b border-border px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1.5 text-foreground font-bold">
                <Calendar size={14} className="text-primary shrink-0" />
                <span>Filter By:</span>
              </div>

              {/* Date Type Selector (Invoice Date vs Created Date) */}
              <div className="flex items-center bg-card border border-border rounded-md p-0.5 shadow-2xs">
                <button
                  type="button"
                  onClick={() => setDateFilterType("invoiceDate")}
                  className={`px-2.5 py-1 text-xs font-semibold rounded cursor-pointer transition-all ${
                    dateFilterType === "invoiceDate"
                      ? "bg-primary text-primary-foreground shadow-xs font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  title="Filter by printed Invoice Date"
                >
                  Invoice Date
                </button>
                <button
                  type="button"
                  onClick={() => setDateFilterType("createdAt")}
                  className={`px-2.5 py-1 text-xs font-semibold rounded cursor-pointer transition-all ${
                    dateFilterType === "createdAt"
                      ? "bg-primary text-primary-foreground shadow-xs font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  title="Filter by system entry / creation date (سسٹم اینٹری تاریخ)"
                >
                  Created Date (اینٹری تاریخ)
                </button>
              </div>

              {/* Quick Presets */}
              <div className="flex items-center gap-1">
                {[
                  { id: "all", label: "All" },
                  { id: "today", label: "Today" },
                  { id: "this_month", label: "This Month" },
                  { id: "last_month", label: "Last Month" },
                  { id: "custom", label: "Custom" },
                ].map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleDatePresetChange(preset.id)}
                    className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer font-medium transition-all ${
                      datePreset === preset.id
                        ? "bg-foreground text-background border-foreground font-bold"
                        : "bg-card text-muted-foreground border-border hover:bg-muted/50 hover:text-foreground"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              {/* Custom Date Pickers */}
              {(datePreset === "custom" || datePreset !== "all") && (
                <div className="flex items-center gap-1.5 bg-card border border-border rounded-md px-2 py-1 shadow-2xs">
                  <span className="text-[11px] text-muted-foreground font-semibold">
                    From:
                  </span>
                  <input
                    type="date"
                    value={filterFromDate}
                    onChange={(e) => {
                      setFilterFromDate(e.target.value);
                      setDatePreset("custom");
                    }}
                    className="text-xs font-bold bg-transparent border-0 focus:outline-none cursor-pointer"
                  />
                  <span className="text-[11px] text-muted-foreground font-semibold ml-1">
                    To:
                  </span>
                  <input
                    type="date"
                    value={filterToDate}
                    onChange={(e) => {
                      setFilterToDate(e.target.value);
                      setDatePreset("custom");
                    }}
                    className="text-xs font-bold bg-transparent border-0 focus:outline-none cursor-pointer"
                  />
                </div>
              )}
            </div>

            {/* Status & Reset Button */}
            {(datePreset !== "all" || filterFromDate || filterToDate) && (
              <div className="flex items-center gap-2">
                <Badge
                  variant="outline"
                  className="bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 border-amber-300 font-bold text-[11px] px-2 py-0.5"
                >
                  Showing {filteredSavedBills.length} of {savedBills.length}{" "}
                  Invoices
                </Badge>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleClearDateFilter}
                  className="h-7 px-2 text-xs text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer font-bold gap-1"
                  title="Reset date filter"
                >
                  <RotateCcw size={12} />
                  <span>Reset Filter</span>
                </Button>
              </div>
            )}
          </div>

          {/* Batch Selection Action Bar */}
          {selectedBillIds.length > 0 && (
            <div className="bg-primary/10 border-b border-primary/20 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
              <div className="flex items-center gap-2">
                <Badge
                  variant="default"
                  className="font-mono text-xs px-2 py-0.5"
                >
                  {selectedBillIds.length} Selected
                </Badge>
                <span className="font-medium text-foreground">
                  {selectedBillIds.length === 1
                    ? "1 invoice selected"
                    : `${selectedBillIds.length} invoices selected`}
                </span>
                <span className="text-muted-foreground text-[11px] hidden md:inline">
                  (Tip: Click, Ctrl+Click, Shift+Click or Click & Drag to
                  select)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="default"
                  size="sm"
                  onClick={handleBatchPreviewSelected}
                  className="text-xs gap-1.5 font-bold shadow-xs cursor-pointer bg-primary hover:bg-primary/90 text-white"
                >
                  <Printer size={13} />
                  <span>
                    Preview & Print Selected ({selectedBillIds.length})
                  </span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setExportSeparateZip(true);
                    handleBatchPreviewSelected();
                  }}
                  className="text-xs gap-1.5 font-bold shadow-xs cursor-pointer bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200 hover:border-indigo-300"
                  title="Selected invoices ko customer-wise folders aur ZIP me export karein"
                >
                  <Archive size={13} className="text-indigo-600" />
                  <span>Export ZIP ({selectedBillIds.length})</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleGenerateSummaryReport}
                  className="text-xs gap-1.5 font-bold shadow-xs cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600 hover:border-emerald-700"
                  title="Generate compact summary report of selected invoices"
                >
                  <FileText size={13} />
                  <span>Summary Report ({selectedBillIds.length})</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSelectedBillIds([]);
                    setLastSelectedId(null);
                  }}
                  className="text-xs cursor-pointer text-muted-foreground hover:text-foreground"
                >
                  Clear Selection
                </Button>
              </div>
            </div>
          )}

          <div
            ref={historyTableScrollRef}
            className="overflow-x-auto flex-1 min-h-[200px] overflow-y-auto select-none"
            style={{
              maxHeight:
                selectedBillIds.length > 0
                  ? "calc(100vh - 415px)"
                  : "calc(100vh - 360px)",
            }}
          >
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 z-10">
                <tr className="border-b border-border bg-muted text-muted-foreground font-semibold">
                  <th className="py-2.5 px-3 w-10 text-center bg-muted">
                    <input
                      type="checkbox"
                      checked={
                        filteredSavedBills.length > 0 &&
                        filteredSavedBills.every((b) =>
                          selectedBillIds.includes(b.id),
                        )
                      }
                      onChange={handleToggleSelectAll}
                      className="w-4 h-4 rounded cursor-pointer accent-primary"
                      title="Select or deselect all invoices"
                    />
                  </th>
                  <th className="py-2.5 px-4 w-12 text-center bg-muted">#</th>
                  <th
                    onClick={() => handleHistoryHeaderSort("invoice")}
                    className="py-2.5 px-4 bg-muted cursor-pointer hover:bg-muted/80 transition-colors select-none"
                    title="Click to sort by Invoice #"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Invoice #</span>
                      {historySortBy === "invoice_asc" && (
                        <ArrowUp size={12} className="text-primary shrink-0" />
                      )}
                      {historySortBy === "invoice_desc" && (
                        <ArrowDown
                          size={12}
                          className="text-primary shrink-0"
                        />
                      )}
                    </div>
                  </th>
                  <th
                    onClick={() => handleHistoryHeaderSort("date")}
                    className="py-2.5 px-4 bg-muted cursor-pointer hover:bg-muted/80 transition-colors select-none"
                    title={`Click to sort by ${dateFilterType === "createdAt" ? "Created Date" : "Invoice Date"}`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span>
                        Date{" "}
                        {dateFilterType === "createdAt"
                          ? "(Created)"
                          : "(Invoice)"}
                      </span>
                      {(historySortBy === "date_desc" ||
                        historySortBy === "created_desc") && (
                        <ArrowDown
                          size={12}
                          className="text-primary shrink-0"
                        />
                      )}
                      {(historySortBy === "date_asc" ||
                        historySortBy === "created_asc") && (
                        <ArrowUp size={12} className="text-primary shrink-0" />
                      )}
                    </div>
                  </th>
                  <th
                    onClick={() => handleHistoryHeaderSort("customer")}
                    className="py-2.5 px-4 bg-muted cursor-pointer hover:bg-muted/80 transition-colors select-none"
                    title="Click to sort by Customer"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Customer</span>
                      {historySortBy === "customer_asc" && (
                        <ArrowUp size={12} className="text-primary shrink-0" />
                      )}
                      {historySortBy === "customer_desc" && (
                        <ArrowDown
                          size={12}
                          className="text-primary shrink-0"
                        />
                      )}
                    </div>
                  </th>
                  <th className="py-2.5 px-4 bg-muted">Item & Description</th>
                  <th className="py-2.5 px-4 text-right bg-muted">Quantity</th>
                  <th className="py-2.5 px-4 text-right bg-muted">Rate</th>
                  <th
                    onClick={() => handleHistoryHeaderSort("amount")}
                    className="py-2.5 px-4 text-right bg-muted cursor-pointer hover:bg-muted/80 transition-colors select-none"
                    title="Click to sort by Amount"
                  >
                    <div className="flex items-center justify-end gap-1.5">
                      <span>Amount (PKR)</span>
                      {historySortBy === "amount_desc" && (
                        <ArrowDown
                          size={12}
                          className="text-primary shrink-0"
                        />
                      )}
                      {historySortBy === "amount_asc" && (
                        <ArrowUp size={12} className="text-primary shrink-0" />
                      )}
                    </div>
                  </th>
                  <th className="py-2.5 px-4 text-right bg-muted">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredSavedBills.length === 0 ? (
                  <tr>
                    <td
                      colSpan={10}
                      className="py-12 text-center text-muted-foreground"
                    >
                      <Receipt className="mx-auto h-8 w-8 text-muted-foreground/40 mb-2" />
                      {savedBills.length === 0
                        ? 'No customer invoices generated yet. Click "Create Bill(s)" above to generate one!'
                        : "No invoices found matching your filter / date criteria."}
                      {(datePreset !== "all" ||
                        filterFromDate ||
                        filterToDate ||
                        historySearch) && (
                        <div className="mt-2.5">
                          <button
                            type="button"
                            onClick={() => {
                              handleClearDateFilter();
                              setHistorySearch("");
                            }}
                            className="text-xs text-primary font-bold hover:underline cursor-pointer"
                          >
                            Reset All Filters & Show All {savedBills.length}{" "}
                            Invoices
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ) : (
                  filteredSavedBills.map((bill, idx) => {
                    const billItems = getBillItems(bill);
                    const isMultiItem = billItems.length > 1;
                    const allSameRate = isMultiItem
                      ? billItems.every(
                          (it) =>
                            parseFloat(it.rate) ===
                            parseFloat(billItems[0].rate),
                        )
                      : true;
                    const isSelected = selectedBillIds.includes(bill.id);

                    return (
                      <tr
                        key={bill.id || idx}
                        data-bill-id={bill.id}
                        onMouseDown={(e) => handleRowMouseDown(bill.id, e)}
                        onMouseEnter={() => handleRowMouseEnter(bill.id)}
                        className={`transition-colors cursor-pointer ${isSelected ? "bg-primary/10 hover:bg-primary/15" : "hover:bg-muted/40"}`}
                      >
                        <td
                          className="py-2.5 px-3 text-center"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => handleToggleSelectBill(bill.id, e)}
                            className="w-4 h-4 rounded cursor-pointer accent-primary"
                            title={`Select invoice ${bill.invoiceNo}`}
                          />
                        </td>
                        <td className="py-2.5 px-4 text-center font-mono text-muted-foreground">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-4 font-mono font-bold text-primary">
                          <div>{bill.invoiceNo || "INV-001081"}</div>
                          {Boolean(bill.isManual) && (
                            <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded text-[9px] font-sans font-bold uppercase tracking-wider border border-slate-900 bg-slate-800 text-slate-50">
                              Manual
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <div className="font-semibold text-foreground">
                            {formatVerboseDateDisplay(bill.invoiceDate) || "-"}
                          </div>
                          {bill.createdAt && (
                            <div
                              className="text-[10.5px] text-muted-foreground font-mono"
                              title={`Recorded in database: ${new Date(bill.createdAt).toLocaleString()}`}
                            >
                              Created:{" "}
                              {formatVerboseDateDisplay(
                                getBillCreatedDate(bill),
                              )}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-4 font-bold text-foreground">
                          {bill.customer}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[11px] max-w-xs">
                          {isMultiItem ? (
                            <div className="space-y-0.5">
                              <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-sans font-bold bg-blue-100 text-blue-800 border border-blue-200">
                                {billItems.length} Items
                              </span>
                              <div
                                className="truncate text-slate-700"
                                title={billItems
                                  .map((it) => it.itemDescription)
                                  .join("\n---\n")}
                              >
                                {billItems[0]?.itemDescription.split("\n")[0]} +{" "}
                                {billItems.length - 1} more
                              </div>
                            </div>
                          ) : (
                            <div
                              className="truncate"
                              title={bill.itemDescription}
                            >
                              {bill.itemDescription?.split("\n")[0] || "-"}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono font-semibold whitespace-nowrap">
                          {parseFloat(bill.quantity) > 0
                            ? `${formatNumber(bill.quantity)} ${bill.unit || "PCS"}`
                            : "-"}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono whitespace-nowrap">
                          {isMultiItem && !allSameRate ? (
                            <span className="text-muted-foreground italic text-[11px]">
                              Multiple
                            </span>
                          ) : (
                            formatNumber(billItems[0]?.rate || bill.rate)
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono font-extrabold text-emerald-600 whitespace-nowrap">
                          Rs. {formatNumber(bill.amount)}
                        </td>
                        <td
                          className="py-2.5 px-4 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                const defs = getSavedInvoicePrintDefaults();
                                const prepared = {
                                  ...bill,
                                  showDueDate:
                                    bill.showDueDate !== undefined
                                      ? bill.showDueDate
                                      : defs.showDueDate !== false,
                                  showTerms:
                                    bill.showTerms !== undefined
                                      ? bill.showTerms
                                      : defs.showTerms !== false,
                                  terms:
                                    bill.terms !== undefined
                                      ? bill.terms
                                      : defs.termsValue || "Net 90",
                                };
                                setPreviewBills([prepared]);
                                setPreviewIndex(0);
                                setEditablePreviewData({ ...prepared });
                                setReportEdits({});
                                setIsEditMode(false);
                                setPreviewSource("history");
                                setActiveTab("preview");
                                if (onPreviewToggle) onPreviewToggle(true);
                              }}
                              className="h-7 text-xs gap-1 cursor-pointer"
                              title="Preview & Print A4 Invoice"
                            >
                              <Eye size={12} />
                              <span>Preview</span>
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEditSavedBill(bill)}
                              className="h-7 text-xs gap-1 text-primary border-primary/30 hover:bg-primary/5 cursor-pointer font-semibold"
                              title="Edit this invoice"
                            >
                              <Edit3 size={12} />
                              <span>Edit</span>
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                onDeleteBill && onDeleteBill(bill.id)
                              }
                              className="h-7 w-7 text-muted-foreground hover:text-destructive cursor-pointer"
                              title="Delete"
                            >
                              <Trash2 size={13} />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* MODAL 1: PICK CHALLANS FOR A BILL */}
      {challanPickerModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-2xs">
          <div className="w-full max-w-2xl bg-card border border-border rounded-xl shadow-2xl p-5 space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <div>
                <h3 className="font-bold text-sm text-foreground">
                  Select Recorded Challans for {selectedCustomer}
                  {challanPickerModal.itemIndex !== null && (
                    <span className="text-primary ml-1.5 font-mono text-xs">
                      (Item #{challanPickerModal.itemIndex + 1})
                    </span>
                  )}
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  Checkmark challans to auto-calculate total quantity and
                  auto-fill challan numbers
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  setChallanPickerModal({
                    isOpen: false,
                    billIndex: null,
                    itemIndex: null,
                    selectedIds: [],
                  })
                }
              >
                ✕
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-1.5 divide-y divide-border">
              {customerChallans.map((ch) => {
                const isChecked = challanPickerModal.selectedIds.includes(
                  ch.id,
                );
                return (
                  <label
                    key={ch.id}
                    className="flex items-center gap-3 p-2.5 hover:bg-muted/30 rounded cursor-pointer transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => {
                        setChallanPickerModal((prev) => {
                          const current = [...prev.selectedIds];
                          const exists = current.includes(ch.id);
                          return {
                            ...prev,
                            selectedIds: exists
                              ? current.filter((id) => id !== ch.id)
                              : [...current, ch.id],
                          };
                        });
                      }}
                      className="rounded border-input text-primary focus:ring-primary h-4 w-4"
                    />
                    <div className="flex-1 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-primary">
                          #{ch.serialNo}
                        </span>
                        {ch.challanNo && (
                          <span className="text-muted-foreground font-mono">
                            ({ch.challanNo})
                          </span>
                        )}
                        {ch.unit && (
                          <span className="text-[10px] font-semibold bg-primary/10 text-primary px-1.5 py-0.5 rounded">
                            Unit {ch.unit.replace(/^unit\s*/i, "")}
                          </span>
                        )}
                        <span className="font-semibold text-foreground">
                          {ch.item || "Panel"}
                        </span>
                        {ch.design && (
                          <span className="text-muted-foreground">
                            ({ch.design})
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">
                        Date: {ch.date} | Dept: {ch.department} | Quantity:{" "}
                        <strong className="text-foreground">
                          {ch.totalQuantity} {ch.quantityUnit || "Pcs"}
                        </strong>
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="flex justify-between items-center pt-3 border-t border-border">
              <span className="text-xs text-muted-foreground">
                Selected:{" "}
                <strong>{challanPickerModal.selectedIds.length}</strong>{" "}
                challan(s)
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setChallanPickerModal({
                      isOpen: false,
                      billIndex: null,
                      itemIndex: null,
                      selectedIds: [],
                    })
                  }
                >
                  Cancel
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  onClick={handleApplyPickedChallans}
                  className="gap-1 font-bold"
                >
                  <Check size={14} />
                  <span>Apply to Bill</span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: CUSTOMER ADDRESS PROFILE EDITOR */}
      {customerProfileModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-2xs">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <h3 className="font-bold text-sm text-foreground">
                Customer Billing Profile: {customerProfileModal.customer}
              </h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  setCustomerProfileModal((prev) => ({
                    ...prev,
                    isOpen: false,
                  }))
                }
              >
                ✕
              </Button>
            </div>

            <div className="space-y-3">
              <div>
                <Label
                  htmlFor="prof-unit"
                  className="text-xs font-bold flex items-center justify-between"
                >
                  <span>Company Invoice Unit / Prefix *</span>
                  <span className="text-[10px] text-muted-foreground font-normal">
                    Starts at 1151 (e.g. INV-SI-1151)
                  </span>
                </Label>
                <Input
                  id="prof-unit"
                  value={customerProfileModal.unit || ""}
                  onChange={(e) => {
                    const val = e.target.value
                      .toUpperCase()
                      .replace(/[^A-Z0-9_-]/g, "");
                    const owner = findUnitOwner(
                      val,
                      customerProfileModal.customer,
                      customerProfiles,
                    );
                    setCustomerProfileModal((prev) => ({
                      ...prev,
                      unit: val,
                      error: owner
                        ? `Unit "${val}" is already used by "${owner}"!`
                        : "",
                    }));
                  }}
                  placeholder="e.g. SI"
                  className="mt-1 text-xs font-bold uppercase tracking-wider font-mono"
                  maxLength={8}
                />
                {customerProfileModal.error ? (
                  <p className="mt-1 text-[11px] font-semibold text-rose-600 flex items-center gap-1">
                    <AlertCircle size={12} />
                    <span>{customerProfileModal.error}</span>
                  </p>
                ) : (
                  <p className="mt-1 text-[10px] text-muted-foreground">
                    Har company ka Unit unique hona lazmi he. Invoices INV-
                    {customerProfileModal.unit || "UNIT"}-1151 se shuru hongi.
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="prof-address" required className="text-xs">
                  Full Billing Address (Printed on Invoices)
                </Label>
                <Textarea
                  id="prof-address"
                  rows={4}
                  value={customerProfileModal.address}
                  onChange={(e) =>
                    setCustomerProfileModal((prev) => ({
                      ...prev,
                      address: e.target.value,
                    }))
                  }
                  placeholder="Plot # 20 Sector 12 - B NKIA, Karachi Pakistan&#10;Karachi&#10;Sind&#10;Pakistan"
                  className="mt-1 text-xs leading-relaxed"
                />
              </div>

              <div>
                <Label htmlFor="prof-phone" className="text-xs">
                  Phone / Mobile
                </Label>
                <Input
                  id="prof-phone"
                  value={customerProfileModal.phone}
                  onChange={(e) =>
                    setCustomerProfileModal((prev) => ({
                      ...prev,
                      phone: e.target.value,
                    }))
                  }
                  placeholder="e.g. 021-36993159"
                  className="mt-1 text-xs"
                />
              </div>

              <div>
                <Label htmlFor="prof-contact" className="text-xs">
                  Contact Person
                </Label>
                <Input
                  id="prof-contact"
                  value={customerProfileModal.contactPerson}
                  onChange={(e) =>
                    setCustomerProfileModal((prev) => ({
                      ...prev,
                      contactPerson: e.target.value,
                    }))
                  }
                  placeholder="e.g. Tariq Bhai"
                  className="mt-1 text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-border">
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setCustomerProfileModal((prev) => ({
                    ...prev,
                    isOpen: false,
                  }))
                }
              >
                Cancel
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={handleSaveProfile}
                disabled={Boolean(customerProfileModal.error)}
                className="gap-1 font-bold"
              >
                <Check size={14} />
                <span>Save Profile</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: DUPLICATE INVOICE NUMBER ERROR ALERT */}
      {duplicateModalInfo.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-2xs animate-in fade-in">
          <div className="w-full max-w-md bg-card border-2 border-rose-500/40 rounded-xl shadow-2xl p-5 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="w-10 h-10 rounded-full bg-rose-100 flex items-center justify-center shrink-0">
                <AlertCircle size={22} className="text-rose-600" />
              </div>
              <div>
                <h3 className="font-bold text-base text-foreground">
                  Duplicate Invoice Number!
                </h3>
                <p className="text-xs text-muted-foreground">
                  Invoice Number already exists and cannot be saved.
                </p>
              </div>
            </div>

            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-lg text-xs space-y-1.5 text-rose-950">
              <div className="flex items-center justify-between">
                <span className="font-medium text-rose-700">
                  Invoice Number:
                </span>
                <span className="font-mono font-bold text-sm bg-rose-200/70 px-2 py-0.5 rounded text-rose-950">
                  {duplicateModalInfo.invoiceNo}
                </span>
              </div>
              {duplicateModalInfo.existingCustomer && (
                <div className="flex items-center justify-between pt-1 border-t border-rose-200/60">
                  <span className="text-rose-700">Already assigned to:</span>
                  <span className="font-semibold text-rose-950">
                    {duplicateModalInfo.existingCustomer}
                  </span>
                </div>
              )}
              {duplicateModalInfo.existingDate && (
                <div className="flex items-center justify-between">
                  <span className="text-rose-700">Invoice Date:</span>
                  <span>{duplicateModalInfo.existingDate}</span>
                </div>
              )}
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              Kissi bhi do bills ka Invoice Number same nahi ho sakta. Har
              company ka number uske apne Unit code ke mutabiq alag sequential
              chalega. Duplicate bill save hone se rok diya gaya he.
            </p>

            <div className="flex justify-end pt-2">
              <Button
                variant="destructive"
                size="sm"
                onClick={() =>
                  setDuplicateModalInfo((prev) => ({ ...prev, isOpen: false }))
                }
                className="font-bold px-4"
              >
                Theek Hai / Understood
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
