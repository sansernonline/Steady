namespace Steady.Models;

public sealed class AppSettings
{
    public bool IsEnabled { get; set; } = false;
    public bool RunAtStartup { get; set; } = false;
    public int DotCount { get; set; } = 12; // legacy; layout now uses DotSpacing
    public double DotSpacing { get; set; } = 210.0; // px between dots along an edge (density-based layout)
    public double DotSize { get; set; } = 17.0;
    public string DotColor { get; set; } = "#FFFFFF";
    public double DotOpacity { get; set; } = 0.70;

    // Layered dots: rings step inward from the screen edge (like iPhone Vehicle Motion Cues)
    public int LayerCount { get; set; } = 5;                // 1 = screen edge only (original layout)
    public double LayerDepthPercent { get; set; } = 30.0;   // innermost ring sits this % of the screen in from the edge
    public bool InnerDoubleSpacing { get; set; } = true;    // inner half of the rings use double spacing
    public bool LayerStagger { get; set; } = true;          // each ring sits between the dots of its neighbour
    public double InnerSizeScale { get; set; } = 0.30;      // innermost dot size vs outer ring
    public double InnerOpacityScale { get; set; } = 0.35;   // innermost opacity vs outer ring
    public bool InnerRevealOnMotion { get; set; } = true;   // inner rings appear only while moving
    // Bumped when new layout defaults ship; SettingsService upgrades older saved files once
    public int LayoutVersion { get; set; } = 0;
    public double IntensityMultiplier { get; set; } = 1.0;
    public double MaxDotOffset { get; set; } = 50.0;
    public bool CameraEnabled { get; set; } = true;
    public SensorTierPreference PreferredTier { get; set; } = SensorTierPreference.Auto;
    public bool AdaptiveContrast { get; set; } = true;

    public bool AutoActivation { get; set; } = false;
    // XY-plane magnitude (g-units for gyro, normalized for camera) above which motion is detected
    public double AutoActivationThreshold { get; set; } = 0.05;

    // v2.0 features
    public bool BatterySaverEnabled { get; set; } = true;
    public bool LowLightEnhancement { get; set; } = true;
    public bool AdaptiveThreshold { get; set; } = true;
}

public enum SensorTierPreference { Auto, Gyro, OpticalFlow, Camera, Mic }
public enum ActiveSensorTier { None, Gyro, OpticalFlow, Camera, Mic }
