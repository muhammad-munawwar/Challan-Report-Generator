const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const ExcelJS = require('exceljs');
const JSZip = require('jszip');
const { autoUpdater } = require('electron-updater');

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
    title: "Vantix ChallanFlow — By Vantix Dev",
    icon: path.join(__dirname, 'assets', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true
    },
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#ffffff',
      symbolColor: '#0f172a',
      height: 40
    },
    autoHideMenuBar: true
  });
  mainWindow.setMenuBarVisibility(false);

  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));

  // Enable DevTools toggle (F12 or Ctrl+Shift+I) in both Dev and Production
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (
      input.key === 'F12' ||
      (input.control && input.shift && input.key.toLowerCase() === 'i')
    ) {
      mainWindow.webContents.toggleDevTools();
      event.preventDefault();
    }
  });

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

ipcMain.handle('export:excel', async (event, options = {}) => {
  const {
    title = 'Challan_Report',
    sheetName = 'Report',
    rows = [],
    columnConfigs = [],
    columnWidths = {}
  } = options || {};

  if (!rows || !Array.isArray(rows) || rows.length === 0) {
    return { success: false, error: 'No data to export!' };
  }

  const cleanTitle = String(title || 'Challan_Report').replace(/[^a-zA-Z0-9_-]/g, '_');
  const defaultFileName = `${cleanTitle}_${new Date().toISOString().split('T')[0]}.xlsx`;

  const { filePath, canceled } = await dialog.showSaveDialog(mainWindow, {
    title: 'Export Report to Excel',
    defaultPath: defaultFileName,
    filters: [{ name: 'Excel Workbook (*.xlsx)', extensions: ['xlsx'] }]
  });

  if (canceled || !filePath) {
    return { canceled: true };
  }

  try {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Challan Manager';
    workbook.lastModifiedBy = 'Challan Manager';
    workbook.created = new Date();
    workbook.modified = new Date();

    const safeSheetName = String(sheetName || 'Report').substring(0, 31).replace(/[:\\\/\?\*\[\]]/g, '_');
    const worksheet = workbook.addWorksheet(safeSheetName, {
      views: [{ state: 'frozen', ySplit: 1 }]
    });

    // 1. Determine headers from columnConfigs or first row keys
    let headers = [];
    if (Array.isArray(columnConfigs) && columnConfigs.length > 0) {
      headers = columnConfigs.map(c => c.header || c.key || c.name);
    } else {
      headers = Object.keys(rows[0] || {});
    }

    // 2. Build column configuration map
    const colMap = {};
    if (Array.isArray(columnConfigs)) {
      columnConfigs.forEach(c => {
        const key = c.header || c.key || c.name;
        if (key) colMap[key] = c;
      });
    }

    // Helper to safely parse dates into Date objects for Excel without timezone shift
    const parseDateSafely = (val) => {
      if (!val) return null;
      if (val instanceof Date) return val;
      const str = String(val).trim();
      const m1 = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
      if (m1) {
        return new Date(Date.UTC(parseInt(m1[1], 10), parseInt(m1[2], 10) - 1, parseInt(m1[3], 10), 12, 0, 0));
      }
      const m2 = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
      if (m2) {
        return new Date(Date.UTC(parseInt(m2[3], 10), parseInt(m2[2], 10) - 1, parseInt(m2[1], 10), 12, 0, 0));
      }
      const d = new Date(str);
      if (!isNaN(d.getTime())) return d;
      return null;
    };

    // 3. Prepare row values matrix for addTable
    const tableDataRows = rows.map(r => {
      return headers.map(h => {
        const val = r[h];
        if (val === null || val === undefined) return '';

        const cfg = colMap[h];

        // Date Column handling
        const isDateCol = h === 'Date' || cfg?.type === 'date' || (cfg?.numFmt && /yy/i.test(cfg.numFmt));
        if (isDateCol && val) {
          const parsedDate = parseDateSafely(val);
          if (parsedDate) return parsedDate;
        }

        // Numeric Column handling (Serial No, #, Amounts)
        const isNumeric = h === 'Serial No' ||
          h === '#' ||
          cfg?.type === 'number' ||
          h === 'Amount (Rs.)' ||
          (cfg && cfg.numFmt && !/yy/i.test(cfg.numFmt)) ||
          h.toLowerCase().includes('amount') ||
          h.toLowerCase().includes('debit') ||
          h.toLowerCase().includes('credit') ||
          h.toLowerCase().includes('balance');

        if (isNumeric && val !== '' && !isNaN(val)) {
          return Number(val);
        }
        return val;
      });
    });

    // 4. Create safe alphanumeric Table Name (Excel requires valid identifier without spaces/special chars)
    let safeTableName = ('T_' + cleanTitle).replace(/[^a-zA-Z0-9_]/g, '_');
    if (safeTableName.length > 30) safeTableName = safeTableName.substring(0, 30);
    safeTableName = `${safeTableName}_${Date.now()}`;

    // 5. Add Excel Table covering header and data rows with filter buttons & striped row style
    worksheet.addTable({
      name: safeTableName,
      ref: 'A1',
      headerRow: true,
      totalsRow: false,
      style: {
        theme: 'TableStyleMedium2',
        showRowStripes: false,
        showColumnStripes: false
      },
      columns: headers.map(name => ({ name, filterButton: true })),
      rows: tableDataRows
    });

    // 6. Set custom column widths (from columnWidths or columnConfigs, with smart fallback)
    headers.forEach((h, idx) => {
      const col = worksheet.getColumn(idx + 1);
      const customWidth = columnWidths[h] || colMap[h]?.width;
      if (customWidth && Number(customWidth) > 0) {
        col.width = Number(customWidth);
      } else {
        let maxLen = h.length;
        for (let i = 0; i < Math.min(rows.length, 50); i++) {
          const v = rows[i][h];
          if (v) {
            const strLen = String(v).split('\n')[0].length;
            if (strLen > maxLen) maxLen = strLen;
          }
        }
        col.width = Math.min(Math.max(maxLen + 4, 12), 45);
      }
    });

    // 7. Style Header Row (Row 1): Dark blue #1E3A8A, bold white text, center/middle, wrapText, borders
    const headerRow = worksheet.getRow(1);
    headerRow.height = 28;
    headerRow.eachCell({ includeEmpty: true }, (cell) => {
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF1E3A8A' }
      };
      cell.font = {
        name: 'Segoe UI',
        size: 13,
        bold: true,
        color: { argb: 'FFFFFFFF' }
      };
      cell.alignment = {
        vertical: 'middle',
        horizontal: 'center',
        wrapText: true
      };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        bottom: { style: 'medium', color: { argb: 'FF0F172A' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
      };
    });

    // 8. Style Data Cells (Rows 2 to rows.length + 1): borders, alignment, currency formatting, wrapText
    const totalRows = rows.length;
    for (let r = 2; r <= totalRows + 1; r++) {
      const row = worksheet.getRow(r);
      row.height = 40;

      row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        const header = headers[colNumber - 1];
        const cfg = colMap[header] || {};

        // Clean cell borders
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
        };

        // Font
        cell.font = {
          name: 'Segoe UI',
          size: 13,
          color: { argb: 'FF1E293B' }
        };

        // Formatting & alignment rules
        const isDateCol = header === 'Date' || cfg?.type === 'date' || (cfg?.numFmt && /yy/i.test(cfg.numFmt));
        const isSerialCol = header === 'Serial No' || (header === '#' && !cfg?.numFmt);
        const isAmountCol = header === 'Amount (Rs.)' ||
          Boolean(cfg.numFmt) ||
          cfg.align === 'right' ||
          header.toLowerCase().includes('amount') ||
          header.toLowerCase().includes('debit') ||
          header.toLowerCase().includes('credit') ||
          header.toLowerCase().includes('balance');

        const isLongTextCol = header === 'Breakdown / Details' ||
          header === 'Customer / Party' ||
          Boolean(cfg.wrapText) ||
          header.toLowerCase().includes('details') ||
          header.toLowerCase().includes('address') ||
          header.toLowerCase().includes('description');

        const isCenterCol = cfg.align === 'center' ||
          ['#', 'date', 'time', 'serial no', 'challan no', 'department', 'unit', 'style #', 'bill status', 'bill number', 'voucher #', 'type'].includes(header.toLowerCase());

        if (isDateCol) {
          cell.numFmt = cfg.numFmt || 'DD-MMM-YYYY';
          cell.alignment = {
            vertical: 'middle',
            horizontal: 'center'
          };
        } else if (isSerialCol) {
          cell.numFmt = cfg.numFmt || '0';
          cell.alignment = {
            vertical: 'middle',
            horizontal: 'center'
          };
        } else if (isAmountCol) {
          cell.numFmt = cfg.numFmt || '#,##0.00';
          cell.alignment = {
            vertical: 'middle',
            horizontal: 'right'
          };
        } else if (isLongTextCol) {
          cell.alignment = {
            vertical: 'middle',
            horizontal: cfg.align || 'left',
            wrapText: true
          };
        } else if (isCenterCol) {
          cell.alignment = {
            vertical: 'middle',
            horizontal: 'center'
          };
        } else {
          cell.alignment = {
            vertical: 'middle',
            horizontal: cfg.align || 'left'
          };
        }
      });
    }

    await workbook.xlsx.writeFile(filePath);
    return { success: true, filePath };
  } catch (err) {
    console.error('Error exporting excel:', err);
    return { success: false, error: err.message };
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

  // Global Duplicate Invoice Number Validation (checks exact match OR trailing number across all companies)
  if (bill.invoiceNo) {
    const cleanInv = String(bill.invoiceNo).trim().toUpperCase();
    const numMatch = cleanInv.match(/(\d+)$/);
    const targetNum = numMatch ? parseInt(numMatch[1], 10) : null;
    const dup = db.bills.find(b => {
      if (b.id === bill.id) return false;
      const bInv = String(b.invoiceNo || '').trim().toUpperCase();
      if (bInv === cleanInv) return true;
      if (targetNum !== null) {
        const bMatch = bInv.match(/(\d+)$/);
        if (bMatch && parseInt(bMatch[1], 10) === targetNum) return true;
      }
      return false;
    });
    if (dup) {
      return {
        success: false,
        error: `Invoice number "${bill.invoiceNo}" conflicts with existing "${dup.invoiceNo}" for ${dup.customer || 'another customer'} (${dup.invoiceDate || ''})! Duplicate invoice cannot be saved.`
      };
    }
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
      const match = String(bill.invoiceNo).match(/^(.*?)(\d+)$/i);
      if (match) {
        const prefix = match[1];
        const num = parseInt(match[2], 10);
        if (!isNaN(num)) {
          const nextNum = (num + 1).toString();
          const candidateNext = `${prefix}${nextNum}`;
          const currentNext = db.settings.nextInvoiceNo || '';
          const curMatch = String(currentNext).match(/^(.*?)(\d+)$/i);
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

  // Global Duplicate Invoice Number Validation for entire batch (exact match OR trailing number)
  for (let i = 0; i < (billsArray || []).length; i++) {
    const bill = billsArray[i];
    if (bill.invoiceNo) {
      const cleanInv = String(bill.invoiceNo).trim().toUpperCase();
      const numMatch = cleanInv.match(/(\d+)$/);
      const targetNum = numMatch ? parseInt(numMatch[1], 10) : null;
      const isSameInvOrNum = (otherInv) => {
        const oInv = String(otherInv || '').trim().toUpperCase();
        if (oInv === cleanInv) return true;
        if (targetNum !== null) {
          const oMatch = oInv.match(/(\d+)$/);
          if (oMatch && parseInt(oMatch[1], 10) === targetNum) return true;
        }
        return false;
      };
      const dup = db.bills.find(b => b.id !== bill.id && isSameInvOrNum(b.invoiceNo));
      if (dup) {
        return {
          success: false,
          error: `Invoice number "${bill.invoiceNo}" conflicts with existing "${dup.invoiceNo}" for ${dup.customer || 'another customer'} (${dup.invoiceDate || ''})! Duplicate invoice cannot be saved.`
        };
      }
      const queueDup = billsArray.find((b, idx) => idx !== i && isSameInvOrNum(b.invoiceNo));
      if (queueDup) {
        return {
          success: false,
          error: `Duplicate invoice number "${bill.invoiceNo}" found multiple times in this batch!`
        };
      }
    }
  }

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
        const match = String(bill.invoiceNo).match(/^(.*?)(\d+)$/i);
        if (match) {
          const prefix = match[1];
          const num = parseInt(match[2], 10);
          if (!isNaN(num)) {
            const nextNum = (num + 1).toString();
            const candidateNext = `${prefix}${nextNum}`;
            const currentNext = db.settings.nextInvoiceNo || '';
            const curMatch = String(currentNext).match(/^(.*?)(\d+)$/i);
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

  // Unique Unit Validation
  const newUnit = String(profile?.unit || profile?.invoiceUnit || '').trim().toUpperCase();
  if (newUnit) {
    for (const [custName, existingProf] of Object.entries(db.customerProfiles)) {
      if (custName.trim().toLowerCase() !== String(name || '').trim().toLowerCase()) {
        const existingUnit = String(existingProf?.unit || existingProf?.invoiceUnit || '').trim().toUpperCase();
        if (existingUnit && existingUnit === newUnit) {
          return {
            success: false,
            error: `Unit code "${newUnit}" is already assigned to "${custName}". Each company must have a unique invoice unit code!`
          };
        }
      }
    }
  }

  db.customerProfiles[name] = {
    ...(db.customerProfiles[name] || {}),
    ...profile,
    unit: newUnit,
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

ipcMain.handle('export:bills-zip', async (event, payload) => {
  const defaultZipName = (payload && payload.defaultZipName)
    ? payload.defaultZipName
    : `Invoices_Separate_PDFs_${new Date().toISOString().split('T')[0]}.zip`;

  const { filePath } = await dialog.showSaveDialog(mainWindow, {
    title: 'Export Separate Invoices as ZIP',
    defaultPath: defaultZipName,
    filters: [{ name: 'ZIP Archive', extensions: ['zip'] }]
  });

  if (!filePath) return { canceled: true };

  try {
    const zip = new JSZip();

    // Setup print styles and single sheet isolation
    await mainWindow.webContents.executeJavaScript(`
      document.body.classList.add('exporting-pdf', 'exporting-single-sheet', 'print-portrait');
      let st = document.getElementById('dynamic-portrait-page-style');
      if (!st) {
        st = document.createElement('style');
        st.id = 'dynamic-portrait-page-style';
        st.innerHTML = '@page { size: A4 portrait !important; margin: 0 !important; }';
        document.head.appendChild(st);
      }
    `).catch(() => {});

    const files = (payload && payload.files) || [];
    for (let i = 0; i < files.length; i++) {
      const item = files[i];

      // Activate only this target sheet
      await mainWindow.webContents.executeJavaScript(`
        document.querySelectorAll('.invoice-sheet-container').forEach((el, idx) => {
          if (idx === ${item.sheetIndex}) {
            el.classList.add('sheet-active-export');
            el.style.display = 'block';
          } else {
            el.classList.remove('sheet-active-export');
            el.style.display = 'none';
          }
        });
      `).catch(() => {});

      // Settle layout
      await new Promise(r => setTimeout(r, 60));

      const pdfData = await mainWindow.webContents.printToPDF({
        landscape: false,
        displayHeaderFooter: false,
        printBackground: true,
        pageSize: 'A4',
        preferCSSPageSize: true,
        margins: {
          marginType: 'none'
        }
      });

      // Put into zip path: customerFolder/invoiceFolder/fileName
      const zipPath = `${item.customerFolder}/${item.invoiceFolder}/${item.fileName}`;
      zip.file(zipPath, pdfData);
    }

    // Reset styles
    await mainWindow.webContents.executeJavaScript(`
      document.body.classList.remove('exporting-pdf', 'exporting-single-sheet', 'print-portrait');
      document.querySelectorAll('.invoice-sheet-container').forEach(el => {
        el.classList.remove('sheet-active-export');
        el.style.display = '';
      });
      const st = document.getElementById('dynamic-portrait-page-style');
      if (st) st.remove();
    `).catch(() => {});

    // Generate zip buffer
    const zipBuffer = await zip.generateAsync({
      type: 'nodebuffer',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 }
    });

    fs.writeFileSync(filePath, zipBuffer);
    return { success: true, filePath, count: files.length };
  } catch (err) {
    console.error('Error generating bills ZIP:', err);
    try {
      await mainWindow.webContents.executeJavaScript(`
        document.body.classList.remove('exporting-pdf', 'exporting-single-sheet', 'print-portrait');
        document.querySelectorAll('.invoice-sheet-container').forEach(el => {
          el.classList.remove('sheet-active-export');
          el.style.display = '';
        });
        const st = document.getElementById('dynamic-portrait-page-style');
        if (st) st.remove();
      `).catch(() => {});
    } catch (_) {}
    return { error: err.message };
  }
});

ipcMain.handle('export:bills-excel', async (event, payload = {}) => {
  const { bills = [] } = payload || {};
  if (!Array.isArray(bills) || bills.length === 0) {
    return { success: false, error: 'No bills to export!' };
  }

  const defaultFileName = `Bills_Master_Export_${new Date().toISOString().split('T')[0]}.xlsx`;
  const { filePath, canceled } = await dialog.showSaveDialog(mainWindow, {
    title: 'Export Bills to Interactive Excel',
    defaultPath: defaultFileName,
    filters: [{ name: 'Excel Workbook (*.xlsx)', extensions: ['xlsx'] }]
  });

  if (canceled || !filePath) return { canceled: true };

  try {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Challan Manager';
    workbook.created = new Date();

    // --- SHEET 1: Bills (Master List with Items Length + Edit/Delete columns) ---
    const billsSheet = workbook.addWorksheet('Bills', {
      views: [{ state: 'frozen', ySplit: 1 }]
    });

    const billHeaders = [
      '#',
      'Invoice #',
      'Invoice Date',
      'Created Date',
      'Customer / Party',
      'Items',
      'Total Qty',
      'Amount (Rs.)',
      'Edit',
      'Delete'
    ];
    const billWidths = [6, 16, 15, 15, 30, 10, 14, 18, 14, 12];
    billWidths.forEach((w, idx) => {
      billsSheet.getColumn(idx + 1).width = w;
    });

    const billRows = bills.map((b, idx) => {
      const items = Array.isArray(b.items) ? b.items : [];
      const totalQty = items.reduce((s, it) => s + (parseFloat(it.quantity) || 0), 0);
      const invDate = b.invoiceDate ? new Date(b.invoiceDate) : null;
      const crtDate = b.createdAt ? new Date(b.createdAt) : null;
      return [
        idx + 1,
        b.invoiceNo || '',
        invDate && !isNaN(invDate.getTime()) ? invDate : (b.invoiceDate || ''),
        crtDate && !isNaN(crtDate.getTime()) ? crtDate : '',
        b.customer || '',
        items.length,
        totalQty,
        parseFloat(b.amount) || 0,
        { text: 'Edit / View', hyperlink: '#Invoice_Print!A1' },
        'Delete'
      ];
    });

    billsSheet.addTable({
      name: 'BillsTable',
      ref: 'A1',
      headerRow: true,
      totalsRow: false,
      style: {
        theme: 'TableStyleMedium2',
        showRowStripes: true
      },
      columns: billHeaders.map(h => ({ name: h, filterButton: true })),
      rows: billRows
    });

    // Style Header Row
    const headerRow = billsSheet.getRow(1);
    headerRow.height = 28;
    headerRow.eachCell((cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
      };
    });

    // Style Data Rows
    for (let r = 2; r <= billRows.length + 1; r++) {
      const row = billsSheet.getRow(r);
      row.height = 22;
      row.eachCell((cell, colNum) => {
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
        };
        if (colNum === 1 || colNum === 2 || colNum === 6) {
          cell.alignment = { horizontal: 'center', vertical: 'middle' };
        } else if (colNum === 3 || colNum === 4) {
          cell.numFmt = 'DD-MMM-YYYY';
          cell.alignment = { horizontal: 'center', vertical: 'middle' };
        } else if (colNum === 7) {
          cell.numFmt = '#,##0';
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
        } else if (colNum === 8) {
          cell.numFmt = '#,##0.00';
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
          cell.font = { bold: true, color: { argb: 'FF047857' } };
        } else if (colNum === 9) {
          cell.alignment = { horizontal: 'center', vertical: 'middle' };
          cell.font = { bold: true, color: { argb: 'FF1D4ED8' }, underline: true };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF6FF' } };
        } else if (colNum === 10) {
          cell.alignment = { horizontal: 'center', vertical: 'middle' };
          cell.font = { bold: true, color: { argb: 'FFDC2626' } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF2F2' } };
        } else {
          cell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
        }
      });
    }

    // --- SHEET 2: Bill_Items (All Line Items) ---
    const itemsSheet = workbook.addWorksheet('Bill_Items', {
      views: [{ state: 'frozen', ySplit: 1 }]
    });

    const itemHeaders = [
      'Invoice #',
      'Customer / Party',
      'Sr #',
      'Style / Description',
      'Quantity',
      'Unit',
      'Rate',
      'Amount (Rs.)'
    ];
    [16, 28, 8, 42, 14, 10, 14, 16].forEach((w, idx) => {
      itemsSheet.getColumn(idx + 1).width = w;
    });

    const itemRows = [];
    bills.forEach((b) => {
      const items = Array.isArray(b.items) ? b.items : [];
      if (items.length === 0) {
        itemRows.push([
          b.invoiceNo || '',
          b.customer || '',
          1,
          b.description || '-',
          parseFloat(b.quantity) || 0,
          b.unit || 'PCS',
          parseFloat(b.rate) || 0,
          parseFloat(b.amount) || 0
        ]);
      } else {
        items.forEach((it, idx) => {
          const qty = parseFloat(it.quantity) || 0;
          const rate = parseFloat(it.rate) || 0;
          itemRows.push([
            b.invoiceNo || '',
            b.customer || '',
            idx + 1,
            it.description || it.style || '-',
            qty,
            it.unit || 'PCS',
            rate,
            parseFloat(it.amount) || (qty * rate)
          ]);
        });
      }
    });

    if (itemRows.length > 0) {
      itemsSheet.addTable({
        name: 'BillItemsTable',
        ref: 'A1',
        headerRow: true,
        totalsRow: false,
        style: {
          theme: 'TableStyleMedium2',
          showRowStripes: true
        },
        columns: itemHeaders.map(h => ({ name: h, filterButton: true })),
        rows: itemRows
      });
    } else {
      itemsSheet.addRow(itemHeaders);
    }

    const itemHeaderRow = itemsSheet.getRow(1);
    itemHeaderRow.height = 26;
    itemHeaderRow.eachCell((cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
    });

    for (let r = 2; r <= itemRows.length + 1; r++) {
      const row = itemsSheet.getRow(r);
      row.eachCell((cell, colNum) => {
        if (colNum === 1 || colNum === 3 || colNum === 6) {
          cell.alignment = { horizontal: 'center', vertical: 'middle' };
        } else if (colNum === 5) {
          cell.numFmt = '#,##0';
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
        } else if (colNum === 7 || colNum === 8) {
          cell.numFmt = '#,##0.00';
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
        } else {
          cell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
        }
      });
    }

    // --- SHEET 3: Invoice_Print (A4 Printable Form linked to Bills) ---
    const printSheet = workbook.addWorksheet('Invoice_Print', {
      pageSetup: {
        paperSize: 9, // A4
        orientation: 'portrait',
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 1
      }
    });

    [6, 38, 14, 14, 18].forEach((w, idx) => {
      printSheet.getColumn(idx + 1).width = w;
    });

    printSheet.mergeCells('A1:C2');
    printSheet.getCell('A1').value = 'MODERN SCREEN PRINTING\nPlot No 58 Sector 12D North Karachi Industrial Area\n03323158939 | 202modrenprint@gmail.com';
    printSheet.getCell('A1').font = { bold: true, size: 11, color: { argb: 'FF0F172A' } };
    printSheet.getCell('A1').alignment = { vertical: 'middle', wrapText: true };
    printSheet.getRow(1).height = 28;
    printSheet.getRow(2).height = 28;

    printSheet.mergeCells('D1:E1');
    printSheet.getCell('D1').value = 'INVOICE';
    printSheet.getCell('D1').font = { bold: true, size: 20, color: { argb: 'FF1E3A8A' } };
    printSheet.getCell('D1').alignment = { horizontal: 'right', vertical: 'middle' };

    printSheet.getCell('D2').value = 'Select Invoice #:';
    printSheet.getCell('D2').font = { bold: true, size: 10 };
    printSheet.getCell('D2').alignment = { horizontal: 'right', vertical: 'middle' };

    const firstInv = bills[0]?.invoiceNo || '';
    const invCell = printSheet.getCell('E2');
    invCell.value = firstInv;
    invCell.font = { bold: true, size: 11, color: { argb: 'FF1E3A8A' } };
    invCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF6FF' } };
    invCell.alignment = { horizontal: 'center', vertical: 'middle' };
    invCell.border = {
      top: { style: 'thin' }, left: { style: 'thin' },
      bottom: { style: 'thin' }, right: { style: 'thin' }
    };
    invCell.dataValidation = {
      type: 'list',
      allowBlank: false,
      formulae: [`=Bills!$B$2:$B$${bills.length + 1}`]
    };

    printSheet.getCell('A4').value = 'Bill To:';
    printSheet.getCell('A4').font = { bold: true, size: 10, color: { argb: 'FF475569' } };
    printSheet.mergeCells('B4:C4');
    printSheet.getCell('B4').value = { formula: `IFERROR(INDEX(Bills!$E$2:$E$${bills.length + 1}, MATCH($E$2, Bills!$B$2:$B$${bills.length + 1}, 0)), "")` };
    printSheet.getCell('B4').font = { bold: true, size: 12 };

    printSheet.getCell('D4').value = 'Invoice Date:';
    printSheet.getCell('D4').font = { bold: true, size: 10 };
    printSheet.getCell('D4').alignment = { horizontal: 'right' };
    printSheet.getCell('E4').value = { formula: `IFERROR(INDEX(Bills!$C$2:$C$${bills.length + 1}, MATCH($E$2, Bills!$B$2:$B$${bills.length + 1}, 0)), "")` };
    printSheet.getCell('E4').numFmt = 'DD-MMM-YYYY';
    printSheet.getCell('E4').alignment = { horizontal: 'center' };

    // Table Header
    const pHeaders = ['#', 'Item & Description', 'Qty', 'Rate', 'Amount (Rs.)'];
    const pHeaderRow = printSheet.getRow(6);
    pHeaderRow.height = 24;
    pHeaders.forEach((h, idx) => {
      const c = pHeaderRow.getCell(idx + 1);
      c.value = h;
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
      c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
      c.alignment = { horizontal: idx === 1 ? 'left' : 'center', vertical: 'middle' };
    });

    // Populate first invoice's items as editable template rows (rows 7..21)
    const firstItems = Array.isArray(bills[0]?.items) && bills[0].items.length > 0
      ? bills[0].items
      : [{ description: bills[0]?.description || '', quantity: bills[0]?.quantity || 0, rate: bills[0]?.rate || 0 }];

    for (let i = 0; i < 15; i++) {
      const rIdx = 7 + i;
      const row = printSheet.getRow(rIdx);
      row.height = 20;
      const it = firstItems[i];
      row.getCell(1).value = i + 1;
      row.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
      row.getCell(2).value = it ? (it.description || it.style || '') : '';
      row.getCell(3).value = it ? (parseFloat(it.quantity) || 0) : null;
      row.getCell(3).numFmt = '#,##0';
      row.getCell(4).value = it ? (parseFloat(it.rate) || 0) : null;
      row.getCell(4).numFmt = '#,##0.00';
      row.getCell(5).value = { formula: `IF(AND(ISNUMBER(C${rIdx}), ISNUMBER(D${rIdx})), C${rIdx}*D${rIdx}, 0)` };
      row.getCell(5).numFmt = '#,##0.00';

      for (let c = 1; c <= 5; c++) {
        row.getCell(c).border = {
          top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
        };
      }
    }

    // Total Row
    const totalRow = printSheet.getRow(22);
    totalRow.height = 26;
    totalRow.getCell(4).value = 'Total (Rs.):';
    totalRow.getCell(4).font = { bold: true, size: 11 };
    totalRow.getCell(4).alignment = { horizontal: 'right', vertical: 'middle' };
    totalRow.getCell(5).value = { formula: 'SUM(E7:E21)' };
    totalRow.getCell(5).font = { bold: true, size: 12, color: { argb: 'FF1E3A8A' } };
    totalRow.getCell(5).numFmt = '#,##0.00';
    totalRow.getCell(5).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };

    await workbook.xlsx.writeFile(filePath);
    return { success: true, filePath, count: bills.length };
  } catch (err) {
    console.error('Error exporting bills to Excel:', err);
    return { success: false, error: err.message };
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

// --- Electron Auto-Updater (GitHub Releases) ---
autoUpdater.autoDownload = false;
autoUpdater.autoInstallOnAppQuit = true;

let isManualUpdateCheck = false;

function sendUpdateStatus(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('updater:status', payload);
  }
}

autoUpdater.on('checking-for-update', () => {
  sendUpdateStatus({ status: 'checking' });
});

autoUpdater.on('update-available', (info) => {
  isManualUpdateCheck = false;
  sendUpdateStatus({
    status: 'available',
    version: info.version,
    releaseNotes: info.releaseNotes || ''
  });
});

autoUpdater.on('update-not-available', (info) => {
  if (isManualUpdateCheck) {
    sendUpdateStatus({ status: 'not-available', version: info.version });
  }
  isManualUpdateCheck = false;
});

autoUpdater.on('download-progress', (progressObj) => {
  sendUpdateStatus({
    status: 'downloading',
    percent: Math.round(progressObj.percent || 0),
    transferred: progressObj.transferred,
    total: progressObj.total
  });
});

autoUpdater.on('update-downloaded', (info) => {
  sendUpdateStatus({
    status: 'downloaded',
    version: info.version
  });
});

autoUpdater.on('error', (err) => {
  // Only show error to UI if user manually clicked "Check for Updates"
  if (isManualUpdateCheck) {
    sendUpdateStatus({
      status: 'error',
      message: err ? err.message : 'Failed to check for updates'
    });
  }
  isManualUpdateCheck = false;
});

ipcMain.handle('app:get-version', () => app.getVersion());

ipcMain.handle('updater:check', async () => {
  if (!app.isPackaged) {
    return {
      status: 'dev-mode',
      message: 'Auto-update works in the installed production app (.exe).'
    };
  }
  try {
    isManualUpdateCheck = true;
    await autoUpdater.checkForUpdates();
    return { success: true };
  } catch (err) {
    isManualUpdateCheck = false;
    return { error: err.message };
  }
});

ipcMain.handle('updater:download', async () => {
  try {
    await autoUpdater.downloadUpdate();
    return { success: true };
  } catch (err) {
    sendUpdateStatus({ status: 'error', message: err.message });
    return { error: err.message };
  }
});

ipcMain.handle('updater:install', () => {
  autoUpdater.quitAndInstall(false, true);
});

app.whenReady().then(() => {
  if (app.isPackaged) {
    setTimeout(() => {
      autoUpdater.checkForUpdates().catch(() => {});
    }, 4000);
  }
});
