import React, { useState, useEffect } from 'react';
import { Save, Printer, RotateCcw, AlertCircle, Building2, Receipt, FileText } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from './ui/Card';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Select } from './ui/Select';
import { Textarea } from './ui/Textarea';
import { Label } from './ui/Label';
import { Badge } from './ui/Badge';

export default function NewChallanForm({
  initialChallan,
  customers,
  settings,
  onSave,
  onCancelEdit
}) {
  const getTodayDate = () => new Date().toISOString().split('T')[0];
  const getCurrentTime = () => {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  };

  const formatVerboseDate = (dateStr) => {
    if (!dateStr) return '';
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const mIdx = parseInt(parts[1], 10) - 1;
        const mName = months[mIdx] || parts[1];
        return `${parts[2]}-${mName}-${parts[0]} (${parts[2]}/${parts[1]}/${parts[0]})`;
      }
    } catch (e) {}
    return dateStr;
  };

  const defaultFormData = {
    id: '',
    serialNo: settings?.nextSerial || '0710',
    date: getTodayDate(),
    time: getCurrentTime(),
    department: 'TR', // 'TR' or 'TB'
    billType: 'Bill Pending', // 'Bill Pending' or 'Bill Done'
    billNo: '',
    customer: '',
    challanNo: '',
    processTypes: ['Printing Heat Transfer'],
    otherProcess: '',
    item: '',
    styleNo: '',
    design: '',
    bodyColour: '',
    yourChallanNo: '',
    quantityDetails: '',
    amount: '',
    preparedBy: settings?.defaultPreparedBy || '',
    vehicleNo: '',
    receivedBy: ''
  };

  const [formData, setFormData] = useState(defaultFormData);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (initialChallan) {
      const types = Array.isArray(initialChallan.processTypes)
        ? initialChallan.processTypes
        : (initialChallan.processType ? initialChallan.processType.split(', ').map(s => s.trim()) : ['Printing Heat Transfer']);

      setFormData({
        ...initialChallan,
        department: initialChallan.department || 'TR',
        billType: initialChallan.billType || 'Bill Pending',
        billNo: initialChallan.billNo || '',
        amount: initialChallan.amount || '',
        processTypes: types
      });
    } else {
      setFormData({
        ...defaultFormData,
        serialNo: settings?.nextSerial || '0710',
        preparedBy: settings?.defaultPreparedBy || ''
      });
    }
  }, [initialChallan, settings]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (formError) setFormError('');
  };

  const handleSubmit = (e, shouldPrint = false) => {
    e.preventDefault();
    if (!formData.serialNo.trim()) {
      setFormError('Serial Number is required!');
      return;
    }
    if (!formData.customer.trim()) {
      setFormError('Customer / Party Name is required!');
      return;
    }
    if (!formData.date) {
      setFormError('Date is required!');
      return;
    }

    const types = (formData.processTypes && formData.processTypes.length > 0)
      ? formData.processTypes
      : ['Printing Heat Transfer'];

    const payload = {
      ...formData,
      department: formData.department || 'TR',
      billType: formData.billType || 'Bill Pending',
      billNo: (formData.billNo || '').trim(),
      amount: parseFloat(formData.amount) || 0,
      totalQuantity: 0,
      quantityUnit: '',
      remarks: '',
      processTypes: types,
      processType: types.join(', ')
    };

    onSave(payload, shouldPrint);

    if (!initialChallan) {
      const currentNum = parseInt(formData.serialNo, 10);
      const nextSerial = !isNaN(currentNum)
        ? String(currentNum + 1).padStart(formData.serialNo.length, '0')
        : formData.serialNo;

      setFormData({
        ...defaultFormData,
        serialNo: nextSerial,
        date: getTodayDate(),
        time: getCurrentTime(),
        department: formData.department || 'TR',
        preparedBy: settings?.defaultPreparedBy || ''
      });
    }
  };

  const handleReset = () => {
    if (initialChallan && onCancelEdit) {
      onCancelEdit();
    } else {
      setFormData({
        ...defaultFormData,
        serialNo: settings?.nextSerial || '0710',
        preparedBy: settings?.defaultPreparedBy || ''
      });
      setFormError('');
    }
  };

  return (
    <Card className="max-w-4xl mx-auto shadow-sm border border-border">
      <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-4">
        <div>
          <CardTitle className="text-base font-bold text-foreground">
            {initialChallan ? `Edit Challan Serial #${initialChallan.serialNo}` : 'New Delivery Challan / Gate Pass'}
          </CardTitle>
          <CardDescription>
            {initialChallan ? 'Update challan information and save' : 'Fill details below to generate delivery challan slip'}
          </CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={handleReset}>
          <RotateCcw size={13} />
          <span>{initialChallan ? 'Cancel Edit' : 'Clear Form'}</span>
        </Button>
      </CardHeader>

      <CardContent className="pt-6">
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
              <Label htmlFor="time">
                Time
              </Label>
              <Input
                type="text"
                id="time"
                name="time"
                value={formData.time || ''}
                onChange={handleChange}
                placeholder="e.g. 11:00 AM or 12:30"
              />
            </div>

            <div>
              <Label htmlFor="challanNo">
                Challan No. / M.S
              </Label>
              <Input
                id="challanNo"
                name="challanNo"
                value={formData.challanNo}
                onChange={handleChange}
                placeholder="e.g. 127 or blank"
              />
            </div>
          </div>

          {/* Row 2: Department, Bill Type, Bill Number */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-3.5 bg-muted/30 border border-border rounded-lg">
            <div>
              <Label htmlFor="department" required className="flex items-center gap-1.5">
                <Building2 size={13} className="text-primary" />
                <span>Department *</span>
              </Label>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, department: 'TR' }))}
                  className={`h-9 px-3 text-xs font-bold rounded-md border transition-all ${
                    formData.department === 'TR'
                      ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                      : 'bg-background hover:bg-muted text-muted-foreground border-input'
                  }`}
                >
                  TR
                </button>
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, department: 'TB' }))}
                  className={`h-9 px-3 text-xs font-bold rounded-md border transition-all ${
                    formData.department === 'TB'
                      ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                      : 'bg-background hover:bg-muted text-muted-foreground border-input'
                  }`}
                >
                  TB
                </button>
              </div>
            </div>

            <div>
              <Label htmlFor="billType" required className="flex items-center gap-1.5">
                <Receipt size={13} className="text-primary" />
                <span>Bill Type *</span>
              </Label>
              <select
                id="billType"
                name="billType"
                value={formData.billType}
                onChange={handleChange}
                className="w-full mt-1.5 text-xs font-semibold border border-input rounded-md h-9 px-2.5 bg-background text-foreground"
              >
                <option value="Bill Pending">Bill Pending</option>
                <option value="Bill Done">Bill Done</option>
              </select>
            </div>

            <div>
              <Label htmlFor="billNo" className="flex items-center gap-1.5">
                <FileText size={13} className="text-primary" />
                <span>Bill Number</span>
              </Label>
              <Input
                id="billNo"
                name="billNo"
                value={formData.billNo}
                onChange={handleChange}
                placeholder={formData.billType === 'Bill Done' ? 'e.g. INV-2025-01' : 'Optional (if billed)'}
                className={`mt-1.5 text-xs h-9 font-mono font-medium ${
                  formData.billType === 'Bill Done' && !formData.billNo ? 'border-amber-400 bg-amber-50/30' : ''
                }`}
              />
            </div>
          </div>

          {/* Row 3: Customer Name, Printing Type Dropdown */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <Label htmlFor="customer" required>
                Customer / Party Name
              </Label>
              <Input
                id="customer"
                name="customer"
                list="customer-datalist"
                value={formData.customer}
                onChange={handleChange}
                placeholder="e.g. Billal Bhai, Adil Bhai, SS, Acer Bhai..."
                autoComplete="off"
                required
              />
              <datalist id="customer-datalist">
                {customers.map((c, i) => (
                  <option key={i} value={c} />
                ))}
              </datalist>
            </div>

            <div>
              <Label htmlFor="processTypes" required>
                Printing Type
              </Label>
              <Select
                id="processTypes"
                name="processTypes"
                multiple={true}
                value={formData.processTypes || []}
                onChange={(newTypes) => setFormData(prev => ({ ...prev, processTypes: newTypes }))}
                options={[
                  'Printing Heat Transfer',
                  'Direct Print',
                  'Other / Sticker / Return'
                ]}
                placeholder="Select printing types..."
              />
            </div>
          </div>

          {formData.processTypes?.includes('Other / Sticker / Return') && (
            <div className="p-3.5 bg-muted/40 border border-border rounded-lg animate-in fade-in">
              <Label htmlFor="otherProcess" required>
                Specify Other Process / Sticker Work
              </Label>
              <Input
                id="otherProcess"
                name="otherProcess"
                value={formData.otherProcess}
                onChange={handleChange}
                placeholder="e.g. Stickers, H.D Transfer, Paper Return"
                required
              />
            </div>
          )}

          {/* Row 4: Item, Style #, Design, Body Colour */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Label htmlFor="item">Item Description</Label>
              <Input
                id="item"
                name="item"
                value={formData.item}
                onChange={handleChange}
                placeholder="e.g. LABEL, PAPER, H.D TRANSFER"
              />
            </div>

            <div>
              <Label htmlFor="styleNo">Style #</Label>
              <Input
                id="styleNo"
                name="styleNo"
                value={formData.styleNo}
                onChange={handleChange}
                placeholder="e.g. STW-107, V65, E-D"
              />
            </div>

            <div>
              <Label htmlFor="design">Design Name</Label>
              <Input
                id="design"
                name="design"
                value={formData.design}
                onChange={handleChange}
                placeholder="e.g. PANDA, LOS ANGELES"
              />
            </div>

            <div>
              <Label htmlFor="bodyColour">Body Colour</Label>
              <Input
                id="bodyColour"
                name="bodyColour"
                value={formData.bodyColour}
                onChange={handleChange}
                placeholder="e.g. 09/Yellow, Navy, White, 1-Black"
              />
            </div>
          </div>

          {/* Row 5: Quantity Details Breakdown */}
          <div>
            <Label htmlFor="quantityDetails" required>
              Quantity & Items Breakdown
            </Label>
            <Textarea
              id="quantityDetails"
              name="quantityDetails"
              rows={3}
              value={formData.quantityDetails}
              onChange={handleChange}
              placeholder="e.g. 1 - Navy = 1000 Set, 2 - White = 600 Set&#10;or 1/3: 1500, 3/4: 1500, 5/6: 1500... Total: 10,500 Pcs&#10;or 1750 Pcs Paper Return for Replacement"
              required
            />
          </div>

          {/* Row 6: Amount */}
          <div className="max-w-xs">
            <Label htmlFor="amount">
              Amount (Rs.)
            </Label>
            <Input
              type="number"
              id="amount"
              name="amount"
              value={formData.amount}
              onChange={handleChange}
              placeholder="e.g. 25000"
              min="0"
              step="any"
              className="mt-1 font-mono font-bold text-emerald-700 bg-emerald-50/50 border-emerald-200"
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
      </CardContent>
    </Card>
  );
}
