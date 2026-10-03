import React, { useState, useEffect } from 'react';
import { Save, Download, Upload } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from './ui/Card';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Label } from './ui/Label';

export default function Settings({ settings, onSaveSettings, onBackup, onRestore }) {
  const [formData, setFormData] = useState({
    companyName: '',
    subtitle: '',
    documentTitle: 'DELIVERY CHALLAN / GATE PASS',
    address: '',
    phone: '',
    defaultPreparedBy: '',
    nextSerial: '0710'
  });

  useEffect(() => {
    if (settings) {
      setFormData({
        companyName: settings.companyName || '',
        subtitle: settings.subtitle || '',
        documentTitle: settings.documentTitle || 'DELIVERY CHALLAN / GATE PASS',
        address: settings.address || '',
        phone: settings.phone || '',
        defaultPreparedBy: settings.defaultPreparedBy || '',
        nextSerial: settings.nextSerial || '0710'
      });
    }
  }, [settings]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSaveSettings(formData);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Company Profile Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Company Profile & Slip Header Configuration</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="companyName" required>Company Name (Printed on Slips)</Label>
                <Input
                  id="companyName"
                  name="companyName"
                  value={formData.companyName}
                  onChange={handleChange}
                  required
                />
              </div>

              <div>
                <Label htmlFor="subtitle">Tagline / Subtitle</Label>
                <Input
                  id="subtitle"
                  name="subtitle"
                  value={formData.subtitle}
                  onChange={handleChange}
                />
              </div>

              <div>
                <Label htmlFor="documentTitle" required>Document Title</Label>
                <Input
                  id="documentTitle"
                  name="documentTitle"
                  value={formData.documentTitle}
                  onChange={handleChange}
                  required
                />
              </div>

              <div>
                <Label htmlFor="phone">Phone Numbers</Label>
                <Input
                  id="phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                />
              </div>

              <div className="md:col-span-2">
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                />
              </div>

              <div>
                <Label htmlFor="defaultPreparedBy">Default Prepared By Name</Label>
                <Input
                  id="defaultPreparedBy"
                  name="defaultPreparedBy"
                  value={formData.defaultPreparedBy}
                  onChange={handleChange}
                />
              </div>

              <div>
                <Label htmlFor="nextSerial">Next Serial Number (Suggestion)</Label>
                <Input
                  id="nextSerial"
                  name="nextSerial"
                  value={formData.nextSerial}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="pt-2">
              <Button type="submit" variant="default">
                <Save size={15} />
                <span>Save Settings</span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Database Backup & Restore */}
      <Card>
        <CardHeader>
          <CardTitle>Database Backup & Portability</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-slate-500 mb-4">
            Safeguard your challan records or transfer data to another computer in the company:
          </p>
          <div className="flex gap-3">
            <Button variant="outline" onClick={onBackup}>
              <Download size={15} />
              <span>Download Backup File (.json)</span>
            </Button>
            <Button variant="outline" onClick={onRestore}>
              <Upload size={15} />
              <span>Restore from Backup File</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
