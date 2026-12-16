$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    npm.cmd run deploy
    if ($LASTEXITCODE -ne 0) { throw 'Deploy failed' }
} finally { Pop-Location }
