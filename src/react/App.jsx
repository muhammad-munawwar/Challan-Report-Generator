import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  PlusCircle,
  FileText,
  BarChart3,
  Users,
  Truck,
  Settings as SettingsIcon,
  Plus,
  CheckCircle2,
  AlertCircle,
  Layers,
  Sparkles,
  Receipt,
  Download,
  Loader2,
  RotateCcw,
  X,
} from "lucide-react";
import NewChallanForm from "./NewChallanForm";
import ChallanList from "./ChallanList";
import Reports from "./Reports";
import Customers from "./Customers";
import BillGenerator from "./BillGenerator";
import Settings from "./Settings";
import SlipModal from "./SlipModal";
import SupplierModule from "./Suppliers/SupplierModule";
import { Button } from "./ui/Button";
import { AlertDialog } from "./ui/AlertDialog";
import { Badge } from "./ui/Badge";
import { cn } from "./lib/utils";

function App() {
  const [activeTab, setActiveTab] = useState("new");
  const [db, setDb] = useState({
    settings: {},
    customers: [],
    challans: [],
    suppliers: [],
    supplierEntries: [],
  });
  const [editingChallan, setEditingChallan] = useState(null);
  const [viewingSlip, setViewingSlip] = useState(null);
  const [selectedCustomerReport, setSelectedCustomerReport] = useState("");
  const [isReportPreviewActive, setIsReportPreviewActive] = useState(false);
  const [toast, setToast] = useState(null);
  const [appVersion, setAppVersion] = useState("1.0.0");
  const [updateState, setUpdateState] = useState({
    status: "idle",
    percent: 0,
    version: "",
  });
  const [updateToastDismissed, setUpdateToastDismissed] = useState(false);

  useEffect(() => {
    if (window.api && window.api.getAppVersion) {
      window.api
        .getAppVersion()
        .then((v) => {
          if (v) setAppVersion(v);
        })
        .catch(() => {});
    }
    if (window.api && window.api.onUpdateStatus) {
      const unsubscribe = window.api.onUpdateStatus((data) => {
        if (!data) return;
        setUpdateState(data);
        if (
          data.status === "available" ||
          data.status === "downloading" ||
          data.status === "downloaded"
        ) {
          setUpdateToastDismissed(false);
        }
      });
      return unsubscribe;
    }
  }, []);

  const handleCheckUpdates = async () => {
    if (!window.api || !window.api.checkForUpdates) return;
    setUpdateState({ status: "checking" });
    const timeoutId = setTimeout(() => {
      setUpdateState((prev) =>
        prev.status === "checking"
          ? {
              status: "error",
              message:
                "Update check timed out or no GitHub Release published yet.",
            }
          : prev,
      );
    }, 15000);
    try {
      const res = await window.api.checkForUpdates();
      if (res && res.status === "dev-mode") {
        clearTimeout(timeoutId);
        setUpdateState({ status: "dev-mode", message: res.message });
      } else if (res && res.error) {
        clearTimeout(timeoutId);
        setUpdateState({ status: "error", message: res.error });
      }
    } catch (err) {
      clearTimeout(timeoutId);
      setUpdateState({
        status: "error",
        message: err.message || "Failed to check for updates",
      });
    }
  };

  const handleDownloadUpdate = async () => {
    if (!window.api || !window.api.downloadUpdate) return;
    setUpdateState((prev) => ({ ...prev, status: "downloading", percent: 0 }));
    await window.api.downloadUpdate();
  };

  const handleInstallUpdate = () => {
    if (window.api && window.api.installUpdate) {
      window.api.installUpdate();
    }
  };

  // Custom Shadcn Confirmation Modal State
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    title: "",
    description: "",
    confirmText: "Continue",
    cancelText: "Cancel",
    variant: "destructive",
    onConfirm: null,
  });

  const askConfirm = ({
    title,
    description,
    confirmText = "Continue",
    cancelText = "Cancel",
    variant = "destructive",
    onConfirm,
  }) => {
    setConfirmDialog({
      isOpen: true,
      title,
      description,
      confirmText,
      cancelText,
      variant,
      onConfirm: async () => {
        setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
        if (onConfirm) await onConfirm();
      },
    });
  };

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 3500);
  };

  const loadData = async () => {
    try {
      if (window.api && window.api.getDatabase) {
        const data = await window.api.getDatabase();
        setDb(data);
      }
    } catch (err) {
      console.error("Error loading database:", err);
      showToast("Failed to load database records", "error");
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveChallan = async (challanData, shouldPrint = false) => {
    try {
      if (window.api && window.api.saveChallan) {
        const res = await window.api.saveChallan(challanData);
        if (res.success) {
          showToast(`Challan #${challanData.serialNo} saved successfully!`);
          await loadData();
          setEditingChallan(null);
          if (shouldPrint) {
            setViewingSlip(challanData);
          }
        }
      }
    } catch (err) {
      console.error("Error saving challan:", err);
      showToast("Error saving challan: " + err.message, "error");
    }
  };

  const handleDeleteChallan = (challan) => {
    askConfirm({
      title: "Delete Delivery Challan",
      description: `Are you sure you want to permanently delete Challan #${challan.serialNo} for ${challan.customer || "Party"}? This action cannot be reversed.`,
      confirmText: "Delete Challan",
      variant: "destructive",
      onConfirm: async () => {
        try {
          if (window.api && window.api.deleteChallan) {
            await window.api.deleteChallan(challan.id);
            showToast(`Challan #${challan.serialNo} deleted!`);
            await loadData();
          }
        } catch (err) {
          showToast("Error deleting challan", "error");
        }
      },
    });
  };

  const handleSaveSettings = async (newSettings) => {
    try {
      if (window.api && window.api.saveSettings) {
        await window.api.saveSettings(newSettings);
        showToast("Settings saved successfully!");
        await loadData();
      }
    } catch (err) {
      showToast("Error saving settings", "error");
    }
  };

  const handleAddCustomer = async (name) => {
    try {
      if (window.api && window.api.addCustomer) {
        await window.api.addCustomer(name);
        showToast(`Customer "${name}" added!`);
        await loadData();
      }
    } catch (err) {
      showToast("Error adding customer", "error");
    }
  };

  const handleDeleteCustomer = (name) => {
    askConfirm({
      title: "Remove Customer",
      description: `Remove customer "${name}" from directory? Existing recorded challans will keep the name.`,
      confirmText: "Remove",
      variant: "destructive",
      onConfirm: async () => {
        try {
          if (window.api && window.api.deleteCustomer) {
            await window.api.deleteCustomer(name);
            showToast(`Customer "${name}" removed!`);
            await loadData();
          }
        } catch (err) {
          showToast("Error removing customer", "error");
        }
      },
    });
  };

  const handleSaveSupplierEntry = async (entry) => {
    try {
      if (window.api && window.api.saveSupplierEntry) {
        const res = await window.api.saveSupplierEntry(entry);
        if (res.success) {
          const isArr = Array.isArray(entry);
          const count = isArr ? entry.length : 1;
          const sName = isArr
            ? entry[0]?.supplierName || "supplier"
            : entry.supplierName || "supplier";
          showToast(
            count > 1
              ? `${count} inward entries saved for ${sName}!`
              : `Supplier entry saved for ${sName}!`,
          );
          await loadData();
          return res;
        }
      }
    } catch (err) {
      showToast("Error saving supplier entry: " + err.message, "error");
    }
  };

  const handleDeleteSupplierEntry = (entry) => {
    const isPay =
      entry.entryType === "payment" || (!entry.productName && entry.paidAmount);
    const desc = isPay
      ? `Delete payment entry of Rs. ${entry.paidAmount || entry.totalAmount} for ${entry.supplierName}?`
      : `Delete inward entry of ${entry.productName || "maal"} from ${entry.supplierName}?`;

    askConfirm({
      title: "Delete Entry",
      description: desc,
      confirmText: "Delete Entry",
      variant: "destructive",
      onConfirm: async () => {
        try {
          if (window.api && window.api.deleteSupplierEntry) {
            await window.api.deleteSupplierEntry(entry.id);
            showToast("Entry deleted!");
            await loadData();
          }
        } catch (err) {
          showToast("Error deleting entry", "error");
        }
      },
    });
  };

  const handleAddSupplier = async (name) => {
    try {
      if (window.api && window.api.addSupplier) {
        await window.api.addSupplier(name);
        showToast(`Supplier "${name}" added!`);
        await loadData();
      }
    } catch (err) {
      showToast("Error adding supplier", "error");
    }
  };

  const handleDeleteSupplier = (name) => {
    askConfirm({
      title: "Remove Supplier",
      description: `Remove supplier "${name}" from registered suppliers list?`,
      confirmText: "Remove",
      variant: "destructive",
      onConfirm: async () => {
        try {
          if (window.api && window.api.deleteSupplier) {
            await window.api.deleteSupplier(name);
            showToast(`Supplier "${name}" removed!`);
            await loadData();
          }
        } catch (err) {
          showToast("Error removing supplier", "error");
        }
      },
    });
  };

  const handleSaveSupplierProfile = async (name, profile) => {
    try {
      if (window.api && window.api.saveSupplierProfile) {
        await window.api.saveSupplierProfile(name, profile);
        showToast(`Profile & Opening balance saved for "${name}"!`);
        await loadData();
      }
    } catch (err) {
      showToast("Error saving profile: " + err.message, "error");
    }
  };

  const handleSaveBank = async (bank) => {
    try {
      if (window.api && window.api.saveBank) {
        await window.api.saveBank(bank);
        showToast(`Bank "${bank.shortCode || bank.name}" saved!`);
        await loadData();
      }
    } catch (err) {
      showToast("Error saving bank: " + err.message, "error");
    }
  };

  const handleDeleteBank = (bank) => {
    askConfirm({
      title: "Delete Bank",
      description: `Remove "${bank.name} (${bank.shortCode || ""})" from registered banks?`,
      confirmText: "Remove Bank",
      variant: "destructive",
      onConfirm: async () => {
        try {
          if (window.api && window.api.deleteBank) {
            await window.api.deleteBank(bank.id);
            showToast(`Bank "${bank.name}" removed!`);
            await loadData();
          }
        } catch (err) {
          showToast("Error removing bank", "error");
        }
      },
    });
  };

  const handleBackup = async () => {
    try {
      if (window.api && window.api.exportBackup) {
        const res = await window.api.exportBackup();
        if (res.success) {
          showToast("Backup file saved: " + res.filePath);
        }
      }
    } catch (err) {
      showToast("Error creating backup", "error");
    }
  };

  const handleRestore = () => {
    askConfirm({
      title: "Restore Database Backup",
      description:
        "Are you sure you want to restore from a backup file? Current database records will be replaced.",
      confirmText: "Restore Database",
      variant: "warning",
      onConfirm: async () => {
        try {
          if (window.api && window.api.importBackup) {
            const res = await window.api.importBackup();
            if (res.success) {
              showToast("Database successfully restored!");
              await loadData();
            }
          }
        } catch (err) {
          showToast("Error restoring backup", "error");
        }
      },
    });
  };

  const handleSaveBill = async (bill) => {
    try {
      if (window.api && window.api.saveBill) {
        const res = await window.api.saveBill(bill);
        if (res && res.success === false) {
          showToast(res.error || "Failed to save invoice", "error");
          return res;
        }
        showToast(`Invoice #${bill.invoiceNo || ""} saved!`);
        await loadData();
        return res || { success: true };
      }
    } catch (err) {
      showToast("Error saving invoice: " + err.message, "error");
      return { success: false, error: err.message };
    }
  };

  const handleSaveBills = async (billsArray) => {
    try {
      if (window.api && window.api.saveBills) {
        const res = await window.api.saveBills(billsArray);
        if (res && res.success === false) {
          showToast(res.error || "Failed to save invoices", "error");
          return res;
        }
        showToast(`${billsArray.length} Invoices saved to history!`);
        await loadData();
        return res || { success: true };
      }
    } catch (err) {
      showToast("Error saving invoices: " + err.message, "error");
      return { success: false, error: err.message };
    }
  };

  const handleDeleteBill = (id) => {
    askConfirm({
      title: "Delete Customer Invoice",
      description:
        "Are you sure you want to permanently delete this customer invoice from records?",
      confirmText: "Delete",
      variant: "destructive",
      onConfirm: async () => {
        try {
          if (window.api && window.api.deleteBill) {
            await window.api.deleteBill(id);
            showToast("Invoice deleted!");
            await loadData();
          }
        } catch (err) {
          showToast("Error deleting invoice", "error");
        }
      },
    });
  };

  const handleSaveCustomerProfile = async (name, profile) => {
    try {
      if (window.api && window.api.saveCustomerProfile) {
        const res = await window.api.saveCustomerProfile(name, profile);
        if (res && res.success === false) {
          showToast(res.error || "Failed to save customer profile", "error");
          return res;
        }
        showToast(`Billing profile saved for "${name}"!`);
        await loadData();
        return res || { success: true };
      }
    } catch (err) {
      showToast("Error saving customer profile: " + err.message, "error");
      return { success: false, error: err.message };
    }
  };

  const titles = {
    new: {
      title: "Delivery Challan / Gate Pass",
      subtitle: "Create, print, and record outward dispatch challans",
    },
    list: {
      title: "All Delivery Challans",
      subtitle: "Search, filter, view, edit, and reprint recorded slips",
    },
    bills: {
      title: "Customer Bills & Invoices Generator",
      subtitle:
        "Item-wise monthly billing, batch invoices, and A4 print engine",
    },
    reports: {
      title: "Customer Statements & Reports",
      subtitle: "Comprehensive statements with amounts and landscape PDF/Print",
    },
    customers: {
      title: "Customer & Party Directory",
      subtitle: "Manage customers and view their delivery history",
    },
    suppliers: {
      title: "Suppliers & Mal Inward Management",
      subtitle:
        "Track purchases, weights/units, payments, and print khata reports",
    },
    settings: {
      title: "Settings & Data Backup",
      subtitle: "Company header configuration and local database management",
    },
  };

  const navItems = [
    { id: "new", label: "New Challan", icon: PlusCircle },
    {
      id: "list",
      label: "All Challans",
      icon: FileText,
      count: db.challans?.length,
    },
    {
      id: "bills",
      label: "Bill Generator",
      icon: Receipt,
      count: db.bills?.length,
    },
    { id: "reports", label: "Reports & Print", icon: BarChart3 },
    {
      id: "customers",
      label: "Customers / Parties",
      icon: Users,
      count: db.customers?.length,
    },
    {
      id: "suppliers",
      label: "Suppliers & Khata",
      icon: Truck,
      count: db.suppliers?.length,
    },
    { id: "settings", label: "Settings & Backup", icon: SettingsIcon },
  ];

  return (
    <div className="app-layout-root flex h-screen w-screen overflow-hidden bg-background">
      {/* Sidebar Navigation */}
      <aside className="app-sidebar no-print w-64 border-r border-border bg-card flex flex-col justify-between h-screen shrink-0 select-none">
        <div className="flex flex-col">
          {/* Brand Header */}
          <div className="p-5 border-b border-border flex items-center gap-3">
            <img
              src="assets/sidebar-logo.png"
              alt="Vantix ChallanFlow"
              className="h-11 w-11 rounded-lg object-contain border border-slate-200 bg-gray-100 shrink-0"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = "../assets/sidebar-logo.png";
              }}
            />
            <div>
              <h1 className="text-sm font-bold text-foreground leading-tight tracking-tight">
                Vantix ChallanFlow
              </h1>
              <p className="text-[11px] text-muted-foreground font-medium">
                by Vantix Dev
              </p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    if (item.id === "new") setEditingChallan(null);
                    setActiveTab(item.id);
                    setIsReportPreviewActive(false);
                  }}
                  className={cn(
                    "w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition-all",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-xs font-bold"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground",
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon
                      size={16}
                      className={
                        isActive
                          ? "text-primary-foreground"
                          : "text-muted-foreground"
                      }
                    />
                    <span>{item.label}</span>
                  </div>
                  {item.count !== undefined && item.count > 0 && (
                    <span
                      className={cn(
                        "text-[10px] px-1.5 py-0.5 rounded-full font-mono font-bold",
                        isActive
                          ? "bg-primary-foreground/20 text-primary-foreground"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-border flex items-center justify-between bg-muted/20">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-xs font-medium text-muted-foreground">
              System Ready
            </span>
          </div>
          <Badge variant="outline" className="text-[10px] font-mono">
            v{appVersion}
          </Badge>
        </div>
      </aside>

      {/* Main Content Area */}
      <main
        className={cn(
          "app-main-content flex-1 flex flex-col h-screen bg-background",
          isReportPreviewActive ? "overflow-hidden" : "overflow-y-auto",
        )}
      >
        {!isReportPreviewActive && (
          <header
            className="app-top-header no-print sticky top-0 z-30 flex items-center justify-between border-b border-border bg-card/90 backdrop-blur-md px-6 py-4 pr-36 select-none"
            style={{ WebkitAppRegion: "drag" }}
          >
            <div>
              <h2 className="text-lg font-bold text-foreground tracking-tight">
                {titles[activeTab]?.title}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {titles[activeTab]?.subtitle}
              </p>
            </div>
          </header>
        )}

        {/* Page Content View */}
        <div
          className={cn(
            "app-content-view flex-1 min-h-0 flex flex-col",
            isReportPreviewActive ? "p-0 h-full overflow-hidden" : "p-6",
          )}
        >
          {activeTab === "new" && (
            <NewChallanForm
              initialChallan={editingChallan}
              customers={db.customers || []}
              challans={db.challans || []}
              settings={db.settings || {}}
              onSave={handleSaveChallan}
              onCancelEdit={() => setEditingChallan(null)}
            />
          )}

          {activeTab === "list" && (
            <ChallanList
              challans={db.challans || []}
              customers={db.customers || []}
              settings={db.settings || {}}
              onSaveChallan={handleSaveChallan}
              onEdit={(challan) => {
                setEditingChallan(challan);
                setActiveTab("new");
              }}
              onDelete={handleDeleteChallan}
              onViewSlip={(challan) => setViewingSlip(challan)}
            />
          )}

          {activeTab === "reports" && (
            <Reports
              challans={db.challans || []}
              customers={db.customers || []}
              settings={db.settings || {}}
              selectedCustomer={selectedCustomerReport}
              onSelectCustomer={(cust) => setSelectedCustomerReport(cust)}
              onViewSlip={(challan) => setViewingSlip(challan)}
              onPreviewToggle={(active) => setIsReportPreviewActive(active)}
            />
          )}

          {activeTab === "bills" && (
            <BillGenerator
              customers={db.customers || []}
              customerProfiles={db.customerProfiles || {}}
              challans={db.challans || []}
              savedBills={db.bills || []}
              settings={db.settings || {}}
              onSaveBill={handleSaveBill}
              onSaveBills={handleSaveBills}
              onDeleteBill={handleDeleteBill}
              onSaveCustomerProfile={handleSaveCustomerProfile}
              onPreviewToggle={(active) => setIsReportPreviewActive(active)}
            />
          )}

          {activeTab === "customers" && (
            <Customers
              customers={db.customers || []}
              customerProfiles={db.customerProfiles || {}}
              challans={db.challans || []}
              onAddCustomer={handleAddCustomer}
              onDeleteCustomer={handleDeleteCustomer}
              onViewStatement={(cust) => {
                setSelectedCustomerReport(cust);
                setActiveTab("reports");
              }}
              onSaveCustomerProfile={handleSaveCustomerProfile}
            />
          )}

          {activeTab === "suppliers" && (
            <SupplierModule
              suppliers={db.suppliers || []}
              supplierEntries={db.supplierEntries || []}
              supplierProfiles={db.supplierProfiles || {}}
              banks={db.banks || []}
              settings={db.settings || {}}
              onSaveEntry={handleSaveSupplierEntry}
              onDeleteEntry={handleDeleteSupplierEntry}
              onAddSupplier={handleAddSupplier}
              onDeleteSupplier={handleDeleteSupplier}
              onSaveSupplierProfile={handleSaveSupplierProfile}
              onSaveBank={handleSaveBank}
              onDeleteBank={handleDeleteBank}
              onPreviewToggle={(active) => setIsReportPreviewActive(active)}
            />
          )}

          {activeTab === "settings" && (
            <Settings
              settings={db.settings || {}}
              onSaveSettings={handleSaveSettings}
              onBackup={handleBackup}
              onRestore={handleRestore}
              appVersion={appVersion}
              updateState={updateState}
              onCheckUpdates={handleCheckUpdates}
              onDownloadUpdate={handleDownloadUpdate}
              onInstallUpdate={handleInstallUpdate}
            />
          )}
        </div>
      </main>

      {/* Slip Modal Preview & Print */}
      {viewingSlip && (
        <SlipModal
          challan={viewingSlip}
          settings={db.settings}
          onClose={() => {
            setViewingSlip(null);
            document.body.classList.remove("printing-slip");
          }}
          onPrint={() => {
            document.body.classList.add("printing-slip");
            if (window.api && window.api.printPage) {
              window.api.printPage({ landscape: false, pageSize: "A4" });
            } else {
              window.print();
            }
          }}
        />
      )}

      {/* Custom Shadcn Confirmation Modal */}
      <AlertDialog
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        description={confirmDialog.description}
        confirmText={confirmDialog.confirmText}
        cancelText={confirmDialog.cancelText}
        variant={confirmDialog.variant}
        onConfirm={confirmDialog.onConfirm}
        onCancel={() =>
          setConfirmDialog((prev) => ({ ...prev, isOpen: false }))
        }
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 animate-in slide-in-from-bottom-5 duration-200">
          <div
            className={cn(
              "flex items-center gap-2.5 rounded-lg border px-4 py-3 shadow-lg text-xs font-semibold text-white",
              toast.type === "success"
                ? "bg-slate-900 border-slate-700"
                : "bg-destructive border-destructive/80",
            )}
          >
            {toast.type === "success" ? (
              <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle size={16} className="text-white shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* VS Code-Style Bottom-Right Auto-Update Notification */}
      {!updateToastDismissed &&
        (updateState.status === "available" ||
          updateState.status === "downloading" ||
          updateState.status === "downloaded") && (
          <div className="fixed bottom-4 right-4 z-[9999] w-80 bg-slate-900 text-white border border-slate-700 rounded-xl shadow-2xl p-3.5 no-print animate-in fade-in slide-in-from-bottom-4 duration-200">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                {updateState.status === "downloading" ? (
                  <Loader2
                    size={16}
                    className="animate-spin text-indigo-400 shrink-0"
                  />
                ) : updateState.status === "downloaded" ? (
                  <CheckCircle2
                    size={16}
                    className="text-emerald-400 shrink-0"
                  />
                ) : (
                  <Download size={16} className="text-indigo-400 shrink-0" />
                )}
                <div className="text-xs font-bold leading-tight">
                  {updateState.status === "available" &&
                    `New Update Released (v${updateState.version})`}
                  {updateState.status === "downloading" &&
                    `Downloading updates... ${updateState.percent || 0}%`}
                  {updateState.status === "downloaded" &&
                    `Update Ready (v${updateState.version})`}
                </div>
              </div>
              {updateState.status !== "downloading" && (
                <button
                  type="button"
                  onClick={() => setUpdateToastDismissed(true)}
                  className="text-slate-400 hover:text-white p-0.5 rounded cursor-pointer"
                  title="Dismiss"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {updateState.status === "downloading" && (
              <div className="mt-2.5 w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-indigo-500 h-1.5 rounded-full transition-all duration-200"
                  style={{ width: `${updateState.percent || 0}%` }}
                />
              </div>
            )}

            {updateState.status === "available" && (
              <div className="mt-2.5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setUpdateToastDismissed(true)}
                  className="px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:text-white rounded cursor-pointer"
                >
                  Later
                </button>
                <button
                  type="button"
                  onClick={handleDownloadUpdate}
                  className="px-3 py-1 text-[11px] font-bold bg-indigo-600 hover:bg-indigo-500 text-white rounded-md flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Download size={12} />
                  <span>Download</span>
                </button>
              </div>
            )}

            {updateState.status === "downloaded" && (
              <div className="mt-2.5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleInstallUpdate}
                  className="px-3 py-1 text-[11px] font-bold bg-emerald-600 hover:bg-emerald-500 text-white rounded-md flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <RotateCcw size={12} />
                  <span>Restart to Update</span>
                </button>
              </div>
            )}
          </div>
        )}
    </div>
  );
}

const rootElement = document.getElementById("root");
if (rootElement) {
  const root = createRoot(rootElement);
  root.render(<App />);
}
