import React, { useState, useEffect } from 'react';
import { Save, Download, Upload, ShieldCheck, Building2 } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from './ui/Card';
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
      <Card className="border border-border shadow-xs">
        <CardHeader className="pb-3 border-b border-border">
          <div className="flex items-center gap-2">
            <Building2 className="text-primary h-5 w-5" />
            <CardTitle className="text-base font-bold text-foreground">Company Profile & Slip Header</CardTitle>
          </div>
          <CardDescription>
            These details appear on the printed delivery challan slips and landscape reports
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-5">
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
                  className="font-mono"
                />
              </div>
            </div>

            <div className="pt-2">
              <Button type="submit" variant="default" size="default">
                <Save size={15} />
                <span>Save Settings</span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Database Backup & Restore */}
      <Card className="border border-border shadow-xs">
        <CardHeader className="pb-3 border-b border-border">
          <div className="flex items-center gap-2">
            <ShieldCheck className="text-emerald-600 h-5 w-5" />
            <CardTitle className="text-base font-bold text-foreground">Database Backup & Portability</CardTitle>
          </div>
          <CardDescription>
            Safeguard your challan records or transfer data to another computer in the company
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-5">
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" size="default" onClick={onBackup}>
              <Download size={15} />
              <span>Download Backup File (.json)</span>
            </Button>
            <Button variant="outline" size="default" onClick={onRestore}>
              <Upload size={15} />
              <span>Restore from Backup File</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
