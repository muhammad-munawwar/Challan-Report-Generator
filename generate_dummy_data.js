const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, 'data', 'database.json');
const distDbPath = path.join(__dirname, 'dist', 'Challan Manager-win32-x64', 'data', 'database.json');

// Read existing DB
let existingDb = {
  settings: {
    companyName: "M.P. TEXTILE INDUSTRY",
    subtitle: "SERVING THE TEXTILE INDUSTRY SINCE 1945",
    documentTitle: "DELIVERY CHALLAN / GATE PASS",
    address: "Industrial Area, Karachi, Pakistan",
    phone: "021-36993159 / 36991224",
    defaultPreparedBy: "Muhammad Munawwar",
    nextSerial: "0750"
  },
  customers: [
    "Adil Bhai (عادل بھائی)",
    "Billal Bhai",
    "Acer Bhai",
    "SS",
    "N-I PRINTER",
    "Sail Imperx",
    "Al-Karam Textile",
    "Gul Ahmed Garments",
    "Lucky Textile Mills"
  ],
  challans: [],
  suppliers: [
    "Crown Inks & Chemicals",
    "Pak Paper Mart",
    "Al-Madina Fabrics",
    "Karachi Screen Supplies",
    "Bismillah Dyes & Chemicals",
    "Rehman Sublimation Papers"
  ],
  supplierEntries: []
};

if (fs.existsSync(dbPath)) {
  try {
    const raw = fs.readFileSync(dbPath, 'utf8');
    const parsed = JSON.parse(raw);
    existingDb.settings = { ...existingDb.settings, ...(parsed.settings || {}) };
    if (parsed.customers && parsed.customers.length) {
      existingDb.customers = Array.from(new Set([...existingDb.customers, ...parsed.customers]));
    }
    if (parsed.suppliers && parsed.suppliers.length) {
      existingDb.suppliers = Array.from(new Set([...existingDb.suppliers, ...parsed.suppliers]));
    }
  } catch (err) {
    console.error('Error reading existing db:', err);
  }
}

// Customers Pool
const customers = existingDb.customers;

// Suppliers Pool
const suppliers = existingDb.suppliers;

// Challan Data Catalogs
const designs = [
  "ESSENTIAL 1980", "LOS ANGELES VIBES", "SCIENTIFIC - Well", "IT (Big + Small sticker)",
  "PANDA APPAREL", "BROOKLYN ATHLETICS", "VINTAGE MOTOR RACING", "URBAN DENIM CO",
  "SUMMER PARADISE", "CALIFORNIA GOLDEN", "PACIFIC SURF CLUB", "TOKYO OVERSIZED",
  "NEW YORK CITY 90S", "NAVY SPORTS WEAR", "CHICAGO BULLS PRINT", "AERO DRI-FIT 07"
];

const items = [
  "Ready Garment", "Fabric Cut Pieces", "H.D TRANSFER", "LABEL", "T-Shirts 100% Cotton",
  "Hoodies 3-Thread Fleece", "Polo Shirts Pique", "Sports Jersey Interlock", "Trouser French Terry"
];

const styleNos = [
  "E-D", "HSS-40", "KP-4368", "30/9/26", "ST-102", "URB-89", "NYC-55", "VNT-2025", "GL-901", "DS-312"
];

const colours = [
  "1-Black", "2-White", "3-Navy Blue", "4-Heather Grey", "5-Olive Green", "6-Maroon", "7-Charcoal"
];

const processes = [
  "Printing Heat Transfer",
  "Direct Print",
  "Printing Heat Transfer",
  "Other / Sticker / Return"
];

const preparedByList = ["Muhammad Munawwar", "MA", "Zaheer", "Store Incharge"];

// Helper to format date YYYY-MM-DD
function formatDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// Generate dates from 2025-01-05 to 2026-10-02
const generatedChallans = [];
let serialCounter = 650;

// Generate 2 to 4 challans every month from Jan 2025 to Sep 2026
const startDate = new Date(2025, 0, 5);
const endDate = new Date(2026, 9, 2); // Oct 2, 2026

let curr = new Date(startDate);
while (curr <= endDate) {
  // 1 to 2 entries per week
  const dateStr = formatDate(curr);
  const cust = customers[Math.floor(Math.random() * customers.length)];
  const proc = processes[Math.floor(Math.random() * processes.length)];
  const design = designs[Math.floor(Math.random() * designs.length)];
  const item = items[Math.floor(Math.random() * items.length)];
  const style = styleNos[Math.floor(Math.random() * styleNos.length)];
  const col = colours[Math.floor(Math.random() * colours.length)];
  const prep = preparedByList[Math.floor(Math.random() * preparedByList.length)];
  
  const isSet = Math.random() > 0.4;
  const baseQty = (Math.floor(Math.random() * 20) + 5) * 100; // 500 to 2500
  const ratePerUnit = Math.floor(Math.random() * 25) + 15; // 15 to 40 Rs
  const totalAmt = Math.random() > 0.3 ? baseQty * ratePerUnit : 0;
  
  const serialStr = String(serialCounter++).padStart(4, '0');
  
  const challanObj = {
    id: `ch_${serialStr}_${Date.parse(curr)}`,
    serialNo: serialStr,
    challanNo: Math.random() > 0.4 ? `CH-${Math.floor(Math.random() * 900) + 100}` : "",
    date: dateStr,
    time: `${Math.floor(Math.random() * 8) + 10}:00 ${Math.random() > 0.5 ? 'AM' : 'PM'}`,
    customer: cust,
    processType: proc,
    otherProcess: proc === "Other / Sticker / Return" ? "Sticker Printing" : "",
    yourChallanNo: Math.random() > 0.6 ? `YC-${Math.floor(Math.random() * 8000) + 1000}` : "",
    styleNo: style,
    design: design,
    item: item,
    bodyColour: col,
    quantityMode: isSet ? "sets" : "sizes",
    sizes: isSet ? {} : {
      "S": Math.floor(baseQty * 0.2),
      "M": Math.floor(baseQty * 0.3),
      "L": Math.floor(baseQty * 0.3),
      "XL": Math.floor(baseQty * 0.2)
    },
    items: isSet ? [
      { name: "1 - Front Print", qty: baseQty / 2, unit: "Pcs" },
      { name: "2 - Back Print", qty: baseQty / 2, unit: "Pcs" }
    ] : [],
    totalQuantity: baseQty,
    quantityUnit: isSet ? "Set" : "Pcs",
    amount: totalAmt,
    remarks: Math.random() > 0.4 ? `Lot #${Math.floor(Math.random() * 50) + 1}, Packed in ${Math.floor(Math.random() * 5) + 1} Bags` : "",
    preparedBy: prep,
    vehicleNo: Math.random() > 0.5 ? `KHI-${Math.floor(Math.random() * 9000) + 1000}` : "",
    receivedBy: "",
    createdAt: `${dateStr}T10:00:00.000Z`
  };

  generatedChallans.push(challanObj);

  // Advance 9 to 14 days
  curr.setDate(curr.getDate() + Math.floor(Math.random() * 5) + 9);
}

// Supplier Transactions Catalog
const supplierProducts = {
  "Crown Inks & Chemicals": [
    { name: "Plastisol White Ink", unit: "KG", rate: 1450 },
    { name: "Plastisol Black High-Density", unit: "KG", rate: 1600 },
    { name: "Rubber Paste Transparent", unit: "KG", rate: 950 },
    { name: "Eco Solvent Cleaning Thinner", unit: "Liters", rate: 550 },
    { name: "Table Adhesive Glue", unit: "KG", rate: 680 }
  ],
  "Pak Paper Mart": [
    { name: "Sublimation Transfer Paper 100 GSM", unit: "Rolls", rate: 4200 },
    { name: "Silicone Release Paper Sheet 16x24", unit: "Cartons", rate: 7800 },
    { name: "Butter Paper Rolls 44 inch", unit: "Rolls", rate: 3200 },
    { name: "Heat Resistant Kraft Paper", unit: "Rolls", rate: 2900 }
  ],
  "Al-Madina Fabrics": [
    { name: "Polyester Micro Interlock Fabric", unit: "KG", rate: 1150 },
    { name: "Single Jersey 100% Cotton 180 GSM", unit: "KG", rate: 1400 },
    { name: "Terry Fleece 300 GSM Grey Melange", unit: "KG", rate: 1650 },
    { name: "Rib 1x1 Cotton Lycra", unit: "KG", rate: 1250 }
  ],
  "Karachi Screen Supplies": [
    { name: "Screen Mesh 120T Polyester", unit: "Meters", rate: 850 },
    { name: "Screen Mesh 77T Yellow", unit: "Meters", rate: 750 },
    { name: "Squeegee Rubber 75 Shore Blade", unit: "Meters", rate: 1200 },
    { name: "Photo Emulsion Blue Plus Sensitizer", unit: "KG", rate: 1850 }
  ],
  "Bismillah Dyes & Chemicals": [
    { name: "Disperse Dyes Royal Blue", unit: "KG", rate: 2400 },
    { name: "Pigment Red Violet Booster", unit: "KG", rate: 1950 },
    { name: "Fixer / Cross Linker 101", unit: "KG", rate: 1100 }
  ],
  "Rehman Sublimation Papers": [
    { name: "Quick-Dry Sublimation Paper 90 GSM", unit: "Rolls", rate: 3800 },
    { name: "Thermal Transfer Protective Paper", unit: "Rolls", rate: 2600 }
  ]
};

const generatedSupplierEntries = [];
let supTimestamp = Date.parse("2025-01-10T09:00:00.000Z");

// Generate realistic transactions per supplier from Jan 2025 to Sep 2026
suppliers.forEach(supplier => {
  const prods = supplierProducts[supplier] || [
    { name: "General Printing Supplies", unit: "KG", rate: 1000 }
  ];

  let simDate = new Date(2025, 0, 10);
  let pendingBalance = 0;

  while (simDate <= endDate) {
    const dateStr = formatDate(simDate);

    // 1. Goods Inward Entry
    const prod = prods[Math.floor(Math.random() * prods.length)];
    const qty = (Math.floor(Math.random() * 8) + 2) * (prod.unit === 'Rolls' || prod.unit === 'Cartons' ? 5 : 25);
    const totalAmt = qty * prod.rate;
    pendingBalance += totalAmt;

    const inwardId = `sup_${supTimestamp++}`;
    generatedSupplierEntries.push({
      id: inwardId,
      entryType: "inward",
      supplierName: supplier,
      date: dateStr,
      billNo: `INV-${Math.floor(Math.random() * 8000) + 1000}`,
      productName: prod.name,
      quantity: qty,
      unit: prod.unit,
      customUnit: "",
      rate: prod.rate,
      totalAmount: totalAmt,
      paidAmount: 0,
      paymentMode: "Cash",
      receiptNo: "",
      remarks: `Gate Pass Inward GP-${Math.floor(Math.random() * 900) + 100}`,
      createdAt: `${dateStr}T09:30:00.000Z`
    });

    // 2. Subsequent Payment (7 to 15 days later)
    if (pendingBalance > 0 && Math.random() > 0.25) {
      const payDate = new Date(simDate);
      payDate.setDate(payDate.getDate() + Math.floor(Math.random() * 8) + 7);
      if (payDate <= endDate) {
        const payDateStr = formatDate(payDate);
        const paymentModes = ["Bank Transfer", "Cheque", "Cash", "Online"];
        const mode = paymentModes[Math.floor(Math.random() * paymentModes.length)];
        
        // Pay 60% to 100% of pending balance
        const payAmount = Math.round((pendingBalance * (Math.random() * 0.4 + 0.6)) / 1000) * 1000;
        pendingBalance -= payAmount;

        const payId = `sup_${supTimestamp++}`;
        generatedSupplierEntries.push({
          id: payId,
          entryType: "payment",
          supplierName: supplier,
          date: payDateStr,
          billNo: "",
          productName: `Payment (${mode})`,
          quantity: 0,
          unit: "",
          customUnit: "",
          rate: 0,
          totalAmount: 0,
          paidAmount: payAmount,
          paymentMode: mode,
          receiptNo: mode === "Cheque" ? `CHQ-${Math.floor(Math.random() * 890000) + 100000}` : `REF-${Math.floor(Math.random() * 890000) + 100000}`,
          remarks: `Payment cleared against account khata`,
          createdAt: `${payDateStr}T14:30:00.000Z`
        });
      }
    }

    // Next purchase in 25 to 45 days
    simDate.setDate(simDate.getDate() + Math.floor(Math.random() * 20) + 25);
  }
});

// Sort challans newest first (standard for order lists)
generatedChallans.sort((a, b) => new Date(b.date) - new Date(a.date));

// Sort supplier entries chronologically or by date descending
generatedSupplierEntries.sort((a, b) => new Date(b.date) - new Date(a.date));

const finalDb = {
  settings: {
    ...existingDb.settings,
    nextSerial: String(serialCounter).padStart(4, '0')
  },
  customers: customers,
  challans: generatedChallans,
  suppliers: suppliers,
  supplierEntries: generatedSupplierEntries
};

// Write to data/database.json
fs.writeFileSync(dbPath, JSON.stringify(finalDb, null, 2), 'utf8');
console.log(`Saved ${generatedChallans.length} challans and ${generatedSupplierEntries.length} supplier entries to: ${dbPath}`);

// If dist exists, write there as well
const distDir = path.dirname(distDbPath);
if (fs.existsSync(distDir)) {
  fs.writeFileSync(distDbPath, JSON.stringify(finalDb, null, 2), 'utf8');
  console.log(`Also saved to packaged dist DB: ${distDbPath}`);
} else {
  fs.mkdirSync(distDir, { recursive: true });
  fs.writeFileSync(distDbPath, JSON.stringify(finalDb, null, 2), 'utf8');
  console.log(`Created dist dir and saved DB: ${distDbPath}`);
}
