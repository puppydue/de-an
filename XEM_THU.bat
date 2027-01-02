@echo off
cd /d "%~dp0"
title Rau Ni - BAN XEM THU
where node >nul 2>nul
if errorlevel 1 (
  echo May chua co Node.js. Vao https://nodejs.org tai ban LTS, cai xong roi bam lai tep nay.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Lan dau chay, dang tai thu vien, doi vai phut...
  call npm install --no-save
  if errorlevel 1 ( pause & exit /b 1 )
)
start "" cmd /c "timeout /t 8 >nul & start http://localhost:3000"
call npm run xem-thu
pause
