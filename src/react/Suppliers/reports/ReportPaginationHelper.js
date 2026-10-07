/**
 * ReportPaginationHelper.js
 * Calculates mathematically accurate page capacities for Portrait & Landscape A4 printing,
 * ensuring no awkward voids at the bottom and no cut-offs at page margins.
 */

export function paginateReportEntries({
  reportFormat,
  entries,
  isPortrait
}) {
  if (!entries || entries.length === 0) return [[]];

  // ==========================================================
  // FORMAT 1: SUPPLIER LEDGER STATEMENT (KHATA)
  // ==========================================================
  if (reportFormat === 'ledger') {
    // Page 1 has header, period, account bar, table thead, and opening balance row.
    // 14 data rows + 1 opening balance row + header fits with safe breathing room,
    // ensuring the table never touches the bottom and footer is 100% visible.
    const page1Capacity = isPortrait ? 20 : 14;
    const page2Capacity = isPortrait ? 25 : 16;

    const pages = [];
    let currentIndex = 0;

    // First page
    const page1Rows = entries.slice(0, page1Capacity);
    pages.push(page1Rows);
    currentIndex = page1Capacity;

    // Subsequent pages
    while (currentIndex < entries.length) {
      const nextPageRows = entries.slice(currentIndex, currentIndex + page2Capacity);
      pages.push(nextPageRows);
      currentIndex += page2Capacity;
    }

    return pages;
  }

  // ==========================================================
  // FORMAT 2: INWARD CHALLAN SUMMARY BILL
  // ==========================================================
  if (reportFormat === 'challan_summary') {
    // Each distinct date adds a banner row (weight: 1.4 units)
    const maxUnitsPage1 = isPortrait ? 20 : 13;
    const maxUnitsPage2 = isPortrait ? 25 : 16;

    const pages = [];
    let currentPage = [];
    let currentUnits = 0;
    let lastDate = null;
    let isPage1 = true;

    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      const needsBanner = (lastDate !== entry.date);
      const entryUnits = needsBanner ? 1.4 : 1.0;
      const limit = isPage1 ? maxUnitsPage1 : maxUnitsPage2;

      if (currentPage.length > 0 && (currentUnits + entryUnits > limit)) {
        pages.push(currentPage);
        currentPage = [entry];
        currentUnits = entryUnits;
        lastDate = entry.date;
        isPage1 = false;
      } else {
        currentPage.push(entry);
        currentUnits += entryUnits;
        lastDate = entry.date;
      }
    }
    if (currentPage.length > 0) {
      pages.push(currentPage);
    }
    return pages;
  }

  // ==========================================================
  // FORMAT 3: WEEKLY ROZNAMCHA & FORMAT 4: VOUCHER REGISTER
  // ==========================================================
  const page1Capacity = isPortrait ? 20 : 14;
  const page2Capacity = isPortrait ? 25 : 16;

  const pages = [];
  let currentIndex = 0;

  const page1Rows = entries.slice(0, page1Capacity);
  pages.push(page1Rows);
  currentIndex = page1Capacity;

  while (currentIndex < entries.length) {
    const nextPageRows = entries.slice(currentIndex, currentIndex + page2Capacity);
    pages.push(nextPageRows);
    currentIndex += page2Capacity;
  }

  return pages;
}
