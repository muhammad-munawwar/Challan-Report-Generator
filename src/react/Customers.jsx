import React, { useState } from 'react';
import { UserPlus, FileText, Trash2 } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from './ui/Card';
import { Button } from './ui/Button';
import { Input } from './ui/Input';

export default function Customers({
  customers,
  challans,
  onAddCustomer,
  onDeleteCustomer,
  onViewStatement
}) {
  const [newCustomerName, setNewCustomerName] = useState('');

  const formatNumber = (num) => {
    if (num === null || num === undefined || isNaN(num)) return '0';
    return Number(num).toLocaleString('en-US');
  };

  const handleAdd = (e) => {
    e.preventDefault();
    if (!newCustomerName.trim()) return;
    onAddCustomer(newCustomerName.trim());
    setNewCustomerName('');
  };

  return (
    <div className="space-y-4">
      {/* Add Customer Card */}
      <Card>
        <CardHeader>
          <CardTitle>Add New Customer / Party</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="flex gap-3 max-w-md">
            <Input
              type="text"
              placeholder="Enter party name (e.g. Adil Bhai)"
              value={newCustomerName}
              onChange={(e) => setNewCustomerName(e.target.value)}
            />
            <Button type="submit" variant="default">
              <UserPlus size={15} />
              <span>Add Customer</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Customers List Table */}
      <div className="data-table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: '40px' }}>#</th>
              <th>Customer Name</th>
              <th>Total Slips</th>
              <th>Total Quantity Taken</th>
              <th>Total Amount</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {customers.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                  No customer records found.
                </td>
              </tr>
            ) : (
              customers.map((cust, idx) => {
                const custChallans = challans.filter(c => c.customer === cust);
                const totalQty = custChallans.reduce((acc, c) => acc + (parseInt(c.totalQuantity, 10) || 0), 0);
                const totalAmount = custChallans.reduce((acc, c) => acc + (parseFloat(c.amount) || 0), 0);

                return (
                  <tr key={idx}>
                    <td>{idx + 1}</td>
                    <td><strong className="font-semibold text-slate-800 text-sm">{cust}</strong></td>
                    <td><span className="font-medium text-slate-700">{custChallans.length} Slips</span></td>
                    <td><span className="font-medium text-slate-700">{formatNumber(totalQty)} Units</span></td>
                    <td><span className="font-semibold font-mono text-slate-800">{totalAmount ? `Rs. ${formatNumber(totalAmount)}` : '-'}</span></td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '6px' }}>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => onViewStatement(cust)}
                        >
                          <FileText size={13} />
                          <span>View Statement</span>
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => onDeleteCustomer(cust)}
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
    </div>
  );
}
