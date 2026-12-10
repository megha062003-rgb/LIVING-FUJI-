param([long]$Hwnd, [int]$W, [int]$H)
# Places the window behind the desktop icons
Add-Type @"
using System; using System.Runtime.InteropServices;
public static class D {
  [DllImport("user32.dll")] public static extern IntPtr FindWindow(string c, string t);
  [DllImport("user32.dll")] public static extern IntPtr FindWindowEx(IntPtr p, IntPtr after, string c, string t);
  [DllImport("user32.dll")] public static extern IntPtr SendMessageTimeout(IntPtr h, uint m, IntPtr w, IntPtr l, uint f, uint ms, out IntPtr r);
  [DllImport("user32.dll")] public static extern IntPtr SetParent(IntPtr c, IntPtr p);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int cx, int cy, uint f);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
}
"@
[D]::SetProcessDPIAware() | Out-Null
$zero = [IntPtr]::Zero
$progman = [D]::FindWindow("Progman", $null)
$r = $zero
[D]::SendMessageTimeout($progman, 0x052C, [IntPtr]0xD, [IntPtr]1, 0, 1000, [ref]$r) | Out-Null
Start-Sleep -Milliseconds 300
$child = [IntPtr]$Hwnd
$icons = [D]::FindWindowEx($progman, $zero, "SHELLDLL_DefView", $null)
$inner = [D]::FindWindowEx($progman, $zero, "WorkerW", $null)
if ($icons -ne $zero -and $inner -ne $zero) {
  # newer Windows 11: icons and wallpaper layer both live inside Progman
  [D]::SetParent($child, $progman) | Out-Null
  [D]::SetWindowPos($child, $icons, 0, 0, $W, $H, 0x0010) | Out-Null
} else {
  $top = $zero
  do {
    $top = [D]::FindWindowEx($zero, $top, "WorkerW", $null)
    if ($top -ne $zero -and [D]::FindWindowEx($top, $zero, "SHELLDLL_DefView", $null) -ne $zero) { break }
  } while ($top -ne $zero)
  $target = [D]::FindWindowEx($zero, $top, "WorkerW", $null)
  if ($target -eq $zero) { $target = $progman }
  [D]::SetParent($child, $target) | Out-Null
  [D]::SetWindowPos($child, $zero, 0, 0, $W, $H, 0x0014) | Out-Null
}
