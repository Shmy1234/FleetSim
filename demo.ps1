$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    node tools/demo.mjs @args
    exit $LASTEXITCODE
} finally {
    Pop-Location
}
