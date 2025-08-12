@echo off
title EverQuest Item Database - Git Setup

echo 🎮 EverQuest Item Database - Git Setup
echo =====================================

REM Check if git is installed
git --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Git is not installed. Please install Git first.
    echo 🔗 Download from: https://git-scm.com/download/windows
    pause
    exit /b 1
)

echo ✅ Git is installed

REM Initialize git repository
echo.
echo 📂 Initializing Git repository...
git init

if %errorlevel% neq 0 (
    echo ❌ Failed to initialize git repository
    pause
    exit /b 1
)

echo ✅ Git repository initialized

REM Add all files
echo.
echo 📁 Adding all files to git...
git add .

if %errorlevel% neq 0 (
    echo ❌ Failed to add files to git
    pause
    exit /b 1
)

echo ✅ Files added to git

REM Create initial commit
echo.
echo 💾 Creating initial commit...
git commit -m "Initial commit: EverQuest item database with multithreaded scraper and Docker support

Features:
- Multithreaded data scraper with configurable workers
- Docker containerization for easy deployment
- React frontend with advanced search filters
- Node.js/Express API backend
- SQLite database with comprehensive item data
- Level-free item search functionality
- Responsive web design
- Progress tracking and resumable scraping
- Rate-limited respectful data collection"

if %errorlevel% neq 0 (
    echo ❌ Failed to create initial commit
    pause
    exit /b 1
)

echo ✅ Initial commit created

REM Set main branch
echo.
echo 🌿 Setting main branch...
git branch -M main

echo ✅ Main branch set

REM Instructions for GitHub
echo.
echo 🎯 Next Steps - Create GitHub Repository:
echo ========================================
echo.
echo 1. Go to https://github.com and sign in
echo 2. Click the '+' icon in the top right
echo 3. Select 'New repository'
echo 4. Repository name: eq-item-database
echo 5. Description: EverQuest Item Database with multithreaded scraper
echo 6. Make it Public (recommended for portfolio)
echo 7. DON'T initialize with README (we already have one)
echo 8. Click 'Create repository'
echo.
echo 📋 Then copy the repository URL and run:
echo git remote add origin https://github.com/YOUR_USERNAME/eq-item-database.git
echo git push -u origin main
echo.
echo 🔗 Replace YOUR_USERNAME with your actual GitHub username
echo.

REM Ask if they want to continue with remote setup
set /p response="Do you have the GitHub repository URL ready? (y/N): "

if /i "%response%"=="y" goto setup_remote
if /i "%response%"=="yes" goto setup_remote
goto skip_remote

:setup_remote
echo.
set /p repo_url="📝 Please enter your GitHub repository URL (e.g., https://github.com/yourusername/eq-item-database.git): "

if "%repo_url%"=="" goto skip_remote

echo.
echo 🔗 Adding remote origin...
git remote add origin "%repo_url%"

if %errorlevel% equ 0 (
    echo ✅ Remote origin added
    echo.
    echo 🚀 Pushing to GitHub...
    git push -u origin main
    
    if %errorlevel% equ 0 (
        echo.
        echo 🎉 Successfully pushed to GitHub!
        echo 🌐 Your repository is now available at: %repo_url%
        echo.
        echo 📋 Quick commands for future updates:
        echo   git add .
        echo   git commit -m "Your commit message"
        echo   git push
    ) else (
        echo ❌ Failed to push to GitHub
        echo 🔍 Check your repository URL and try:
        echo   git push -u origin main
    )
) else (
    echo ❌ Failed to add remote origin
    echo 🔍 Check your repository URL and try:
    echo   git remote add origin %repo_url%
)
goto end

:skip_remote
echo.
echo ⏭️  Skipping remote setup for now
echo.
echo 🔄 When you're ready, run these commands:
echo   git remote add origin https://github.com/YOUR_USERNAME/eq-item-database.git
echo   git push -u origin main

:end
echo.
echo ✅ Git setup complete!
echo 📁 Your local repository is ready with all files committed
echo.
pause
