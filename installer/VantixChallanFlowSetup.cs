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
            ServicePointManager.SecurityProtocol = (SecurityProtocolType)3072 | (SecurityProtocolType)768 | SecurityProtocolType.Tls;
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
        private bool isHovered = false;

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
            MouseEnter += (s, e) => { isHovered = true; BackColor = HoverColor; };
            MouseLeave += (s, e) => { isHovered = false; BackColor = BaseColor; };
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

        private const string GitHubApiLatest = "https://api.github.com/repos/muhammad-munawwar/Challan-Report-Generator/releases/latest";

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
                    string exe = Path.Combine(txtPath.Text, "Vantix ChallanFlow.exe");
                    if (File.Exists(exe)) Process.Start(exe);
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
                    return;
                }

                string tempSetup = Path.Combine(Path.GetTempPath(), "VantixChallanFlow_Payload.exe");
                lblStatus.Text = "Downloading Vantix ChallanFlow...";

                using (WebClient wc = new WebClient())
                {
                    wc.Headers.Add("User-Agent", "Vantix-Installer");
                    wc.DownloadProgressChanged += (s, ev) =>
                    {
                        progressBar.Value = Math.Min(100, ev.ProgressPercentage);
                        lblPercent.Text = ev.ProgressPercentage + "%";
                    };
                    await wc.DownloadFileTaskAsync(new Uri(downloadUrl), tempSetup);
                }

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

                // Copy self as custom Uninstaller
                string uninstPath = Path.Combine(installDir, "Vantix-Uninstaller.exe");
                File.Copy(Application.ExecutablePath, uninstPath, true);
                RegisterUninstaller(installDir, uninstPath);

                if (chkDesktop.Checked)
                {
                    CreateShortcut(
                        Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "Vantix ChallanFlow.lnk"),
                        Path.Combine(installDir, "Vantix ChallanFlow.exe"),
                        ""
                    );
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

        private string FindBestReleaseAssetUrl()
        {
            using (WebClient wc = new WebClient())
            {
                wc.Headers.Add("User-Agent", "Vantix-Installer");
                string json = wc.DownloadString(GitHubApiLatest);
                bool isWin10Plus = Environment.OSVersion.Version.Major >= 10;
                bool is64 = Environment.Is64BitOperatingSystem;

                string pattern = isWin10Plus
                    ? @"https://[^""']+Win10-11-Setup-[^""']+x64\.exe"
                    : (is64 ? @"https://[^""']+Win7-8-Setup-[^""']+x64\.exe" : @"https://[^""']+Win7-8-Setup-[^""']+ia32\.exe");

                Match m = Regex.Match(json, pattern, RegexOptions.IgnoreCase);
                if (m.Success) return m.Value;

                // Fallback to any .exe asset
                Match fallback = Regex.Match(json, @"https://[^""']+\.exe", RegexOptions.IgnoreCase);
                return fallback.Success ? fallback.Value : null;
            }
        }

        private void RegisterUninstaller(string dir, string uninstExe)
        {
            try
            {
                using (RegistryKey key = Registry.CurrentUser.CreateSubKey(@"Software\Microsoft\Windows\CurrentVersion\Uninstall\VantixChallanFlow"))
                {
                    key.SetValue("DisplayName", "Vantix ChallanFlow");
                    key.SetValue("Publisher", "Vantix Dev");
                    key.SetValue("InstallLocation", dir);
                    key.SetValue("UninstallString", "\"" + uninstExe + "\" --uninstall \"--dir=" + dir + "\"");
                    key.SetValue("DisplayIcon", Path.Combine(dir, "Vantix ChallanFlow.exe"));
                }
            }
            catch { }
        }

        private void CreateShortcut(string lnkPath, string targetPath, string args)
        {
            try
            {
                Type t = Type.GetTypeFromProgID("WScript.Shell");
                dynamic shell = Activator.CreateInstance(t);
                var shortcut = shell.CreateShortcut(lnkPath);
                shortcut.TargetPath = targetPath;
                shortcut.Arguments = args;
                shortcut.WorkingDirectory = Path.GetDirectoryName(targetPath);
                shortcut.IconLocation = targetPath + ",0";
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
