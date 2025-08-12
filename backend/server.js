const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');
const path = require('path');

const app = express();
const port = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Database connection
const dbPath = process.env.NODE_ENV === 'production' 
  ? path.join(__dirname, '..', 'database.sqlite')
  : path.join(__dirname, '..', 'database.sqlite');

const db = new Database(dbPath, { 
  verbose: console.log 
});

// Create tables if they don't exist
db.exec(`
  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    lucylink TEXT,
    slot TEXT,
    ac INTEGER DEFAULT 0,
    hp INTEGER DEFAULT 0,
    mana INTEGER DEFAULT 0,
    str INTEGER DEFAULT 0,
    sta INTEGER DEFAULT 0,
    agi INTEGER DEFAULT 0,
    dex INTEGER DEFAULT 0,
    wis INTEGER DEFAULT 0,
    int INTEGER DEFAULT 0,
    cha INTEGER DEFAULT 0,
    magic_resist INTEGER DEFAULT 0,
    fire_resist INTEGER DEFAULT 0,
    cold_resist INTEGER DEFAULT 0,
    disease_resist INTEGER DEFAULT 0,
    poison_resist INTEGER DEFAULT 0,
    required_level INTEGER DEFAULT 0,
    recommended_level INTEGER DEFAULT 0,
    weight REAL DEFAULT 0,
    item_type TEXT,
    material TEXT,
    races TEXT,
    classes TEXT,
    deity TEXT,
    lore_text TEXT,
    scraped_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// API Routes

// Search items with filters
app.get('/api/items/search', (req, res) => {
  try {
    const {
      name,
      slot,
      minLevel,
      maxLevel,
      minAC,
      minHP,
      minMana,
      minStr,
      minSta,
      minAgi,
      minDex,
      minWis,
      minInt,
      minCha,
      itemType,
      race,
      class: className,
      noRequiredLevel,
      noRecommendedLevel,
      page = 1,
      limit = 50
    } = req.query;

    let query = 'SELECT * FROM items WHERE 1=1';
    const params = [];

    // Add filters
    if (name) {
      query += ' AND name LIKE ?';
      params.push(`%${name}%`);
    }

    if (slot) {
      query += ' AND slot LIKE ?';
      params.push(`%${slot}%`);
    }

    if (minLevel) {
      query += ' AND (required_level <= ? OR required_level = 0)';
      params.push(parseInt(minLevel));
    }

    if (maxLevel) {
      query += ' AND (recommended_level >= ? OR recommended_level = 0)';
      params.push(parseInt(maxLevel));
    }

    if (minAC) {
      query += ' AND ac >= ?';
      params.push(parseInt(minAC));
    }

    if (minHP) {
      query += ' AND hp >= ?';
      params.push(parseInt(minHP));
    }

    if (minMana) {
      query += ' AND mana >= ?';
      params.push(parseInt(minMana));
    }

    // Stat filters
    ['str', 'sta', 'agi', 'dex', 'wis', 'int', 'cha'].forEach(stat => {
      const minStat = req.query[`min${stat.charAt(0).toUpperCase() + stat.slice(1)}`];
      if (minStat) {
        query += ` AND ${stat} >= ?`;
        params.push(parseInt(minStat));
      }
    });

    if (itemType) {
      query += ' AND item_type LIKE ?';
      params.push(`%${itemType}%`);
    }

    if (race) {
      query += ' AND races LIKE ?';
      params.push(`%${race}%`);
    }

    if (className) {
      query += ' AND classes LIKE ?';
      params.push(`%${className}%`);
    }

    // Filter for items with no level requirements
    if (noRequiredLevel === 'true') {
      query += ' AND (required_level = 0 OR required_level IS NULL)';
    }

    if (noRecommendedLevel === 'true') {
      query += ' AND (recommended_level = 0 OR recommended_level IS NULL)';
    }

    // Add pagination
    const offset = (parseInt(page) - 1) * parseInt(limit);
    query += ' ORDER BY name LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const stmt = db.prepare(query);
    const items = stmt.all(...params);

    // Get total count for pagination
    let countQuery = query.replace('SELECT *', 'SELECT COUNT(*)')
                         .replace(/ORDER BY.*$/, '');
    const countParams = params.slice(0, -2); // Remove limit and offset
    const countStmt = db.prepare(countQuery);
    const totalCount = countStmt.get(...countParams)['COUNT(*)'];

    res.json({
      items,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount,
        pages: Math.ceil(totalCount / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Search failed' });
  }
});

// Get item by ID
app.get('/api/items/:id', (req, res) => {
  try {
    const stmt = db.prepare('SELECT * FROM items WHERE id = ?');
    const item = stmt.get(req.params.id);
    
    if (!item) {
      return res.status(404).json({ error: 'Item not found' });
    }
    
    res.json(item);
  } catch (error) {
    console.error('Get item error:', error);
    res.status(500).json({ error: 'Failed to get item' });
  }
});

// Get all unique slots
app.get('/api/slots', (req, res) => {
  try {
    const stmt = db.prepare('SELECT DISTINCT slot FROM items WHERE slot IS NOT NULL AND slot != "" ORDER BY slot');
    const slots = stmt.all().map(row => row.slot);
    res.json(slots);
  } catch (error) {
    console.error('Get slots error:', error);
    res.status(500).json({ error: 'Failed to get slots' });
  }
});

// Get database stats
app.get('/api/stats', (req, res) => {
  try {
    const totalItems = db.prepare('SELECT COUNT(*) as count FROM items').get().count;
    const scrapedItems = db.prepare('SELECT COUNT(*) as count FROM items WHERE slot IS NOT NULL').get().count;
    
    res.json({
      totalItems,
      scrapedItems,
      percentageScraped: totalItems > 0 ? Math.round((scrapedItems / totalItems) * 100) : 0
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Failed to get stats' });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.listen(port, () => {
  console.log(`EQ Item Database API server running on port ${port}`);
});
