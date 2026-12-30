param([Parameter(Mandatory)][string]$Directory)
$ErrorActionPreference = 'Stop'
$base = (Resolve-Path -LiteralPath $Directory).Path
$name = 'Out-of-Tokens-0.20.1-web'
$expanded = Join-Path $base $name
$zip = Join-Path $base ($name+'.zip')
$sha = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash.ToLowerInvariant()
if ((Get-Content -LiteralPath (Join-Path $base 'SHA256SUMS.txt') -Raw).TrimEnd() -cne ($sha+'  '+$name+'.zip')) { throw 'Checksum mismatch' }
$expected = [Collections.Generic.Dictionary[string,string]]::new([StringComparer]::Ordinal)
foreach ($file in Get-ChildItem -LiteralPath $expanded -File -Recurse -Force) {
    $expected.Add([IO.Path]::GetRelativePath($base,$file.FullName).Replace('\','/'),$file.FullName)
}
$reader = [System.IO.Compression.ZipFile]::OpenRead($zip)
try {
    $bytes = 0L
    $count = $reader.Entries.Count
    if ($count -ne $expected.Count) { throw 'File count mismatch' }
    foreach ($entry in $reader.Entries) {
        $path = $entry.FullName
        if (-not $expected.ContainsKey($path)) { throw "Unexpected or duplicated $path" }
        $raw = [System.IO.File]::ReadAllBytes($expected[$path])
        $stream = $entry.Open()
        $dest = [System.IO.MemoryStream]::new()
        try {
            $stream.CopyTo($dest)
            if (-not [System.Linq.Enumerable]::SequenceEqual[byte]($raw,$dest.ToArray())) { throw "Byte mismatch for $path" }
            $bytes += $dest.Length
        } finally { $dest.Dispose(); $stream.Dispose() }
        [void]$expected.Remove($path)
    }
    if ($expected.Count) { throw 'Missing entries' }
} finally { $reader.Dispose() }
[ordered]@{reader=[System.Runtime.InteropServices.RuntimeInformation]::FrameworkDescription; zipSHA256=$sha; zipBytes=(Get-Item -LiteralPath $zip).Length; entries=$count; expandedBytes=$bytes; missing=$expected.Count; differences=0} | ConvertTo-Json
