$ErrorActionPreference = 'Stop'

$sourcePath = Join-Path $PSScriptRoot '..\tools\ResetLocalAccountPassword.java'
$backendRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$workspaceRoot = (Resolve-Path (Join-Path $backendRoot '..')).Path
$h2Roots = @(
    (Join-Path $workspaceRoot '.maven-home\repository\com\h2database\h2'),
    (Join-Path $env:USERPROFILE '.m2\repository\com\h2database\h2')
)
$h2Jar = $h2Roots |
    Where-Object { Test-Path -LiteralPath $_ } |
    ForEach-Object { Get-ChildItem -LiteralPath $_ -Filter 'h2-*.jar' -File -Recurse } |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 1

if (-not $h2Jar) {
    throw 'H2 driver jar not found. Start the backend once with Maven, then run this script again.'
}

$buildDir = Join-Path ([System.IO.Path]::GetTempPath()) ('pel-password-reset-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $buildDir | Out-Null
try {
    & javac -cp $h2Jar.FullName -d $buildDir $sourcePath
    if ($LASTEXITCODE -ne 0) { throw 'Could not compile the local recovery tool.' }

    Push-Location $backendRoot
    try {
        $javaClassPath = "$buildDir;$($h2Jar.FullName)"
        & java -cp $javaClassPath ResetLocalAccountPassword @args
        if ($LASTEXITCODE -ne 0) { throw 'Password recovery did not complete.' }
    } finally {
        Pop-Location
    }
} finally {
    Remove-Item -LiteralPath $buildDir -Recurse -Force -ErrorAction SilentlyContinue
}
