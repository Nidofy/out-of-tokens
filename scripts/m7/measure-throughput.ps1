# Three clean Node processes. Only the pinned series changes its own benchmark
# processes. The independent stopwatch also includes process startup and exit.
param(
    [ValidateSet('pinned','default')]
    [string]$Series = 'pinned',
    [int64]$ProcessorMask = 15363,
    [switch]$WriteArchive
)
$ErrorActionPreference = 'Stop'
if ($ProcessorMask -le 0) { throw 'Use a nonzero processor mask supported by this host.' }
$node = (Get-Command node.exe).Source
$workspace = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../..')).Path
$root = Join-Path $workspace 'harness/m7/0210'
$logs = Join-Path $root '.scratch'
[void][System.IO.Directory]::CreateDirectory($logs)
$target = if ($WriteArchive) { $root } else { $logs }
$results = foreach ($round in 1..3) {
    $label = if ($Series -eq 'pinned') { "pinned-$round" } elseif ($round -eq 1) { 'final' } else { "repeat-$round" }
    $out = Join-Path $logs "$label.log"
    $err = Join-Path $logs "$label.err"
    $arguments = @('scripts/m7/throughput.mjs', $label)
    if (-not $WriteArchive) { $arguments += '--scratch' }
    $timer = [System.Diagnostics.Stopwatch]::StartNew()
    $process = Start-Process -WindowStyle Hidden -FilePath $node -ArgumentList $arguments -WorkingDirectory $workspace `
        -RedirectStandardOutput $out -RedirectStandardError $err -PassThru
    try {
        if ($Series -eq 'pinned') {
            $process.ProcessorAffinity = [IntPtr]$ProcessorMask
            $process.PriorityClass = 'AboveNormal'
        }
        $process.Refresh()
        $mask = $process.ProcessorAffinity.ToInt64()
        $priority = $process.PriorityClass.ToString()
        if ($Series -eq 'pinned' -and ($mask -ne $ProcessorMask -or $priority -ne 'AboveNormal')) {
            throw 'Processor affinity or priority was not applied.'
        }
    } finally {
        $process.WaitForExit()
        $timer.Stop()
    }
    if ($process.ExitCode -ne 0) { throw (Get-Content -LiteralPath $err -Raw) }
    $record = Get-Content -LiteralPath (Join-Path $target "throughput-$label.json") -Raw | ConvertFrom-Json
    [PSCustomObject][ordered]@{
        label = $label
        processorMask = $mask
        priority = $priority
        processMs = [int64][Math]::Ceiling($timer.Elapsed.TotalMilliseconds)
        wallMs = $record.wallMs
        threads = $record.threads
        n = $record.n
        commands = $record.commands
        endHashDigest = $record.endHashDigest
    }
}
$results | Select-Object label, processorMask, priority, threads, n, commands, wallMs, processMs | Format-Table -AutoSize
$path = Join-Path $target "timing-$Series.json"
$summary = ($results | ConvertTo-Json -Depth 3).Replace("`r`n", "`n") + "`n"
[System.IO.File]::WriteAllText($path, $summary, [System.Text.UTF8Encoding]::new($false))
if ($results.Count -ne 3 -or @($results.endHashDigest | Sort-Object -Unique).Count -ne 1 -or
    ($results | Where-Object { $_.threads -ne 1 -or $_.n -ne 1000 -or $_.wallMs -gt 30000 })) {
    throw 'Expected three complete matching 1,000-game runs within 30 seconds each.'
}
