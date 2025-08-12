const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const axios = require('axios');
const cheerio = require('cheerio');
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const { performance } = require('perf_hooks');

class MultiThreadedEQItemScraper {
  constructor(options = {}) {
    this.maxWorkers = options.maxWorkers || 4; // Number of concurrent workers
    this.requestsPerSecond = options.requestsPerSecond || 2; // Rate limit per worker
    this.batchSize = options.batchSize || 100; // Items per batch
    this.retryAttempts = options.retryAttempts || 3;
    
    this.db = new Database(path.join(__dirname, '..', 'database.sqlite'));
    this.baseUrl = 'https://lucy.allakhazam.com';
    this.csvUrl = 'https://lucy.allakhazam.com/items.csv';
    
    this.workers = [];
    this.activeWorkers = 0;
    this.completedItems = 0;
    this.failedItems = 0;
    this.totalItems = 0;
    this.startTime = null;
    
    // Initialize database
    this.initDatabase();
  }

  initDatabase() {
    this.db.exec(`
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

    // Create progress tracking table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS scrape_progress (
        id INTEGER PRIMARY KEY,
        total_items INTEGER,
        completed_items INTEGER,
        failed_items INTEGER,
        start_time DATETIME,
        last_update DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
  }

  async fetchItemsCSV() {
    console.log('📥 Fetching items CSV from lucy.allakhazam.com...');
    try {
      const response = await axios.get(this.csvUrl, { timeout: 30000 });
      return response.data;
    } catch (error) {
      console.error('❌ Error fetching CSV:', error.message);
      throw error;
    }
  }

  parseCSV(csvData) {
    const lines = csvData.trim().split('\n');
    const items = [];
    
    for (let i = 1; i < lines.length; i++) { // Skip header
      const line = lines[i];
      const match = line.match(/^(\d+),"([^"]+)",(.+)$/);
      
      if (match) {
        const [, id, name, lucylink] = match;
        items.push({
          id: parseInt(id),
          name: name,
          lucylink: lucylink
        });
      }
    }
    
    console.log(`✅ Parsed ${items.length} items from CSV`);
    return items;
  }

  async insertBasicItems(items) {
    console.log('💾 Inserting basic item data...');
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO items (id, name, lucylink) 
      VALUES (?, ?, ?)
    `);

    const insertMany = this.db.transaction((items) => {
      for (const item of items) {
        stmt.run(item.id, item.name, item.lucylink);
      }
    });

    insertMany(items);
    console.log(`✅ Inserted ${items.length} basic items`);
  }

  getUnscrapedItems(startFromId = null, maxItems = null) {
    let query = 'SELECT id, lucylink FROM items WHERE slot IS NULL OR slot = ""';
    const params = [];
    
    if (startFromId) {
      query += ' AND id >= ?';
      params.push(startFromId);
    }
    
    query += ' ORDER BY id';
    
    if (maxItems) {
      query += ' LIMIT ?';
      params.push(maxItems);
    }

    const stmt = this.db.prepare(query);
    return stmt.all(...params);
  }

  createWorkerBatches(items) {
    const batches = [];
    for (let i = 0; i < items.length; i += this.batchSize) {
      batches.push(items.slice(i, i + this.batchSize));
    }
    return batches;
  }

  async createWorker(batch, workerId) {
    return new Promise((resolve, reject) => {
      const worker = new Worker(__filename, {
        workerData: {
          batch,
          workerId,
          requestsPerSecond: this.requestsPerSecond,
          retryAttempts: this.retryAttempts,
          dbPath: path.join(__dirname, '..', 'database.sqlite')
        }
      });

      worker.on('message', (message) => {
        switch (message.type) {
          case 'progress':
            this.completedItems++;
            this.updateProgress();
            break;
          case 'error':
            this.failedItems++;
            console.error(`❌ Worker ${workerId} error:`, message.error);
            break;
          case 'completed':
            console.log(`✅ Worker ${workerId} completed: ${message.completed} items, ${message.failed} failed`);
            this.activeWorkers--;
            resolve(message);
            break;
        }
      });

      worker.on('error', (error) => {
        console.error(`❌ Worker ${workerId} crashed:`, error);
        this.activeWorkers--;
        reject(error);
      });

      worker.on('exit', (code) => {
        if (code !== 0) {
          console.error(`❌ Worker ${workerId} exited with code ${code}`);
        }
      });

      this.workers.push(worker);
      this.activeWorkers++;
    });
  }

  updateProgress() {
    if (this.totalItems === 0) return;

    const elapsed = (performance.now() - this.startTime) / 1000;
    const rate = this.completedItems / elapsed;
    const remaining = this.totalItems - this.completedItems - this.failedItems;
    const eta = remaining / Math.max(rate, 0.1);

    // Update progress in database
    const stmt = this.db.prepare(`
      UPDATE scrape_progress 
      SET completed_items = ?, failed_items = ?, last_update = CURRENT_TIMESTAMP 
      WHERE id = 1
    `);
    stmt.run(this.completedItems, this.failedItems);

    // Console progress
    const percent = ((this.completedItems + this.failedItems) / this.totalItems * 100).toFixed(1);
    process.stdout.write(`\r🚀 Progress: ${this.completedItems}/${this.totalItems} (${percent}%) | Rate: ${rate.toFixed(1)}/s | ETA: ${Math.round(eta)}s | Failed: ${this.failedItems} | Active Workers: ${this.activeWorkers}`);
  }

  async scrapeAllItemsMultiThreaded(startFromId = null, maxItems = null) {
    console.log('🕷️  Starting multithreaded item scraping...');
    this.startTime = performance.now();

    // Get items to scrape
    const items = this.getUnscrapedItems(startFromId, maxItems);
    if (items.length === 0) {
      console.log('✅ No items to scrape!');
      return;
    }

    this.totalItems = items.length;
    console.log(`📊 Found ${this.totalItems} items to scrape using ${this.maxWorkers} workers`);

    // Initialize progress tracking
    const progressStmt = this.db.prepare(`
      INSERT OR REPLACE INTO scrape_progress (id, total_items, completed_items, failed_items, start_time)
      VALUES (1, ?, 0, 0, CURRENT_TIMESTAMP)
    `);
    progressStmt.run(this.totalItems);

    // Create batches for workers
    const batches = this.createWorkerBatches(items);
    console.log(`📦 Created ${batches.length} batches of ~${this.batchSize} items each`);

    // Process batches with worker pool
    const workerPromises = [];
    let batchIndex = 0;

    // Start initial workers
    for (let i = 0; i < Math.min(this.maxWorkers, batches.length); i++) {
      if (batchIndex < batches.length) {
        workerPromises.push(this.createWorker(batches[batchIndex], i + 1));
        batchIndex++;
      }
    }

    // Process remaining batches as workers complete
    while (batchIndex < batches.length || this.activeWorkers > 0) {
      if (workerPromises.length > 0) {
        // Wait for at least one worker to complete
        const completedWorker = await Promise.race(workerPromises);
        
        // Remove completed worker from promises
        const workerIndex = workerPromises.findIndex(p => p === completedWorker);
        if (workerIndex !== -1) {
          workerPromises.splice(workerIndex, 1);
        }

        // Start new worker if there are more batches
        if (batchIndex < batches.length) {
          const newWorkerId = batchIndex + 1;
          workerPromises.push(this.createWorker(batches[batchIndex], newWorkerId));
          batchIndex++;
        }
      } else {
        // No active workers, break
        break;
      }
    }

    // Wait for all remaining workers to complete
    await Promise.allSettled(workerPromises);

    // Cleanup workers
    for (const worker of this.workers) {
      worker.terminate();
    }

    const elapsed = (performance.now() - this.startTime) / 1000;
    const avgRate = this.completedItems / elapsed;

    console.log(`\n\n🎉 Scraping completed!`);
    console.log(`📊 Results:`);
    console.log(`   ✅ Completed: ${this.completedItems} items`);
    console.log(`   ❌ Failed: ${this.failedItems} items`);
    console.log(`   ⏱️  Time: ${Math.round(elapsed)}s`);
    console.log(`   🚀 Average Rate: ${avgRate.toFixed(2)} items/second`);
  }

  async run(options = {}) {
    try {
      // Step 1: Fetch and parse CSV
      if (options.fetchCSV !== false) {
        const csvData = await this.fetchItemsCSV();
        const items = this.parseCSV(csvData);
        await this.insertBasicItems(items);
      }

      // Step 2: Scrape detailed item information
      if (options.scrapeDetails !== false) {
        await this.scrapeAllItemsMultiThreaded(options.startFromId, options.maxItems);
      }

      console.log('🏆 All operations completed successfully!');
    } catch (error) {
      console.error('💥 Scraping failed:', error);
    } finally {
      this.db.close();
    }
  }
}

// Worker thread code
if (!isMainThread) {
  const workerCode = async () => {
    const { batch, workerId, requestsPerSecond, retryAttempts, dbPath } = workerData;
    
    // Rate limiting
    const delayBetweenRequests = 1000 / requestsPerSecond;
    
    // Database connection for this worker
    const db = new Database(dbPath);
    
    const updateStmt = db.prepare(`
      UPDATE items SET 
        slot = ?, ac = ?, hp = ?, mana = ?, str = ?, sta = ?, agi = ?, 
        dex = ?, wis = ?, int = ?, cha = ?, magic_resist = ?, fire_resist = ?, 
        cold_resist = ?, disease_resist = ?, poison_resist = ?, required_level = ?, 
        recommended_level = ?, weight = ?, item_type = ?, material = ?, races = ?, 
        classes = ?, deity = ?, lore_text = ?, scraped_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);

    let completed = 0;
    let failed = 0;

    for (const item of batch) {
      try {
        const itemData = await scrapeItemDetails(item.id, item.lucylink, retryAttempts);
        
        if (itemData) {
          updateStmt.run(
            itemData.slot, itemData.ac, itemData.hp, itemData.mana, itemData.str,
            itemData.sta, itemData.agi, itemData.dex, itemData.wis, itemData.int,
            itemData.cha, itemData.magic_resist, itemData.fire_resist, itemData.cold_resist,
            itemData.disease_resist, itemData.poison_resist, itemData.required_level,
            itemData.recommended_level, itemData.weight, itemData.item_type,
            itemData.material, itemData.races, itemData.classes, itemData.deity,
            itemData.lore_text, item.id
          );
          completed++;
        } else {
          failed++;
        }

        parentPort.postMessage({ type: 'progress', itemId: item.id });
        
        // Rate limiting delay
        await new Promise(resolve => setTimeout(resolve, delayBetweenRequests));
        
      } catch (error) {
        failed++;
        parentPort.postMessage({ 
          type: 'error', 
          error: `Item ${item.id}: ${error.message}` 
        });
      }
    }

    db.close();
    parentPort.postMessage({ 
      type: 'completed', 
      completed, 
      failed,
      workerId 
    });
  };

  async function scrapeItemDetails(itemId, lucyLink, retries = 3) {
    try {
      const response = await axios.get(lucyLink, {
        timeout: 10000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });

      const cheerio = require('cheerio');
      const $ = cheerio.load(response.data);
      return parseItemPage($);
      
    } catch (error) {
      if (retries > 0) {
        await new Promise(resolve => setTimeout(resolve, 2000));
        return scrapeItemDetails(itemId, lucyLink, retries - 1);
      }
      return null;
    }
  }

  function parseItemPage($) {
    const itemData = {
      slot: null,
      ac: 0, hp: 0, mana: 0, str: 0, sta: 0, agi: 0, dex: 0, wis: 0, int: 0, cha: 0,
      magic_resist: 0, fire_resist: 0, cold_resist: 0, disease_resist: 0, poison_resist: 0,
      required_level: 0, recommended_level: 0, weight: 0,
      item_type: null, material: null, races: null, classes: null, deity: null, lore_text: null
    };

    try {
      // Extract slot information
      const slotText = $('td:contains("Slot:")').next().text().trim();
      if (slotText) itemData.slot = slotText;

      // Extract AC
      const acMatch = $('body').text().match(/AC:\s*(\d+)/i);
      if (acMatch) itemData.ac = parseInt(acMatch[1]) || 0;

      // Extract stats
      const statsRegex = /(STR|STA|AGI|DEX|WIS|INT|CHA):\s*\+?(\d+)/gi;
      let statMatch;
      const bodyText = $('body').text();
      
      while ((statMatch = statsRegex.exec(bodyText)) !== null) {
        const stat = statMatch[1].toLowerCase();
        const value = parseInt(statMatch[2]) || 0;
        if (itemData.hasOwnProperty(stat)) {
          itemData[stat] = value;
        }
      }

      // Extract HP and Mana
      const hpMatch = bodyText.match(/HP:\s*\+?(\d+)/i);
      if (hpMatch) itemData.hp = parseInt(hpMatch[1]) || 0;

      const manaMatch = bodyText.match(/MANA:\s*\+?(\d+)/i);
      if (manaMatch) itemData.mana = parseInt(manaMatch[1]) || 0;

      // Extract resistances
      const resistances = ['magic', 'fire', 'cold', 'disease', 'poison'];
      resistances.forEach(resist => {
        const resistMatch = bodyText.match(new RegExp(`${resist}\\s*resist(?:ance)?:\\s*\\+?(\\d+)`, 'i'));
        if (resistMatch) {
          itemData[`${resist}_resist`] = parseInt(resistMatch[1]) || 0;
        }
      });

      // Extract level requirements
      const levelMatch = bodyText.match(/(?:required|req)\\s*level:\\s*(\\d+)/i);
      if (levelMatch) itemData.required_level = parseInt(levelMatch[1]) || 0;

      const recLevelMatch = bodyText.match(/(?:recommended|rec)\\s*level:\\s*(\\d+)/i);
      if (recLevelMatch) itemData.recommended_level = parseInt(recLevelMatch[1]) || 0;

      // Extract weight
      const weightMatch = bodyText.match(/weight:\\s*(\\d+(?:\\.\\d+)?)/i);
      if (weightMatch) itemData.weight = parseFloat(weightMatch[1]) || 0;

      // Extract item type
      const typeText = $('td:contains("Type:")').next().text().trim();
      if (typeText) itemData.item_type = typeText;

      // Extract classes
      const classesText = $('td:contains("Class:")').next().text().trim();
      if (classesText) itemData.classes = classesText;

      // Extract races
      const racesText = $('td:contains("Race:")').next().text().trim();
      if (racesText) itemData.races = racesText;

      // Extract lore text
      const loreText = $('td:contains("Lore:")').next().text().trim();
      if (loreText) itemData.lore_text = loreText;

    } catch (error) {
      console.error('Error parsing item page:', error.message);
    }

    return itemData;
  }

  // Start worker
  workerCode().catch(error => {
    parentPort.postMessage({ 
      type: 'error', 
      error: error.message 
    });
  });
}

// CLI usage
if (require.main === module && isMainThread) {
  const args = process.argv.slice(2);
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
        break;
      case '--max-items':
        options.maxItems = parseInt(args[++i]);
        break;
      case '--workers':
        options.maxWorkers = parseInt(args[++i]);
        break;
      case '--rate':
        options.requestsPerSecond = parseFloat(args[++i]);
        break;
    }
  }

  const scraper = new MultiThreadedEQItemScraper(options);
  scraper.run(options);
}

module.exports = MultiThreadedEQItemScraper;
