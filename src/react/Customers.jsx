import React, { useState } from 'react';
import { UserPlus, FileText, Trash2, Users, Search } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from './ui/Card';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Badge } from './ui/Badge';

export default function Customers({
  customers,
  challans,
  onAddCustomer,
  onDeleteCustomer,
  onViewStatement
}) {
  const [newCustomerName, setNewCustomerName] = useState('');
  const [search, setSearch] = useState('');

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

  const filteredCustomers = customers.filter(cust => {
    if (!search.trim()) return true;
    return cust.toLowerCase().includes(search.toLowerCase().trim());
  });

  return (
    <div className="space-y-5">
      {/* Add Customer Card */}
      <Card className="shadow-xs border border-border">
        <CardHeader className="pb-3 border-b border-border">
          <CardTitle className="text-base font-bold text-foreground">Add New Customer / Party</CardTitle>
          <CardDescription>Register a new client or contractor party in the system</CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <form onSubmit={handleAdd} className="flex gap-2.5 max-w-md items-center">
            <Input
              type="text"
              placeholder="Enter party name (e.g. Adil Bhai, Bilal Bhai...)"
              value={newCustomerName}
              onChange={(e) => setNewCustomerName(e.target.value)}
              className="text-xs"
            />
            <Button type="submit" variant="default" size="default" className="shrink-0">
              <UserPlus size={14} />
              <span>Add Party</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Customers List Table Card */}
      <Card className="shadow-xs border border-border overflow-hidden">
        <CardHeader className="pb-3 border-b border-border bg-muted/20">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base font-bold text-foreground">Registered Customers & Parties</CardTitle>
              <CardDescription>
                Summary of all client accounts, total slips, and statements ({filteredCustomers.length})
              </CardDescription>
            </div>
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
              <input
                type="text"
                placeholder="Search customer / party name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-md border border-input bg-background placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
          </div>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-muted-foreground font-semibold">
                <th className="py-2.5 px-4 w-12 text-center">#</th>
                <th className="py-2.5 px-4">Customer Name</th>
                <th className="py-2.5 px-4">Total Slips</th>
                <th className="py-2.5 px-4">Total Quantity Taken</th>
                <th className="py-2.5 px-4">Total Value</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-muted-foreground">
                    <Users className="mx-auto h-8 w-8 text-muted-foreground/40 mb-2" />
                    {search ? `No customer parties match "${search}".` : 'No customer accounts registered yet.'}
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((cust, idx) => {
                  const custChallans = challans.filter(c => c.customer === cust);
                  const totalQty = custChallans.reduce((acc, c) => acc + (parseInt(c.totalQuantity, 10) || 0), 0);
                  const totalAmount = custChallans.reduce((acc, c) => acc + (parseFloat(c.amount) || 0), 0);

                  return (
                    <tr key={idx} className="hover:bg-muted/30 transition-colors">
                      <td className="py-2.5 px-4 text-center font-mono text-muted-foreground">{idx + 1}</td>
                      <td className="py-2.5 px-4">
                        <span className="font-bold text-foreground text-sm">{cust}</span>
                      </td>
                      <td className="py-2.5 px-4">
                        <Badge variant="secondary" className="font-semibold text-[11px]">
                          {custChallans.length} Slips
                        </Badge>
                      </td>
                      <td className="py-2.5 px-4 font-semibold text-foreground">
                        {formatNumber(totalQty)} Units
                      </td>
                      <td className="py-2.5 px-4 font-mono font-bold text-emerald-600">
                        {totalAmount ? `Rs. ${formatNumber(totalAmount)}` : '-'}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onViewStatement(cust)}
                            className="h-8 text-xs gap-1"
                          >
                            <FileText size={13} />
                            <span>Statement</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            onClick={() => onDeleteCustomer(cust)}
                            title="Delete Customer"
                          >
                            <Trash2 size={14} />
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
    </div>
  );
}
