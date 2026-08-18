const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const config = require('./config');
const authRoutes = require('./routes/auth.routes');
const errorHandler = require('./middleware/errorHandler');

const app = express();
if (config.TRUST_PROXY_COUNT > 0) app.set('trust proxy', config.TRUST_PROXY_COUNT);

// 放寬 CSP（僅測試用）
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:"],
    }
  }
}));

app.use(cors({ origin: 'http://localhost:3000', credentials: true }));
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

// 靜態檔案服務（測試首頁）
app.use(express.static('public'));

app.use('/api/auth', authRoutes);
app.use(errorHandler);

app.listen(config.PORT, () => {
  console.log(`Secure server running on port ${config.PORT}`);
});