$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$renderer = Join-Path $env:LOCALAPPDATA "Programs\Capy\resources\renderer"
$shell = Join-Path $renderer "_shell.html"
if (-not (Test-Path $shell)) {
  Write-Host "找不到 Capy 客户端，请确认已经安装 Capy 桌面版。" -ForegroundColor Red
  exit 1
}
$backup = Join-Path $root "backup\_shell.html.orig"
if (-not (Test-Path $backup)) {
  Copy-Item $shell $backup -Force
}
Copy-Item (Join-Path $root "capy-zh.js") $renderer -Force
Copy-Item (Join-Path $root "capy-zh-dict.json") $renderer -Force
$html = [System.IO.File]::ReadAllText($shell, [System.Text.Encoding]::UTF8)
if ($html -notmatch "capy-zh\.js") {
  $index = $html.LastIndexOf("</head>")
  if ($index -lt 0) { Write-Host "无法识别客户端页面结构，安装失败。" -ForegroundColor Red; exit 1 }
  $html = $html.Substring(0, $index) + '<script src="/capy-zh.js"></script>' + $html.Substring($index)
  [System.IO.File]::WriteAllText($shell, $html, (New-Object System.Text.UTF8Encoding($false)))
}
Write-Host ""
Write-Host "汉化包已安装成功！" -ForegroundColor Green
Write-Host "请右键任务栏右下角的 Capy 图标，选择退出后重新打开 Capy，界面就会变成中文。"
Write-Host ""
Read-Host "按回车键关闭"
