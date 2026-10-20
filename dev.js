const { spawn } = require('child_process');
const path = require('path');

console.log('\x1b[36m%s\x1b[0m', '================================================');
console.log('\x1b[32m%s\x1b[0m', '   Starting Challan Manager Dev Environment...   ');
console.log('\x1b[33m%s\x1b[0m', '   [Auto Hot-Reload & Fast Rebuild Enabled]     ');
console.log('\x1b[36m%s\x1b[0m', '================================================');


// 1. Start Tailwind CSS Watcher
const cssWatcher = spawn('npx tailwindcss -i src/css/input.css -o src/css/style.css --watch', {
  shell: true,
  stdio: 'pipe'
});

const handleTailwindOutput = (d) => {
  const msg = d.toString().trim();
  if (!msg || msg.includes('Browserslist')) return;

  if (msg.includes('Done in') || msg.includes('Rebuilding')) {
    console.log('\x1b[34m[Tailwind CSS]\x1b[0m', msg);
  } else if (msg.toLowerCase().includes('error')) {
    console.error('\x1b[31m[Tailwind Error]\x1b[0m', msg);
  } else {
    console.log('\x1b[34m[Tailwind CSS]\x1b[0m', msg);
  }
};

cssWatcher.stdout.on('data', handleTailwindOutput);
cssWatcher.stderr.on('data', handleTailwindOutput);
cssWatcher.on('error', (err) => {
  console.error('\x1b[31m[Tailwind Process Error]\x1b[0m', err.message);
});

// 2. Start esbuild Watcher
const jsWatcher = spawn('npx esbuild src/react/App.jsx --bundle --outfile=src/bundle.js --loader:.js=jsx --loader:.jsx=jsx --watch=forever', {
  shell: true,
  stdio: 'pipe'
});

jsWatcher.stdout.on('data', (d) => {
  const msg = d.toString().trim();
  if (msg) console.log('\x1b[35m[esbuild]\x1b[0m', msg);
});
jsWatcher.stderr.on('data', (d) => {
  const msg = d.toString().trim();
  if (msg) {
    if (msg.includes('[watch]') || msg.toLowerCase().includes('build finished')) {
      console.log('\x1b[35m[esbuild]\x1b[0m', msg);
    } else {
      console.error('\x1b[31m[esbuild Error]\x1b[0m', msg);
    }
  }
});
jsWatcher.on('error', (err) => {
  console.error('\x1b[31m[esbuild Process Error]\x1b[0m', err.message);
});

// Give initial build a moment before launching Electron
setTimeout(() => {
  console.log('\x1b[32m%s\x1b[0m', '[Dev Server] Launching Electron App...');
  const electronProcess = spawn('npx electron .', {
    stdio: 'inherit',
    shell: true
  });

  electronProcess.on('error', (err) => {
    console.error('\x1b[31m[Electron Process Error]\x1b[0m', err.message);
    if (err.message && err.message.includes('UNKNOWN')) {
      console.error('\x1b[33m[Hint]\x1b[0m This error is caused by Windows Smart App Control blocking unsigned node_modules binaries. Disable Smart App Control in Windows Security.');
    }
  });

  electronProcess.on('close', (code) => {
    console.log('\x1b[33m%s\x1b[0m', '[Dev Server] Electron closed. Stopping watchers...');
    cssWatcher.kill();
    jsWatcher.kill();
    process.exit(code || 0);
  });
}, 1500);

process.on('SIGINT', () => {
  cssWatcher.kill();
  jsWatcher.kill();
  process.exit(0);
});

process.on('SIGTERM', () => {
  cssWatcher.kill();
  jsWatcher.kill();
  process.exit(0);
});
