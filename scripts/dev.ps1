param(
    [ValidateSet('doctor', 'dev', 'check', 'build', 'stop')]
    [string]$Command = 'dev',
    [switch]$Desktop,
    [switch]$Headless
)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
$workspaceRoot = Split-Path $projectRoot -Parent
$toolRoot = Join-Path $workspaceRoot '.tools'
$bunBin = Join-Path $toolRoot 'bun/node_modules/.bin'
$bunRelease = Join-Path $toolRoot 'bun-release/bun-windows-x64'
$bunPackage = Join-Path $toolRoot 'bun/node_modules/@oven/bun-windows-x64/bin'
$acdevBin = Join-Path $toolRoot 'acdev-ces11/current/bin'
$env:Path = "$bunRelease;$bunPackage;$bunBin;$acdevBin;$env:Path"
if (!(Get-Command acdev -ErrorAction SilentlyContinue)) {
    throw 'acdev 未安装。请按 README 的开发环境说明安装。'
}
Push-Location $projectRoot
try {
    $options = @($Command)
    if ($Desktop) {
        if ($Command -ne 'dev') { throw '-Desktop 仅用于 dev' }
        $options += @('--desktop', 'dopame')
    }
    if ($Headless) {
        if ($Command -ne 'dev') { throw '-Headless 仅用于 dev' }
        $options += '--headless'
    }
    & acdev @options
    if ($LASTEXITCODE -ne 0) { throw "acdev $Command 失败，退出码 $LASTEXITCODE" }
} finally {
    Pop-Location
}
