using System.Windows;
using System.Windows.Interop;
using System.Windows.Media;
using System.Windows.Shapes;
using System.Windows.Threading;
using Steady.Helpers;
using Steady.Models;
using Point = System.Windows.Point;
using Color = System.Windows.Media.Color;
using ColorConverter = System.Windows.Media.ColorConverter;
using GdiSize = System.Drawing.Size;
using GdiPoint = System.Drawing.Point;

namespace Steady.Views;

public partial class OverlayWindow : Window
{
    private readonly List<Ellipse> _dots = [];
    private readonly List<Point> _homePositions = [];
    private readonly List<Point> _currentPositions = [];
    private readonly DispatcherTimer _renderTimer;
    private readonly DispatcherTimer _contrastTimer;
    private MotionVector _targetMotion = MotionVector.Zero;
    private MotionVector _smoothedMotion = MotionVector.Zero;

    // Shared brush — RGB only (alpha=255); per-dot Opacity is controlled by edge fade
    private SolidColorBrush? _dotBrush;
    private bool _contrastIsLight; // hysteresis: true = bg is light → use dark dots

    // Per dot: the screen edge it belongs to and its ring (0 = outer ring at the edge, 1 = innermost ring)
    private readonly List<DotEdge> _dotEdges = [];
    private readonly List<double> _dotLayers = [];
    private double _screenW, _screenH;

    // Motion level 0..1 that rises quickly with motion and decays slowly (~2 s) after it stops;
    // drives the reveal of the inner rings.
    private double _motionEnvelope;
    private DateTime _lastTick = DateTime.UtcNow;
    private const double RevealFullMotion = 0.2; // motion magnitude at which every inner ring is fully shown

    private enum DotEdge { Top, Bottom, Left, Right }
    private readonly record struct DotHome(Point Position, DotEdge Edge, double Layer);

    private AppSettings _settings = new();
    private const double LerpFactor = 0.12;

    public OverlayWindow()
    {
        InitializeComponent();
        _renderTimer = new DispatcherTimer(DispatcherPriority.Render)
        {
            Interval = TimeSpan.FromMilliseconds(16) // ~60fps
        };
        _renderTimer.Tick += OnRenderTick;

        _contrastTimer = new DispatcherTimer(DispatcherPriority.Background)
        {
            Interval = TimeSpan.FromMilliseconds(500) // sample every 500ms
        };
        _contrastTimer.Tick += OnContrastTick;
    }

    protected override void OnSourceInitialized(EventArgs e)
    {
        base.OnSourceInitialized(e);
        var hwnd = new WindowInteropHelper(this).Handle;
        var style = Win32Helper.GetWindowLong(hwnd, Win32Helper.GWL_EXSTYLE);
        Win32Helper.SetWindowLong(hwnd, Win32Helper.GWL_EXSTYLE,
            style | Win32Helper.WS_EX_TRANSPARENT | Win32Helper.WS_EX_LAYERED | Win32Helper.WS_EX_NOACTIVATE);
    }

    public void ApplySettings(AppSettings settings)
    {
        _settings = settings;
        RebuildDots();
    }

    public void UpdateMotion(MotionVector motion) => _targetMotion = motion;

    public void SetBatterySaverMode(bool saver)
    {
        _renderTimer.Interval  = TimeSpan.FromMilliseconds(saver ? 33 : 16);  // 30 fps / 60 fps
        _contrastTimer.Interval = TimeSpan.FromMilliseconds(saver ? 2000 : 500);
    }

    public void SetVisible(bool visible)
    {
        if (visible)
        {
            PositionOnScreen();
            Show();
            _renderTimer.Start();
            _contrastTimer.Start();
        }
        else
        {
            _renderTimer.Stop();
            _contrastTimer.Stop();
            Hide();
        }
    }

    private void PositionOnScreen()
    {
        var screen = System.Windows.Forms.Screen.PrimaryScreen!.Bounds;
        Left = screen.Left;
        Top = screen.Top;
        Width = screen.Width;
        Height = screen.Height;

        RebuildDots();
    }

    private void RebuildDots()
    {
        DotCanvas.Children.Clear();
        _dots.Clear();
        _homePositions.Clear();
        _currentPositions.Clear();
        _dotEdges.Clear();
        _dotLayers.Clear();

        var w = ActualWidth > 0 ? ActualWidth : Width;
        var h = ActualHeight > 0 ? ActualHeight : Height;
        if (w == 0 || h == 0) return;

        _screenW = w;
        _screenH = h;

        // Brush holds RGB only (alpha=255); dot Opacity is the single opacity control
        var userColor = (Color)ColorConverter.ConvertFromString(_settings.DotColor);
        var initialColor = _settings.AdaptiveContrast
            ? Color.FromArgb(255, 255, 255, 255)
            : Color.FromArgb(255, userColor.R, userColor.G, userColor.B);
        _dotBrush = new SolidColorBrush(initialColor);

        var homes = ComputeHomePositions(w, h, _settings);

        foreach (var home in homes)
        {
            _dotEdges.Add(home.Edge);
            _dotLayers.Add(home.Layer);

            double size = _settings.DotSize * LayerScale(home.Layer, _settings.InnerSizeScale);
            bool hiddenUntilMotion = home.Layer > 0 && _settings.InnerRevealOnMotion;
            var dot = new Ellipse
            {
                Width   = size,
                Height  = size,
                Fill    = _dotBrush,
                Opacity = hiddenUntilMotion ? 0.0 : _settings.DotOpacity * LayerScale(home.Layer, _settings.InnerOpacityScale)
            };
            DotCanvas.Children.Add(dot);
            _dots.Add(dot);
            _homePositions.Add(home.Position);
            _currentPositions.Add(home.Position);
        }
    }

    // Layered layout. Ring 0 is the original ring at the screen edge; further rings step inward
    // until the innermost one sits LayerDepthPercent of the screen width/height in from the edge.
    // Dots along each side sit on a lattice anchored at the screen centre; odd rings shift by half
    // a step so every ring falls between the dots of its neighbour (brick pattern). Every ring
    // always gets its four corners, so wide spacing never leaves a corner empty.
    private const double TopMargin = 20.0;
    private const double SideMargin = 20.0;
    // Bottom dots sit higher than the others so they clear the screen edge / taskbar.
    private const double BottomMargin = 48.0;

    private static List<DotHome> ComputeHomePositions(double w, double h, AppSettings s)
    {
        var positions = new List<DotHome>();
        double spacing = Math.Max(20.0, s.DotSpacing); // guard against zero/too-dense
        int layers = Math.Clamp(s.LayerCount, 1, 10);
        double depth = Math.Clamp(s.LayerDepthPercent, 5.0, 45.0) / 100.0;
        int doubleFrom = s.InnerDoubleSpacing ? (int)Math.Ceiling(layers / 2.0) : int.MaxValue;

        double innerX = depth * w, innerY = depth * h;
        double cx = w / 2, cy = (TopMargin + h - BottomMargin) / 2;

        for (int k = 0; k < layers; k++)
        {
            double t = layers == 1 ? 0.0 : (double)k / (layers - 1);
            double step = spacing * (k >= doubleFrom ? 2 : 1);
            double shift = s.LayerStagger && k % 2 == 1 ? 0.5 : 0.0;

            double x0 = SideMargin + t * Math.Max(0.0, innerX - SideMargin);
            double x1 = w - x0;
            double y0 = TopMargin + t * Math.Max(0.0, innerY - TopMargin);
            double y1 = h - (BottomMargin + t * Math.Max(0.0, innerY - BottomMargin));

            // Top + bottom rows own the corners; left + right columns fill between them
            foreach (var x in SideDots(x0, x1, cx, step, shift, includeEnds: true))
            {
                positions.Add(new DotHome(new Point(x, y0), DotEdge.Top, t));
                positions.Add(new DotHome(new Point(x, y1), DotEdge.Bottom, t));
            }
            foreach (var y in SideDots(y0, y1, cy, step, shift, includeEnds: false))
            {
                positions.Add(new DotHome(new Point(x0, y), DotEdge.Left, t));
                positions.Add(new DotHome(new Point(x1, y), DotEdge.Right, t));
            }
        }

        return positions;
    }

    private static IEnumerable<double> SideDots(double lo, double hi, double centre, double step, double shift, bool includeEnds)
    {
        if (includeEnds) { yield return lo; yield return hi; }
        double keepOff = step * 0.4; // don't crowd the corners
        int from = (int)Math.Ceiling((lo - centre) / step - shift);
        int to   = (int)Math.Floor((hi - centre) / step - shift);
        for (int j = from; j <= to; j++)
        {
            double v = centre + (j + shift) * step;
            if (v > lo + keepOff && v < hi - keepOff) yield return v;
        }
    }

    // 100 % on the outer ring, easing linearly to innerScale on the innermost ring
    private static double LayerScale(double layer, double innerScale) => 1.0 - (1.0 - innerScale) * layer;

    private void OnContrastTick(object? sender, EventArgs e)
    {
        if (_dotBrush == null) return;
        byte alpha = (byte)(_settings.DotOpacity * 255);

        if (!_settings.AdaptiveContrast)
        {
            // Restore user-chosen color (alpha=255; opacity controlled per-dot)
            var userColor = (Color)ColorConverter.ConvertFromString(_settings.DotColor);
            _dotBrush.Color = Color.FromArgb(255, userColor.R, userColor.G, userColor.B);
            return;
        }

        double lum = SampleEdgeLuminance();

        // Hysteresis: switch only when luminance crosses the 0.45 / 0.55 band to prevent flicker
        if (!_contrastIsLight && lum > 0.55) _contrastIsLight = true;
        else if (_contrastIsLight && lum < 0.45) _contrastIsLight = false;

        // พื้นสว่าง → จุดเข้ม, พื้นมืด → จุดขาว (alpha=255; Ellipse.Opacity ควบคุม transparency)
        _dotBrush.Color = _contrastIsLight
            ? Color.FromArgb(255, 30, 30, 30)
            : Color.FromArgb(255, 255, 255, 255);
    }

    /// <summary>
    /// Samples four 30×30 corner regions of the primary screen and returns average relative luminance [0,1].
    /// Uses a downsampled 4×4 thumbnail per region for performance (~64 pixels total).
    /// </summary>
    private static double SampleEdgeLuminance()
    {
        try
        {
            var screen = System.Windows.Forms.Screen.PrimaryScreen!.Bounds;
            const int sampleSize = 30;

            var corners = new[]
            {
                new System.Drawing.Rectangle(screen.Left,                   screen.Top,                   sampleSize, sampleSize),
                new System.Drawing.Rectangle(screen.Right - sampleSize,    screen.Top,                   sampleSize, sampleSize),
                new System.Drawing.Rectangle(screen.Left,                   screen.Bottom - sampleSize,   sampleSize, sampleSize),
                new System.Drawing.Rectangle(screen.Right - sampleSize,    screen.Bottom - sampleSize,   sampleSize, sampleSize),
            };

            double totalLum = 0;
            int pixelCount = 0;

            foreach (var region in corners)
            {
                using var bmp = new System.Drawing.Bitmap(sampleSize, sampleSize);
                using var g = System.Drawing.Graphics.FromImage(bmp);
                g.CopyFromScreen(new GdiPoint(region.X, region.Y), GdiPoint.Empty, new GdiSize(sampleSize, sampleSize));

                // Downsample to 4×4 for speed
                using var small = new System.Drawing.Bitmap(bmp, 4, 4);
                for (int y = 0; y < 4; y++)
                    for (int x = 0; x < 4; x++)
                    {
                        var px = small.GetPixel(x, y);
                        // Relative luminance (sRGB coefficients)
                        totalLum += 0.2126 * px.R + 0.7152 * px.G + 0.0722 * px.B;
                        pixelCount++;
                    }
            }

            return totalLum / (pixelCount * 255.0);
        }
        catch
        {
            return 0.0; // assume dark on error → use white dots
        }
    }

    private void OnRenderTick(object? sender, EventArgs e)
    {
        _smoothedMotion = _smoothedMotion.Lerp(_targetMotion, LerpFactor);

        // Direction mapping (spec): เบรก→ขึ้น, เร่ง→ลง, เลี้ยวซ้าย→ขวา, เลี้ยวขวา→ซ้าย
        double offsetX = _smoothedMotion.X * _settings.MaxDotOffset * _settings.IntensityMultiplier;
        double offsetY = -_smoothedMotion.Y * _settings.MaxDotOffset * _settings.IntensityMultiplier;

        double baseSize    = _settings.DotSize;
        double baseOpacity = _settings.DotOpacity;
        double maxFadeDist = Math.Max(1.0, _settings.MaxDotOffset * _settings.IntensityMultiplier);

        // Frame-rate independent envelope (the timer runs at 60 or 30 fps)
        var now = DateTime.UtcNow;
        double frames = Math.Clamp((now - _lastTick).TotalMilliseconds / 16.67, 0.0, 10.0);
        _lastTick = now;
        double level = Math.Min(1.0,
            Math.Sqrt(_smoothedMotion.X * _smoothedMotion.X + _smoothedMotion.Y * _smoothedMotion.Y) / RevealFullMotion);
        _motionEnvelope = level > _motionEnvelope
            ? _motionEnvelope + (level - _motionEnvelope) * (1.0 - Math.Pow(0.85, frames))
            : _motionEnvelope * Math.Pow(0.975, frames);

        for (int i = 0; i < _dots.Count; i++)
        {
            var target = new Point(
                _homePositions[i].X + offsetX,
                _homePositions[i].Y + offsetY);

            // Spring interpolation toward target
            _currentPositions[i] = new Point(
                _currentPositions[i].X + (target.X - _currentPositions[i].X) * LerpFactor * 2,
                _currentPositions[i].Y + (target.Y - _currentPositions[i].Y) * LerpFactor * 2);

            double layer = _dotLayers[i];

            // Edge fade (outer ring only): moving away from its home edge → smaller + more transparent.
            // Inner rings already sit away from the edge and must stay visible while moving.
            double fadeFactor = 1.0;
            if (layer == 0.0)
            {
                double away = _dotEdges[i] switch
                {
                    DotEdge.Top    => _currentPositions[i].Y - _homePositions[i].Y,
                    DotEdge.Bottom => _homePositions[i].Y - _currentPositions[i].Y,
                    DotEdge.Left   => _currentPositions[i].X - _homePositions[i].X,
                    _              => _homePositions[i].X - _currentPositions[i].X
                };
                fadeFactor = Math.Clamp(1.0 - Math.Max(0.0, away) / maxFadeDist, 0.0, 1.0);
            }

            // Inner rings: outer rings appear first, innermost last; all fade out once motion stops
            double reveal = 1.0;
            if (layer > 0.0 && _settings.InnerRevealOnMotion)
                reveal = Math.Clamp(_motionEnvelope * 2.2 - layer * 0.9, 0.0, 1.0);

            // Size: 50%–100% of the ring's size; opacity: 15%–100% of the ring's opacity
            double size    = baseSize * LayerScale(layer, _settings.InnerSizeScale) * (0.5 + 0.5 * fadeFactor);
            double opacity = baseOpacity * LayerScale(layer, _settings.InnerOpacityScale) * (0.15 + 0.85 * fadeFactor) * reveal;

            _dots[i].Width   = size;
            _dots[i].Height  = size;
            _dots[i].Opacity = opacity;

            System.Windows.Controls.Canvas.SetLeft(_dots[i], _currentPositions[i].X - size / 2);
            System.Windows.Controls.Canvas.SetTop(_dots[i], _currentPositions[i].Y - size / 2);
        }
    }
}
