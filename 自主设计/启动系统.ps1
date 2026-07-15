# ============================================
# 中医智能诊断系统 - 一键启动脚本
# ============================================

Write-Output "============================================"
Write-Output "  中医智能诊断系统 - 启动中..."
Write-Output "============================================"

# 1. 检查 MySQL 服务
Write-Output "`n[1/4] 检查 MySQL 服务..."
$mysqlService = Get-Service -Name "MySQL80" -ErrorAction SilentlyContinue
if ($mysqlService.Status -ne "Running") {
    Write-Output "  MySQL 未运行，正在启动..."
    Start-Service "MySQL80"
} else {
    Write-Output "  MySQL 正在运行 ✓"
}

# 2. 检查数据库是否存在
Write-Output "`n[2/4] 检查数据库..."
$mysqlPath = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"
$dbCheck = & $mysqlPath -u root -p000595 -e "SELECT COUNT(*) as cnt FROM information_schema.tables WHERE table_schema = 'tongue_diagnosis'" 2>$null
if ($dbCheck -match "0") {
    Write-Output "  数据库不存在，正在初始化..."
    $sqlPath = Join-Path $PSScriptRoot "backend\database_full.sql"
    $tempPath = "$env:TEMP\db_init.sql"
    $content = Get-Content $sqlPath -Raw -Encoding UTF8
    [System.IO.File]::WriteAllText($tempPath, $content, [System.Text.UTF8Encoding]::new($true))
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $mysqlPath
    $psi.Arguments = "-u root -p000595 --default-character-set=utf8mb4"
    $psi.RedirectStandardInput = $true
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $psi.UseShellExecute = $false
    $p = [System.Diagnostics.Process]::Start($psi)
    $p.StandardInput.WriteLine(Get-Content $tempPath -Raw)
    $p.StandardInput.Close()
    $p.WaitForExit(30000)
    Write-Output "  数据库初始化完成 ✓"
    
    # 重置管理员密码
    Push-Location (Join-Path $PSScriptRoot "backend")
    node reset_admin.js
    node fix_admin.js
    Pop-Location
} else {
    Write-Output "  数据库已存在 ✓"
}

# 3. 检查后端依赖
Write-Output "`n[3/4] 检查后端依赖..."
$backendDir = Join-Path $PSScriptRoot "backend"
if (-not (Test-Path (Join-Path $backendDir "node_modules\express"))) {
    Write-Output "  安装后端依赖..."
    Push-Location $backendDir
    npm install
    Pop-Location
} else {
    Write-Output "  后端依赖完整 ✓"
}

# 4. 启动后端服务
Write-Output "`n[4/4] 启动后端服务..."
$nodePath = (Get-Command node).Source
$psi = New-Object System.Diagnostics.ProcessStartInfo
$psi.FileName = $nodePath
$psi.Arguments = "app.js"
$psi.WorkingDirectory = $backendDir
$psi.UseShellExecute = $true
$psi.WindowTitle = "中医诊断后端 (端口 8990)"
[System.Diagnostics.Process]::Start($psi) | Out-Null

Start-Sleep -Seconds 3
Write-Output "`n============================================"
Write-Output "  系统启动完成！"
Write-Output "============================================"
Write-Output ""
Write-Output "  后端API:    http://localhost:8990"
Write-Output "  健康检查:    http://localhost:8990/health"
Write-Output "  管理后台:    双击 admin-web/index.html 用浏览器打开"
Write-Output ""
Write-Output "  管理员账号:  13800000000 / admin123"
Write-Output ""
Write-Output "  小程序:      用微信开发者工具打开项目根目录"
Write-Output "============================================"
Write-Output ""
Write-Output "按任意键退出此窗口（后端服务会继续运行）..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
