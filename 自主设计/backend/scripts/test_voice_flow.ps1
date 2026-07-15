# ESP32 Cough Sound Upload Test Script
# Tests the voice diagnosis API flow

$BASE_URL = "http://localhost:8990"

Write-Host "========================================" -ForegroundColor Magenta
Write-Host "  ESP32 Cough Sound Upload Test" -ForegroundColor Magenta
Write-Host "========================================" -ForegroundColor Magenta
Write-Host ""

# Check backend health
Write-Host "[1] Checking backend health..." -ForegroundColor Cyan
try {
    $health = Invoke-WebRequest -Uri "$BASE_URL/health" -UseBasicParsing -TimeoutSec 5
    $healthData = $health.Content | ConvertFrom-Json
    if ($healthData.status -eq "healthy") {
        Write-Host "    OK - Server is healthy (port $($healthData.port))" -ForegroundColor Green
    }
} catch {
    Write-Host "    ERROR - Backend not responding!" -ForegroundColor Red
    exit 1
}

# Step 1: Register test user
Write-Host "[2] Registering test user..." -ForegroundColor Cyan
$timestamp = Get-Date -Format "yyyyMMddHHmmss"
$regBody = @{
    username = "esp32_test_$timestamp"
    phone = "1380013$('{0:D4}' -f (Get-Random -Minimum 1 -Maximum 9999))"
    password = "test123"
    confirmPassword = "test123"
} | ConvertTo-Json

try {
    $reg = Invoke-WebRequest -Uri "$BASE_URL/tongue/user/register" -Method POST -ContentType "application/json" -Body $regBody -UseBasicParsing -TimeoutSec 10
    $regData = $reg.Content | ConvertFrom-Json
    
    if ($regData.code -eq 200) {
        $token = $regData.data.token
        $userId = $regData.data.userId
        Write-Host "    OK - User registered (ID: $userId)" -ForegroundColor Green
    } else {
        Write-Host "    ERROR - $($regData.message)" -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host "    ERROR - $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# Step 2: Upload and analyze cough sound
Write-Host "[3] Analyzing cough sound..." -ForegroundColor Cyan
$headers = @{
    Authorization = "Bearer $token"
    "Content-Type" = "application/json"
}

$analyzeBody = @{
    gender = "male"
    age = 35
    audioDuration = 10.5
} | ConvertTo-Json

try {
    $analyze = Invoke-WebRequest -Uri "$BASE_URL/tongue/voice/analyze" -Method POST -Headers $headers -Body $analyzeBody -UseBasicParsing -TimeoutSec 15
    $analyzeData = $analyze.Content | ConvertFrom-Json
    
    if ($analyzeData.code -eq 200) {
        $result = $analyzeData.data.result
        $audioId = $analyzeData.data.audioId
        
        Write-Host "    Audio ID: $audioId" -ForegroundColor Gray
        Write-Host "    Constitution: $($result.constitution)" -ForegroundColor Yellow
        Write-Host "    Symptoms: $($result.symptoms -join ', ')" -ForegroundColor Gray
        Write-Host "    Confidence: $([math]::Round($result.confidence * 100))%" -ForegroundColor Yellow
        Write-Host "    TQS Score: $([math]::Round($result.tqs.total, 1))" -ForegroundColor Yellow
        Write-Host "    AI Model: $($result.aiModel)" -ForegroundColor Gray
    } else {
        Write-Host "    ERROR - $($analyzeData.message)" -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host "    ERROR - $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# Step 3: Save diagnosis result
Write-Host "[4] Saving diagnosis result..." -ForegroundColor Cyan

$symptomsJson = $result.symptoms | ConvertTo-Json -Compress
$tqsJson = $result.tqs | ConvertTo-Json -Compress
$coughFeaturesJson = $result.coughFeatures | ConvertTo-Json -Compress

$saveBody = @{
    audioId = $audioId
    gender = "male"
    age = 35
    duration = 10.5
    analysisResult = @{
        constitution = $result.constitution
        symptoms = $result.symptoms
        confidence = $result.confidence
        tqs = $result.tqs
        coughFeatures = $result.coughFeatures
        aiModel = $result.aiModel
    }
} | ConvertTo-Json -Depth 5

try {
    $save = Invoke-WebRequest -Uri "$BASE_URL/tongue/voice/save" -Method POST -Headers $headers -Body $saveBody -UseBasicParsing -TimeoutSec 10
    $saveData = $save.Content | ConvertFrom-Json
    
    if ($saveData.code -eq 200) {
        $recordId = $saveData.data.recordId
        Write-Host "    OK - Record saved (ID: $recordId)" -ForegroundColor Green
    } else {
        Write-Host "    ERROR - $($saveData.message)" -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host "    ERROR - $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# Step 4: Query diagnosis history
Write-Host "[5] Querying diagnosis history..." -ForegroundColor Cyan

try {
    $history = Invoke-WebRequest -Uri "$BASE_URL/tongue/voice/history" -Method GET -Headers $headers -UseBasicParsing -TimeoutSec 10
    $historyData = $history.Content | ConvertFrom-Json
    
    if ($historyData.code -eq 200) {
        $total = $historyData.data.total
        Write-Host "    Total records: $total" -ForegroundColor Yellow
        
        if ($total -gt 0 -and $historyData.data.list) {
            $latest = $historyData.data.list[0]
            Write-Host "    Latest: ID=$($latest.id) | $($latest.constitution_type) | $($latest.symptoms)" -ForegroundColor Gray
        }
    }
} catch {
    Write-Host "    ERROR - $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "  Test Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Summary:" -ForegroundColor Cyan
Write-Host "  - User registered: ID $userId" -ForegroundColor White
Write-Host "  - Audio analyzed: $audioId" -ForegroundColor White
Write-Host "  - Diagnosis: $($result.constitution) ($(($result.confidence * 100).ToString('F0'))% confidence)" -ForegroundColor White
Write-Host "  - Record saved: ID $recordId" -ForegroundColor White