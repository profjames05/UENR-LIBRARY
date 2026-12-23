@echo off
setlocal

set "PROJECT_ROOT=%~dp0"
set "PHP_EXE="

for %%I in (php.exe) do set "PHP_EXE=%%~$PATH:I"
if not defined PHP_EXE if exist "C:\xampp\php\php.exe" set "PHP_EXE=C:\xampp\php\php.exe"
if not defined PHP_EXE if exist "C:\php\php.exe" set "PHP_EXE=C:\php\php.exe"
if not defined PHP_EXE if exist "C:\Program Files\PHP\php.exe" set "PHP_EXE=C:\Program Files\PHP\php.exe"

if not defined PHP_EXE (
  echo PHP was not found.
  echo Install XAMPP or add PHP to your PATH, then run this file again.
  pause
  exit /b 1
)

echo Starting UENR Library at http://127.0.0.1:8000/frontend/index.html
start "UENR Library Server" "%PHP_EXE%" -S 127.0.0.1:8000 -t "%PROJECT_ROOT%"

set "HTTP_CODE="
set "ATTEMPTS=0"
:wait_server
for /f "delims=" %%C in ('curl.exe -s -o NUL -w "%%{http_code}" http://127.0.0.1:8000/frontend/index.html 2^>NUL') do set "HTTP_CODE=%%C"
if "%HTTP_CODE%"=="200" goto server_ready
set /a ATTEMPTS+=1
if %ATTEMPTS% GEQ 20 goto server_failed
timeout /t 1 /nobreak >nul
goto wait_server

:server_ready
echo Server is ready.
start "" "http://127.0.0.1:8000/frontend/index.html"
exit /b 0

:server_failed
echo The server did not start on port 8000.
echo Check that PHP is installed and port 8000 is available.
pause
exit /b 1
