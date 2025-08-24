import express from 'express';
import dotenv from 'dotenv';
import { requestLogger } from './utils/logger';
import { ContentRequestAPI } from './api/content-request.api';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(requestLogger);

// API Routes
app.use('/api', ContentRequestAPI);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'motia-content-creation-pipeline'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Motia Content Creation Pipeline running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🔌 API endpoint: http://localhost:${PORT}/api/content-request`);
});

export default app;
