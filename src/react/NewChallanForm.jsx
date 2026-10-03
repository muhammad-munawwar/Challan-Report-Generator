import React, { useState, useEffect } from 'react';
import { Save, Printer, RotateCcw, AlertCircle, FileSpreadsheet } from 'lucide-react';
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

  const defaultFormData = {
    id: '',
    serialNo: settings?.nextSerial || '0710',
    date: getTodayDate(),
    time: getCurrentTime(),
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
    totalQuantity: '',
    quantityUnit: 'Set',
    amount: '',
    remarks: '',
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
        amount: initialChallan.amount || '',
        totalQuantity: initialChallan.totalQuantity || '',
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
      totalQuantity: parseInt(formData.totalQuantity, 10) || 0,
      amount: parseFloat(formData.amount) || 0,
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
            </div>

            <div>
              <Label htmlFor="time" required>
                Time
              </Label>
              <Input
                type="time"
                id="time"
                name="time"
                value={formData.time}
                onChange={handleChange}
                required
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

          {/* Row 2: Customer Name, Printing Type Dropdown */}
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

          {/* Row 3: Item, Style #, Design, Body Colour */}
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

          {/* Row 4: Quantity Details Breakdown */}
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

          {/* Row 5: Total Quantity, Unit, Amount */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="totalQuantity" required>
                Total Quantity
              </Label>
              <Input
                type="number"
                id="totalQuantity"
                name="totalQuantity"
                value={formData.totalQuantity}
                onChange={handleChange}
                placeholder="e.g. 1600"
                min="0"
                required
              />
            </div>

            <div>
              <Label htmlFor="quantityUnit">Unit</Label>
              <Select
                id="quantityUnit"
                name="quantityUnit"
                value={formData.quantityUnit}
                onChange={(val) => setFormData(prev => ({ ...prev, quantityUnit: val }))}
                options={['Set', 'Pcs', 'Bags', 'Bundles', 'Rolls', 'KG', 'Meters']}
                searchable={false}
              />
            </div>

            <div>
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
                className="font-mono font-bold text-emerald-700 bg-emerald-50/50 border-emerald-200"
              />
            </div>
          </div>

          {/* Row 6: Remarks & Signatures */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <Label htmlFor="remarks">Remarks (Notes, Total Bags, Instructions)</Label>
              <Input
                id="remarks"
                name="remarks"
                value={formData.remarks}
                onChange={handleChange}
                placeholder="e.g. Total (3) Bag, D-12 DIRECT, TWO H-D Stick..."
              />
            </div>

            <div>
              <Label htmlFor="preparedBy">Prepare By</Label>
              <Input
                id="preparedBy"
                name="preparedBy"
                value={formData.preparedBy}
                onChange={handleChange}
                placeholder="e.g. MA, Zaheer"
              />
            </div>

            <div>
              <Label htmlFor="vehicleNo">Vehicle No.</Label>
              <Input
                id="vehicleNo"
                name="vehicleNo"
                value={formData.vehicleNo}
                onChange={handleChange}
                placeholder="e.g. K-2104 or blank"
              />
            </div>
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
