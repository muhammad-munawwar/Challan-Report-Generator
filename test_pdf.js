const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

app.commandLine.appendSwitch('disable-gpu-cache');
app.commandLine.appendSwitch('no-sandbox');

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    show: false,
    width: 1360,
    height: 900,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  await win.loadFile(path.join(__dirname, 'src', 'index.html'));
  
  // Wait 2 seconds for react to render
  await new Promise(r => setTimeout(r, 2000));

  // Navigate to Reports tab and click Print Preview
  await win.webContents.executeJavaScript(`
    // Switch to Reports tab
    const btns = Array.from(document.querySelectorAll('button'));
    const reportsBtn = btns.find(b => b.textContent.includes('Reports & Print'));
    if (reportsBtn) reportsBtn.click();
  `);

  await new Promise(r => setTimeout(r, 1000));

  await win.webContents.executeJavaScript(`
    // Click Print Preview button
    const btns = Array.from(document.querySelectorAll('button'));
    const previewBtn = btns.find(b => b.textContent.includes('Print Preview'));
    if (previewBtn) previewBtn.click();
  `);

  await new Promise(r => setTimeout(r, 1500));

  // Check how many .a4-landscape-page are rendered
  const pageCountInDom = await win.webContents.executeJavaScript(`
    document.querySelectorAll('.a4-landscape-page').length;
  `);

  console.log('Page elements found in DOM:', pageCountInDom);

  // Generate PDF
  const pdfData = await win.webContents.printToPDF({
    landscape: true,
    displayHeaderFooter: false,
    printBackground: true,
    pageSize: 'A4',
    preferCSSPageSize: true,
    margins: { marginType: 'none' }
  });

  const testPdfPath = path.join(__dirname, 'test_output.pdf');
  fs.writeFileSync(testPdfPath, pdfData);
  console.log('Test PDF written, byte size:', pdfData.length);

  // Count /Type /Page in PDF binary
  const pdfString = pdfData.toString('binary');
  const matches = pdfString.match(/\/Type\s*\/Page\b/g);
  console.log('PDF /Page count in output file:', matches ? matches.length : 'unknown');

  app.quit();
});
