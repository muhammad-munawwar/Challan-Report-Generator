using System;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Net;
using System.Reflection;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("Vantix ChallanFlow Installer")]
[assembly: AssemblyProduct("Vantix ChallanFlow")]
[assembly: AssemblyCompany("Vantix Dev")]
[assembly: AssemblyVersion("1.0.0.0")]

namespace VantixInstaller
{
    static class Program
    {
        [STAThread]
        static void Main(string[] args)
        {
            // Force TLS 1.2 & disable slow WPAD auto-proxy detection
            ServicePointManager.SecurityProtocol = (SecurityProtocolType)3072;
            ServicePointManager.Expect100Continue = false;
            ServicePointManager.DefaultConnectionLimit = 16;
            WebRequest.DefaultWebProxy = null;

            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            bool isUninstall = false;
            string targetDir = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "Programs",
                "Vantix ChallanFlow"
            );

            foreach (string arg in args)
            {
                if (arg.Equals("--uninstall", StringComparison.OrdinalIgnoreCase))
                    isUninstall = true;
                else if (arg.StartsWith("--dir=", StringComparison.OrdinalIgnoreCase))
                    targetDir = arg.Substring(6).Trim('"');
            }

            if (isUninstall)
                Application.Run(new UninstallerForm(targetDir));
            else
                Application.Run(new InstallerForm(targetDir));
        }
    }

    public class DarkButton : Button
    {
        public Color BaseColor { get; set; }
        public Color HoverColor { get; set; }

        public DarkButton(string text, Color baseColor, Color hoverColor)
        {
            Text = text;
            BaseColor = baseColor;
            HoverColor = hoverColor;
            FlatStyle = FlatStyle.Flat;
            FlatAppearance.BorderSize = 0;
            ForeColor = Color.White;
            BackColor = baseColor;
            Font = new Font("Segoe UI", 9.5f, FontStyle.Bold);
            Cursor = Cursors.Hand;
            MouseEnter += (s, e) => { BackColor = HoverColor; };
            MouseLeave += (s, e) => { BackColor = BaseColor; };
        }
    }

    public class InstallerForm : Form
    {
        private string installDir;
        private TextBox txtPath;
        private ProgressBar progressBar;
        private Label lblStatus;
        private Label lblPercent;
        private DarkButton btnInstall;
        private DarkButton btnBrowse;
        private DarkButton btnClose;
        private CheckBox chkDesktop;
        private bool isInstalled = false;
        private string installedExePath = "";

        private const string GitHubReleasesLatest = "https://github.com/muhammad-munawwar/Challan-Report-Generator/releases/latest";

        public InstallerForm(string defaultDir)
        {
            installDir = defaultDir;
            Text = "Vantix ChallanFlow — Setup";
            Size = new Size(540, 380);
            FormBorderStyle = FormBorderStyle.None;
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Color.FromArgb(15, 23, 42); // #0F172A
            ForeColor = Color.White;

            try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }

            BuildUI();
        }

        private void BuildUI()
        {
            // Draggable top bar
            Panel topBar = new Panel { Dock = DockStyle.Top, Height = 48, BackColor = Color.FromArgb(30, 41, 59) };
            Point dragStart = Point.Empty;
            topBar.MouseDown += (s, e) => { if (e.Button == MouseButtons.Left) dragStart = e.Location; };
            topBar.MouseMove += (s, e) => { if (e.Button == MouseButtons.Left) Location = new Point(Left + e.X - dragStart.X, Top + e.Y - dragStart.Y); };

            Label lblTitle = new Label
            {
                Text = "Vantix ChallanFlow  •  Setup",
                Font = new Font("Segoe UI", 11f, FontStyle.Bold),
                ForeColor = Color.White,
                Location = new Point(18, 13),
                AutoSize = true
            };
            topBar.Controls.Add(lblTitle);

            btnClose = new DarkButton("✕", Color.FromArgb(30, 41, 59), Color.FromArgb(220, 38, 38));
            btnClose.Size = new Size(44, 48);
            btnClose.Dock = DockStyle.Right;
            btnClose.Click += (s, e) => Close();
            topBar.Controls.Add(btnClose);
            Controls.Add(topBar);

            // Subtitle
            Label lblSub = new Label
            {
                Text = "By Vantix Dev  —  Delivery Challan, Billing & Gate Pass Management",
                Font = new Font("Segoe UI", 9f),
                ForeColor = Color.FromArgb(148, 163, 184),
                Location = new Point(22, 66),
                AutoSize = true
            };
            Controls.Add(lblSub);

            // Install Path
            Label lblPath = new Label
            {
                Text = "Installation Folder:",
                Font = new Font("Segoe UI", 9f, FontStyle.Bold),
                ForeColor = Color.FromArgb(226, 232, 240),
                Location = new Point(22, 108),
                AutoSize = true
            };
            Controls.Add(lblPath);

            txtPath = new TextBox
            {
                Text = installDir,
                Location = new Point(22, 132),
                Size = new Size(396, 28),
                BackColor = Color.FromArgb(30, 41, 59),
                ForeColor = Color.White,
                BorderStyle = BorderStyle.FixedSingle,
                Font = new Font("Segoe UI", 9.5f)
            };
            Controls.Add(txtPath);

            btnBrowse = new DarkButton("Browse", Color.FromArgb(51, 65, 85), Color.FromArgb(71, 85, 105));
            btnBrowse.Location = new Point(426, 131);
            btnBrowse.Size = new Size(90, 27);
            btnBrowse.Click += (s, e) =>
            {
                using (var fbd = new FolderBrowserDialog { SelectedPath = txtPath.Text })
                {
                    if (fbd.ShowDialog() == DialogResult.OK)
                        txtPath.Text = Path.Combine(fbd.SelectedPath, "Vantix ChallanFlow");
                }
            };
            Controls.Add(btnBrowse);

            chkDesktop = new CheckBox
            {
                Text = "Create Desktop Shortcut",
                Checked = true,
                ForeColor = Color.FromArgb(203, 213, 225),
                Font = new Font("Segoe UI", 9f),
                Location = new Point(22, 174),
                AutoSize = true
            };
            Controls.Add(chkDesktop);

            // Progress
            lblStatus = new Label
            {
                Text = "Ready to install. Click Install Now to download & setup.",
                Font = new Font("Segoe UI", 9f),
                ForeColor = Color.FromArgb(148, 163, 184),
                Location = new Point(22, 225),
                Size = new Size(420, 20)
            };
            Controls.Add(lblStatus);

            lblPercent = new Label
            {
                Text = "",
                Font = new Font("Segoe UI", 9f, FontStyle.Bold),
                ForeColor = Color.FromArgb(96, 165, 250),
                Location = new Point(450, 225),
                Size = new Size(66, 20),
                TextAlign = ContentAlignment.MiddleRight
            };
            Controls.Add(lblPercent);

            progressBar = new ProgressBar
            {
                Location = new Point(22, 250),
                Size = new Size(494, 14),
                Style = ProgressBarStyle.Continuous
            };
            Controls.Add(progressBar);

            // Install / Launch Button
            btnInstall = new DarkButton("Install Now", Color.FromArgb(37, 99, 235), Color.FromArgb(29, 78, 216));
            btnInstall.Location = new Point(356, 305);
            btnInstall.Size = new Size(160, 40);
            btnInstall.Click += async (s, e) =>
            {
                if (isInstalled)
                {
                    string exe = !string.IsNullOrEmpty(installedExePath) && File.Exists(installedExePath)
                        ? installedExePath
                        : ResolveInstalledExe(txtPath.Text);
                    if (!string.IsNullOrEmpty(exe) && File.Exists(exe)) Process.Start(exe);
                    Close();
                    return;
                }
                await RunInstallAsync();
            };
            Controls.Add(btnInstall);
        }

        private async Task RunInstallAsync()
        {
            btnInstall.Enabled = false;
            btnBrowse.Enabled = false;
            txtPath.Enabled = false;
            installDir = txtPath.Text.Trim();
            Directory.CreateDirectory(installDir);

            try
            {
                lblStatus.Text = "Checking latest release on GitHub...";
                string downloadUrl = await Task.Run(() => FindBestReleaseAssetUrl());
                if (string.IsNullOrEmpty(downloadUrl))
                {
                    MessageBox.Show("No published Windows installer found on GitHub Releases.\nPlease publish a release first.", "Vantix Setup", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                    btnInstall.Enabled = true;
                    btnBrowse.Enabled = true;
                    txtPath.Enabled = true;
                    return;
                }

                string tempSetup = Path.Combine(Path.GetTempPath(), "VantixChallanFlow_Payload.exe");
                lblStatus.Text = "Downloading Vantix ChallanFlow...";

                await Task.Run(() => DownloadFileWithProgress(downloadUrl, tempSetup));

                lblStatus.Text = "Installing files silently...";
                progressBar.Style = ProgressBarStyle.Marquee;
                await Task.Run(() =>
                {
                    var psi = new ProcessStartInfo
                    {
                        FileName = tempSetup,
                        Arguments = "/S /D=" + installDir,
                        UseShellExecute = false,
                        CreateNoWindow = true
                    };
                    var p = Process.Start(psi);
                    p.WaitForExit();
                });

                try { if (File.Exists(tempSetup)) File.Delete(tempSetup); } catch { }

                installedExePath = ResolveInstalledExe(installDir);

                // Clean up duplicate shortcuts created by inner NSIS installer (e.g. old Challan Manager shortcut)
                CleanupDuplicateNsisArtifacts();

                // Copy self as custom Uninstaller (also holds the embedded Vantix icon)
                string uninstPath = Path.Combine(installDir, "Vantix-Uninstaller.exe");
                File.Copy(Application.ExecutablePath, uninstPath, true);
                RegisterUninstaller(installDir, uninstPath, installedExePath);

                if (chkDesktop.Checked && !string.IsNullOrEmpty(installedExePath))
                {
                    CreateShortcut(
                        Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "Vantix ChallanFlow.lnk"),
                        installedExePath,
                        "",
                        uninstPath
                    );
                }

                if (!string.IsNullOrEmpty(installedExePath))
                {
                    string startPrograms = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), "Vantix ChallanFlow.lnk");
                    CreateShortcut(startPrograms, installedExePath, "", uninstPath);
                }

                progressBar.Style = ProgressBarStyle.Continuous;
                progressBar.Value = 100;
                lblPercent.Text = "100%";
                lblStatus.Text = "Installation Complete!";
                lblStatus.ForeColor = Color.FromArgb(52, 211, 153);
                btnInstall.Text = "Launch App";
                btnInstall.BaseColor = Color.FromArgb(5, 150, 105);
                btnInstall.BackColor = Color.FromArgb(5, 150, 105);
                btnInstall.HoverColor = Color.FromArgb(4, 120, 87);
                btnInstall.Enabled = true;
                isInstalled = true;
            }
            catch (Exception ex)
            {
                progressBar.Style = ProgressBarStyle.Continuous;
                lblStatus.Text = "Error: " + ex.Message;
                lblStatus.ForeColor = Color.FromArgb(248, 113, 113);
                btnInstall.Enabled = true;
                btnBrowse.Enabled = true;
                txtPath.Enabled = true;
            }
        }

        private void DownloadFileWithProgress(string url, string destPath)
        {
            SetStatusSafe("Connecting to download server...");
            string resolvedUrl = url;
            long totalSize = 0;
            bool supportsRanges = false;

            HttpWebRequest probe = (HttpWebRequest)WebRequest.Create(url);
            probe.Method = "GET";
            probe.AddRange(0, 0);
            probe.UserAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64)";
            probe.Proxy = null;
            probe.AllowAutoRedirect = true;
            probe.KeepAlive = false;
            probe.Timeout = 45000;
            probe.ReadWriteTimeout = 45000;
            using (HttpWebResponse pr = (HttpWebResponse)probe.GetResponse())
            {
                resolvedUrl = pr.ResponseUri.AbsoluteUri;
                string cr = pr.Headers["Content-Range"];
                if (!string.IsNullOrEmpty(cr) && cr.Contains("/"))
                {
                    string totStr = cr.Substring(cr.IndexOf('/') + 1).Trim();
                    long parsed;
                    if (long.TryParse(totStr, out parsed) && parsed > 0)
                    {
                        totalSize = parsed;
                        supportsRanges = true;
                    }
                }
                if (totalSize <= 0) totalSize = pr.ContentLength;
                probe.Abort();
            }

            long totalDownloaded = 0;
            object lockObj = new object();
            Stopwatch sw = Stopwatch.StartNew();
            long lastReportMs = 0;
            long lastBytes = 0;
            double currentSpeedBps = 0;

            Action<long> reportProgress = (bytesJustRead) =>
            {
                long snapDownloaded;
                double snapSpeed;
                bool shouldUpdateUi = false;

                lock (lockObj)
                {
                    totalDownloaded += bytesJustRead;
                    long nowMs = sw.ElapsedMilliseconds;
                    if (nowMs - lastReportMs >= 250 || (totalSize > 0 && totalDownloaded >= totalSize))
                    {
                        double dtSec = Math.Max(0.05, (nowMs - lastReportMs) / 1000.0);
                        long deltaBytes = totalDownloaded - lastBytes;
                        currentSpeedBps = deltaBytes / dtSec;
                        lastReportMs = nowMs;
                        lastBytes = totalDownloaded;
                        shouldUpdateUi = true;
                    }
                    snapDownloaded = totalDownloaded;
                    snapSpeed = currentSpeedBps;
                }

                if (shouldUpdateUi)
                {
                    double mbDone = snapDownloaded / (1024.0 * 1024.0);
                    double mbTotal = totalSize > 0 ? totalSize / (1024.0 * 1024.0) : 0;
                    string speedText = snapSpeed >= 1024 * 1024
                        ? (snapSpeed / (1024.0 * 1024.0)).ToString("0.00") + " MB/s"
                        : (snapSpeed / 1024.0).ToString("0") + " KB/s";

                    int pct = totalSize > 0 ? (int)Math.Min(100, (snapDownloaded * 100L) / totalSize) : 0;
                    string statusMsg = totalSize > 0
                        ? string.Format("Downloading: {0:0.0} MB / {1:0.0} MB  •  {2}", mbDone, mbTotal, speedText)
                        : string.Format("Downloading: {0:0.0} MB  •  {1}", mbDone, speedText);

                    try
                    {
                        if (IsHandleCreated)
                        {
                            BeginInvoke((Action)(() =>
                            {
                                progressBar.Value = pct;
                                lblPercent.Text = pct + "%";
                                lblStatus.Text = statusMsg;
                            }));
                        }
                    }
                    catch { }
                }
            };

            if (supportsRanges && totalSize > 4 * 1024 * 1024)
            {
                int parts = 3;
                long chunkSize = totalSize / parts;
                string[] partFiles = new string[parts];
                Task[] tasks = new Task[parts];

                for (int i = 0; i < parts; i++)
                {
                    int idx = i;
                    long start = idx * chunkSize;
                    long end = (idx == parts - 1) ? (totalSize - 1) : (start + chunkSize - 1);
                    string partPath = destPath + ".part" + idx;
                    partFiles[idx] = partPath;

                    tasks[idx] = Task.Run(() =>
                    {
                        long partWritten = 0;
                        for (int attempt = 1; attempt <= 3; attempt++)
                        {
                            try
                            {
                                if (partWritten > 0)
                                {
                                    reportProgress(-partWritten);
                                    partWritten = 0;
                                }
                                HttpWebRequest req = (HttpWebRequest)WebRequest.Create(resolvedUrl);
                                req.AddRange(start, end);
                                req.UserAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64)";
                                req.Proxy = null;
                                req.AllowAutoRedirect = true;
                                req.KeepAlive = true;
                                req.Timeout = 45000;
                                req.ReadWriteTimeout = 120000;

                                using (HttpWebResponse resp = (HttpWebResponse)req.GetResponse())
                                using (Stream inStream = resp.GetResponseStream())
                                using (FileStream outStream = new FileStream(partPath, FileMode.Create, FileAccess.Write, FileShare.None, 262144))
                                {
                                    byte[] buffer = new byte[131072];
                                    int read;
                                    while ((read = inStream.Read(buffer, 0, buffer.Length)) > 0)
                                    {
                                        outStream.Write(buffer, 0, read);
                                        partWritten += read;
                                        reportProgress(read);
                                    }
                                }
                                break;
                            }
                            catch
                            {
                                if (attempt == 3) throw;
                                System.Threading.Thread.Sleep(1000);
                            }
                        }
                    });
                }

                try
                {
                    Task.WaitAll(tasks);
                }
                catch (AggregateException ae)
                {
                    throw ae.InnerExceptions[0];
                }

                SetStatusSafe("Combining downloaded parts...");
                using (FileStream finalOut = new FileStream(destPath, FileMode.Create, FileAccess.Write, FileShare.None, 1048576))
                {
                    foreach (string pf in partFiles)
                    {
                        using (FileStream pfIn = new FileStream(pf, FileMode.Open, FileAccess.Read, FileShare.Read, 1048576))
                        {
                            pfIn.CopyTo(finalOut);
                        }
                        try { File.Delete(pf); } catch { }
                    }
                }
            }
            else
            {
                HttpWebRequest req = (HttpWebRequest)WebRequest.Create(resolvedUrl);
                req.UserAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64)";
                req.Proxy = null;
                req.AllowAutoRedirect = true;
                req.KeepAlive = true;
                req.Timeout = 60000;
                req.ReadWriteTimeout = 120000;

                using (HttpWebResponse resp = (HttpWebResponse)req.GetResponse())
                using (Stream inStream = resp.GetResponseStream())
                using (FileStream outStream = new FileStream(destPath, FileMode.Create, FileAccess.Write, FileShare.None, 262144))
                {
                    if (totalSize <= 0) totalSize = resp.ContentLength;
                    byte[] buffer = new byte[131072];
                    int read;
                    while ((read = inStream.Read(buffer, 0, buffer.Length)) > 0)
                    {
                        outStream.Write(buffer, 0, read);
                        reportProgress(read);
                    }
                }
            }
        }

        private bool IsUrlReachable(string url)
        {
            HttpWebRequest req = null;
            try
            {
                req = (HttpWebRequest)WebRequest.Create(url);
                req.Method = "GET";
                req.AddRange(0, 0);
                req.UserAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64)";
                req.AllowAutoRedirect = true;
                req.KeepAlive = false;
                req.Timeout = 10000;
                req.ReadWriteTimeout = 10000;
                using (HttpWebResponse resp = (HttpWebResponse)req.GetResponse())
                {
                    bool ok = resp.StatusCode == HttpStatusCode.OK || resp.StatusCode == HttpStatusCode.PartialContent;
                    req.Abort();
                    return ok;
                }
            }
            catch { return false; }
        }

        private void SetStatusSafe(string text)
        {
            try
            {
                if (IsHandleCreated)
                    BeginInvoke((Action)(() => { lblStatus.Text = text; }));
            }
            catch { }
        }

        private string FindBestReleaseAssetUrl()
        {
            SetStatusSafe("Connecting to GitHub Releases...");
            HttpWebRequest req = (HttpWebRequest)WebRequest.Create(GitHubReleasesLatest);
            req.Method = "HEAD";
            req.UserAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64)";
            req.AllowAutoRedirect = true;
            req.KeepAlive = false;
            req.Timeout = 30000;
            req.ReadWriteTimeout = 30000;

            string finalUrl = GitHubReleasesLatest;
            using (HttpWebResponse resp = (HttpWebResponse)req.GetResponse())
            {
                finalUrl = resp.ResponseUri.AbsoluteUri;
            }

            Match tagMatch = Regex.Match(finalUrl, @"/releases/tag/([^/?#]+)", RegexOptions.IgnoreCase);
            string tag = tagMatch.Success ? tagMatch.Groups[1].Value : "latest";
            SetStatusSafe("Found release " + tag + ", fetching files...");

            string fetchUrl = tagMatch.Success
                ? ("https://github.com/muhammad-munawwar/Challan-Report-Generator/releases/expanded_assets/" + tag)
                : finalUrl;

            string html = "";
            HttpWebRequest req2 = (HttpWebRequest)WebRequest.Create(fetchUrl);
            req2.UserAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64)";
            req2.AutomaticDecompression = DecompressionMethods.GZip | DecompressionMethods.Deflate;
            req2.KeepAlive = false;
            req2.Timeout = 30000;
            req2.ReadWriteTimeout = 30000;
            using (HttpWebResponse resp2 = (HttpWebResponse)req2.GetResponse())
            using (StreamReader sr = new StreamReader(resp2.GetResponseStream()))
            {
                html = sr.ReadToEnd();
            }

            bool isWin10Plus = IsWindows10OrGreater();
            bool is64 = Environment.Is64BitOperatingSystem;
            SetStatusSafe("Selecting package for your Windows (" + (isWin10Plus ? "Win10/11" : "Win7/8") + ")...");

            string[] patterns = isWin10Plus
                ? new[] {
                    @"/muhammad-munawwar/Challan-Report-Generator/releases/download/[^""'\s]+Win10-11-Setup-[^""'\s]+x64\.exe",
                    @"/muhammad-munawwar/Challan-Report-Generator/releases/download/[^""'\s]+Win7-8-Setup-[^""'\s]+x64\.exe",
                    @"/muhammad-munawwar/Challan-Report-Generator/releases/download/[^""'\s]+\.exe"
                }
                : (is64
                    ? new[] {
                        @"/muhammad-munawwar/Challan-Report-Generator/releases/download/[^""'\s]+Win7-8-Setup-[^""'\s]+x64\.exe",
                        @"/muhammad-munawwar/Challan-Report-Generator/releases/download/[^""'\s]+\.exe"
                    }
                    : new[] {
                        @"/muhammad-munawwar/Challan-Report-Generator/releases/download/[^""'\s]+Win7-8-Setup-[^""'\s]+ia32\.exe",
                        @"/muhammad-munawwar/Challan-Report-Generator/releases/download/[^""'\s]+\.exe"
                    });

            foreach (string pat in patterns)
            {
                MatchCollection matches = Regex.Matches(html, pat, RegexOptions.IgnoreCase);
                foreach (Match m in matches)
                {
                    string candidate = "https://github.com" + m.Value;
                    if (IsUrlReachable(candidate))
                    {
                        return candidate;
                    }
                }
            }

            return null;
        }

        private bool IsWindows10OrGreater()
        {
            try
            {
                using (RegistryKey key = Registry.LocalMachine.OpenSubKey(@"SOFTWARE\Microsoft\Windows NT\CurrentVersion"))
                {
                    if (key != null)
                    {
                        object val = key.GetValue("CurrentMajorVersionNumber");
                        if (val != null && Convert.ToInt32(val) >= 10) return true;
                        object prod = key.GetValue("ProductName");
                        if (prod != null && (prod.ToString().Contains("Windows 10") || prod.ToString().Contains("Windows 11")))
                            return true;
                        return false;
                    }
                }
            }
            catch { }
            return Environment.OSVersion.Version.Major >= 10;
        }

        private string ResolveInstalledExe(string dir)
        {
            string preferred = Path.Combine(dir, "Vantix ChallanFlow.exe");
            if (File.Exists(preferred)) return preferred;
            string legacy = Path.Combine(dir, "Challan Manager.exe");
            if (File.Exists(legacy)) return legacy;
            if (Directory.Exists(dir))
            {
                foreach (string f in Directory.GetFiles(dir, "*.exe"))
                {
                    string name = Path.GetFileName(f);
                    if (!name.StartsWith("Uninstall", StringComparison.OrdinalIgnoreCase) &&
                        !name.Equals("Vantix-Uninstaller.exe", StringComparison.OrdinalIgnoreCase))
                    {
                        return f;
                    }
                }
            }
            return preferred;
        }

        private void CleanupDuplicateNsisArtifacts()
        {
            try
            {
                string[] desktopDirs = new[] {
                    Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),
                    Environment.GetFolderPath(Environment.SpecialFolder.CommonDesktopDirectory),
                    Environment.GetFolderPath(Environment.SpecialFolder.Programs),
                    Environment.GetFolderPath(Environment.SpecialFolder.CommonPrograms)
                };
                string[] namesToRemove = new[] {
                    "Challan Manager.lnk",
                    "Vantix ChallanFlow.lnk"
                };
                foreach (string d in desktopDirs)
                {
                    if (string.IsNullOrEmpty(d) || !Directory.Exists(d)) continue;
                    foreach (string n in namesToRemove)
                    {
                        string p = Path.Combine(d, n);
                        if (File.Exists(p)) { try { File.Delete(p); } catch { } }
                    }
                }
                // Remove inner NSIS Uninstall registry entries so only Vantix-Uninstaller appears
                using (RegistryKey uninstRoot = Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Uninstall", true))
                {
                    if (uninstRoot != null)
                    {
                        foreach (string sub in uninstRoot.GetSubKeyNames())
                        {
                            if (sub.Equals("VantixChallanFlow", StringComparison.OrdinalIgnoreCase)) continue;
                            using (RegistryKey sk = uninstRoot.OpenSubKey(sub))
                            {
                                string dn = sk != null ? Convert.ToString(sk.GetValue("DisplayName")) : "";
                                if (dn.IndexOf("Challan Manager", StringComparison.OrdinalIgnoreCase) >= 0 ||
                                    dn.IndexOf("Vantix ChallanFlow", StringComparison.OrdinalIgnoreCase) >= 0)
                                {
                                    try { uninstRoot.DeleteSubKeyTree(sub, false); } catch { }
                                }
                            }
                        }
                    }
                }
            }
            catch { }
        }

        private void RegisterUninstaller(string dir, string uninstExe, string appExe)
        {
            try
            {
                using (RegistryKey key = Registry.CurrentUser.CreateSubKey(@"Software\Microsoft\Windows\CurrentVersion\Uninstall\VantixChallanFlow"))
                {
                    key.SetValue("DisplayName", "Vantix ChallanFlow");
                    key.SetValue("Publisher", "Vantix Dev");
                    key.SetValue("InstallLocation", dir);
                    key.SetValue("UninstallString", "\"" + uninstExe + "\" --uninstall \"--dir=" + dir + "\"");
                    key.SetValue("DisplayIcon", uninstExe);
                }
            }
            catch { }
        }

        private void CreateShortcut(string lnkPath, string targetPath, string args, string iconExePath)
        {
            try
            {
                Type t = Type.GetTypeFromProgID("WScript.Shell");
                dynamic shell = Activator.CreateInstance(t);
                var shortcut = shell.CreateShortcut(lnkPath);
                shortcut.TargetPath = targetPath;
                shortcut.Arguments = args;
                shortcut.WorkingDirectory = Path.GetDirectoryName(targetPath);
                shortcut.IconLocation = iconExePath + ",0";
                shortcut.Save();
            }
            catch { }
        }
    }

    public class UninstallerForm : Form
    {
        private string installDir;
        private Label lblStatus;
        private DarkButton btnExportDb;
        private DarkButton btnUninstall;

        public UninstallerForm(string dir)
        {
            installDir = dir;
            Text = "Uninstall Vantix ChallanFlow";
            Size = new Size(500, 300);
            FormBorderStyle = FormBorderStyle.None;
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Color.FromArgb(15, 23, 42);
            ForeColor = Color.White;

            try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }

            Panel topBar = new Panel { Dock = DockStyle.Top, Height = 46, BackColor = Color.FromArgb(30, 41, 59) };
            Point dragStart = Point.Empty;
            topBar.MouseDown += (s, e) => { if (e.Button == MouseButtons.Left) dragStart = e.Location; };
            topBar.MouseMove += (s, e) => { if (e.Button == MouseButtons.Left) Location = new Point(Left + e.X - dragStart.X, Top + e.Y - dragStart.Y); };
            Label lblTitle = new Label
            {
                Text = "Uninstall Vantix ChallanFlow",
                Font = new Font("Segoe UI", 10.5f, FontStyle.Bold),
                ForeColor = Color.White,
                Location = new Point(18, 12),
                AutoSize = true
            };
            topBar.Controls.Add(lblTitle);

            var btnClose = new DarkButton("✕", Color.FromArgb(30, 41, 59), Color.FromArgb(220, 38, 38));
            btnClose.Size = new Size(44, 46);
            btnClose.Dock = DockStyle.Right;
            btnClose.Click += (s, e) => Close();
            topBar.Controls.Add(btnClose);
            Controls.Add(topBar);

            Label lblWarn = new Label
            {
                Text = "Before uninstalling, you can export your Database (database.json)\nso none of your challans, bills, or customer records are lost.",
                Font = new Font("Segoe UI", 9.5f),
                ForeColor = Color.FromArgb(203, 213, 225),
                Location = new Point(22, 68),
                Size = new Size(456, 44)
            };
            Controls.Add(lblWarn);

            btnExportDb = new DarkButton("Export Database Backup (database.json)", Color.FromArgb(5, 150, 105), Color.FromArgb(4, 120, 87));
            btnExportDb.Location = new Point(22, 130);
            btnExportDb.Size = new Size(456, 40);
            btnExportDb.Click += (s, e) => ExportDatabase();
            Controls.Add(btnExportDb);

            lblStatus = new Label
            {
                Text = "Install Path: " + installDir,
                Font = new Font("Segoe UI", 8.5f),
                ForeColor = Color.FromArgb(148, 163, 184),
                Location = new Point(22, 185),
                Size = new Size(456, 20)
            };
            Controls.Add(lblStatus);

            btnUninstall = new DarkButton("Uninstall Now", Color.FromArgb(220, 38, 38), Color.FromArgb(185, 28, 28));
            btnUninstall.Location = new Point(328, 234);
            btnUninstall.Size = new Size(150, 38);
            btnUninstall.Click += (s, e) => RunUninstall();
            Controls.Add(btnUninstall);
        }

        private void ExportDatabase()
        {
            string dbPath = Path.Combine(installDir, "data", "database.json");
            if (!File.Exists(dbPath))
            {
                MessageBox.Show("No database.json found at:\n" + dbPath, "Backup", MessageBoxButtons.OK, MessageBoxIcon.Information);
                return;
            }
            using (var sfd = new SaveFileDialog
            {
                Title = "Save Database Backup",
                FileName = "ChallanFlow_Database_Backup_" + DateTime.Now.ToString("yyyy-MM-dd") + ".json",
                Filter = "JSON Database (*.json)|*.json"
            })
            {
                if (sfd.ShowDialog() == DialogResult.OK)
                {
                    File.Copy(dbPath, sfd.FileName, true);
                    lblStatus.Text = "Database exported to: " + sfd.FileName;
                    lblStatus.ForeColor = Color.FromArgb(52, 211, 153);
                }
            }
        }

        private void RunUninstall()
        {
            if (MessageBox.Show("Are you sure you want to uninstall Vantix ChallanFlow?", "Confirm Uninstall", MessageBoxButtons.YesNo, MessageBoxIcon.Warning) != DialogResult.Yes)
                return;

            try
            {
                string lnk = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "Vantix ChallanFlow.lnk");
                if (File.Exists(lnk)) File.Delete(lnk);
                string startLnk = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), "Vantix ChallanFlow.lnk");
                if (File.Exists(startLnk)) File.Delete(startLnk);
                Registry.CurrentUser.DeleteSubKeyTree(@"Software\Microsoft\Windows\CurrentVersion\Uninstall\VantixChallanFlow", false);

                // Self-delete folder via cmd after exit
                Process.Start(new ProcessStartInfo
                {
                    FileName = "cmd.exe",
                    Arguments = "/C timeout /t 2 /nobreak > NUL & rmdir /s /q \"" + installDir + "\"",
                    WindowStyle = ProcessWindowStyle.Hidden,
                    CreateNoWindow = true
                });

                MessageBox.Show("Vantix ChallanFlow has been uninstalled.", "Uninstalled", MessageBoxButtons.OK, MessageBoxIcon.Information);
                Close();
            }
            catch (Exception ex)
            {
                MessageBox.Show("Uninstall error: " + ex.Message, "Error", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }
    }
}
