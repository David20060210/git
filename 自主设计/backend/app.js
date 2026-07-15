const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const { testConnection } = require('./db');
const routes = require('./routes');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8990;

// CORS
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Yunshang-Token']
}));

// JSON
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// uploads
app.use('/uploads', express.static(path.join(__dirname, 'public', 'uploads')));

// Web frontend
app.use('/web', express.static(path.join(__dirname, 'public')));
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

// Admin web (in project root)
const ADMIN_WEB_PATH = path.resolve(__dirname, '..', 'admin-web');
app.use('/admin-web', express.static(ADMIN_WEB_PATH));
app.get('/admin-web', (req, res) => res.sendFile(path.join(ADMIN_WEB_PATH, 'index.html')));
app.get('/admin-web/', (req, res) => res.sendFile(path.join(ADMIN_WEB_PATH, 'index.html')));

// Routes
app.use(routes);

// Health
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'tongue-diagnosis-backend',
    port: PORT,
    timestamp: new Date().toISOString()
  });
});

// 404
app.use((req, res) => {
  res.status(404).json({ bizcode: 404, bizmsg: 'Not Found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ bizcode: 500, bizmsg: 'Internal Server Error' });
});

async function startServer() {
  try {
    try {
      await testConnection();
    } catch (dbError) {
      console.warn('DB connection failed:', dbError.message);
    }
    app.listen(PORT, () => {
      console.log('========================================');
      console.log('  Server started on port ' + PORT);
      console.log('  Health: http://localhost:' + PORT + '/health');
      console.log('========================================');
    });
  } catch (error) {
    console.error('Failed to start:', error);
    process.exit(1);
  }
}

startServer();
