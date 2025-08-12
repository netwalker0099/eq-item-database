# EverQuest Item Database

A full-stack web application for searching and browsing EverQuest items with detailed stats, slot information, and level requirements. The data is scraped from lucy.allakhazam.com.

## Features

- **Comprehensive Search**: Search items by name, slot, stats, and level requirements
- **Advanced Filtering**: Filter by AC, HP, Mana, primary stats (STR, STA, AGI, etc.), and more
- **Level-Free Items**: Find items with no required or recommended level restrictions
- **Responsive Design**: Works on desktop, tablet, and mobile devices
- **Multithreaded Scraping**: Fast, parallel data collection with configurable workers
- **Smart Rate Limiting**: Respectful scraping with per-worker rate controls
- **RESTful API**: Backend API for integration with other applications
- **Docker Support**: Easy deployment with Docker containers

## Tech Stack

- **Backend**: Node.js, Express.js, SQLite3
- **Frontend**: React.js, Axios
- **Data Source**: lucy.allakhazam.com
- **Scraping**: Cheerio for HTML parsing

## Setup Instructions

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

#### Option 1: Docker (Recommended)

1. **Clone the repository**:
   ```bash
   git clone https://github.com/yourusername/eq-item-database.git
   cd eq-item-database
   ```

2. **Build and start with Docker**:
   ```bash
   npm run docker:build
   npm run docker:up
   ```

3. **Access the application**:
   - Frontend: http://localhost
   - API: http://localhost:3001

#### Option 2: Local Development

1. **Clone the repository**:
   ```bash
   git clone https://github.com/yourusername/eq-item-database.git
   cd eq-item-database
   ```

2. **Install backend dependencies**:
   ```bash
   npm install
   ```

3. **Install frontend dependencies**:
   ```bash
   cd frontend
   npm install
   cd ..
   ```

### Running the Application

#### Docker (Production)

```bash
# Build and start all services
npm run docker:up

# View logs
npm run docker:logs

# Stop services
npm run docker:down
```

#### Local Development

1. **Start the backend server**:
   ```bash
   npm run server
   ```
   The API will be available at `http://localhost:3001`

2. **In a new terminal, start the React frontend**:
   ```bash
   npm run client
   ```
   The web application will open at `http://localhost:3000`

3. **Or run both simultaneously**:
   ```bash
   npm run dev
   ```

### Data Scraping

The application includes a powerful **multithreaded scraper** that can populate the database quickly while being respectful to lucy.allakhazam.com servers.

#### Quick Start Scraping

```bash
# Default: 4 workers, 2 req/s each (8 total req/s)
npm run scrape

# Fast mode: 8 workers, 3 req/s each (24 total req/s)
npm run scrape:fast

# Safe mode: 2 workers, 1 req/s each (2 total req/s)  
npm run scrape:safe

# Check current progress
npm run scrape:status
```

#### Docker Scraping

```bash
# Default multithreaded scraping
npm run docker:scrape

# Fast mode (completes in ~1 hour)
npm run docker:scrape:fast

# Safe mode (completes in ~6 hours, very respectful)
npm run docker:scrape:safe
```

#### Advanced Scraping Options

```bash
# Interactive CLI with all options
node scripts/scrape-cli.js --help

# Custom configuration examples
node scripts/scrape-cli.js --workers 6 --rate 2.5    # 6 workers, 15 total req/s
node scripts/scrape-cli.js --start-from 1000 --max-items 500  # Scrape specific range
node scripts/scrape-cli.js --csv-only                # Just download item list
node scripts/scrape-cli.js --status                  # Check progress
```

#### Performance Guide

| Mode | Workers | Rate/Worker | Total Rate | Est. Time | Use Case |
|------|---------|-------------|------------|-----------|----------|
| Safe | 2 | 1 req/s | 2 req/s | ~6 hours | Conservative, low server load |
| Default | 4 | 2 req/s | 8 req/s | ~2 hours | Balanced performance |
| Fast | 8 | 3 req/s | 24 req/s | ~1 hour | Quick setup, higher load |
| Custom | 1-16 | 0.1-10 req/s | Variable | Variable | Full control |

**⚠️ Rate Limiting Philosophy**: The scraper is designed to be respectful to lucy.allakhazam.com. Even "fast" mode stays well within reasonable limits.

## API Endpoints

### Search Items
```
GET /api/items/search
```

**Query Parameters:**
- `name` - Search by item name
- `slot` - Filter by equipment slot
- `minLevel` / `maxLevel` - Level requirements
- `noRequiredLevel` - Find items with no required level (true/false)
- `noRecommendedLevel` - Find items with no recommended level (true/false)
- `minAC`, `minHP`, `minMana` - Minimum stats
- `minStr`, `minSta`, `minAgi`, `minDex`, `minWis`, `minInt`, `minCha` - Minimum primary stats
- `itemType`, `race`, `class` - Additional filters
- `page`, `limit` - Pagination

### Get Item Details
```
GET /api/items/:id
```

### Get Available Slots
```
GET /api/slots
```

### Database Statistics
```
GET /api/stats
```

## Project Structure

```
eq-item-database/
├── backend/
│   └── server.js          # Express API server
├── frontend/
│   ├── src/
│   │   ├── App.js         # Main React component
│   │   ├── App.css        # Styles
│   │   ├── index.js       # React entry point
│   │   └── index.css      # Global styles
│   ├── public/
│   │   └── index.html     # HTML template
│   └── package.json       # Frontend dependencies
├── scripts/
│   └── scraper.js         # Data scraping script
├── package.json           # Backend dependencies and scripts
└── README.md              # This file
```

## Database Schema

The SQLite database contains an `items` table with the following fields:

- `id` - Unique item ID from Lucy
- `name` - Item name
- `lucylink` - URL to Lucy item page
- `slot` - Equipment slot
- `ac`, `hp`, `mana` - Basic stats
- `str`, `sta`, `agi`, `dex`, `wis`, `int`, `cha` - Primary stats
- `*_resist` - Resistance values
- `required_level`, `recommended_level` - Level requirements
- `weight`, `item_type`, `material` - Item properties
- `races`, `classes`, `deity` - Restrictions
- `lore_text` - Item lore
- `scraped_at` - Timestamp of data scraping

## Development

### Docker Development

```bash
# Use development compose file with hot reload
docker-compose -f docker-compose.dev.yml up
```

### Scraping Architecture

The multithreaded scraper uses Node.js worker threads for optimal performance:

- **Main Process**: Manages worker coordination, progress tracking, and database initialization
- **Worker Threads**: Handle individual item scraping with independent rate limiting
- **Rate Limiting**: Per-worker delays ensure respectful server interaction
- **Progress Tracking**: Real-time updates with ETA calculations and resumable sessions
- **Error Handling**: Automatic retries with exponential backoff
- **Database Safety**: Transaction-based updates prevent corruption

Scraper files:
- `scripts/scraper.js` - Core multithreaded scraper engine
- `scripts/scrape-cli.js` - Interactive command-line interface

### Adding New Features

1. **Backend**: Add new routes in `backend/server.js`
2. **Frontend**: Create new components in `frontend/src/`
3. **Database**: Modify schema in the scraper initialization

### Scraping Improvements

The scraper can be enhanced to extract additional item properties by modifying the `parseItemPage` function in `scripts/scraper.js`.

### Docker Commands

```bash
# Build containers
npm run docker:build

# Start services (detached)
npm run docker:up

# Start services (with logs)
npm run docker:dev

# Run scraper
npm run docker:scrape

# View logs
npm run docker:logs

# Stop services
npm run docker:down
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Acknowledgments

- Data sourced from [lucy.allakhazam.com](https://lucy.allakhazam.com)
- EverQuest is a trademark of Daybreak Game Company LLC
