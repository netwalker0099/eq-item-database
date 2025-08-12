#!/usr/bin/env node

const MultiThreadedEQItemScraper = require('./scraper.js');

function showHelp() {
  console.log(`
🕷️  EverQuest Item Database - Multithreaded Scraper
==================================================

Usage: node scrape-cli.js [options]

Options:
  --help                 Show this help message
  --csv-only            Only fetch CSV data (no detailed scraping)
  --scrape-only         Only scrape detailed data (skip CSV fetch)
  --start-from <id>     Start scraping from specific item ID
  --max-items <num>     Limit number of items to scrape
  --workers <num>       Number of worker threads (default: 4)
  --rate <num>          Requests per second per worker (default: 2)
  --fast                Use aggressive settings: 8 workers, 3 req/s
  --safe                Use conservative settings: 2 workers, 1 req/s
  --status              Show current scraping progress

Examples:
  node scrape-cli.js                    # Full scrape with default settings
  node scrape-cli.js --csv-only         # Just download the CSV
  node scrape-cli.js --fast             # Fast scraping (8 workers, 3/s)
  node scrape-cli.js --safe             # Safe scraping (2 workers, 1/s)
  node scrape-cli.js --workers 6 --rate 2.5  # Custom: 6 workers, 2.5/s
  node scrape-cli.js --start-from 1000 --max-items 500  # Scrape 500 items from ID 1000
  node scrape-cli.js --status           # Check current progress

Rate Limiting:
  - Default: 4 workers × 2 req/s = 8 requests/second total
  - Fast:    8 workers × 3 req/s = 24 requests/second total  
  - Safe:    2 workers × 1 req/s = 2 requests/second total

Please be respectful to lucy.allakhazam.com servers! 🙏
`);
}

function showProgress() {
  const Database = require('better-sqlite3');
  const path = require('path');
  
  try {
    const db = new Database(path.join(__dirname, '..', 'database.sqlite'));
    
    // Get overall stats
    const totalItems = db.prepare('SELECT COUNT(*) as count FROM items').get().count;
    const scrapedItems = db.prepare('SELECT COUNT(*) as count FROM items WHERE slot IS NOT NULL AND slot != ""').get().count;
    
    // Get progress info
    const progress = db.prepare('SELECT * FROM scrape_progress WHERE id = 1').get();
    
    console.log(`
📊 EverQuest Item Database - Current Status
==========================================

Overall Database:
  📦 Total Items in Database: ${totalItems.toLocaleString()}
  ✅ Items with Details: ${scrapedItems.toLocaleString()}
  📈 Completion: ${totalItems > 0 ? ((scrapedItems / totalItems) * 100).toFixed(1) : 0}%
  🔍 Items Remaining: ${(totalItems - scrapedItems).toLocaleString()}
`);

    if (progress) {
      const completionPercent = progress.total_items > 0 ? 
        ((progress.completed_items + progress.failed_items) / progress.total_items * 100).toFixed(1) : 0;
      
      console.log(`Current Scraping Session:
  🎯 Target Items: ${progress.total_items.toLocaleString()}
  ✅ Completed: ${progress.completed_items.toLocaleString()}
  ❌ Failed: ${progress.failed_items.toLocaleString()}
  📊 Progress: ${completionPercent}%
  🕐 Started: ${progress.start_time}
  🔄 Last Update: ${progress.last_update}
`);
    } else {
      console.log(`Current Scraping Session:
  💤 No active scraping session
`);
    }
    
    db.close();
  } catch (error) {
    console.error('❌ Error reading database:', error.message);
  }
}

async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0 || args.includes('--help')) {
    showHelp();
    return;
  }
  
  if (args.includes('--status')) {
    showProgress();
    return;
  }
  
  const options = {};
  
  // Parse command line arguments
  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case '--csv-only':
        options.scrapeDetails = false;
        break;
      case '--scrape-only':
        options.fetchCSV = false;
        break;
      case '--start-from':
        options.startFromId = parseInt(args[++i]);
        if (isNaN(options.startFromId)) {
          console.error('❌ Invalid start-from value. Must be a number.');
          process.exit(1);
        }
        break;
      case '--max-items':
        options.maxItems = parseInt(args[++i]);
        if (isNaN(options.maxItems) || options.maxItems <= 0) {
          console.error('❌ Invalid max-items value. Must be a positive number.');
          process.exit(1);
        }
        break;
      case '--workers':
        options.maxWorkers = parseInt(args[++i]);
        if (isNaN(options.maxWorkers) || options.maxWorkers <= 0 || options.maxWorkers > 16) {
          console.error('❌ Invalid workers value. Must be between 1 and 16.');
          process.exit(1);
        }
        break;
      case '--rate':
        options.requestsPerSecond = parseFloat(args[++i]);
        if (isNaN(options.requestsPerSecond) || options.requestsPerSecond <= 0 || options.requestsPerSecond > 10) {
          console.error('❌ Invalid rate value. Must be between 0.1 and 10 requests per second.');
          process.exit(1);
        }
        break;
      case '--fast':
        options.maxWorkers = 8;
        options.requestsPerSecond = 3;
        console.log('🚀 Using fast settings: 8 workers, 3 requests/second per worker');
        break;
      case '--safe':
        options.maxWorkers = 2;
        options.requestsPerSecond = 1;
        console.log('🐌 Using safe settings: 2 workers, 1 request/second per worker');
        break;
    }
  }
  
  // Show configuration
  const totalRate = (options.maxWorkers || 4) * (options.requestsPerSecond || 2);
  console.log(`
⚙️  Scraper Configuration:
   👥 Workers: ${options.maxWorkers || 4}
   🚀 Rate per worker: ${options.requestsPerSecond || 2} req/s
   📊 Total rate: ${totalRate} req/s
   ${options.startFromId ? `🎯 Starting from ID: ${options.startFromId}` : ''}
   ${options.maxItems ? `📦 Max items: ${options.maxItems}` : ''}
`);
  
  // Confirm before starting
  if (!options.scrapeDetails) {
    console.log('📥 CSV-only mode: Will only download item list');
  } else if (!options.fetchCSV) {
    console.log('🕷️  Scrape-only mode: Will only scrape item details');
  } else {
    console.log('🔄 Full mode: Will download CSV and scrape all item details');
  }
  
  console.log('\n⚠️  Please be respectful to lucy.allakhazam.com servers!');
  console.log('Press Ctrl+C to cancel, or Enter to continue...\n');
  
  // Wait for user confirmation (skip in non-interactive environments)
  if (process.stdin.isTTY) {
    await new Promise(resolve => {
      process.stdin.once('data', resolve);
    });
  }
  
  // Start scraping
  const scraper = new MultiThreadedEQItemScraper(options);
  await scraper.run(options);
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n\n🛑 Received interrupt signal. Shutting down gracefully...');
  console.log('⏸️  Current progress has been saved to the database.');
  console.log('🔄 You can resume scraping later with the same command.');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n\n🛑 Received termination signal. Shutting down gracefully...');
  process.exit(0);
});

main().catch(error => {
  console.error('💥 Scraper failed:', error);
  process.exit(1);
});
