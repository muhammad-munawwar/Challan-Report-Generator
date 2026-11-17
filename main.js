const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const XLSX = require('xlsx');

app.commandLine.appendSwitch('disable-gpu-cache');
app.commandLine.appendSwitch('no-sandbox');

let mainWindow;

// Database file path (in app root directory for true USB / PC portability)
const basePath = app.isPackaged ? path.dirname(process.execPath) : __dirname;
const dataDir = path.join(basePath, 'data');
const dbFilePath = path.join(dataDir, 'database.json');

function ensureDatabase() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  if (!fs.existsSync(dbFilePath)) {
    const defaultData = {
      settings: {
        companyName: "M.P. TEXTILE INDUSTRY",
        subtitle: "SERVING THE TEXTILE INDUSTRY SINCE 1945",
        documentTitle: "DELIVERY CHALLAN / GATE PASS",
        address: "Plot # 20 Sector 12 - B Industrial area Karachi Pakistan",
        phone: "021-36993159 / 36991224",
        defaultPreparedBy: "Muhammad Munawwar",
        nextSerial: "0710"
      },
      customers: ["Adil Bhai", "Billal Bhai", "Acer Bhai", "SS", "N-I PRINTER", "Sail Imperx"],
      challans: []
    };
    fs.writeFileSync(dbFilePath, JSON.stringify(defaultData, null, 2), 'utf-8');
  }
}

function readDatabase() {
  try {
    ensureDatabase();
    const raw = fs.readFileSync(dbFilePath, 'utf-8');
    const db = JSON.parse(raw);
    if (!db.suppliers) {
      db.suppliers = ["Crown Inks & Chemicals", "Pak Paper Mart", "Al-Madina Fabrics", "Karachi Screen Supplies"];
    }
    if (!db.supplierEntries) {
      db.supplierEntries = [];
    }
    if (!db.supplierProfiles) {
      db.supplierProfiles = {};
    }
    if (!db.customerProfiles) {
      db.customerProfiles = {};
    }
    if (!db.bills) {
      db.bills = [];
    }
    if (!db.settings) {
      db.settings = {};
    }
    if (!db.settings.nextInvoiceNo) {
      db.settings.nextInvoiceNo = 'INV-001083';
    }
    if (!db.settings.companyBilling) {
      db.settings.companyBilling = {
        name: "Modern Screen Printing",
        companyId: "MSP",
        address: "Plot No 58 Sector 12D North Karachi Industrial Area\nKarachi Sind\nPakistan",
        phone: "03323158939 / 021-36993159",
        email: "202modrenprint@gmail.com"
      };
    }
    if (!db.banks || db.banks.length === 0) {
      db.banks = [
        { id: "bank_bahl", name: "Bank AL Habib Limited", shortCode: "BAHL", accountNo: "1002-0081-002931-01" },
        { id: "bank_mebl", name: "Meezan Bank Limited", shortCode: "MEBL", accountNo: "0102-0102938192-01" },
        { id: "bank_hbl", name: "Habib Bank Limited", shortCode: "HBL", accountNo: "" },
        { id: "bank_ubl", name: "United Bank Limited", shortCode: "UBL", accountNo: "" },
        { id: "bank_mcb", name: "MCB Bank Limited", shortCode: "MCB", accountNo: "" },
        { id: "bank_fabl", name: "Faysal Bank Limited", shortCode: "FABL", accountNo: "" },
        { id: "bank_abl", name: "Allied Bank Limited", shortCode: "ABL", accountNo: "" },
        { id: "bank_bafl", name: "Bank Alfalah Limited", shortCode: "BAFL", accountNo: "" },
        { id: "bank_snbl", name: "Soneri Bank Limited", shortCode: "SNBL", accountNo: "" }
      ];
    }
    return db;
  } catch (err) {
    console.error('Error reading database:', err);
    return { settings: {}, customers: [], challans: [], suppliers: [], supplierEntries: [], supplierProfiles: {}, customerProfiles: {}, bills: [], banks: [] };
  }
}

function writeDatabase(data) {
  try {
    ensureDatabase();
    fs.writeFileSync(dbFilePath, JSON.stringify(data, null, 2), 'utf-8');
    return true;
  } catch (err) {
    console.error('Error writing database:', err);
    return false;
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 900,
    minWidth: 1050,
    minHeight: 700,
    title: "Delivery Challan & Gate Pass Management System",
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true
    },
    autoHideMenuBar: false
  });

  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));

  // Development Auto-Reload and Developer Shortcuts
  if (!app.isPackaged) {
    const bundlePath = path.join(__dirname, 'src', 'bundle.js');
    const cssPath = path.join(__dirname, 'src', 'css', 'style.css');

    let debounceTimer = null;
    const triggerReload = () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          console.log('\x1b[36m%s\x1b[0m', '[Auto-Reload] Changes detected in build. Reloading window...');
          mainWindow.webContents.reloadIgnoringCache();
        }
      }, 150);
    };

    try {
      if (fs.existsSync(bundlePath)) {
        fs.watch(bundlePath, triggerReload);
      }
      if (fs.existsSync(cssPath)) {
        fs.watch(cssPath, triggerReload);
      }
    } catch (err) {
      console.warn('Auto-reload watcher warning:', err);
    }

    // Enable shortcuts: F12 (DevTools), Ctrl+R / F5 (Manual Force Reload)
    mainWindow.webContents.on('before-input-event', (event, input) => {
      if (input.type === 'keyDown') {
        if (input.key === 'F12') {
          mainWindow.webContents.toggleDevTools();
          event.preventDefault();
        } else if (input.key === 'F5' || (input.control && input.key.toLowerCase() === 'r')) {
          console.log('[Manual-Reload] Reloading window on shortcut...');
          mainWindow.webContents.reloadIgnoringCache();
          event.preventDefault();
        }
      }
    });
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  ensureDatabase();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC handlers
ipcMain.handle('db:get-all', async () => {
  return readDatabase();
});

ipcMain.handle('db:save-challan', async (event, challanData) => {
  const db = readDatabase();
  
  const existingIndex = db.challans.findIndex(c => c.id === challanData.id);
  if (existingIndex >= 0) {
    db.challans[existingIndex] = { ...db.challans[existingIndex], ...challanData, updatedAt: new Date().toISOString() };
  } else {
    if (!challanData.id) {
      challanData.id = 'ch_' + Date.now();
    }
    challanData.createdAt = challanData.createdAt || new Date().toISOString();
    db.challans.unshift(challanData);
  }

  // Add customer to list if new
  if (challanData.customer && challanData.customer.trim()) {
    const custName = challanData.customer.trim();
    if (!db.customers.includes(custName)) {
      db.customers.push(custName);
      db.customers.sort();
    }
  }

  // Update nextSerial if the user entered a numeric serial number
  if (challanData.serialNo) {
    const num = parseInt(challanData.serialNo, 10);
    if (!isNaN(num)) {
      const nextNum = (num + 1).toString().padStart(challanData.serialNo.length, '0');
      db.settings.nextSerial = nextNum;
    }
  }

  writeDatabase(db);
  return { success: true, challan: challanData, nextSerial: db.settings.nextSerial };
});

ipcMain.handle('db:delete-challan', async (event, id) => {
  const db = readDatabase();
  db.challans = db.challans.filter(c => c.id !== id);
  writeDatabase(db);
  return { success: true };
});

ipcMain.handle('db:save-settings', async (event, newSettings) => {
  const db = readDatabase();
  db.settings = { ...db.settings, ...newSettings };
  writeDatabase(db);
  return { success: true, settings: db.settings };
});

ipcMain.handle('db:add-customer', async (event, customerName) => {
  const db = readDatabase();
  const name = (customerName || '').trim();
  if (name && !db.customers.includes(name)) {
    db.customers.push(name);
    db.customers.sort();
    writeDatabase(db);
  }
  return { success: true, customers: db.customers };
});

ipcMain.handle('db:delete-customer', async (event, customerName) => {
  const db = readDatabase();
  db.customers = db.customers.filter(c => c !== customerName);
  writeDatabase(db);
  return { success: true, customers: db.customers };
});

ipcMain.handle('db:save-supplier-entry', async (event, entryOrEntries) => {
  const db = readDatabase();
  const entries = Array.isArray(entryOrEntries) ? entryOrEntries : [entryOrEntries];
  const now = Date.now();

  entries.forEach((entry, idx) => {
    const existingIdx = entry.id ? db.supplierEntries.findIndex(e => e.id === entry.id) : -1;
    if (existingIdx >= 0) {
      db.supplierEntries[existingIdx] = { ...db.supplierEntries[existingIdx], ...entry, updatedAt: new Date().toISOString() };
    } else {
      if (!entry.id) {
        entry.id = 'sup_' + (now + idx);
      }
      entry.createdAt = entry.createdAt || new Date().toISOString();
      db.supplierEntries.unshift(entry);
    }

    if (entry.supplierName && entry.supplierName.trim()) {
      const sName = entry.supplierName.trim();
      if (!db.suppliers.includes(sName)) {
        db.suppliers.push(sName);
      }
    }
  });

  db.suppliers.sort();
  writeDatabase(db);
  return {
    success: true,
    entry: Array.isArray(entryOrEntries) ? entries : entries[0],
    count: entries.length,
  };
});

ipcMain.handle('db:delete-supplier-entry', async (event, id) => {
  const db = readDatabase();
  db.supplierEntries = db.supplierEntries.filter(e => e.id !== id);
  writeDatabase(db);
  return { success: true };
});

ipcMain.handle('db:add-supplier', async (event, name) => {
  const db = readDatabase();
  const sName = (name || '').trim();
  if (sName && !db.suppliers.includes(sName)) {
    db.suppliers.push(sName);
    db.suppliers.sort();
    writeDatabase(db);
  }
  return { success: true, suppliers: db.suppliers };
});

ipcMain.handle('db:delete-supplier', async (event, name) => {
  const db = readDatabase();
  db.suppliers = db.suppliers.filter(s => s !== name);
  writeDatabase(db);
  return { success: true, suppliers: db.suppliers };
});

ipcMain.handle('db:save-supplier-profile', async (event, { name, profile }) => {
  const db = readDatabase();
  db.supplierProfiles = db.supplierProfiles || {};
  db.supplierProfiles[name] = {
    ...(db.supplierProfiles[name] || {}),
    ...profile,
    updatedAt: new Date().toISOString()
  };
  writeDatabase(db);
  return { success: true, supplierProfiles: db.supplierProfiles };
});

ipcMain.handle('db:save-bank', async (event, bank) => {
  const db = readDatabase();
  db.banks = db.banks || [];
  const idx = db.banks.findIndex(b => b.id === bank.id);
  if (idx >= 0) {
    db.banks[idx] = { ...db.banks[idx], ...bank, updatedAt: new Date().toISOString() };
  } else {
    if (!bank.id) bank.id = 'bank_' + Date.now();
    db.banks.push(bank);
  }
  writeDatabase(db);
  return { success: true, banks: db.banks };
});

ipcMain.handle('db:delete-bank', async (event, id) => {
  const db = readDatabase();
  db.banks = (db.banks || []).filter(b => b.id !== id);
  writeDatabase(db);
  return { success: true, banks: db.banks };
});

ipcMain.handle('export:excel', async (event, { title, rows }) => {
  const { filePath } = await dialog.showSaveDialog(mainWindow, {
    title: 'Export Report to Excel',
    defaultPath: `Challan_Report_${new Date().toISOString().split('T')[0]}.xlsx`,
    filters: [{ name: 'Excel Workbook', extensions: ['xlsx'] }]
  });

  if (!filePath) return { canceled: true };

  try {
    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Report');
    XLSX.writeFile(workbook, filePath);
    return { success: true, filePath };
  } catch (err) {
    console.error('Error exporting excel:', err);
    return { error: err.message };
  }
});

ipcMain.on('print:window', async (event, options = {}) => {
  const win = BrowserWindow.fromWebContents(event.sender) || mainWindow;
  if (!win) return;
  const isLandscape = options.landscape !== undefined ? options.landscape : false;

  await win.webContents.executeJavaScript(`
    document.body.classList.add('exporting-pdf');
    if (!${isLandscape}) {
      document.body.classList.add('print-portrait');
      let st = document.getElementById('dynamic-portrait-page-style');
      if (!st) {
        st = document.createElement('style');
        st.id = 'dynamic-portrait-page-style';
        st.innerHTML = '@page { size: A4 portrait !important; margin: 0 !important; }';
        document.head.appendChild(st);
      }
    } else {
      document.body.classList.remove('print-portrait');
      const st = document.getElementById('dynamic-portrait-page-style');
      if (st) st.remove();
    }
  `).catch(() => {});

  win.webContents.print({
    silent: false,
    printBackground: true,
    landscape: isLandscape,
    pageSize: options.pageSize || 'A4',
    margins: { marginType: 'none' }
  }, () => {
    win.webContents.executeJavaScript(`
      document.body.classList.remove('exporting-pdf');
      document.body.classList.remove('print-portrait');
      const st = document.getElementById('dynamic-portrait-page-style');
      if (st) st.remove();
    `).catch(() => {});
  });
});

ipcMain.handle('db:save-bill', async (event, bill) => {
  const db = readDatabase();
  db.bills = db.bills || [];
  if (!bill.id || String(bill.id).startsWith('temp_')) {
    bill.id = 'inv_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);
  }
  const idx = db.bills.findIndex(b => b.id === bill.id);
  if (idx >= 0) {
    // Existing bill — just update fields, do NOT touch nextInvoiceNo
    db.bills[idx] = { ...db.bills[idx], ...bill, updatedAt: new Date().toISOString() };
  } else {
    // New bill — add to list and conditionally advance nextInvoiceNo
    bill.createdAt = bill.createdAt || new Date().toISOString();
    db.bills.unshift(bill);

    // Only auto-increment if the new invoice number is ahead of current nextInvoiceNo
    if (bill.invoiceNo) {
      const match = String(bill.invoiceNo).match(/(INV-?)(\d+)/i);
      if (match) {
        const prefix = match[1];
        const num = parseInt(match[2], 10);
        if (!isNaN(num)) {
          const nextNum = (num + 1).toString().padStart(match[2].length, '0');
          const candidateNext = `${prefix}${nextNum}`;
          const currentNext = db.settings.nextInvoiceNo || '';
          const curMatch = String(currentNext).match(/(INV-?)(\d+)/i);
          const curNum = curMatch ? parseInt(curMatch[2], 10) : 0;
          if (num + 1 > curNum) {
            db.settings.nextInvoiceNo = candidateNext;
          }
        }
      }
    }
  }

  writeDatabase(db);
  return { success: true, bill, nextInvoiceNo: db.settings.nextInvoiceNo };
});

ipcMain.handle('db:save-bills', async (event, billsArray) => {
  const db = readDatabase();
  db.bills = db.bills || [];
  (billsArray || []).forEach(bill => {
    if (!bill.id || String(bill.id).startsWith('temp_')) {
      bill.id = 'inv_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);
    }
    const idx = db.bills.findIndex(b => b.id === bill.id);
    if (idx >= 0) {
      // Existing bill — update only, do NOT touch nextInvoiceNo
      db.bills[idx] = { ...db.bills[idx], ...bill, updatedAt: new Date().toISOString() };
    } else {
      // New bill — add and conditionally advance nextInvoiceNo
      bill.createdAt = bill.createdAt || new Date().toISOString();
      db.bills.unshift(bill);

      if (bill.invoiceNo) {
        const match = String(bill.invoiceNo).match(/(INV-?)(\d+)/i);
        if (match) {
          const prefix = match[1];
          const num = parseInt(match[2], 10);
          if (!isNaN(num)) {
            const nextNum = (num + 1).toString().padStart(match[2].length, '0');
            const candidateNext = `${prefix}${nextNum}`;
            const currentNext = db.settings.nextInvoiceNo || '';
            const curMatch = String(currentNext).match(/(INV-?)(\d+)/i);
            const curNum = curMatch ? parseInt(curMatch[2], 10) : 0;
            if (num + 1 > curNum) {
              db.settings.nextInvoiceNo = candidateNext;
            }
          }
        }
      }
    }
  });

  writeDatabase(db);
  return { success: true, count: billsArray.length, nextInvoiceNo: db.settings.nextInvoiceNo };
});

ipcMain.handle('db:delete-bill', async (event, id) => {
  const db = readDatabase();
  db.bills = (db.bills || []).filter(b => b.id !== id);
  writeDatabase(db);
  return { success: true };
});

ipcMain.handle('db:save-customer-profile', async (event, { name, profile }) => {
  const db = readDatabase();
  db.customerProfiles = db.customerProfiles || {};
  db.customerProfiles[name] = {
    ...(db.customerProfiles[name] || {}),
    ...profile,
    updatedAt: new Date().toISOString()
  };
  writeDatabase(db);
  return { success: true, customerProfiles: db.customerProfiles };
});

ipcMain.handle('export:pdf', async (event, options) => {
  const defaultFileName = (options && options.fileName)
    ? options.fileName
    : `Challan_Report_${new Date().toISOString().split('T')[0]}.pdf`;

  const { filePath } = await dialog.showSaveDialog(mainWindow, {
    title: 'Save Report as PDF',
    defaultPath: defaultFileName,
    filters: [{ name: 'PDF Document', extensions: ['pdf'] }]
  });

  if (!filePath) return { canceled: true };

  try {
    const isLandscape = options && options.landscape !== undefined ? options.landscape : true;

    // Suppress all scrollbars and freeze preview during export
    await mainWindow.webContents.executeJavaScript(`
      document.body.classList.add('exporting-pdf');
      if (!${isLandscape}) {
        document.body.classList.add('print-portrait');
        let st = document.getElementById('dynamic-portrait-page-style');
        if (!st) {
          st = document.createElement('style');
          st.id = 'dynamic-portrait-page-style';
          st.innerHTML = '@page { size: A4 portrait !important; margin: 0 !important; }';
          document.head.appendChild(st);
        }
      } else {
        document.body.classList.remove('print-portrait');
        const st = document.getElementById('dynamic-portrait-page-style');
        if (st) st.remove();
      }
    `).catch(() => {});

    // Ensure DOM layout and styles settle before snapshotting
    await new Promise(resolve => setTimeout(resolve, 150));

    const data = await mainWindow.webContents.printToPDF({
      landscape: isLandscape,
      displayHeaderFooter: false,
      printBackground: true,
      pageSize: 'A4',
      preferCSSPageSize: true,
      margins: {
        marginType: 'none'
      }
    });

    await mainWindow.webContents.executeJavaScript(`
      document.body.classList.remove('exporting-pdf');
      document.body.classList.remove('print-portrait');
      const st = document.getElementById('dynamic-portrait-page-style');
      if (st) st.remove();
    `).catch(() => {});

    fs.writeFileSync(filePath, data);
    return { success: true, filePath };
  } catch (err) {
    console.error('Error generating PDF:', err);
    try {
      await mainWindow.webContents.executeJavaScript(`
        document.body.classList.remove('exporting-pdf');
        document.body.classList.remove('print-portrait');
        const st = document.getElementById('dynamic-portrait-page-style');
        if (st) st.remove();
      `).catch(() => {});
    } catch (_) {}
    return { error: err.message };
  }
});

ipcMain.handle('dialog:save-backup', async () => {
  const db = readDatabase();
  const { filePath } = await dialog.showSaveDialog(mainWindow, {
    title: 'Backup Database',
    defaultPath: `Challan_Database_Backup_${new Date().toISOString().split('T')[0]}.json`,
    filters: [{ name: 'JSON Backup', extensions: ['json'] }]
  });

  if (!filePath) return { canceled: true };

  try {
    fs.writeFileSync(filePath, JSON.stringify(db, null, 2), 'utf-8');
    return { success: true, filePath };
  } catch (err) {
    return { error: err.message };
  }
});

ipcMain.handle('dialog:restore-backup', async () => {
  const { filePaths } = await dialog.showOpenDialog(mainWindow, {
    title: 'Restore Database',
    filters: [{ name: 'JSON Backup', extensions: ['json'] }],
    properties: ['openFile']
  });

  if (!filePaths || filePaths.length === 0) return { canceled: true };

  try {
    const raw = fs.readFileSync(filePaths[0], 'utf-8');
    const parsed = JSON.parse(raw);
    if (!parsed.challans || !Array.isArray(parsed.challans)) {
      throw new Error('Invalid backup file format');
    }
    writeDatabase(parsed);
    return { success: true };
  } catch (err) {
    return { error: err.message };
  }
});
