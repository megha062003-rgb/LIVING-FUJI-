Add-Type @"
using System; using System.Text; using System.Runtime.InteropServices;
public static class M {
  [StructLayout(LayoutKind.Sequential)] public struct P { public int X; public int Y; }
  [DllImport("user32.dll")] public static extern bool GetCursorPos(out P p);
  [DllImport("user32.dll")] public static extern IntPtr WindowFromPoint(P p);
  [DllImport("user32.dll")] public static extern IntPtr GetAncestor(IntPtr h, uint f);
  [DllImport("user32.dll", CharSet=CharSet.Auto)] public static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  public static bool OnDesktop() {
    P p; GetCursorPos(out p);
    var s = new StringBuilder(64); GetClassName(GetAncestor(WindowFromPoint(p), 2), s, 64);
    var c = s.ToString(); return c == "Progman" || c == "WorkerW";
  }
}
"@
while ($true) {
  if ([M]::OnDesktop()) { [Console]::Out.WriteLine("1") } else { [Console]::Out.WriteLine("0") }
  [Console]::Out.Flush()
  Start-Sleep -Milliseconds 200
}
