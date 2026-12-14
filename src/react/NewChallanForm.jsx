import React, { useState, useEffect, useMemo } from "react";
import {
  Save,
  Printer,
  RotateCcw,
  AlertCircle,
  Building2,
  Receipt,
  FileText,
  Hash,
  Coins,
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
import { Select } from "./ui/Select";
import { Textarea } from "./ui/Textarea";
import { Label } from "./ui/Label";

export default function NewChallanForm({
  initialChallan,
  customers = [],
  challans = [],
  settings,
  onSave,
  onCancelEdit,
  isModal = false,
}) {
  const getTodayDate = () => new Date().toISOString().split("T")[0];
  const getCurrentTime = () => {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");
    return `${hours}:${minutes}`;
  };

  const formatVerboseDate = (dateStr) => {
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
        const mName = months[mIdx] || parts[1];
        return `${parts[2]}-${mName}-${parts[0]} (${parts[2]}/${parts[1]}/${parts[0]})`;
      }
    } catch (e) {}
    return dateStr;
  };

  const defaultFormData = {
    id: "",
    serialNo: settings?.nextSerial || "0710",
    date: getTodayDate(),
    time: getCurrentTime(),
    department: "TR", // 'TR' or 'TB'
    billType: "Bill Pending", // 'Bill Pending' or 'Bill Done'
    billNo: "",
    customer: "",
    unit: "",
    challanNo: "",
    processTypes: ["Printing Heat Transfer"],
    otherProcess: "",
    item: "",
    styleNo: "",
    design: "",
    bodyColour: "",
    yourChallanNo: "",
    totalQuantity: "",
    quantityUnit: "Pcs",
    quantityDetails: "",
    amount: "",
    preparedBy: settings?.defaultPreparedBy || "",
    vehicleNo: "",
    receivedBy: "",
  };

  const [formData, setFormData] = useState(defaultFormData);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (initialChallan) {
      const types = Array.isArray(initialChallan.processTypes)
        ? initialChallan.processTypes
        : initialChallan.processType
          ? initialChallan.processType.split(", ").map((s) => s.trim())
          : ["Printing Heat Transfer"];

      setFormData({
        ...initialChallan,
        unit: initialChallan.unit || "",
        department: initialChallan.department || "TR",
        billType: initialChallan.billType || "Bill Pending",
        billNo: initialChallan.billNo || "",
        totalQuantity:
          initialChallan.totalQuantity !== undefined &&
          initialChallan.totalQuantity !== null &&
          initialChallan.totalQuantity !== 0
            ? initialChallan.totalQuantity
            : "",
        quantityUnit: initialChallan.quantityUnit || "Pcs",
        amount: initialChallan.amount || "",
        processTypes: types,
      });
    } else {
      setFormData({
        ...defaultFormData,
        serialNo: settings?.nextSerial || "0710",
        preparedBy: settings?.defaultPreparedBy || "",
      });
    }
  }, [initialChallan, settings]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (formError) setFormError("");
  };

  // Collect unique "Others" department suggestions
  const otherDeptSuggestions = useMemo(() => {
    const set = new Set();
    (challans || []).forEach((c) => {
      const d = (c.department || "").trim();
      if (d && d !== "TR" && d !== "TB") set.add(d);
    });
    return Array.from(set).sort();
  }, [challans]);

  // Derived: show custom dept input when department is not TR or TB
  const showOtherDeptInput =
    formData.department !== "TR" && formData.department !== "TB";

  // Collect unique previous item configurations, styles, and designs for this customer
  const { customerItemSuggestions, customerStyles, customerDesigns } =
    useMemo(() => {
      if (!challans || challans.length === 0) {
        return {
          customerItemSuggestions: [],
          customerStyles: [],
          customerDesigns: [],
        };
      }
      const cust = (formData.customer || "").trim().toLowerCase();
      if (!cust) {
        return {
          customerItemSuggestions: [],
          customerStyles: [],
          customerDesigns: [],
        };
      }

      const matched = challans.filter((c) => {
        const cCust = (c.customer || "").trim().toLowerCase();
        return (
          cCust &&
          (cCust === cust || cCust.includes(cust) || cust.includes(cCust))
        );
      });

      const itemsMap = new Map();
      const stylesSet = new Set();
      const designsSet = new Set();

      matched.forEach((c) => {
        const it = (c.item || "").trim();
        const st = (c.styleNo || "").trim();
        const ds = (c.design || "").trim();
        const col = (c.bodyColour || "").trim();

        if (it && !itemsMap.has(it.toLowerCase())) {
          itemsMap.set(it.toLowerCase(), {
            item: it,
            styleNo: st,
            design: ds,
            bodyColour: col,
          });
        }
        if (st) stylesSet.add(st);
        if (ds) designsSet.add(ds);
      });

      return {
        customerItemSuggestions: Array.from(itemsMap.values()),
        customerStyles: Array.from(stylesSet),
        customerDesigns: Array.from(designsSet),
      };
    }, [formData.customer, challans]);

  // Handle Item change from input / datalist selection:
  // When an item matches a previous record for this customer, automatically fill styleNo and design
  const handleItemChange = (e) => {
    const val = e.target.value;
    const matched = customerItemSuggestions.find(
      (s) =>
        (s.item || "").trim().toLowerCase() ===
        (val || "").trim().toLowerCase(),
    );

    if (matched) {
      setFormData((prev) => ({
        ...prev,
        item: val,
        styleNo: matched.styleNo || prev.styleNo,
        design: matched.design || prev.design,
        bodyColour: matched.bodyColour || prev.bodyColour,
      }));
    } else {
      setFormData((prev) => ({ ...prev, item: val }));
    }
    if (formError) setFormError("");
  };

  const handleSubmit = (e, shouldPrint = false) => {
    e.preventDefault();
    if (!formData.serialNo.trim()) {
      setFormError("Serial Number is required!");
      return;
    }
    if (!formData.customer.trim()) {
      setFormError("Customer / Party Name is required!");
      return;
    }
    if (!formData.date) {
      setFormError("Date is required!");
      return;
    }

    const numQty = parseFloat(formData.totalQuantity);
    const validQty = !isNaN(numQty) ? numQty : 0;
    const qUnit = (formData.quantityUnit || "Pcs").trim();
    const details =
      (formData.quantityDetails || "").trim() ||
      (validQty > 0 ? `Total = ${validQty} ${qUnit}` : "");

    const types =
      formData.processTypes && formData.processTypes.length > 0
        ? formData.processTypes
        : [""];

    const payload = {
      ...formData,
      unit: (formData.unit || "").trim(),
      department: formData.department || "TR",
      billType: formData.billType || "Bill Pending",
      billNo: (formData.billNo || "").trim(),
      amount: parseFloat(formData.amount) || 0,
      totalQuantity: validQty,
      quantityUnit: qUnit,
      quantityDetails: details,
      remarks: formData.remarks || "",
      processTypes: types,
      processType: types.join(", "),
    };

    onSave(payload, shouldPrint);

    if (!initialChallan) {
      const currentNum = parseInt(formData.serialNo, 10);
      const nextSerial = !isNaN(currentNum)
        ? String(currentNum + 1).padStart(formData.serialNo.length, "0")
        : formData.serialNo;

      setFormData({
        ...defaultFormData,
        serialNo: nextSerial,
        date: getTodayDate(),
        time: getCurrentTime(),
        department: formData.department || "TR",
        preparedBy: settings?.defaultPreparedBy || "",
      });
    }
  };

  const handleReset = () => {
    if (initialChallan && onCancelEdit) {
      onCancelEdit();
    } else {
      setFormData({
        ...defaultFormData,
        serialNo: settings?.nextSerial || "0710",
        preparedBy: settings?.defaultPreparedBy || "",
      });
      setFormError("");
    }
  };

  const formBody = (
    <>
      {formError && (
        <div className="mb-5 flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs font-semibold text-destructive animate-in fade-in">
          <AlertCircle size={15} />
          <span>{formError}</span>
        </div>
      )}

      <form onSubmit={(e) => handleSubmit(e, false)} className="space-y-5">
        {/* Row 1: Serial No, Date, Time, Challan No */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <Label htmlFor="serialNo" required>
              Serial Number
            </Label>
            <Input
              id="serialNo"
              name="serialNo"
              value={formData.serialNo}
              onChange={handleChange}
              placeholder="e.g. 0710"
              className="font-mono font-bold text-primary bg-primary/5 border-primary/20"
              required
            />
          </div>

          <div>
            <Label htmlFor="date" required>
              Date
            </Label>
            <Input
              type="date"
              id="date"
              name="date"
              value={formData.date}
              onChange={handleChange}
              required
            />
            {formData.date && (
              <p className="mt-1 text-[11px] font-semibold text-primary">
                Selected: {formatVerboseDate(formData.date)}
              </p>
            )}
          </div>

          <div>
            <Label htmlFor="time">Time</Label>
            <Input
              type="text"
              id="time"
              name="time"
              value={formData.time || ""}
              onChange={handleChange}
              placeholder="e.g. 11:00 AM or 12:30"
            />
          </div>

          <div>
            <Label htmlFor="challanNo">Challan No. / M.S</Label>
            <Input
              id="challanNo"
              name="challanNo"
              value={formData.challanNo}
              onChange={handleChange}
              placeholder="e.g. 127 or blank"
            />
          </div>
        </div>

        {/* Row 2: Department, Bill Status, Cash Amount (if Cash), Bill Number */}
        <div
          className={`grid grid-cols-1 ${formData.billType === "Cash Payment" ? "sm:grid-cols-4" : "sm:grid-cols-3"} gap-4 p-3.5 bg-muted/30 border border-border rounded-lg transition-all`}
        >
          <div>
            <Label
              htmlFor="department"
              required
              className="flex items-center gap-1.5"
            >
              <Building2 size={13} className="text-primary" />
              <span>Department *</span>
            </Label>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() =>
                  setFormData((prev) => ({ ...prev, department: "TR" }))
                }
                className={`h-9 px-3 text-xs font-bold rounded-md border transition-all cursor-pointer ${
                  formData.department === "TR"
                    ? "bg-primary text-primary-foreground border-primary shadow-xs"
                    : "bg-background hover:bg-muted text-muted-foreground border-input"
                }`}
              >
                TR
              </button>
              <button
                type="button"
                onClick={() =>
                  setFormData((prev) => ({ ...prev, department: "TB" }))
                }
                className={`h-9 px-3 text-xs font-bold rounded-md border transition-all cursor-pointer ${
                  formData.department === "TB"
                    ? "bg-primary text-primary-foreground border-primary shadow-xs"
                    : "bg-background hover:bg-muted text-muted-foreground border-input"
                }`}
              >
                TB
              </button>
              <button
                type="button"
                onClick={() =>
                  setFormData((prev) => ({ ...prev, department: "" }))
                }
                className={`h-9 px-3 text-xs font-bold rounded-md border transition-all cursor-pointer ${
                  showOtherDeptInput
                    ? "bg-primary text-primary-foreground border-primary shadow-xs"
                    : "bg-background hover:bg-muted text-muted-foreground border-input"
                }`}
              >
                Others
              </button>
            </div>
            {showOtherDeptInput && (
              <div className="mt-2 animate-in fade-in">
                <input
                  type="text"
                  name="department"
                  list="dept-other-datalist"
                  value={formData.department}
                  onChange={handleChange}
                  placeholder="e.g. Finishing, Packing, Dispatch..."
                  autoComplete="off"
                  className="w-full h-8 text-xs font-semibold border border-input rounded-md px-2.5 bg-background text-foreground"
                />
                <datalist id="dept-other-datalist">
                  {otherDeptSuggestions.map((d, i) => (
                    <option key={i} value={d} />
                  ))}
                </datalist>
              </div>
            )}
          </div>

          <div>
            <Label
              htmlFor="billType"
              required
              className="flex items-center gap-1.5"
            >
              <Receipt size={13} className="text-primary" />
              <span>Bill Status *</span>
            </Label>
            <select
              id="billType"
              name="billType"
              value={formData.billType}
              onChange={handleChange}
              className={`w-full mt-1.5 text-xs font-semibold border rounded-md h-9 px-2.5 transition-colors cursor-pointer ${
                formData.billType === "Cash Payment"
                  ? "border-emerald-500 bg-emerald-50 text-emerald-800 font-bold"
                  : formData.billType === "Bill Done"
                    ? "border-blue-400 bg-blue-50/50 text-blue-900 font-bold"
                    : "border-input bg-background text-foreground"
              }`}
            >
              <option value="Bill Pending">Bill Pending</option>
              <option value="Bill Done">Bill Done</option>
              <option value="Cash Payment">Cash Payment (نقدی ادائیگی)</option>
            </select>
          </div>

          {formData.billType === "Cash Payment" && (
            <div className="animate-in fade-in duration-150">
              <Label
                htmlFor="cashAmount"
                className="flex items-center gap-1.5 text-emerald-700 font-bold"
              >
                <Coins size={13} className="text-emerald-600" />
                <span>Cash Amount (Rs.)</span>
                <span className="text-[10px] text-muted-foreground font-normal">
                  (Optional)
                </span>
              </Label>
              <Input
                type="number"
                id="cashAmount"
                name="amount"
                value={formData.amount}
                onChange={handleChange}
                placeholder="e.g. 5000"
                min="0"
                step="any"
                className="mt-1.5 text-xs h-9 font-mono font-bold text-emerald-800 bg-emerald-50/70 border-emerald-300 focus:border-emerald-500"
              />
            </div>
          )}

          <div>
            <Label htmlFor="billNo" className="flex items-center gap-1.5">
              <FileText size={13} className="text-primary" />
              <span>
                {formData.billType === "Cash Payment"
                  ? "Receipt / Memo #"
                  : "Bill Number"}
              </span>
              {formData.billType !== "Bill Done" && (
                <span className="text-[10px] text-muted-foreground font-normal ml-0.5">
                  (Optional)
                </span>
              )}
            </Label>
            <Input
              id="billNo"
              name="billNo"
              value={formData.billNo}
              onChange={handleChange}
              placeholder={
                formData.billType === "Cash Payment"
                  ? "Optional (e.g. REC-102)"
                  : formData.billType === "Bill Done"
                    ? "e.g. INV-001081"
                    : "Optional (if billed)"
              }
              className={`mt-1.5 text-xs h-9 font-mono font-medium ${
                formData.billType === "Bill Done" && !formData.billNo
                  ? "border-amber-400 bg-amber-50/30"
                  : ""
              }`}
            />
          </div>
        </div>

        {/* Row 3: Customer Name, Unit, Printing Type Dropdown */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-6">
            <Label htmlFor="customer" required>
              Customer / Party Name
            </Label>
            <Input
              id="customer"
              name="customer"
              list="customer-datalist"
              value={formData.customer}
              onChange={handleChange}
              placeholder="e.g. Billal Bhai, Adil Bhai, SS, Acer Bhai, Selimpex International..."
              autoComplete="off"
              required
            />
            <datalist id="customer-datalist">
              {customers.map((c, i) => (
                <option key={i} value={c} />
              ))}
            </datalist>
          </div>

          <div className="md:col-span-2">
            <Label htmlFor="unit">
              Unit{" "}
              <span className="text-[10px] text-muted-foreground font-normal">
                (Optional)
              </span>
            </Label>
            <Input
              id="unit"
              name="unit"
              list="unit-suggestions"
              value={formData.unit || ""}
              onChange={handleChange}
              placeholder="e.g. 01, 02"
              autoComplete="off"
            />
            <datalist id="unit-suggestions">
              <option value="01" />
              <option value="02" />
              <option value="03" />
              <option value="Unit 01" />
              <option value="Unit 02" />
            </datalist>
          </div>

          <div className="md:col-span-4">
            <Label htmlFor="processTypes">Printing Type</Label>
            <Select
              id="processTypes"
              name="processTypes"
              multiple={true}
              value={formData.processTypes || []}
              onChange={(newTypes) =>
                setFormData((prev) => ({ ...prev, processTypes: newTypes }))
              }
              options={[
                "Printing Heat Transfer",
                "Direct Print",
                "Other / Sticker / Return",
              ]}
              placeholder="Select printing types..."
            />
          </div>
        </div>

        {formData.processTypes?.includes("Other / Sticker / Return") && (
          <div className="p-3.5 bg-muted/40 border border-border rounded-lg animate-in fade-in">
            <Label htmlFor="otherProcess">
              Specify Other Process / Sticker Work
            </Label>
            <Input
              id="otherProcess"
              name="otherProcess"
              value={formData.otherProcess}
              onChange={handleChange}
              placeholder="e.g. Stickers, H.D Transfer, Paper Return"
            />
          </div>
        )}

        {/* Row 4: Item (with native datalist), Style #, Design, Body Colour */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <Label htmlFor="item">Item Description</Label>
            <Input
              id="item"
              name="item"
              list="item-datalist"
              value={formData.item}
              onChange={handleItemChange}
              placeholder="e.g. FRONT + BACK, LABEL, PAPER"
              autoComplete="off"
            />
            <datalist id="item-datalist">
              {customerItemSuggestions.map((sug, i) => (
                <option key={i} value={sug.item}>
                  {sug.styleNo || sug.design
                    ? `Style: ${sug.styleNo || "-"} | Design: ${sug.design || "-"}`
                    : ""}
                </option>
              ))}
            </datalist>
          </div>

          <div>
            <Label htmlFor="styleNo">Style #</Label>
            <Input
              id="styleNo"
              name="styleNo"
              list="style-datalist"
              value={formData.styleNo}
              onChange={handleChange}
              placeholder="e.g. STW-107, V65, E-D"
              autoComplete="off"
            />
            <datalist id="style-datalist">
              {customerStyles.map((st, i) => (
                <option key={i} value={st} />
              ))}
            </datalist>
          </div>

          <div>
            <Label htmlFor="design">Design Name</Label>
            <Input
              id="design"
              name="design"
              list="design-datalist"
              value={formData.design}
              onChange={handleChange}
              placeholder="e.g. PANDA, LOS ANGELES"
              autoComplete="off"
            />
            <datalist id="design-datalist">
              {customerDesigns.map((ds, i) => (
                <option key={i} value={ds} />
              ))}
            </datalist>
          </div>

          <div>
            <Label htmlFor="bodyColour">Body Colour</Label>
            <Input
              id="bodyColour"
              name="bodyColour"
              value={formData.bodyColour}
              onChange={handleChange}
              placeholder="e.g. 09/Yellow, Navy, White, 1-Black"
              autoComplete="off"
            />
          </div>
        </div>

        {/* Row 5: Total Quantity, Unit, Amount */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-primary/5 border border-primary/20 rounded-lg">
          <div>
            <Label
              htmlFor="totalQuantity"
              className="flex items-center gap-1.5 font-bold text-primary"
            >
              <Hash size={13} />
              <span>Total Quantity</span>
              <span className="text-[10px] text-muted-foreground font-normal">
                (Optional)
              </span>
            </Label>
            <Input
              type="number"
              id="totalQuantity"
              name="totalQuantity"
              value={formData.totalQuantity}
              onChange={handleChange}
              placeholder="e.g. 1540, 2120, 27268"
              min="0"
              step="any"
              className="mt-1 font-mono font-bold text-base text-primary bg-background border-primary/30"
            />
            <p className="mt-1 text-[11px] text-muted-foreground">
              Total item quantity (used for billing & reports)
            </p>
          </div>

          <div>
            <Label htmlFor="quantityUnit" className="flex items-center gap-1.5">
              <span>Quantity Unit</span>
            </Label>
            <select
              id="quantityUnit"
              name="quantityUnit"
              value={formData.quantityUnit || "Pcs"}
              onChange={handleChange}
              className="w-full mt-1 text-xs font-semibold border border-input rounded-md h-9 px-2.5 bg-background text-foreground"
            >
              <option value="Pcs">Pcs (Pieces)</option>
              <option value="Set">Set</option>
              <option value="Meter">Meter</option>
              <option value="Roll">Roll</option>
              <option value="Bags">Bags / Bundles</option>
              <option value="Kg">Kg</option>
            </select>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Default: Pcs
            </p>
          </div>

          <div>
            <Label htmlFor="amount" className="flex items-center gap-1.5">
              <Coins size={13} className="text-emerald-600" />
              <span>
                {formData.billType === "Cash Payment"
                  ? "Cash Amount (Rs.) - Optional"
                  : "Amount (Rs.) - Optional"}
              </span>
            </Label>
            <Input
              type="number"
              id="amount"
              name="amount"
              value={formData.amount}
              onChange={handleChange}
              placeholder={
                formData.billType === "Cash Payment"
                  ? "e.g. 5000"
                  : "e.g. 25000"
              }
              min="0"
              step="any"
              className={`mt-1 font-mono font-bold ${
                formData.billType === "Cash Payment"
                  ? "text-emerald-800 bg-emerald-50/70 border-emerald-300"
                  : "text-emerald-700 bg-emerald-50/50 border-emerald-200"
              }`}
            />
            <p className="mt-1 text-[11px] text-muted-foreground">
              {formData.billType === "Cash Payment"
                ? "Cash payment received for this challan"
                : "Challan value if billed directly"}
            </p>
          </div>
        </div>

        {/* Row 6: Quantity & Items Breakdown */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <Label htmlFor="quantityDetails">
              Quantity & Items Breakdown (Bundles / Sizes / Front-Back)
            </Label>
            {formData.totalQuantity && (
              <button
                type="button"
                onClick={() =>
                  setFormData((prev) => ({
                    ...prev,
                    quantityDetails: `Total = ${prev.totalQuantity} ${prev.quantityUnit || "Pcs"}`,
                  }))
                }
                className="text-[11px] text-primary hover:underline font-semibold cursor-pointer"
              >
                Auto-fill breakdown ({formData.totalQuantity}{" "}
                {formData.quantityUnit || "Pcs"})
              </button>
            )}
          </div>
          <Textarea
            id="quantityDetails"
            name="quantityDetails"
            rows={2}
            value={formData.quantityDetails}
            onChange={handleChange}
            placeholder="e.g. Front = 1540 Pcs, Back = 1540 Pcs | 20 Bags&#10;or Size: L, XL | 80 Bundle, 10 Bag"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end gap-3 pt-5 border-t border-border">
          <Button type="submit" variant="default" size="default">
            <Save size={15} />
            <span>Save Challan</span>
          </Button>
          <Button
            type="button"
            variant="success"
            size="default"
            onClick={(e) => handleSubmit(e, true)}
          >
            <Printer size={15} />
            <span>Save & Print Slip</span>
          </Button>
        </div>
      </form>
    </>
  );

  if (isModal) {
    return <div className="p-6">{formBody}</div>;
  }

  return (
    <Card className="max-w-4xl mx-auto shadow-sm border border-border">
      <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-4">
        <div>
          <CardTitle className="text-base font-bold text-foreground">
            {initialChallan
              ? `Edit Challan Serial #${initialChallan.serialNo}`
              : "New Delivery Challan / Gate Pass"}
          </CardTitle>
          <CardDescription>
            {initialChallan
              ? "Update challan information and save"
              : "Fill details below to generate delivery challan slip"}
          </CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={handleReset}>
          <RotateCcw size={13} />
          <span>{initialChallan ? "Cancel Edit" : "Clear Form"}</span>
        </Button>
      </CardHeader>
      <CardContent className="pt-6">{formBody}</CardContent>
    </Card>
  );
}
