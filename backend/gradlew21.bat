@echo off
rem ============================================================
rem  Runs Gradle with JDK 21. Same arguments as gradlew.bat:
rem    gradlew21.bat build
rem    gradlew21.bat bootRun
rem  Uses JDK 21 only inside this script, even if the default Java
rem  on this PC is newer (e.g. 26). Nothing else on the PC changes.
rem  To choose a JDK folder yourself, set KOKTELO_JAVA21_HOME.
rem ============================================================
setlocal
set "JDK21="

if not defined KOKTELO_JAVA21_HOME goto search
call :try "%KOKTELO_JAVA21_HOME%"
if defined JDK21 goto run
echo [gradlew21] KOKTELO_JAVA21_HOME is not a JDK 21 folder.
exit /b 1

:search
rem Common install folders. If several match, the last one by name (usually newest) wins.
for /d %%D in ("%ProgramFiles%\Eclipse Adoptium\jdk-21*") do call :try "%%~D"
for /d %%D in ("%ProgramFiles%\Java\jdk-21*") do call :try "%%~D"
for /d %%D in ("%ProgramFiles%\Microsoft\jdk-21*") do call :try "%%~D"
for /d %%D in ("%ProgramFiles%\Amazon Corretto\jdk21*") do call :try "%%~D"
for /d %%D in ("%ProgramFiles%\Zulu\zulu-21*") do call :try "%%~D"
for /d %%D in ("%ProgramFiles%\BellSoft\LibericaJDK-21*") do call :try "%%~D"
for /d %%D in ("%USERPROFILE%\.jdks\*21*") do call :try "%%~D"
if defined JDK21 goto run
echo [gradlew21] JDK 21 not found.
echo [gradlew21] Install it:  winget install EclipseAdoptium.Temurin.21.JDK
echo [gradlew21] Or set:      set KOKTELO_JAVA21_HOME=C:\path\to\jdk-21
exit /b 1

:run
set "JAVA_HOME=%JDK21%"
set "PATH=%JDK21%\bin;%PATH%"
echo [gradlew21] JAVA_HOME=%JDK21%
call "%~dp0gradlew.bat" %*
exit /b %ERRORLEVEL%

rem ------------------------------------------------------------
rem  :try <folder>
rem  Accepts the folder when bin\java.exe exists and "java -version"
rem  reports 21 (e.g. version "21" or "21.0.5"). 210 or 17.0.21 do not match.
rem ------------------------------------------------------------
:try
if not exist "%~1\bin\java.exe" exit /b 0
"%~1\bin\java.exe" -version 2>&1 | findstr /r /c:"version .21[^0-9]" >nul
if errorlevel 1 exit /b 0
set "JDK21=%~1"
exit /b 0
