$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (-not $env:JAVA_HOME) {
  $studioJdk = Join-Path $env:ProgramFiles 'Android\Android Studio\jbr'
  if (Test-Path "$studioJdk\bin\java.exe") { $env:JAVA_HOME = $studioJdk }
}
if (-not $env:ANDROID_HOME -and -not $env:ANDROID_SDK_ROOT) {
  $sdk = Join-Path $env:LOCALAPPDATA 'Android\Sdk'
  if (Test-Path $sdk) { $env:ANDROID_HOME = $sdk }
}
if (-not (Test-Path 'local.properties') -and -not $env:ANDROID_HOME -and -not $env:ANDROID_SDK_ROOT) { throw 'Install Android Studio and Android SDK Platform 36 first, or set ANDROID_HOME.' }
$version = '8.11.1'
$base = Join-Path $env:LOCALAPPDATA 'BillionaireBuild'
$gradle = Join-Path $base "gradle-$version\bin\gradle.bat"
if (-not (Test-Path $gradle)) {
  New-Item -ItemType Directory -Force $base | Out-Null
  $zip = Join-Path $base "gradle-$version-bin.zip"
  $url = "https://services.gradle.org/distributions/gradle-$version-bin.zip"
  Invoke-WebRequest -UseBasicParsing $url -OutFile $zip
  $hash = (Invoke-WebRequest -UseBasicParsing "$url.sha256").Content.Trim()
  if ((Get-FileHash -Algorithm SHA256 $zip).Hash.ToLower() -ne $hash.ToLower()) { throw 'Gradle checksum mismatch.' }
  Expand-Archive -Path $zip -DestinationPath $base -Force
  Remove-Item $zip
}
& $gradle --no-daemon :app:lintRelease :app:bundleRelease
if ($LASTEXITCODE -ne 0) { throw 'Gradle build failed.' }
$bundle = 'app\build\outputs\bundle\release\app-release.aab'
if (-not (Test-Path $bundle)) { throw 'Bundle output missing.' }
Write-Host "Unsigned Android App Bundle at $bundle"
Write-Host "Keep your signing key private. Do not upload an unsigned file."
