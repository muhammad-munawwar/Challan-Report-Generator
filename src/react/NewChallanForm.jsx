import React, { useState, useEffect } from 'react';
import { Save, Printer, RotateCcw } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from './ui/Card';
import { Button } from './ui/Button';
import { Input, Select, Textarea } from './ui/Input';
import { Label } from './ui/Label';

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
  };

  const handleSubmit = (e, shouldPrint = false) => {
    e.preventDefault();
    if (!formData.serialNo.trim()) {
      alert('Serial Number is required!');
      return;
    }
    if (!formData.customer.trim()) {
      alert('Customer / Party Name is required!');
      return;
    }
    if (!formData.date) {
      alert('Date is required!');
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
    }
  };

  return (
    <Card className="max-w-4xl mx-auto shadow-sm">
      <CardHeader className="flex items-center justify-between">
        <CardTitle>
          {initialChallan ? `Edit Challan Serial #${initialChallan.serialNo}` : 'New Delivery Challan / Gate Pass'}
        </CardTitle>
        <Button variant="secondary" size="sm" onClick={handleReset}>
          <RotateCcw size={13} />
          <span>{initialChallan ? 'Cancel Edit' : 'Clear Form'}</span>
        </Button>
      </CardHeader>

      <CardContent>
        <form onSubmit={(e) => handleSubmit(e, false)} className="space-y-4">
          {/* Row 1: Serial No, Date, Time, Challan No */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Label htmlFor="serialNo" required hint="(Editable)">
                Serial Number
              </Label>
              <Input
                id="serialNo"
                name="serialNo"
                value={formData.serialNo}
                onChange={handleChange}
                placeholder="e.g. 0710"
                className="font-bold text-red-600 bg-red-50/50 border-red-200"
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
              <Label htmlFor="challanNo" hint="(Optional)">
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
              <Label htmlFor="processTypes" required hint="(Multiple allowed)">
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
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-md">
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
            <Label htmlFor="quantityDetails" required hint="(Full breakdown: colors, sizes, sets, bundles)">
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
                onChange={handleChange}
              >
                <option value="Set">Set</option>
                <option value="Pcs">Pcs</option>
                <option value="Bags">Bags</option>
                <option value="Bundles">Bundles</option>
                <option value="Rolls">Rolls</option>
              </Select>
            </div>

            <div>
              <Label htmlFor="amount" hint="(Optional)">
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
                className="font-bold text-emerald-700 bg-emerald-50/40 border-emerald-200"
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
          <div className="flex justify-end gap-3 pt-4 border-t border-border">
            <Button type="submit" variant="default" size="lg">
              <Save size={16} />
              <span>Save Challan</span>
            </Button>
            <Button
              type="button"
              variant="success"
              size="lg"
              onClick={(e) => handleSubmit(e, true)}
            >
              <Printer size={16} />
              <span>Save & Print Slip</span>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
