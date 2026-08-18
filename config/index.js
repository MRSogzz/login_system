const dotenv = require('dotenv');
dotenv.config();

const required = ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET', 'PEPPER'];
for (const key of required) {
  const val = process.env[key];
  if (!val || val.length < 32 || val.includes('your-')) {
    console.error(`❌ ${key} must be >=32 chars and not contain 'your-'`);
    process.exit(1);
  }
}
if (process.env.JWT_ACCESS_SECRET === process.env.JWT_REFRESH_SECRET) {
  console.error('❌ ACCESS and REFRESH secrets must differ');
  process.exit(1);
}

// 讀取加密開關
const ENCRYPT_TOTP = process.env.ENCRYPT_TOTP_SECRET === 'true';
let TOTP_ENCRYPTION_KEY_BUFFER = null;

if (ENCRYPT_TOTP) {
  const key = process.env.TOTP_ENCRYPTION_KEY;
  if (!key) {
    console.error('❌ TOTP_ENCRYPTION_KEY is required when ENCRYPT_TOTP_SECRET is true');
    process.exit(1);
  }
  // 嘗試 Base64 解碼
  let keyBuffer;
  try {
    keyBuffer = Buffer.from(key, 'base64');
  } catch {
    // 若失敗，退回到 UTF-8 字串
    keyBuffer = Buffer.from(key, 'utf8');
  }
  if (keyBuffer.length !== 32) {
    console.error(`TOTP_ENCRYPTION_KEY must decode to exactly 32 bytes, got ${keyBuffer.length}`);
    process.exit(1);
  }
  TOTP_ENCRYPTION_KEY_BUFFER = keyBuffer;
  console.log('TOTP encryption key loaded (32 bytes)');
} else {
  console.log('TOTP encryption is disabled (development only)');
}

// 生產環境強制加密
if (process.env.NODE_ENV === 'production' && !ENCRYPT_TOTP) {
  console.error('In production, ENCRYPT_TOTP_SECRET must be true');
  process.exit(1);
}

module.exports = {
  PORT: process.env.PORT || 3000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET,
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
  PEPPER: process.env.PEPPER,
  COOKIE_SECURE: process.env.COOKIE_SECURE === 'true',
  COOKIE_SAMESITE: process.env.COOKIE_SAMESITE || 'Strict',
  TRUST_PROXY_COUNT: parseInt(process.env.TRUST_PROXY_COUNT || '0', 10),
  ENCRYPT_TOTP,
  TOTP_ENCRYPTION_KEY_BUFFER, // 正確導出
};