using System.IO;
using System.Text.Json;
using Steady.Models;

namespace Steady.Services;

public sealed class SettingsService
{
    private static readonly string SettingsPath = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
        "Steady", "settings.json");

    private static readonly JsonSerializerOptions JsonOptions = new() { WriteIndented = true };

    public AppSettings Current { get; private set; } = new();

    // Layout defaults introduced with layered dots (LayoutVersion 2)
    private const int CurrentLayoutVersion = 2;

    public void Load()
    {
        try
        {
            if (File.Exists(SettingsPath))
            {
                var json = File.ReadAllText(SettingsPath);
                Current = JsonSerializer.Deserialize<AppSettings>(json) ?? new();
            }
        }
        catch
        {
            Current = new();
        }
        UpgradeLayout(Current);
    }

    // Settings saved before layered dots still hold the old edge-only look (300 px spacing, 10 px, 60 %).
    // Move them to the new layered defaults once; after that the user's own choices are kept.
    private static void UpgradeLayout(AppSettings s)
    {
        if (s.LayoutVersion >= CurrentLayoutVersion) return;
        var d = new AppSettings();
        s.DotSpacing = d.DotSpacing;
        s.DotSize = d.DotSize;
        s.DotOpacity = d.DotOpacity;
        s.LayerCount = d.LayerCount;
        s.LayerDepthPercent = d.LayerDepthPercent;
        s.InnerDoubleSpacing = d.InnerDoubleSpacing;
        s.LayerStagger = d.LayerStagger;
        s.InnerSizeScale = d.InnerSizeScale;
        s.InnerOpacityScale = d.InnerOpacityScale;
        s.InnerRevealOnMotion = d.InnerRevealOnMotion;
        s.LayoutVersion = CurrentLayoutVersion;
    }

    public void Save()
    {
        try
        {
            Directory.CreateDirectory(Path.GetDirectoryName(SettingsPath)!);
            File.WriteAllText(SettingsPath, JsonSerializer.Serialize(Current, JsonOptions));
        }
        catch { }
    }

    public void SetStartup(bool enable)
    {
        Current.RunAtStartup = enable;

        // Registry fallback for non-MSIX; MSIX uses StartupTask API in manifest
        try
        {
            using var key = Microsoft.Win32.Registry.CurrentUser.OpenSubKey(
                @"SOFTWARE\Microsoft\Windows\CurrentVersion\Run", writable: true);
            if (key == null) return;

            if (enable)
                // --startup tells the app it was auto-launched at boot, so it stays
                // quiet instead of auto-enabling (manual double-click has no args).
                key.SetValue("Steady", $"\"{Environment.ProcessPath}\" --startup");
            else
                key.DeleteValue("Steady", throwOnMissingValue: false);
        }
        catch { }
    }
}
