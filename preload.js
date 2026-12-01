const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  getDatabase: () => ipcRenderer.invoke('db:get-all'),
  saveChallan: (challanData) => ipcRenderer.invoke('db:save-challan', challanData),
  deleteChallan: (id) => ipcRenderer.invoke('db:delete-challan', id),
  saveSettings: (settings) => ipcRenderer.invoke('db:save-settings', settings),
  addCustomer: (name) => ipcRenderer.invoke('db:add-customer', name),
  deleteCustomer: (name) => ipcRenderer.invoke('db:delete-customer', name),
  saveSupplierEntry: (entry) => ipcRenderer.invoke('db:save-supplier-entry', entry),
  deleteSupplierEntry: (id) => ipcRenderer.invoke('db:delete-supplier-entry', id),
  addSupplier: (name) => ipcRenderer.invoke('db:add-supplier', name),
  deleteSupplier: (name) => ipcRenderer.invoke('db:delete-supplier', name),
  exportExcel: (reportData) => ipcRenderer.invoke('export:excel', reportData),
  exportBillsExcel: (payload) => ipcRenderer.invoke('export:bills-excel', payload),
  exportPDF: (options) => ipcRenderer.invoke('export:pdf', options),
  exportBillsZip: (payload) => ipcRenderer.invoke('export:bills-zip', payload),
  exportBackup: () => ipcRenderer.invoke('dialog:save-backup'),
  importBackup: () => ipcRenderer.invoke('dialog:restore-backup'),
  printPage: (options) => ipcRenderer.send('print:window', options),
  saveSupplierProfile: (name, profile) => ipcRenderer.invoke('db:save-supplier-profile', { name, profile }),
  saveBank: (bank) => ipcRenderer.invoke('db:save-bank', bank),
  deleteBank: (id) => ipcRenderer.invoke('db:delete-bank', id),
  saveBill: (billData) => ipcRenderer.invoke('db:save-bill', billData),
  saveBills: (billsArray) => ipcRenderer.invoke('db:save-bills', billsArray),
  deleteBill: (id) => ipcRenderer.invoke('db:delete-bill', id),
  saveCustomerProfile: (name, profile) => ipcRenderer.invoke('db:save-customer-profile', { name, profile }),
  getAppVersion: () => ipcRenderer.invoke('app:get-version'),
  checkForUpdates: () => ipcRenderer.invoke('updater:check'),
  downloadUpdate: () => ipcRenderer.invoke('updater:download'),
  installUpdate: () => ipcRenderer.invoke('updater:install'),
  onUpdateStatus: (callback) => {
    const listener = (_event, data) => callback(data);
    ipcRenderer.on('updater:status', listener);
    return () => ipcRenderer.removeListener('updater:status', listener);
  }
});
