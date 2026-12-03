$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
$workspaceRoot = Split-Path $projectRoot -Parent
$node26 = Join-Path $workspaceRoot '.tools/node26/node.exe'
$sourceRoot = Join-Path $projectRoot '.work/upstream'
if (!(Test-Path -LiteralPath $sourceRoot)) {
    & node (Join-Path $PSScriptRoot 'prepare-upstream.mjs')
    if ($LASTEXITCODE -ne 0) { throw '准备上游源码失败' }
}
$nodeCommand = 'node'
if (Test-Path -LiteralPath (Join-Path $workspaceRoot '.tools/node26/verified')) { $nodeCommand = $node26 }
& $nodeCommand (Join-Path $PSScriptRoot 'sync-upstream.mjs')
if ($LASTEXITCODE -ne 0) { throw '同步迁移补丁失败；请处理冲突后重新构建。' }
Push-Location (Join-Path $sourceRoot 'apps/web')
$savedEnvironment = @{}
foreach ($name in @('SKIP_ENV_VALIDATION', 'NODE_ENV', 'DATABASE_URL', 'NEXT_TELEMETRY_DISABLED')) {
    $savedEnvironment[$name] = [Environment]::GetEnvironmentVariable($name, 'Process')
}
try {
    $env:SKIP_ENV_VALIDATION = '1'
    $env:NODE_ENV = 'production'
    $env:DATABASE_URL = 'postgresql://build:build@localhost:5432/build'
    $env:NEXT_TELEMETRY_DISABLED = '1'
    & $nodeCommand --import tsx node_modules/next/dist/bin/next build --webpack
    if ($LASTEXITCODE -ne 0) { throw 'Norish 生产构建失败' }
} finally {
    foreach ($name in $savedEnvironment.Keys) {
        [Environment]::SetEnvironmentVariable($name, $savedEnvironment[$name], 'Process')
    }
    Pop-Location
}
