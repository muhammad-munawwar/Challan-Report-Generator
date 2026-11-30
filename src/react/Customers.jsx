import React, { useState } from "react";
import {
  UserPlus,
  FileText,
  Trash2,
  Users,
  Search,
  Building2,
  MapPin,
  Check,
  Edit2,
  AlertCircle,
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
import { DataTable } from "./ui/DataTable";
import { findUnitOwner, suggestUnitFromCustomerName } from "./lib/utils";

export default function Customers({
  customers = [],
  customerProfiles = {},
  challans = [],
  onAddCustomer,
  onDeleteCustomer,
  onViewStatement,
  onSaveCustomerProfile,
}) {
  const [newCustomerName, setNewCustomerName] = useState("");
  const [search, setSearch] = useState("");
  const [editingProfile, setEditingProfile] = useState(null);
  const [profileError, setProfileError] = useState("");

  const formatNumber = (num) => {
    if (num === null || num === undefined || isNaN(num)) return "0";
    return Number(num).toLocaleString("en-US");
  };

  const handleAdd = (e) => {
    e.preventDefault();
    if (!newCustomerName.trim()) return;
    onAddCustomer(newCustomerName.trim());
    setNewCustomerName("");
  };

  const filteredCustomers = customers.filter((cust) => {
    if (!search.trim()) return true;
    const normalize = (s) =>
      String(s || "")
        .toLowerCase()
        .replace(/['’`]/g, "")
        .replace(/\s+/g, " ")
        .trim();
    return normalize(cust).includes(normalize(search));
  });

  const handleOpenEditProfile = (cust) => {
    const existing = customerProfiles[cust] || {};
    const existingUnit = (existing.unit || existing.invoiceUnit || "")
      .trim()
      .toUpperCase();
    setEditingProfile({
      customer: cust,
      name: existing.name || cust,
      unit: existingUnit || suggestUnitFromCustomerName(cust),
      address: existing.address || "",
      phone: existing.phone || "",
      contactPerson: existing.contactPerson || "",
    });
    setProfileError("");
  };

  const handleSaveProfileSubmit = async (e) => {
    e.preventDefault();
    if (!editingProfile || !onSaveCustomerProfile) return;

    const cleanUnit = (editingProfile.unit || "").trim().toUpperCase();
    if (cleanUnit) {
      const conflictingOwner = findUnitOwner(
        cleanUnit,
        editingProfile.customer,
        customerProfiles,
      );
      if (conflictingOwner) {
        setProfileError(
          `Unit code "${cleanUnit}" is already used by "${conflictingOwner}"! Each company must have a unique unit code.`,
        );
        return;
      }
    }

    const res = await onSaveCustomerProfile(editingProfile.customer, {
      name: editingProfile.name || editingProfile.customer,
      unit: cleanUnit,
      address: editingProfile.address || "",
      phone: editingProfile.phone || "",
      contactPerson: editingProfile.contactPerson || "",
    });

    if (res && res.success === false) {
      setProfileError(res.error || "Failed to save customer profile");
      return;
    }

    setEditingProfile(null);
    setProfileError("");
  };

  return (
    <div className="space-y-5">
      {/* Add Customer Card */}
      <Card className="shadow-xs border border-border">
        <CardHeader className="pb-3 border-b border-border">
          <CardTitle className="text-base font-bold text-foreground">
            Add New Customer / Party
          </CardTitle>
          <CardDescription>
            Register a new client or contractor party in the system
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <form
            onSubmit={handleAdd}
            className="flex gap-2.5 max-w-md items-center"
          >
            <Input
              type="text"
              placeholder="Enter party name (e.g. Adil Bhai, Bilal Bhai...)"
              value={newCustomerName}
              onChange={(e) => setNewCustomerName(e.target.value)}
              className="text-xs"
            />
            <Button
              type="submit"
              variant="default"
              size="default"
              className="shrink-0"
            >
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
              <CardTitle className="text-base font-bold text-foreground">
                Registered Customers & Parties
              </CardTitle>
              <CardDescription>
                Summary of all client accounts, billing addresses, total slips,
                and statements ({filteredCustomers.length})
              </CardDescription>
            </div>
            <div className="relative w-64">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                size={14}
              />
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
        <DataTable
          columns={[
            {
              key: "index",
              header: "#",
              minWidth: "50px",
              width: "50px",
              sticky: "left",
              stickyOffset: "0px",
              align: "center",
              render: (_, __, globalIdx) => (
                <span className="font-mono text-muted-foreground">
                  {globalIdx + 1}
                </span>
              ),
            },
            {
              key: "customer",
              header: "Customer Name & Billing Info",
              minWidth: "220px",
              render: (cust) => {
                const profile = customerProfiles[cust];
                return (
                  <div className="flex flex-col gap-0.5">
                    <span className="font-bold text-foreground text-sm">
                      {cust}
                    </span>
                    {profile?.address ? (
                      <span className="text-[11px] text-muted-foreground flex items-center gap-1 line-clamp-1">
                        <MapPin size={11} className="text-primary shrink-0" />
                        <span className="truncate">
                          {profile.address.replace(/\n/g, ", ")}
                        </span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleOpenEditProfile(cust)}
                        className="text-[10px] text-primary hover:underline text-left font-medium cursor-pointer"
                      >
                        + Add Billing Address for Invoice
                      </button>
                    )}
                  </div>
                );
              },
            },
            {
              key: "invoiceUnit",
              header: "Invoice Unit Code",
              minWidth: "130px",
              render: (cust) => {
                const profile = customerProfiles[cust];
                const unit = (profile?.unit || profile?.invoiceUnit || "")
                  .trim()
                  .toUpperCase();
                if (unit) {
                  return (
                    <Badge
                      variant="outline"
                      className="font-mono font-bold text-xs bg-primary/10 text-primary border-primary/30 px-2 py-0.5"
                    >
                      INV-{unit}-1151+
                    </Badge>
                  );
                }
                return (
                  <button
                    type="button"
                    onClick={() => handleOpenEditProfile(cust)}
                    className="text-[10.5px] text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded px-2 py-0.5 font-medium cursor-pointer"
                    title="Set unique invoice unit code for this company"
                  >
                    + Set Unit (e.g. SI)
                  </button>
                );
              },
            },
            {
              key: "slips",
              header: "Total Slips",
              minWidth: "110px",
              render: (cust) => {
                const custChallans = challans.filter(
                  (c) => c.customer === cust,
                );
                return (
                  <Badge
                    variant="secondary"
                    className="font-semibold text-[11px]"
                  >
                    {custChallans.length} Slips
                  </Badge>
                );
              },
            },
            {
              key: "quantity",
              header: "Total Quantity Taken",
              minWidth: "150px",
              render: (cust) => {
                const custChallans = challans.filter(
                  (c) => c.customer === cust,
                );
                const totalQty = custChallans.reduce(
                  (acc, c) => acc + (parseFloat(c.totalQuantity) || 0),
                  0,
                );
                return (
                  <span className="font-semibold text-foreground">
                    {formatNumber(totalQty)} Units
                  </span>
                );
              },
            },
            {
              key: "totalValue",
              header: "Total Value",
              minWidth: "140px",
              render: (cust) => {
                const custChallans = challans.filter(
                  (c) => c.customer === cust,
                );
                const totalAmount = custChallans.reduce(
                  (acc, c) => acc + (parseFloat(c.amount) || 0),
                  0,
                );
                return (
                  <span className="font-mono font-bold text-emerald-600">
                    {totalAmount ? `Rs. ${formatNumber(totalAmount)}` : "-"}
                  </span>
                );
              },
            },
            {
              key: "actions",
              header: "Actions",
              minWidth: "220px",
              width: "220px",
              sticky: "right",
              stickyOffset: "0px",
              align: "right",
              render: (cust) => (
                <div className="inline-flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenEditProfile(cust)}
                    className="h-8 text-xs gap-1"
                    title="Edit Address & Billing Info"
                  >
                    <Building2 size={13} />
                    <span>Address</span>
                  </Button>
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
                    className="h-8 w-8 text-muted-foreground hover:text-destructive cursor-pointer"
                    onClick={() => onDeleteCustomer(cust)}
                    title="Delete Customer"
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              ),
            },
          ]}
          data={filteredCustomers}
          rowKey={(cust) => cust}
          pagination={true}
          defaultPageSize={25}
          pageSizeOptions={[10, 25, 50, 100, "all"]}
          emptyMessage={
            search
              ? `No customer parties match "${search}".`
              : "No customer accounts registered yet."
          }
        />
      </Card>

      {/* Customer Profile Modal */}
      {editingProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-2xs">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <h3 className="font-bold text-sm text-foreground flex items-center gap-1.5">
                <Building2 size={15} className="text-primary" />
                <span>Customer Billing Details: {editingProfile.customer}</span>
              </h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setEditingProfile(null)}
              >
                ✕
              </Button>
            </div>

            <form onSubmit={handleSaveProfileSubmit} className="space-y-3.5">
              {profileError && (
                <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs font-bold text-destructive animate-in fade-in">
                  <AlertCircle size={15} className="shrink-0" />
                  <span>{profileError}</span>
                </div>
              )}

              {/* Invoice Unit / Prefix Code */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <Label
                    htmlFor="cust-bill-unit"
                    className="text-xs font-bold text-foreground"
                  >
                    Invoice Unit / Prefix (e.g. SI, SS, NC) *
                  </Label>
                  <span className="text-[10.5px] font-mono text-muted-foreground">
                    Format: INV-{"{"}UNIT{"}"}-1151
                  </span>
                </div>
                <Input
                  id="cust-bill-unit"
                  value={editingProfile.unit || ""}
                  onChange={(e) => {
                    const clean = e.target.value
                      .toUpperCase()
                      .replace(/[^A-Z0-9_-]/g, "");
                    setEditingProfile((prev) => ({ ...prev, unit: clean }));
                    if (clean) {
                      const owner = findUnitOwner(
                        clean,
                        editingProfile.customer,
                        customerProfiles,
                      );
                      if (owner) {
                        setProfileError(
                          `Unit code "${clean}" already exists for "${owner}"! Duplicate unit not allowed.`,
                        );
                      } else {
                        setProfileError("");
                      }
                    } else {
                      setProfileError("");
                    }
                  }}
                  placeholder="e.g. SI (will generate INV-SI-1151)"
                  className="mt-1 text-xs font-mono font-bold tracking-wider uppercase bg-primary/5 border-primary/20"
                  maxLength={10}
                />
                <p className="text-[10px] text-muted-foreground mt-1">
                  Har company ka Unit Code alag hona zaroori hai. Invoices 1151
                  se shuru hongi.
                </p>
              </div>

              <div>
                <Label htmlFor="cust-bill-name" className="text-xs">
                  Invoice Display Name (e.g. SELIMPEX)
                </Label>
                <Input
                  id="cust-bill-name"
                  value={editingProfile.name}
                  onChange={(e) =>
                    setEditingProfile((prev) => ({
                      ...prev,
                      name: e.target.value,
                    }))
                  }
                  placeholder="e.g. SELIMPEX"
                  className="mt-1 text-xs"
                />
              </div>

              <div>
                <Label htmlFor="cust-bill-address" required className="text-xs">
                  Full Billing Address (Printed on Invoices)
                </Label>
                <Textarea
                  id="cust-bill-address"
                  rows={4}
                  value={editingProfile.address}
                  onChange={(e) =>
                    setEditingProfile((prev) => ({
                      ...prev,
                      address: e.target.value,
                    }))
                  }
                  placeholder="Plot # 20 Sector 12 - B NKIA, Karachi Pakistan&#10;Karachi&#10;Sind&#10;Pakistan"
                  className="mt-1 text-xs leading-relaxed"
                  required
                />
              </div>

              <div>
                <Label htmlFor="cust-bill-phone" className="text-xs">
                  Phone / Mobile
                </Label>
                <Input
                  id="cust-bill-phone"
                  value={editingProfile.phone}
                  onChange={(e) =>
                    setEditingProfile((prev) => ({
                      ...prev,
                      phone: e.target.value,
                    }))
                  }
                  placeholder="e.g. 021-36993159"
                  className="mt-1 text-xs"
                />
              </div>

              <div>
                <Label htmlFor="cust-bill-contact" className="text-xs">
                  Contact Person
                </Label>
                <Input
                  id="cust-bill-contact"
                  value={editingProfile.contactPerson}
                  onChange={(e) =>
                    setEditingProfile((prev) => ({
                      ...prev,
                      contactPerson: e.target.value,
                    }))
                  }
                  placeholder="e.g. Tariq Bhai"
                  className="mt-1 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditingProfile(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="default"
                  size="sm"
                  className="gap-1 font-bold"
                >
                  <Check size={14} />
                  <span>Save Details</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
