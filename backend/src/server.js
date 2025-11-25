const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const NodeCache = require('node-cache');
const axios = require('axios');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use(limiter);

// Cache configuration (1 hour TTL, max 100 items)
const cache = new NodeCache({ 
  stdTTL: 3600, 
  maxKeys: 100,
  checkperiod: 600 
});

// NASA API configuration
const NASA_API_KEY = process.env.NASA_API_KEY || 'DEMO_KEY';
const NASA_APOD_URL = 'https://api.nasa.gov/planetary/apod';

// Utility function to fetch from NASA API
async function fetchFromNASA(params) {
  try {
    const response = await axios.get(NASA_APOD_URL, {
      params: {
        ...params,
        api_key: NASA_API_KEY
      }
    });
    return response.data;
  } catch (error) {
    throw new Error(`NASA API error: ${error.message}`);
  }
}

// Generate cache key from request parameters
function generateCacheKey(params) {
  return `apod_${JSON.stringify(params)}`;
}

// Routes

// Get today's APOD
app.get('/api/apod', async (req, res) => {
  try {
    const cacheKey = generateCacheKey({ date: 'today' });
    let apodData = cache.get(cacheKey);

    if (!apodData) {
      apodData = await fetchFromNASA({});
      cache.set(cacheKey, apodData);
    }

    res.json(apodData);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get APOD for specific date
app.get('/api/apod/date', async (req, res) => {
  try {
    const { date } = req.params;
    const cacheKey = generateCacheKey({ date });
    let apodData = cache.get(cacheKey);

    if (!apodData) {
      apodData = await fetchFromNASA({ date });
      cache.set(cacheKey, apodData);
    }

    res.json(apodData);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get multiple APODs (for gallery)
app.get('/api/apods', async (req, res) => {
  try {
    const { start_date, end_date, count = 10 } = req.query;
    const cacheKey = generateCacheKey({ start_date, end_date, count });
    let apodData = cache.get(cacheKey);

    if (!apodData) {
      const params = {};
      if (start_date) params.start_date = start_date;
      if (end_date) params.end_date = end_date;
      if (!start_date && !end_date) params.count = parseInt(count);

      apodData = await fetchFromNASA(params);
      cache.set(cacheKey, apodData);
    }

    res.json(Array.isArray(apodData) ? apodData : [apodData]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    service: 'NASA APOD API',
    uptime: process.uptime(),
    memory: process.memoryUsage()
  });
});
// Cache statistics endpoint (for monitoring)
app.get('/api/cache-stats', (req, res) => {
  const stats = cache.getStats();
  res.json(stats);
});

app.listen(port, () => {
  console.log(`NASA APOD backend running on port ${port}`);
});