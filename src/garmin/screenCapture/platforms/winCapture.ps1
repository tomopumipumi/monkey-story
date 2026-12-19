$ErrorActionPreference = 'Stop'
[Console]::InputEncoding = [System.Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName System.Drawing
Add-Type @"
using System;
using System.Runtime.InteropServices;

public static class WinCapture {
    [StructLayout(LayoutKind.Sequential)]
    public struct RECT { public int Left; public int Top; public int Right; public int Bottom; }

    [DllImport("user32.dll")]
    public static extern bool SetProcessDPIAware();

    [DllImport("user32.dll")]
    public static extern IntPtr SetProcessDpiAwarenessContext(IntPtr dpiContext);

    [DllImport("user32.dll")]
    public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);

    [DllImport("user32.dll")]
    public static extern bool PrintWindow(IntPtr hWnd, IntPtr hdcBlt, uint nFlags);
}
"@

try {
    [WinCapture]::SetProcessDpiAwarenessContext([IntPtr](-4)) | Out-Null
} catch {
    [WinCapture]::SetProcessDPIAware() | Out-Null
}

function Find-SimulatorProcess {
    $byName = Get-Process -Name 'simulator' -ErrorAction SilentlyContinue |
        Where-Object { $_.MainWindowHandle -ne [IntPtr]::Zero } |
        Select-Object -First 1
    if ($byName) { return $byName }

    return Get-Process | Where-Object {
        $_.MainWindowHandle -ne [IntPtr]::Zero -and
        $_.MainWindowTitle -match '^Connect IQ'
    } | Select-Object -First 1
}

function Capture-ToPath([string]$outPath) {
    $proc = Find-SimulatorProcess
    if (-not $proc) {
        throw "Connect IQ Simulator window not found. Ensure the simulator is running and not minimized."
    }

    $rect = New-Object WinCapture+RECT
    [WinCapture]::GetWindowRect($proc.MainWindowHandle, [ref]$rect) | Out-Null
    $w = $rect.Right - $rect.Left
    $h = $rect.Bottom - $rect.Top
    if ($w -le 0 -or $h -le 0) {
        throw "Simulator window is minimized or has zero dimensions."
    }

    $bmp = New-Object System.Drawing.Bitmap($w, $h)
    $gfx = [System.Drawing.Graphics]::FromImage($bmp)
    $hdc = $gfx.GetHdc()
    try {
        $ok = [WinCapture]::PrintWindow($proc.MainWindowHandle, $hdc, 2)
        if (-not $ok) {
            $gfx.ReleaseHdc($hdc)
            $hdc = [IntPtr]::Zero
            $gfx.CopyFromScreen($rect.Left, $rect.Top, 0, 0, $bmp.Size)
        }
    } finally {
        if ($hdc -ne [IntPtr]::Zero) { $gfx.ReleaseHdc($hdc) }
        $gfx.Dispose()
    }

    try {
        $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
    } finally {
        $bmp.Dispose()
    }
}

[Console]::Out.WriteLine("READY")
[Console]::Out.Flush()

while (($line = [Console]::In.ReadLine()) -ne $null) {
    if ($line -eq "EXIT") { break }
    if ([string]::IsNullOrWhiteSpace($line)) { continue }
    try {
        $destPath = [System.Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($line))
        Capture-ToPath $destPath
        [Console]::Out.WriteLine("OK")
    } catch {
        $msg = ($_.Exception.Message -replace '[\r\n]+', ' ')
        [Console]::Out.WriteLine("ERR:" + $msg)
    }
    [Console]::Out.Flush()
}