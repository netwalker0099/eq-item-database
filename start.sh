#!/bin/bash

# EverQuest Item Database - Quick Start Script

echo "🎮 EverQuest Item Database - Quick Start"
echo "========================================"

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

echo "✅ Docker and Docker Compose are installed"

# Build the containers
echo ""
echo "🔨 Building Docker containers..."
npm run docker:build

if [ $? -ne 0 ]; then
    echo "❌ Failed to build containers"
    exit 1
fi

echo "✅ Containers built successfully"

# Start the services
echo ""
echo "🚀 Starting services..."
npm run docker:up

if [ $? -ne 0 ]; then
    echo "❌ Failed to start services"
    exit 1
fi

echo "✅ Services started successfully"

# Check if we should run the scraper
echo ""
echo "📊 Would you like to populate the database with EverQuest items? (y/N)"
read -r response

if [[ "$response" =~ ^([yY][eE][sS]|[yY])$ ]]; then
    echo ""
    echo "🕷️  Starting multithreaded data scraper (this may take a while)..."
    echo "The scraper will:"
    echo "  1. Download the items CSV from lucy.allakhazam.com"
    echo "  2. Scrape detailed information for each item using multiple threads"
    echo "  3. Store everything in the SQLite database"
    echo ""
    echo "⚡ Performance: Uses 4 worker threads at 2 requests/second each (8 total req/s)"
    echo "⚠️  This process can take 1-3 hours to complete due to respectful rate limiting."
    echo "You can stop it at any time with Ctrl+C and resume later."
    echo ""
    echo "🚀 For faster scraping, use: npm run docker:scrape:fast (8 workers, 24 req/s total)"
    echo "🐌 For safer scraping, use: npm run docker:scrape:safe (2 workers, 2 req/s total)"
    echo ""
    echo "Press Enter to continue or Ctrl+C to skip..."
    read -r

    npm run docker:scrape
    
    if [ $? -eq 0 ]; then
        echo "✅ Database populated successfully"
    else
        echo "⚠️  Scraping was interrupted or failed"
        echo "You can resume scraping later with: npm run docker:scrape"
    fi
fi

echo ""
echo "🎉 Setup complete!"
echo ""
echo "Your EverQuest Item Database is now running:"
echo "  📱 Web Interface: http://localhost"
echo "  🔧 API Endpoint:  http://localhost:3001"
echo ""
echo "To manage the application:"
echo "  📊 View logs:     npm run docker:logs"
echo "  ⏹️  Stop services: npm run docker:down"
echo "  🕷️  Run scraper:   npm run docker:scrape"
echo "  🚀 Fast scraper:  npm run docker:scrape:fast"
echo "  🐌 Safe scraper:  npm run docker:scrape:safe"
echo "  📈 Check status:  npm run scrape:status"
echo ""
echo "Happy questing! 🗡️⚔️🛡️"
