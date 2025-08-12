@echo off
title EverQuest Item Database - Quick Start

echo 🎮 EverQuest Item Database - Quick Start
echo ========================================

REM Check if Docker is installed
docker --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Docker is not installed. Please install Docker first.
    pause
    exit /b 1
)

docker-compose --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Docker Compose is not installed. Please install Docker Compose first.
    pause
    exit /b 1
)

echo ✅ Docker and Docker Compose are installed

REM Build the containers
echo.
echo 🔨 Building Docker containers...
call npm run docker:build

if %errorlevel% neq 0 (
    echo ❌ Failed to build containers
    pause
    exit /b 1
)

echo ✅ Containers built successfully

REM Start the services
echo.
echo 🚀 Starting services...
call npm run docker:up

if %errorlevel% neq 0 (
    echo ❌ Failed to start services
    pause
    exit /b 1
)

echo ✅ Services started successfully

REM Check if we should run the scraper
echo.
set /p response="📊 Would you like to populate the database with EverQuest items? (y/N): "

if /i "%response%"=="y" goto run_scraper
if /i "%response%"=="yes" goto run_scraper
goto skip_scraper

:run_scraper
echo.
echo 🕷️  Starting multithreaded data scraper (this may take a while)...
echo The scraper will:
echo   1. Download the items CSV from lucy.allakhazam.com
echo   2. Scrape detailed information for each item using multiple threads
echo   3. Store everything in the SQLite database
echo.
echo ⚡ Performance: Uses 4 worker threads at 2 requests/second each (8 total req/s)
echo ⚠️  This process can take 1-3 hours to complete due to respectful rate limiting.
echo You can stop it at any time with Ctrl+C and resume later.
echo.
echo 🚀 For faster scraping, use: npm run docker:scrape:fast (8 workers, 24 req/s total)
echo 🐌 For safer scraping, use: npm run docker:scrape:safe (2 workers, 2 req/s total)
echo.
pause

call npm run docker:scrape

if %errorlevel% equ 0 (
    echo ✅ Database populated successfully
) else (
    echo ⚠️  Scraping was interrupted or failed
    echo You can resume scraping later with: npm run docker:scrape
)

:skip_scraper
echo.
echo 🎉 Setup complete!
echo.
echo Your EverQuest Item Database is now running:
echo   📱 Web Interface: http://localhost
echo   🔧 API Endpoint:  http://localhost:3001
echo.
echo To manage the application:
echo   📊 View logs:     npm run docker:logs
echo   ⏹️  Stop services: npm run docker:down
echo   🕷️  Run scraper:   npm run docker:scrape
echo   🚀 Fast scraper:  npm run docker:scrape:fast
echo   🐌 Safe scraper:  npm run docker:scrape:safe
echo   📈 Check status:  npm run scrape:status
echo.
echo Happy questing! 🗡️⚔️🛡️
echo.
pause
