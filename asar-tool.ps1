param([Parameter(Mandatory)][ValidateSet('extract','pack')]$Mode, [Parameter(Mandatory)]$Asar, [Parameter(Mandatory)]$Dir)
# Minimal asar extract/pack (no Node needed). Unpacked entries ("unpacked": true) are not supported.
Add-Type -AssemblyName System.Web.Extensions
$ser = New-Object System.Web.Script.Serialization.JavaScriptSerializer
$ser.MaxJsonLength = [int]::MaxValue

function Align4([int]$n){ return ($n + 3) -band (-bnot 3) }

if ($Mode -eq 'extract') {
  $bytes = [IO.File]::ReadAllBytes((Resolve-Path $Asar))
  $headerSize = [BitConverter]::ToUInt32($bytes, 4)
  $strLen = [BitConverter]::ToInt32($bytes, 12)
  $json = [Text.Encoding]::UTF8.GetString($bytes, 16, $strLen)
  $header = $ser.DeserializeObject($json)
  $base = 8 + $headerSize
  function Walk($node, $path) {
    foreach ($k in $node['files'].Keys) {
      $e = $node['files'][$k]; $p = Join-Path $path $k
      if ($e.ContainsKey('files')) { New-Item -ItemType Directory -Force $p | Out-Null; Walk $e $p }
      elseif ($e.ContainsKey('link')) { Write-Warning "link skipped: $p" }
      else {
        if ($e['unpacked']) { Write-Warning "unpacked skipped: $p"; continue }
        $off = [int64]$e['offset']; $size = [int]$e['size']
        $buf = New-Object byte[] $size
        [Array]::Copy($bytes, $base + $off, $buf, 0, $size)
        [IO.File]::WriteAllBytes($p, $buf)
      }
    }
  }
  New-Item -ItemType Directory -Force $Dir | Out-Null
  Walk $header (Resolve-Path $Dir).Path
  "extracted to $Dir"
} else {
  $root = (Resolve-Path $Dir).Path
  $script:offset = [int64]0
  $script:list = New-Object System.Collections.Generic.List[string]
  function Build($path) {
    $files = [ordered]@{}
    foreach ($i in Get-ChildItem -LiteralPath $path -Force | Sort-Object Name) {
      if ($i.PSIsContainer) { $files[$i.Name] = @{ files = (Build $i.FullName) } }
      else {
        $files[$i.Name] = [ordered]@{ size = $i.Length; offset = "$script:offset" }
        $script:offset += $i.Length; $script:list.Add($i.FullName)
      }
    }
    return $files
  }
  $h = @{ files = (Build $root) }
  $json = $ser.Serialize($h)
  $jb = [Text.Encoding]::UTF8.GetBytes($json)
  $payload = 4 + (Align4 $jb.Length)       # pickle payload: strlen + string padded
  $pickle = 4 + $payload                    # header pickle total
  $out = [IO.File]::Create($Asar)
  $w = New-Object IO.BinaryWriter($out)
  $w.Write([uint32]4); $w.Write([uint32]$pickle)
  $w.Write([uint32]$payload); $w.Write([int32]$jb.Length); $w.Write($jb)
  $w.Write((New-Object byte[] ((Align4 $jb.Length) - $jb.Length)))
  foreach ($f in $script:list) { $w.Write([IO.File]::ReadAllBytes($f)) }
  $w.Close()
  "packed $($script:list.Count) files into $Asar"
}
