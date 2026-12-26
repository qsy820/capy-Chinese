$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$renderer = Join-Path $env:LOCALAPPDATA "Programs\Capy\resources\renderer"
$shell = Join-Path $renderer "_shell.html"
$backup = Join-Path $root "backup\_shell.html.orig"
if (Test-Path $backup) {
  Copy-Item $backup $shell -Force
}
Remove-Item (Join-Path $renderer "capy-zh.js") -ErrorAction SilentlyContinue
Remove-Item (Join-Path $renderer "capy-zh-dict.json") -ErrorAction SilentlyContinue
Write-Host ""
Write-Host "汉化已卸载，Capy 将恢复英文界面（重新打开 Capy 后生效）。" -ForegroundColor Green
Write-Host ""
Read-Host "按回车键关闭"
