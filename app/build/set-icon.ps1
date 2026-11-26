# .exe dosyasının simgesini .ico ile değiştirir (rcedit indirmeden, Windows UpdateResource API ile)
param([string]$Exe, [string]$Ico)
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @'
using System; using System.Runtime.InteropServices; using System.Collections.Generic;
public static class ResIcon {
  [DllImport("kernel32.dll", SetLastError=true, CharSet=CharSet.Unicode)] static extern IntPtr BeginUpdateResource(string f, bool del);
  [DllImport("kernel32.dll", SetLastError=true)] static extern bool UpdateResource(IntPtr h, IntPtr type, IntPtr name, ushort lang, byte[] data, uint size);
  [DllImport("kernel32.dll", SetLastError=true)] static extern bool EndUpdateResource(IntPtr h, bool discard);
  [DllImport("kernel32.dll", SetLastError=true, CharSet=CharSet.Unicode)] static extern IntPtr LoadLibraryEx(string f, IntPtr h, uint flags);
  [DllImport("kernel32.dll")] static extern bool FreeLibrary(IntPtr h);
  delegate bool EnumName(IntPtr m, IntPtr t, IntPtr n, IntPtr p);
  delegate bool EnumLang(IntPtr m, IntPtr t, IntPtr n, ushort l, IntPtr p);
  [DllImport("kernel32.dll")] static extern bool EnumResourceNames(IntPtr m, IntPtr t, EnumName f, IntPtr p);
  [DllImport("kernel32.dll")] static extern bool EnumResourceLanguages(IntPtr m, IntPtr t, IntPtr n, EnumLang f, IntPtr p);
  public static void Set(string exe, byte[] ico) {
    IntPtr RT_ICON = (IntPtr)3, RT_GROUP = (IntPtr)14;
    // mevcut ilk simge grubunun adını ve dilini bul
    IntPtr mod = LoadLibraryEx(exe, IntPtr.Zero, 0x2);
    int groupId = 1; ushort lang = 1033;
    EnumResourceNames(mod, RT_GROUP, (m, t, n, p) => {
      if (((long)n >> 16) == 0) { groupId = (int)n; EnumResourceLanguages(m, t, n, (a, b, c, l, d) => { lang = l; return false; }, IntPtr.Zero); return false; }
      return true; }, IntPtr.Zero);
    FreeLibrary(mod);
    int count = BitConverter.ToUInt16(ico, 4);
    byte[] grp = new byte[6 + 14 * count]; Array.Copy(ico, 0, grp, 0, 6);
    IntPtr h = BeginUpdateResource(exe, false);
    if (h == IntPtr.Zero) throw new Exception("BeginUpdateResource " + Marshal.GetLastWin32Error());
    for (int i = 0; i < count; i++) {
      int o = 6 + 16 * i; int size = BitConverter.ToInt32(ico, o + 8), off = BitConverter.ToInt32(ico, o + 12);
      byte[] img = new byte[size]; Array.Copy(ico, off, img, 0, size);
      ushort id = (ushort)(100 + i);
      if (!UpdateResource(h, RT_ICON, (IntPtr)id, lang, img, (uint)size)) throw new Exception("UpdateResource icon " + Marshal.GetLastWin32Error());
      int g = 6 + 14 * i; Array.Copy(ico, o, grp, g, 12); BitConverter.GetBytes(id).CopyTo(grp, g + 12);
    }
    if (!UpdateResource(h, RT_GROUP, (IntPtr)groupId, lang, grp, (uint)grp.Length)) throw new Exception("UpdateResource group " + Marshal.GetLastWin32Error());
    if (!EndUpdateResource(h, false)) throw new Exception("EndUpdateResource " + Marshal.GetLastWin32Error());
  }
}
'@
[ResIcon]::Set((Resolve-Path $Exe).Path, [IO.File]::ReadAllBytes((Resolve-Path $Ico).Path))
"simge yazildi: $Exe"
