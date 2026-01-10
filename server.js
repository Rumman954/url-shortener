const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const { nanoid } = require('nanoid');
const validUrl = require('valid-url');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Database setup
let db;
try {
  db = new sqlite3.Database('./urls.db', (err) => {
    if (err) {
      console.error('Error opening database:', err.message);
      process.exit(1);
    } else {
      console.log('Connected to SQLite database');
      // Create table if it doesn't exist
      db.run(`CREATE TABLE IF NOT EXISTS urls (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        short_code TEXT UNIQUE NOT NULL,
        long_url TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        click_count INTEGER DEFAULT 0
      )`, (err) => {
        if (err) {
          console.error('Error creating table:', err.message);
          process.exit(1);
        } else {
          console.log('URLs table ready');
        }
      });
    }
  });
} catch (error) {
  console.error('Failed to initialize database:', error);
  process.exit(1);
}

// Generate short code
function generateShortCode() {
  return nanoid(8); // 8 character short code
}

// API endpoint to shorten URL
app.post('/api/shorten', (req, res) => {
  try {
    const { longUrl } = req.body;

    // Validate URL
    if (!longUrl) {
      return res.status(400).json({ error: 'URL is required' });
    }

    if (!validUrl.isUri(longUrl)) {
      return res.status(400).json({ error: 'Invalid URL format' });
    }

    // Check if URL already exists
    db.get('SELECT short_code FROM urls WHERE long_url = ?', [longUrl], (err, row) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      if (row) {
        // URL already exists, return existing short code
        return res.json({
          shortCode: row.short_code,
          shortUrl: `${req.protocol}://${req.get('host')}/${row.short_code}`,
          longUrl: longUrl
        });
      }

      // Generate new short code
      const shortCode = generateShortCode();

      // Insert into database
      db.run('INSERT INTO urls (short_code, long_url) VALUES (?, ?)', 
        [shortCode, longUrl], 
        function(err) {
          if (err) {
            if (err.message.includes('UNIQUE constraint failed')) {
              // Retry with new code if collision
              const newShortCode = generateShortCode();
              db.run('INSERT INTO urls (short_code, long_url) VALUES (?, ?)', 
                [newShortCode, longUrl], 
                function(err) {
                  if (err) {
                    return res.status(500).json({ error: 'Failed to create short URL' });
                  }
                  res.json({
                    shortCode: newShortCode,
                    shortUrl: `${req.protocol}://${req.get('host')}/${newShortCode}`,
                    longUrl: longUrl
                  });
                });
            } else {
              return res.status(500).json({ error: 'Database error' });
            }
          } else {
            res.json({
              shortCode: shortCode,
              shortUrl: `${req.protocol}://${req.get('host')}/${shortCode}`,
              longUrl: longUrl
            });
          }
        });
    });
  } catch (error) {
    console.error('Error in /api/shorten:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Redirect route for short URLs
app.get('/:shortCode', (req, res) => {
  const { shortCode } = req.params;

  db.get('SELECT long_url FROM urls WHERE short_code = ?', [shortCode], (err, row) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    if (!row) {
      return res.status(404).json({ error: 'Short URL not found' });
    }

    // Update click count
    db.run('UPDATE urls SET click_count = click_count + 1 WHERE short_code = ?', [shortCode]);

    // Redirect to original URL
    res.redirect(row.long_url);
  });
});

// API endpoint to get URL stats
app.get('/api/stats/:shortCode', (req, res) => {
  const { shortCode } = req.params;

  db.get('SELECT * FROM urls WHERE short_code = ?', [shortCode], (err, row) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    if (!row) {
      return res.status(404).json({ error: 'Short URL not found' });
    }

    res.json({
      shortCode: row.short_code,
      longUrl: row.long_url,
      clickCount: row.click_count,
      createdAt: row.created_at
    });
  });
});

// API endpoint to get all URLs (for admin/testing)
app.get('/api/urls', (req, res) => {
  db.all('SELECT * FROM urls ORDER BY created_at DESC', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(rows);
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`URL Shortener server running on http://localhost:${PORT}`);
}).on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Please use a different port.`);
  } else {
    console.error('Server error:', err);
  }
  process.exit(1);
});

// Graceful shutdown
process.on('SIGINT', () => {
  db.close((err) => {
    if (err) {
      console.error(err.message);
    }
    console.log('Database connection closed');
    process.exit(0);
  });
});

