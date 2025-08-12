#!/bin/bash

# EverQuest Item Database - Git Setup and Push to GitHub
echo "🎮 EverQuest Item Database - Git Setup"
echo "====================================="

# Check if git is installed
if ! command -v git &> /dev/null; then
    echo "❌ Git is not installed. Please install Git first."
    exit 1
fi

echo "✅ Git is installed"

# Initialize git repository
echo ""
echo "📂 Initializing Git repository..."
git init

if [ $? -ne 0 ]; then
    echo "❌ Failed to initialize git repository"
    exit 1
fi

echo "✅ Git repository initialized"

# Add all files
echo ""
echo "📁 Adding all files to git..."
git add .

if [ $? -ne 0 ]; then
    echo "❌ Failed to add files to git"
    exit 1
fi

echo "✅ Files added to git"

# Create initial commit
echo ""
echo "💾 Creating initial commit..."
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

if [ $? -ne 0 ]; then
    echo "❌ Failed to create initial commit"
    exit 1
fi

echo "✅ Initial commit created"

# Set main branch
echo ""
echo "🌿 Setting main branch..."
git branch -M main

echo "✅ Main branch set"

# Instructions for GitHub
echo ""
echo "🎯 Next Steps - Create GitHub Repository:"
echo "========================================"
echo ""
echo "1. Go to https://github.com and sign in"
echo "2. Click the '+' icon in the top right"
echo "3. Select 'New repository'"
echo "4. Repository name: eq-item-database"
echo "5. Description: EverQuest Item Database with multithreaded scraper"
echo "6. Make it Public (recommended for portfolio)"
echo "7. DON'T initialize with README (we already have one)"
echo "8. Click 'Create repository'"
echo ""
echo "📋 Then copy the repository URL and run:"
echo "git remote add origin https://github.com/YOUR_USERNAME/eq-item-database.git"
echo "git push -u origin main"
echo ""
echo "🔗 Replace YOUR_USERNAME with your actual GitHub username"
echo ""

# Ask if they want to continue with remote setup
echo "Do you have the GitHub repository URL ready? (y/N)"
read -r response

if [[ "$response" =~ ^([yY][eE][sS]|[yY])$ ]]; then
    echo ""
    echo "📝 Please enter your GitHub repository URL:"
    echo "Example: https://github.com/yourusername/eq-item-database.git"
    read -r repo_url
    
    if [ -n "$repo_url" ]; then
        echo ""
        echo "🔗 Adding remote origin..."
        git remote add origin "$repo_url"
        
        if [ $? -eq 0 ]; then
            echo "✅ Remote origin added"
            echo ""
            echo "🚀 Pushing to GitHub..."
            git push -u origin main
            
            if [ $? -eq 0 ]; then
                echo ""
                echo "🎉 Successfully pushed to GitHub!"
                echo "🌐 Your repository is now available at: $repo_url"
                echo ""
                echo "📋 Quick commands for future updates:"
                echo "  git add ."
                echo "  git commit -m \"Your commit message\""
                echo "  git push"
            else
                echo "❌ Failed to push to GitHub"
                echo "🔍 Check your repository URL and try:"
                echo "  git push -u origin main"
            fi
        else
            echo "❌ Failed to add remote origin"
            echo "🔍 Check your repository URL and try:"
            echo "  git remote add origin $repo_url"
        fi
    else
        echo "⏭️  Skipping remote setup"
    fi
else
    echo ""
    echo "⏭️  Skipping remote setup for now"
    echo ""
    echo "🔄 When you're ready, run these commands:"
    echo "  git remote add origin https://github.com/YOUR_USERNAME/eq-item-database.git"
    echo "  git push -u origin main"
fi

echo ""
echo "✅ Git setup complete!"
echo "📁 Your local repository is ready with all files committed"
