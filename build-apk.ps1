# Builds RCVEKTOR.apk using the portable toolchain in %USERPROFILE%\.androidbuild
$ErrorActionPreference = "Stop"
$d = "$env:USERPROFILE\.androidbuild"
$env:JAVA_HOME = (Get-ChildItem "$d\jdk" -Directory | Select-Object -First 1).FullName
$env:ANDROID_HOME = "$d\sdk"
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"
$sm = "$d\sdk\cmdline-tools\latest\bin\sdkmanager.bat"

if (-not (Test-Path "$d\sdk\platforms\android-34")) {
    Write-Host "Review and accept the Android SDK licenses (type y):" -ForegroundColor Yellow
    & $sm --sdk_root="$d\sdk" --licenses
    & $sm --sdk_root="$d\sdk" "platform-tools" "platforms;android-34" "build-tools;34.0.0"
}

"sdk.dir=$($d -replace '\','/')/sdk" | Set-Content -Encoding ascii "$PSScriptRoot\local.properties"
& "$d\gradle-8.7\bin\gradle.bat" -p "$PSScriptRoot" assembleRelease --no-daemon
Copy-Item "$PSScriptRoot\app\build\outputs\apk\release\app-release.apk" "$PSScriptRoot\RCVEKTOR.apk" -Force
Write-Host "APK ready: $PSScriptRoot\RCVEKTOR.apk" -ForegroundColor Green
