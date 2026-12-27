# Read from the repo root. PowerShell 7, no extraction or server.
param([string]$Directory = '../artifacts/0.17.0')
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$name = 'Out-of-Tokens-0.17.0-web'
$zip = Join-Path $Directory ($name + '.zip')
$expanded = Join-Path $Directory $name
$manifest = Get-Content -Raw -Encoding utf8 -LiteralPath (Join-Path $expanded 'manifest.json') | ConvertFrom-Json -AsHashtable
if ($manifest.sourceCommit -cne '56eec4ad704bd10ec75bc2178ae6f33e7b9e2f12' -or $manifest.engineVersion -cne '0.17.0' -or $manifest.includesHost) { throw 'Unexpected release' }
$digest = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash.ToLowerInvariant()
if ($digest -cne '188a24f6b069cd30e8f0b71a2b354276bd47e15ebf06f92471ec6a81066d6d2e') { throw 'Different ZIP' }
$sha = [System.Security.Cryptography.SHA256]::Create()
$archive = [System.IO.Compression.ZipFile]::OpenRead((Resolve-Path -LiteralPath $zip))
$unique = [Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
$webCount = 0
$bytes = [long]0
try {
    foreach ($entry in $archive.Entries) {
        if (!$entry.FullName.StartsWith("$name/")) { throw $entry.FullName }
        $key = $entry.FullName.Substring($name.Length+1)
        if ($key -match '(^|/)(\.|\.\.|)($|/)|[\\:]' -or !$unique.Add($key)) { throw $key }
        $stream = $entry.Open()
        try { $hash = [Convert]::ToHexString($sha.ComputeHash($stream)).ToLowerInvariant() }
        finally { $stream.Dispose() }
        $bytes += $entry.Length
        if ($key -cne 'manifest.json' -and $manifest.files[$key] -cne $hash) { throw "Manifest mismatch $key" }
        if ((Get-FileHash -LiteralPath (Join-Path $expanded $key) -Algorithm SHA256).Hash -ine $hash) { throw "Folder mismatch $key" }
        if ($key.StartsWith('web/')) {
            $webCount += 1
            $dist = Join-Path 'apps/web/dist' $key.Substring(4)
            if ((Get-FileHash -LiteralPath $dist -Algorithm SHA256).Hash -ine $hash) { throw "Build mismatch $key" }
        }
    }
} finally {
    $sha.Dispose()
    $archive.Dispose()
}
if ($unique.Count -ne $manifest.files.Count+1 -or $unique.Count -ne 532 -or $webCount -ne 366) { throw 'Package count mismatch' }
if ((Get-ChildItem -File -Force -Recurse -LiteralPath $expanded).Count -ne $unique.Count) { throw 'Unexpected files in package folder' }
if ((Get-ChildItem -File -Force -Recurse -LiteralPath 'apps/web/dist').Count -ne $webCount) { throw 'Unexpected files in build' }
[ordered]@{version=$manifest.engineVersion;source=$manifest.sourceCommit;sha256=$digest;zipBytes=(Get-Item -LiteralPath $zip).Length;files=$unique.Count;bytes=$bytes;matchedWebFiles=$webCount;cache=$manifest.cacheKey;host=$manifest.includesHost} | ConvertTo-Json
& (Join-Path $expanded 'start.cmd') --check
if ($LASTEXITCODE -ne 0) { throw 'Launcher check failed' }
