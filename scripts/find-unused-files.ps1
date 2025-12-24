$searchPaths = @('src','lib','scripts','app','imports')
$files = @()
foreach ($p in $searchPaths) {
    if (Test-Path $p) {
        $files += Get-ChildItem $p -Recurse -Include *.ts,*.tsx,*.js,*.jsx -File -ErrorAction SilentlyContinue
    }
}
$allFiles = $files | Where-Object { $_.FullName -notmatch '\\node_modules\\' -and $_.FullName -notmatch '\\dist\\' }
$paths = $allFiles | ForEach-Object { $_.FullName }

$result = @()
foreach ($f in $allFiles) {
    $name = [IO.Path]::GetFileNameWithoutExtension($f.Name)
    try {
        $matches = Select-String -Path $paths -Pattern "\b$name\b" -SimpleMatch -ErrorAction SilentlyContinue
    } catch {
        $matches = @()
    }
    $count = 0
    if ($matches -is [System.Array]) { $count = $matches.Count } elseif ($matches) { $count = 1 }
    if ($count -le 1) {
        $result += "$($f.FullName) | $count"
    }
}

# Output header and results
Write-Output "Potentially unused files (file | occurrenceCount):"
$result | Sort-Object
