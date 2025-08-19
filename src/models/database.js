import sqlite3 from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = path.join(__dirname, '../../database/ads_agent.db');

// Initialize database connection
export const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('Error opening database:', err);
  } else {
    console.log('Connected to SQLite database');
  }
});

// Initialize all tables
export async function initializeDatabase() {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Style patterns table - stores learned creative patterns
      db.run(`
        CREATE TABLE IF NOT EXISTS style_patterns (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          pattern_type TEXT NOT NULL, -- 'visual', 'writing', 'humor', 'structure'
          pattern_name TEXT NOT NULL,
          pattern_data TEXT NOT NULL, -- JSON string with pattern details
          confidence_score REAL DEFAULT 0.5,
          source_type TEXT NOT NULL, -- 'uploaded_ad', 'trending_video', 'manual'
          source_id TEXT,
          industry TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Uploaded ads table - stores user's best performing ads
      db.run(`
        CREATE TABLE IF NOT EXISTS uploaded_ads (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          filename TEXT NOT NULL,
          original_name TEXT NOT NULL,
          file_type TEXT NOT NULL, -- 'image', 'video'
          file_path TEXT NOT NULL,
          file_size INTEGER,
          industry TEXT,
          performance_notes TEXT,
          analysis_data TEXT, -- JSON string with AI analysis
          style_tags TEXT, -- JSON array of extracted style elements
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Trending videos table - stores analyzed trending content
      db.run(`
        CREATE TABLE IF NOT EXISTS trending_videos (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          url TEXT NOT NULL UNIQUE,
          platform TEXT NOT NULL, -- 'tiktok', 'instagram', 'youtube'
          title TEXT,
          description TEXT,
          view_count INTEGER,
          engagement_data TEXT, -- JSON string
          analysis_data TEXT, -- JSON string with extracted patterns
          style_elements TEXT, -- JSON array of style elements
          added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          last_analyzed DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Creative briefs table - stores generated briefs
      db.run(`
        CREATE TABLE IF NOT EXISTS creative_briefs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          industry TEXT NOT NULL,
          target_audience TEXT,
          key_message TEXT,
          tone TEXT,
          style_references TEXT, -- JSON array of style pattern IDs
          brief_content TEXT NOT NULL, -- Full creative brief
          script_content TEXT, -- Generated script
          editing_notes TEXT, -- Editing instructions
          status TEXT DEFAULT 'draft', -- 'draft', 'approved', 'in_production'
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Knowledge base table - stores accumulated learning
      db.run(`
        CREATE TABLE IF NOT EXISTS knowledge_base (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          category TEXT NOT NULL, -- 'humor_style', 'visual_style', 'writing_voice', 'trends'
          key_phrase TEXT NOT NULL,
          value_data TEXT NOT NULL, -- JSON string with associated data
          usage_count INTEGER DEFAULT 1,
          effectiveness_score REAL DEFAULT 0.5,
          last_used DATETIME DEFAULT CURRENT_TIMESTAMP,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Trends tracker table - manually updated trends
      db.run(`
        CREATE TABLE IF NOT EXISTS trends_tracker (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          trend_name TEXT NOT NULL,
          trend_description TEXT,
          industry TEXT,
          trend_type TEXT, -- 'format', 'style', 'content', 'audio', 'visual'
          effectiveness TEXT, -- 'high', 'medium', 'low'
          notes TEXT,
          examples TEXT, -- JSON array of example URLs or descriptions
          status TEXT DEFAULT 'active', -- 'active', 'declining', 'expired'
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Create indexes for better performance
      db.run(`CREATE INDEX IF NOT EXISTS idx_style_patterns_type ON style_patterns(pattern_type)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_style_patterns_industry ON style_patterns(industry)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_uploaded_ads_industry ON uploaded_ads(industry)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_trending_videos_platform ON trending_videos(platform)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_creative_briefs_industry ON creative_briefs(industry)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_knowledge_base_category ON knowledge_base(category)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_trends_tracker_industry ON trends_tracker(industry)`);

      console.log('Database tables created successfully');
      resolve();
    });
  });
}

// Database helper functions
export const dbHelpers = {
  // Generic query function
  query: (sql, params = []) => {
    return new Promise((resolve, reject) => {
      db.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  },

  // Generic run function for INSERT, UPDATE, DELETE
  run: (sql, params = []) => {
    return new Promise((resolve, reject) => {
      db.run(sql, params, function(err) {
        if (err) reject(err);
        else resolve({ id: this.lastID, changes: this.changes });
      });
    });
  },

  // Get single row
  get: (sql, params = []) => {
    return new Promise((resolve, reject) => {
      db.get(sql, params, (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }
};

// Close database connection
export function closeDatabase() {
  return new Promise((resolve, reject) => {
    db.close((err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}