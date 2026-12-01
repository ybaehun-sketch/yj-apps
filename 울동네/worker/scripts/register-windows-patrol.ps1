param(
  [ValidateSet("Home", "Office", "Laptop")]
  [string]$Mode = "Home"
)

$ErrorActionPreference = "Stop"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$cmdPath = Join-Path $scriptDir "run-scheduled-patrol.cmd"
$relayVbsPath = Join-Path $scriptDir "run-korean-relay.vbs"

if (-not (Test-Path $cmdPath)) {
  throw "실행 파일을 찾을 수 없습니다: $cmdPath"
}

$actionArg = "`"$cmdPath`""
$relayActionArg = "wscript.exe `"$relayVbsPath`""

if ($Mode -eq "Office") {
  # 회사 컴퓨터: 집 컴퓨터(11:10 / 17:10)와 겹치지 않도록 10분 차이 적용 (11:20 / 17:20)
  $tnMorning = "Uldongne_Patrol_Office_1120"
  $tnAfternoon = "Uldongne_Patrol_Office_1720"
  $tnRelay = "YJ_Uldongne_Korean_Relay_Office"
  $timeMorning = "11:20"
  $timeAfternoon = "17:20"
  $timeRelay = "18:27"
} elseif ($Mode -eq "Laptop") {
  # 노트북: 집(11:10)·회사(11:20)가 모두 꺼져 있을 때만 이어받도록 20분 차이 적용 (11:30 / 17:30)
  $tnMorning = "Uldongne_Patrol_Laptop_1130"
  $tnAfternoon = "Uldongne_Patrol_Laptop_1730"
  $tnRelay = "YJ_Uldongne_Korean_Relay_Laptop"
  $timeMorning = "11:30"
  $timeAfternoon = "17:30"
  $timeRelay = "18:37"
} else {
  # 집 컴퓨터: 기존 표준 시간 (11:10 / 17:10 / 18:17)
  $tnMorning = "Uldongne_Patrol_1110"
  $tnAfternoon = "Uldongne_Patrol_1710"
  $tnRelay = "YJ_Uldongne_Korean_Relay"
  $timeMorning = "11:10"
  $timeAfternoon = "17:10"
  $timeRelay = "18:17"
}

# 1. 월~금 오전 순찰
schtasks /Create /TN $tnMorning /TR $actionArg /SC WEEKLY /D MON,TUE,WED,THU,FRI /ST $timeMorning /F | Out-Null

# 2. 월~금 오후 순찰 + 블로그 초안 작성
schtasks /Create /TN $tnAfternoon /TR $actionArg /SC WEEKLY /D MON,TUE,WED,THU,FRI /ST $timeAfternoon /F | Out-Null

# 3. 매일 한국 지자체/가족센터 중계 순찰
if (Test-Path $relayVbsPath) {
  schtasks /Create /TN $tnRelay /TR $relayActionArg /SC DAILY /ST $timeRelay /F | Out-Null
}

Write-Host "=========================================================="
Write-Host " [울동네] $Mode 모드 자동 순찰 예약 등록 완료!"
Write-Host " - 오전 순찰: 평일(월~금) $timeMorning ($tnMorning)"
Write-Host " - 오후 순찰: 평일(월~금) $timeAfternoon ($tnAfternoon)"
Write-Host " - 중계 순찰: 매일 $timeRelay ($tnRelay)"
Write-Host " - 특징: 다른 기지에서 이미 순찰 완료 시 자동 건너뜀(중복 방지)"
Write-Host "=========================================================="
schtasks /Query /TN $tnMorning /FO LIST | Select-String "TaskName|Next Run Time|Schedule Type"
schtasks /Query /TN $tnAfternoon /FO LIST | Select-String "TaskName|Next Run Time|Schedule Type"
