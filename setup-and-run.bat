@echo off
setlocal EnableExtensions DisableDelayedExpansion
title STAFF - Setup and Run
cd /d "%~dp0"

echo.
echo ============================================================
echo   STAFF - first-run setup and server launcher
echo ============================================================
echo This may install Java 21 and MariaDB if they are missing.
echo Internet access is required the first time. Approve installer
echo prompts from Windows if they appear.
echo.

if not exist "mvnw.cmd" (
    echo ERROR: mvnw.cmd is missing. Run this file from the complete STAFF project folder.
    goto :failed
)
if not exist ".mvn\wrapper\maven-wrapper.properties" (
    echo ERROR: Maven wrapper files are missing. Copy the complete STAFF project folder.
    goto :failed
)

if exist ".staff-local.env" call :loadLocalConfig
if not defined STAFF_DB_PORT set "STAFF_DB_PORT=3306"
if not defined PORT set "PORT=8082"
if not defined STAFF_DB_URL set "STAFF_DB_URL=jdbc:mysql://127.0.0.1:%STAFF_DB_PORT%/staff_demo_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC&characterEncoding=UTF-8"
if not defined STAFF_DB_USERNAME set "STAFF_DB_USERNAME=staff_local"


call :checkAppPort
if /I "%APP_PORT_OPEN%"=="True" (
    echo ERROR: Port %PORT% is already in use.
    echo Close the current server or choose another PORT before running this launcher.
    goto :failed
)

call :ensureJava
if errorlevel 1 goto :failed

call :ensureDatabase
if errorlevel 1 goto :failed

echo.
echo [3/3] Building STAFF and starting the server...
call "%~dp0mvnw.cmd" -Dmaven.test.skip=true package
if errorlevel 1 (
    echo ERROR: The Maven build failed. Check the messages above and try again.
    goto :failed
)

if not exist "target\staff-backend-0.0.1-SNAPSHOT.jar" (
    echo ERROR: Maven finished without creating the application JAR.
    goto :failed
)

echo.
echo STAFF is starting at http://localhost:%PORT%/api/dashboard/view
echo Demo sign-ins: admin/admin, manager/manager, employee/employee
echo Press Ctrl+C in this window to stop the server.
echo.
java -jar "target\staff-backend-0.0.1-SNAPSHOT.jar"
set "APP_EXIT=%ERRORLEVEL%"
echo.
echo STAFF stopped with exit code %APP_EXIT%.
pause
exit /b %APP_EXIT%

:ensureJava
echo [1/3] Checking Java 21 or newer...
if defined JAVA_HOME if exist "%JAVA_HOME%\bin\java.exe" set "PATH=%JAVA_HOME%\bin;%PATH%"
call :java21plus
if not errorlevel 1 goto :javaReady

where.exe winget >nul 2>&1
if errorlevel 1 (
    echo ERROR: Java 21+ is missing and winget is not available.
    echo Install a JDK from https://learn.microsoft.com/java/openjdk/download
    exit /b 1
)

echo Installing Microsoft OpenJDK 21 with winget...
winget install --id Microsoft.OpenJDK.21 --exact --source winget --silent --accept-package-agreements --accept-source-agreements
if errorlevel 1 (
    echo ERROR: Java installation failed. Run this launcher as an administrator and retry.
    exit /b 1
)

for /d %%D in ("%ProgramFiles%\Microsoft\jdk-21*") do if exist "%%D\bin\java.exe" set "JAVA_HOME=%%D"
if not defined JAVA_HOME for /d %%D in ("%ProgramFiles%\Eclipse Adoptium\jdk-21*") do if exist "%%D\bin\java.exe" set "JAVA_HOME=%%D"
if defined JAVA_HOME set "PATH=%JAVA_HOME%\bin;%PATH%"
call :java21plus
if errorlevel 1 (
    echo ERROR: Java 21 was installed but is not available in this command window.
    echo Close this window, then run setup-and-run.bat again.
    exit /b 1
)

:javaReady
if defined JAVA_HOME if not exist "%JAVA_HOME%\bin\java.exe" set "JAVA_HOME="
java -version 2>&1
exit /b 0

:java21plus
java -version 2>&1 | findstr /R /C:"21\." /C:"22\." /C:"23\." /C:"24\." /C:"25\." >nul
exit /b %ERRORLEVEL%

:ensureDatabase
echo.
echo [2/3] Preparing the local MariaDB database...
call :checkDatabasePort
if /I not "%DB_PORT_OPEN%"=="True" (
    sc query MariaDB >nul 2>&1
    if not errorlevel 1 net start MariaDB >nul 2>&1
    call :checkDatabasePort
)
if /I not "%DB_PORT_OPEN%"=="True" (
    where.exe winget >nul 2>&1
    if errorlevel 1 (
        echo ERROR: No database is listening on port %STAFF_DB_PORT%, and winget is not available.
        echo Install MariaDB Server 11.8 LTS, then rerun this launcher.
        echo Download: https://mariadb.org/download/
        exit /b 1
    )
    if not defined STAFF_DB_ROOT_PASSWORD for /f "delims=" %%P in ('powershell -NoProfile -Command "[guid]::NewGuid().ToString()"') do set "STAFF_DB_ROOT_PASSWORD=%%P"
    echo Installing MariaDB Server LTS on port %STAFF_DB_PORT%...
    winget install --id MariaDB.Server.LTS --exact --source winget --silent --accept-package-agreements --accept-source-agreements --custom "SERVICENAME=MariaDB PORT=%STAFF_DB_PORT% PASSWORD=%STAFF_DB_ROOT_PASSWORD%"
    if errorlevel 1 (
        echo ERROR: MariaDB installation failed. Run this launcher as an administrator and retry.
        exit /b 1
    )
    net start MariaDB >nul 2>&1
)

call :waitForDatabase
if errorlevel 1 (
    echo ERROR: MariaDB did not start on port %STAFF_DB_PORT%.
    echo If another MySQL or MariaDB instance uses a different port, set STAFF_DB_PORT before rerunning.
    exit /b 1
)

call :findDatabaseClient
if not defined DB_CLIENT (
    echo ERROR: Could not find mariadb.exe or mysql.exe.
    echo Install the MariaDB command-line client, then rerun this launcher.
    exit /b 1
)

if exist ".staff-local.env" (
    call :checkStaffDatabaseLogin
    if not errorlevel 1 (
        echo Existing local STAFF database connection is ready.
        exit /b 0
    )
    echo The saved STAFF database account could not connect. Repairing it with database administrator access...
)

if not defined STAFF_DB_PASSWORD for /f "delims=" %%P in ('powershell -NoProfile -Command "[guid]::NewGuid().ToString()"') do set "STAFF_DB_PASSWORD=%%P"
if not defined STAFF_DB_ROOT_PASSWORD (
    "%DB_CLIENT%" --protocol=tcp --host=127.0.0.1 --port=%STAFF_DB_PORT% --user=root --skip-password --execute="SELECT 1" >nul 2>&1
    if errorlevel 1 set /p "STAFF_DB_ROOT_PASSWORD=Enter the MariaDB root password (press Enter if it is blank): "
)

set "DB_ROOT_AUTH=--skip-password"
if defined STAFF_DB_ROOT_PASSWORD set "DB_ROOT_AUTH=--password=%STAFF_DB_ROOT_PASSWORD%"
if not exist "target" mkdir "target"
(
    echo CREATE DATABASE IF NOT EXISTS staff_demo_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
    echo CREATE USER IF NOT EXISTS '%STAFF_DB_USERNAME%'@'localhost' IDENTIFIED BY '%STAFF_DB_PASSWORD%';
    echo ALTER USER '%STAFF_DB_USERNAME%'@'localhost' IDENTIFIED BY '%STAFF_DB_PASSWORD%';
    echo CREATE USER IF NOT EXISTS '%STAFF_DB_USERNAME%'@'127.0.0.1' IDENTIFIED BY '%STAFF_DB_PASSWORD%';
    echo ALTER USER '%STAFF_DB_USERNAME%'@'127.0.0.1' IDENTIFIED BY '%STAFF_DB_PASSWORD%';
    echo GRANT ALL PRIVILEGES ON staff_demo_db.* TO '%STAFF_DB_USERNAME%'@'localhost';
    echo GRANT ALL PRIVILEGES ON staff_demo_db.* TO '%STAFF_DB_USERNAME%'@'127.0.0.1';
) > "target\staff-db-bootstrap.sql"

"%DB_CLIENT%" --protocol=tcp --host=127.0.0.1 --port=%STAFF_DB_PORT% --user=root %DB_ROOT_AUTH% < "target\staff-db-bootstrap.sql"
if errorlevel 1 (
    echo ERROR: Could not prepare staff_db. Check the root password, database port and privileges.
    exit /b 1
)

(
    echo STAFF_DB_PORT=%STAFF_DB_PORT%
    echo STAFF_DB_USERNAME=%STAFF_DB_USERNAME%
    echo STAFF_DB_PASSWORD=%STAFF_DB_PASSWORD%
    echo STAFF_DB_ROOT_PASSWORD=%STAFF_DB_ROOT_PASSWORD%
) > ".staff-local.env"
echo Created or reused staff_db and saved local-only connection settings in .staff-local.env.
exit /b 0

:loadLocalConfig
for /f "usebackq tokens=1,* delims==" %%A in (".staff-local.env") do (
    if /I "%%A"=="STAFF_DB_PORT" set "STAFF_DB_PORT=%%B"
    if /I "%%A"=="STAFF_DB_USERNAME" set "STAFF_DB_USERNAME=%%B"
    if /I "%%A"=="STAFF_DB_PASSWORD" set "STAFF_DB_PASSWORD=%%B"
    if /I "%%A"=="STAFF_DB_ROOT_PASSWORD" set "STAFF_DB_ROOT_PASSWORD=%%B"
)
exit /b 0

:checkStaffDatabaseLogin
"%DB_CLIENT%" --protocol=tcp --host=127.0.0.1 --port=%STAFF_DB_PORT% --user=%STAFF_DB_USERNAME% --password=%STAFF_DB_PASSWORD% staff_demo_db --execute="SELECT 1" >nul 2>&1
exit /b %ERRORLEVEL%

:findDatabaseClient
set "DB_CLIENT="
for /f "delims=" %%C in ('where.exe mariadb 2^>nul') do if not defined DB_CLIENT set "DB_CLIENT=%%C"
if not defined DB_CLIENT for /f "delims=" %%C in ('where.exe mysql 2^>nul') do if not defined DB_CLIENT set "DB_CLIENT=%%C"
if not defined DB_CLIENT for /d %%D in ("%ProgramFiles%\MariaDB*") do if exist "%%D\bin\mariadb.exe" set "DB_CLIENT=%%D\bin\mariadb.exe"
if not defined DB_CLIENT for /d %%D in ("%ProgramFiles%\MariaDB*") do if exist "%%D\bin\mysql.exe" set "DB_CLIENT=%%D\bin\mysql.exe"
if not defined DB_CLIENT for /d %%D in ("%ProgramFiles%\MySQL\MySQL Server*") do if exist "%%D\bin\mysql.exe" set "DB_CLIENT=%%D\bin\mysql.exe"
exit /b 0

:checkDatabasePort
set "DB_PORT_OPEN=False"
for /f "delims=" %%T in ('powershell -NoProfile -Command "(Test-NetConnection -ComputerName 127.0.0.1 -Port %STAFF_DB_PORT% -InformationLevel Quiet -WarningAction SilentlyContinue)" 2^>nul') do set "DB_PORT_OPEN=%%T"
exit /b 0

:checkAppPort
set "APP_PORT_OPEN=False"
for /f "delims=" %%T in ('powershell -NoProfile -Command "(Test-NetConnection -ComputerName 127.0.0.1 -Port %PORT% -InformationLevel Quiet -WarningAction SilentlyContinue)" 2^>nul') do set "APP_PORT_OPEN=%%T"
exit /b 0

:waitForDatabase
set /a DB_WAIT_COUNT=0
:waitForDatabaseLoop
call :checkDatabasePort
if /I "%DB_PORT_OPEN%"=="True" exit /b 0
set /a DB_WAIT_COUNT+=1
if %DB_WAIT_COUNT% GEQ 30 exit /b 1
timeout /t 2 /nobreak >nul
goto :waitForDatabaseLoop

:failed
echo.
echo Setup stopped. Fix the reported issue and run setup-and-run.bat again.
pause
exit /b 1
