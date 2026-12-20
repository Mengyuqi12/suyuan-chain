# 一键启动：3 个链节点 + 业务后端 + 前端开发服务器（每个服务独立窗口）
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host '正在启动跨境溯源联盟链演示环境...' -ForegroundColor Cyan

Start-Process powershell -ArgumentList @(
    '-NoExit', '-Command', "Set-Location '$root\chain'; node ./node.js --role supplier --p2p 2727 --api 3001"
)

Start-Sleep -Milliseconds 600
Start-Process powershell -ArgumentList @(
    '-NoExit', '-Command', "Set-Location '$root\chain'; node ./node.js --role logistics --p2p 2728 --api 3002 --peers 127.0.0.1:2727"
)

Start-Sleep -Milliseconds 600
Start-Process powershell -ArgumentList @(
    '-NoExit', '-Command', "Set-Location '$root\chain'; node ./node.js --role customs --p2p 2729 --api 3003 --peers 127.0.0.1:2727,127.0.0.1:2728"
)

Start-Sleep -Milliseconds 600
Start-Process powershell -ArgumentList @(
    '-NoExit', '-Command', "Set-Location '$root\server'; node ./index.js"
)

Start-Sleep -Milliseconds 600
Start-Process powershell -ArgumentList @(
    '-NoExit', '-Command', "Set-Location '$root\web'; npm run dev"
)

Write-Host '全部服务已拉起，请在浏览器打开 http://127.0.0.1:5173' -ForegroundColor Green
Write-Host '端口：链节点 API 3001/3002/3003，P2P 2727/2728/2729，业务后端 4000，前端 5173' -ForegroundColor DarkGray
Write-Host '停止服务：直接关闭对应的命令行窗口即可。' -ForegroundColor DarkGray
