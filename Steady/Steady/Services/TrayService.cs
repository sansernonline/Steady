using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Windows.Forms;
using Steady.Helpers;

namespace Steady.Services;

public sealed class TrayService : IDisposable
{
    private readonly NotifyIcon _notifyIcon;
    private ToolStripMenuItem _toggleItem = null!;
    private bool _isEnabled;
    private Icon? _iconOn;
    private Icon? _iconOff;

    public event EventHandler? ToggleRequested;
    public event EventHandler? SettingsRequested;
    public event EventHandler? ExitRequested;

    public TrayService()
    {
        _notifyIcon = new NotifyIcon
        {
            Text = $"{AppInfo.Display} — Focal Point for Windows",
            Visible = true
        };
        _notifyIcon.DoubleClick += (_, _) => ToggleRequested?.Invoke(this, EventArgs.Empty);
        BuildContextMenu();
        UpdateIcon(false);
    }

    private void BuildContextMenu()
    {
        _toggleItem = new ToolStripMenuItem("Enable Steady", null, (_, _) => ToggleRequested?.Invoke(this, EventArgs.Empty));

        var menu = new ContextMenuStrip();
        menu.Items.Add(new ToolStripMenuItem(AppInfo.Display) { Enabled = false });
        menu.Items.Add(new ToolStripSeparator());
        menu.Items.Add(_toggleItem);
        menu.Items.Add(new ToolStripSeparator());
        menu.Items.Add("Settings", null, (_, _) => SettingsRequested?.Invoke(this, EventArgs.Empty));
        menu.Items.Add(new ToolStripSeparator());
        menu.Items.Add("Exit", null, (_, _) => ExitRequested?.Invoke(this, EventArgs.Empty));

        _notifyIcon.ContextMenuStrip = menu;
    }

    public void UpdateState(bool isEnabled)
    {
        _isEnabled = isEnabled;
        _toggleItem.Text = isEnabled ? "Disable Steady  (Ctrl+Alt+M)" : "Enable Steady  (Ctrl+Alt+M)";
        UpdateIcon(isEnabled);
    }

    private void UpdateIcon(bool isEnabled)
    {
        var icon = isEnabled
            ? GetIcon(ref _iconOn, "steady.ico")
            : GetIcon(ref _iconOff, "steady_off.ico");
        if (icon != null)
        {
            _notifyIcon.Icon = icon;
        }
    }

    // Loads (and caches) a tray icon from the Assets folder beside the exe,
    // picking the DPI-appropriate small-icon size. Falls back to a drawn glyph
    // if the file is missing.
    private static Icon? GetIcon(ref Icon? cache, string fileName)
    {
        if (cache != null)
        {
            return cache;
        }
        try
        {
            var path = Path.Combine(AppContext.BaseDirectory, "Assets", fileName);
            if (File.Exists(path))
            {
                cache = new Icon(path, SystemInformation.SmallIconSize);
                return cache;
            }
        }
        catch
        {
            // ignore and fall through to drawn fallback
        }

        cache = DrawFallbackIcon(!fileName.Contains("off"));
        return cache;
    }

    /// <summary>
    /// Draws the tray icon programmatically (same design as Assets/source/steady_logo.svg):
    /// Enabled  — blue→purple gradient rounded tile + 6 outer dots (two columns) + 4 fainter inner dots
    /// Disabled — gray tile with muted dots
    /// This is used as a fallback when steady.ico / steady_off.ico are not present in Assets/.
    /// </summary>
    private static Icon DrawFallbackIcon(bool isEnabled)
    {
        const int size = 16;
        var bmp = new Bitmap(size, size, System.Drawing.Imaging.PixelFormat.Format32bppArgb);
        using var g = Graphics.FromImage(bmp);
        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.CompositingQuality = CompositingQuality.HighQuality;

        var bounds = new Rectangle(0, 0, size - 1, size - 1);
        using var roundPath = RoundedRectPath(bounds, 3);
        using var tile = isEnabled
            ? new LinearGradientBrush(new Rectangle(0, 0, size, size),
                Color.FromArgb(0x3D, 0x6B, 0xFF), Color.FromArgb(0x6A, 0x3D, 0xF0), 45f)
            : new LinearGradientBrush(new Rectangle(0, 0, size, size),
                Color.FromArgb(0x6E, 0x73, 0x80), Color.FromArgb(0x5A, 0x5E, 0x6A), 45f);
        g.FillPath(tile, roundPath);

        var dot = isEnabled ? Color.White : Color.FromArgb(0xD4, 0xD7, 0xDE);
        using var outer = new SolidBrush(dot);
        using var inner = new SolidBrush(Color.FromArgb(0xDC, dot));

        // Logo uses a 100-unit grid: outer dots at x 20/80, y 20/50/80; inner dots at 35/65
        float u = size / 100f;
        foreach (var (cx, cy) in new[] { (20, 20), (80, 20), (20, 50), (80, 50), (20, 80), (80, 80) })
            g.FillEllipse(outer, (cx - 8) * u, (cy - 8) * u, 16 * u, 16 * u);
        foreach (var (cx, cy) in new[] { (35, 35), (65, 35), (35, 65), (65, 65) })
            g.FillEllipse(inner, (cx - 5.75f) * u, (cy - 5.75f) * u, 11.5f * u, 11.5f * u);

        return Icon.FromHandle(bmp.GetHicon());
    }

    private static GraphicsPath RoundedRectPath(Rectangle r, int radius)
    {
        int d = radius * 2;
        var path = new GraphicsPath();
        path.AddArc(r.X, r.Y, d, d, 180, 90);
        path.AddArc(r.Right - d, r.Y, d, d, 270, 90);
        path.AddArc(r.Right - d, r.Bottom - d, d, d, 0, 90);
        path.AddArc(r.X, r.Bottom - d, d, d, 90, 90);
        path.CloseFigure();
        return path;
    }

    public void ShowBalloon(string title, string message, ToolTipIcon icon = ToolTipIcon.Info) =>
        _notifyIcon.ShowBalloonTip(3000, title, message, icon);

    public void Dispose()
    {
        _notifyIcon.Visible = false;
        _notifyIcon.Dispose();
        _iconOn?.Dispose();
        _iconOff?.Dispose();
    }
}
