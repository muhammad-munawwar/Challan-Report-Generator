import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import {
  PlusCircle,
  FileText,
  BarChart3,
  Users,
  Truck,
  Settings as SettingsIcon,
  Plus,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import NewChallanForm from './NewChallanForm';
import ChallanList from './ChallanList';
import Reports from './Reports';
import Customers from './Customers';
import Settings from './Settings';
import SlipModal from './SlipModal';
import SupplierModule from './Suppliers/SupplierModule';
import { Button } from './ui/Button';

function App() {
  const [activeTab, setActiveTab] = useState('new');
  const [db, setDb] = useState({ settings: {}, customers: [], challans: [] });
  const [editingChallan, setEditingChallan] = useState(null);
  const [viewingSlip, setViewingSlip] = useState(null);
  const [selectedCustomerReport, setSelectedCustomerReport] = useState('');
  const [isReportPreviewActive, setIsReportPreviewActive] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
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
      console.error('Error loading database:', err);
      showToast('Failed to load database records', 'error');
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
      console.error('Error saving challan:', err);
      showToast('Error saving challan: ' + err.message, 'error');
    }
  };

  const handleDeleteChallan = async (challan) => {
    if (confirm(`Are you sure you want to delete Challan Serial #${challan.serialNo}?`)) {
      try {
        if (window.api && window.api.deleteChallan) {
          await window.api.deleteChallan(challan.id);
          showToast(`Challan #${challan.serialNo} deleted!`);
          await loadData();
        }
      } catch (err) {
        showToast('Error deleting challan', 'error');
      }
    }
  };

  const handleSaveSettings = async (newSettings) => {
    try {
      if (window.api && window.api.saveSettings) {
        await window.api.saveSettings(newSettings);
        showToast('Settings saved successfully!');
        await loadData();
      }
    } catch (err) {
      showToast('Error saving settings', 'error');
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
      showToast('Error adding customer', 'error');
    }
  };

  const handleDeleteCustomer = async (name) => {
    if (confirm(`Remove customer "${name}" from list?`)) {
      try {
        if (window.api && window.api.deleteCustomer) {
          await window.api.deleteCustomer(name);
          showToast(`Customer "${name}" removed!`);
          await loadData();
        }
      } catch (err) {
        showToast('Error removing customer', 'error');
      }
    }
  };

  const handleSaveSupplierEntry = async (entry) => {
    try {
      if (window.api && window.api.saveSupplierEntry) {
        const res = await window.api.saveSupplierEntry(entry);
        if (res.success) {
          showToast(`Supplier entry saved for ${entry.supplierName}!`);
          await loadData();
        }
      }
    } catch (err) {
      showToast('Error saving supplier entry: ' + err.message, 'error');
    }
  };

  const handleDeleteSupplierEntry = async (entry) => {
    if (confirm(`Delete inward entry of ${entry.productName} from ${entry.supplierName}?`)) {
      try {
        if (window.api && window.api.deleteSupplierEntry) {
          await window.api.deleteSupplierEntry(entry.id);
          showToast('Supplier entry deleted!');
          await loadData();
        }
      } catch (err) {
        showToast('Error deleting entry', 'error');
      }
    }
  };

  const handleAddSupplier = async (name) => {
    try {
      if (window.api && window.api.addSupplier) {
        await window.api.addSupplier(name);
        showToast(`Supplier "${name}" added!`);
        await loadData();
      }
    } catch (err) {
      showToast('Error adding supplier', 'error');
    }
  };

  const handleDeleteSupplier = async (name) => {
    if (confirm(`Remove supplier "${name}" from registered list?`)) {
      try {
        if (window.api && window.api.deleteSupplier) {
          await window.api.deleteSupplier(name);
          showToast(`Supplier "${name}" removed!`);
          await loadData();
        }
      } catch (err) {
        showToast('Error removing supplier', 'error');
      }
    }
  };

  const handleBackup = async () => {
    try {
      if (window.api && window.api.exportBackup) {
        const res = await window.api.exportBackup();
        if (res.success) {
          showToast('Backup file saved: ' + res.filePath);
        }
      }
    } catch (err) {
      showToast('Error creating backup', 'error');
    }
  };

  const handleRestore = async () => {
    if (confirm('Restore database from backup file? Current data will be replaced.')) {
      try {
        if (window.api && window.api.importBackup) {
          const res = await window.api.importBackup();
          if (res.success) {
            showToast('Database successfully restored!');
            await loadData();
          }
        }
      } catch (err) {
        showToast('Error restoring backup', 'error');
      }
    }
  };

  const titles = {
    new: { title: 'Delivery Challan / Gate Pass Entry', subtitle: 'Create and record delivery challan slips' },
    list: { title: 'All Delivery Challans', subtitle: 'Search, filter, view, edit and print recorded slips' },
    reports: { title: 'Customer Statements & Reports', subtitle: 'Comprehensive statements with amounts and landscape PDF/Print' },
    customers: { title: 'Customer & Party Directory', subtitle: 'Manage customers and view their delivery history' },
    suppliers: { title: 'Suppliers & Mal Inward Management', subtitle: 'Track supplier purchases, units, payments, and print khata reports' },
    settings: { title: 'Settings & Data Backup', subtitle: 'Company header configuration and local database management' }
  };

  return (
    <div className="app-container">
      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div className="brand-section">
          <div className="brand-icon">MP</div>
          <div className="brand-info">
            <h1>Challan Manager</h1>
            <p>Textile & Printing System</p>
          </div>
        </div>

        <nav className="nav-menu">
          <div
            className={`nav-item ${activeTab === 'new' ? 'active' : ''}`}
            onClick={() => { setEditingChallan(null); setActiveTab('new'); setIsReportPreviewActive(false); }}
          >
            <span className="icon"><PlusCircle size={17} /></span>
            <span>New Challan</span>
          </div>

          <div
            className={`nav-item ${activeTab === 'list' ? 'active' : ''}`}
            onClick={() => { setActiveTab('list'); setIsReportPreviewActive(false); }}
          >
            <span className="icon"><FileText size={17} /></span>
            <span>All Challans</span>
          </div>

          <div
            className={`nav-item ${activeTab === 'reports' ? 'active' : ''}`}
            onClick={() => { setActiveTab('reports'); setIsReportPreviewActive(false); }}
          >
            <span className="icon"><BarChart3 size={17} /></span>
            <span>Reports & Statements</span>
          </div>

          <div
            className={`nav-item ${activeTab === 'customers' ? 'active' : ''}`}
            onClick={() => { setActiveTab('customers'); setIsReportPreviewActive(false); }}
          >
            <span className="icon"><Users size={17} /></span>
            <span>Customers / Parties</span>
          </div>

          <div
            className={`nav-item ${activeTab === 'suppliers' ? 'active' : ''}`}
            onClick={() => { setActiveTab('suppliers'); setIsReportPreviewActive(false); }}
          >
            <span className="icon"><Truck size={17} /></span>
            <span>Suppliers & Khata</span>
          </div>

          <div
            className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => { setActiveTab('settings'); setIsReportPreviewActive(false); }}
          >
            <span className="icon"><SettingsIcon size={17} /></span>
            <span>Settings & Backup</span>
          </div>
        </nav>

        <div className="sidebar-footer">
          <div className="status-indicator">
            <span className="status-dot"></span>
            <span>System Active</span>
          </div>
          <span style={{ fontSize: '11px', color: '#64748b' }}>v2.0</span>
        </div>
      </aside>

      {/* Main Content View */}
      <main className="main-content">
        {!isReportPreviewActive && (
          <header className="top-header">
            <div className="page-title-box">
              <h2>{titles[activeTab]?.title}</h2>
              <p>{titles[activeTab]?.subtitle}</p>
            </div>
            <div className="header-actions">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => { setEditingChallan(null); setActiveTab('new'); setIsReportPreviewActive(false); }}
              >
                <Plus size={14} />
                <span>New Slip</span>
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={() => { setActiveTab('reports'); setIsReportPreviewActive(false); }}
              >
                <BarChart3 size={14} />
                <span>View Reports</span>
              </Button>
            </div>
          </header>
        )}

        <div className={isReportPreviewActive ? "p-0" : "p-6"}>
          {activeTab === 'new' && (
            <NewChallanForm
              initialChallan={editingChallan}
              customers={db.customers || []}
              settings={db.settings || {}}
              onSave={handleSaveChallan}
              onCancelEdit={() => setEditingChallan(null)}
            />
          )}

          {activeTab === 'list' && (
            <ChallanList
              challans={db.challans || []}
              customers={db.customers || []}
              onEdit={(challan) => {
                setEditingChallan(challan);
                setActiveTab('new');
              }}
              onDelete={handleDeleteChallan}
              onViewSlip={(challan) => setViewingSlip(challan)}
            />
          )}

          {activeTab === 'reports' && (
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

          {activeTab === 'customers' && (
            <Customers
              customers={db.customers || []}
              challans={db.challans || []}
              onAddCustomer={handleAddCustomer}
              onDeleteCustomer={handleDeleteCustomer}
              onViewStatement={(cust) => {
                setSelectedCustomerReport(cust);
                setActiveTab('reports');
              }}
            />
          )}

          {activeTab === 'suppliers' && (
            <SupplierModule
              suppliers={db.suppliers || []}
              supplierEntries={db.supplierEntries || []}
              settings={db.settings || {}}
              onSaveEntry={handleSaveSupplierEntry}
              onDeleteEntry={handleDeleteSupplierEntry}
              onAddSupplier={handleAddSupplier}
              onDeleteSupplier={handleDeleteSupplier}
              onPreviewToggle={(active) => setIsReportPreviewActive(active)}
            />
          )}

          {activeTab === 'settings' && (
            <Settings
              settings={db.settings || {}}
              onSaveSettings={handleSaveSettings}
              onBackup={handleBackup}
              onRestore={handleRestore}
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
            document.body.classList.remove('printing-slip');
          }}
          onPrint={() => {
            document.body.classList.add('printing-slip');
            if (window.api && window.api.printPage) {
              window.api.printPage({ landscape: false, pageSize: 'A4' });
            } else {
              window.print();
            }
          }}
        />
      )}

      {/* Hidden Container for Landscape Reports Print & PDF */}
      <div className="printable-report" id="printable-report-area"></div>

      {/* Toast Notification Popup */}
      {toast && (
        <div className="toast-container">
          <div className={`toast ${toast.type}`}>
            {toast.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}

const rootElement = document.getElementById('root');
if (rootElement) {
  const root = createRoot(rootElement);
  root.render(<App />);
}
