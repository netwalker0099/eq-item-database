import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

const API_BASE = process.env.NODE_ENV === 'production' ? '/api' : 'http://localhost:3001/api';

function App() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    name: '',
    slot: '',
    minLevel: '',
    maxLevel: '',
    minAC: '',
    minHP: '',
    minMana: '',
    minStr: '',
    minSta: '',
    minAgi: '',
    minDex: '',
    minWis: '',
    minInt: '',
    minCha: '',
    itemType: '',
    race: '',
    class: '',
    noRequiredLevel: false,
    noRecommendedLevel: false
  });
  const [slots, setSlots] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 50,
    total: 0,
    pages: 0
  });
  const [stats, setStats] = useState({});

  useEffect(() => {
    fetchSlots();
    fetchStats();
    searchItems();
  }, []);

  const fetchSlots = async () => {
    try {
      const response = await axios.get(`${API_BASE}/slots`);
      setSlots(response.data);
    } catch (error) {
      console.error('Error fetching slots:', error);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API_BASE}/stats`);
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const searchItems = async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== '') {
          params.append(key, value);
        }
      });
      
      params.append('page', page.toString());
      params.append('limit', pagination.limit.toString());

      const response = await axios.get(`${API_BASE}/items/search?${params}`);
      setItems(response.data.items);
      setPagination(response.data.pagination);
    } catch (error) {
      console.error('Error searching items:', error);
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleSearch = () => {
    setPagination(prev => ({ ...prev, page: 1 }));
    searchItems(1);
  };

  const handlePageChange = (newPage) => {
    setPagination(prev => ({ ...prev, page: newPage }));
    searchItems(newPage);
  };

  const clearFilters = () => {
    setFilters({
      name: '',
      slot: '',
      minLevel: '',
      maxLevel: '',
      minAC: '',
      minHP: '',
      minMana: '',
      minStr: '',
      minSta: '',
      minAgi: '',
      minDex: '',
      minWis: '',
      minInt: '',
      minCha: '',
      itemType: '',
      race: '',
      class: '',
      noRequiredLevel: false,
      noRecommendedLevel: false
    });
  };

  const formatStat = (value) => {
    return value > 0 ? `+${value}` : value === 0 ? '' : value.toString();
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>EverQuest Item Database</h1>
        <div className="stats">
          <span>Total Items: {stats.totalItems || 0}</span>
          <span>Scraped: {stats.scrapedItems || 0} ({stats.percentageScraped || 0}%)</span>
        </div>
      </header>

      <div className="container">
        <div className="filters-section">
          <h2>Search Filters</h2>
          
          <div className="filter-grid">
            <div className="filter-group">
              <label>Item Name:</label>
              <input
                type="text"
                value={filters.name}
                onChange={(e) => handleFilterChange('name', e.target.value)}
                placeholder="Search by name..."
              />
            </div>

            <div className="filter-group">
              <label>Slot:</label>
              <select
                value={filters.slot}
                onChange={(e) => handleFilterChange('slot', e.target.value)}
              >
                <option value="">All Slots</option>
                {slots.map(slot => (
                  <option key={slot} value={slot}>{slot}</option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label>Level Range:</label>
              <div className="level-inputs">
                <input
                  type="number"
                  value={filters.minLevel}
                  onChange={(e) => handleFilterChange('minLevel', e.target.value)}
                  placeholder="Min"
                  min="1"
                  max="100"
                />
                <span>-</span>
                <input
                  type="number"
                  value={filters.maxLevel}
                  onChange={(e) => handleFilterChange('maxLevel', e.target.value)}
                  placeholder="Max"
                  min="1"
                  max="100"
                />
              </div>
            </div>

            <div className="filter-group">
              <label>Level Requirements:</label>
              <div className="checkbox-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={filters.noRequiredLevel}
                    onChange={(e) => handleFilterChange('noRequiredLevel', e.target.checked)}
                  />
                  No Required Level
                </label>
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={filters.noRecommendedLevel}
                    onChange={(e) => handleFilterChange('noRecommendedLevel', e.target.checked)}
                  />
                  No Recommended Level
                </label>
              </div>
            </div>

            <div className="filter-group">
              <label>Min AC:</label>
              <input
                type="number"
                value={filters.minAC}
                onChange={(e) => handleFilterChange('minAC', e.target.value)}
                placeholder="0"
                min="0"
              />
            </div>

            <div className="filter-group">
              <label>Min HP:</label>
              <input
                type="number"
                value={filters.minHP}
                onChange={(e) => handleFilterChange('minHP', e.target.value)}
                placeholder="0"
                min="0"
              />
            </div>

            <div className="filter-group">
              <label>Min Mana:</label>
              <input
                type="number"
                value={filters.minMana}
                onChange={(e) => handleFilterChange('minMana', e.target.value)}
                placeholder="0"
                min="0"
              />
            </div>
          </div>

          <div className="stats-filters">
            <h3>Minimum Stats</h3>
            <div className="stat-grid">
              {['Str', 'Sta', 'Agi', 'Dex', 'Wis', 'Int', 'Cha'].map(stat => (
                <div key={stat} className="filter-group">
                  <label>Min {stat}:</label>
                  <input
                    type="number"
                    value={filters[`min${stat}`]}
                    onChange={(e) => handleFilterChange(`min${stat}`, e.target.value)}
                    placeholder="0"
                    min="0"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="filter-actions">
            <button onClick={handleSearch} className="search-btn">Search Items</button>
            <button onClick={clearFilters} className="clear-btn">Clear Filters</button>
          </div>
        </div>

        <div className="results-section">
          <div className="results-header">
            <h2>Search Results</h2>
            {pagination.total > 0 && (
              <div className="pagination-info">
                Showing {((pagination.page - 1) * pagination.limit) + 1} - {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} items
              </div>
            )}
          </div>

          {loading ? (
            <div className="loading">Loading items...</div>
          ) : (
            <>
              <div className="items-grid">
                {items.map(item => (
                  <div key={item.id} className="item-card">
                    <div className="item-header">
                      <h3>{item.name}</h3>
                      {item.slot && <span className="slot">{item.slot}</span>}
                    </div>
                    
                    <div className="item-stats">
                      {item.ac > 0 && <div className="stat">AC: {item.ac}</div>}
                      {item.hp > 0 && <div className="stat">HP: {formatStat(item.hp)}</div>}
                      {item.mana > 0 && <div className="stat">Mana: {formatStat(item.mana)}</div>}
                      
                      <div className="primary-stats">
                        {item.str > 0 && <span>STR: {formatStat(item.str)}</span>}
                        {item.sta > 0 && <span>STA: {formatStat(item.sta)}</span>}
                        {item.agi > 0 && <span>AGI: {formatStat(item.agi)}</span>}
                        {item.dex > 0 && <span>DEX: {formatStat(item.dex)}</span>}
                        {item.wis > 0 && <span>WIS: {formatStat(item.wis)}</span>}
                        {item.int > 0 && <span>INT: {formatStat(item.int)}</span>}
                        {item.cha > 0 && <span>CHA: {formatStat(item.cha)}</span>}
                      </div>

                      {(item.required_level > 0 || item.recommended_level > 0) && (
                        <div className="levels">
                          {item.required_level > 0 && <span>Req Level: {item.required_level}</span>}
                          {item.recommended_level > 0 && <span>Rec Level: {item.recommended_level}</span>}
                        </div>
                      )}

                      {item.races && <div className="races">Races: {item.races}</div>}
                      {item.classes && <div className="classes">Classes: {item.classes}</div>}
                    </div>

                    <div className="item-footer">
                      <a href={item.lucylink} target="_blank" rel="noopener noreferrer">
                        View on Lucy
                      </a>
                    </div>
                  </div>
                ))}
              </div>

              {pagination.pages > 1 && (
                <div className="pagination">
                  <button
                    onClick={() => handlePageChange(pagination.page - 1)}
                    disabled={pagination.page === 1}
                  >
                    Previous
                  </button>
                  
                  <span className="page-info">
                    Page {pagination.page} of {pagination.pages}
                  </span>
                  
                  <button
                    onClick={() => handlePageChange(pagination.page + 1)}
                    disabled={pagination.page === pagination.pages}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
