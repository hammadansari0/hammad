// Import this first. Set before config.js loads, so dotenv can't fill in real
// values from server/.env: no real database or mail server is ever contacted.
Object.assign(process.env, {
  NODE_ENV: 'test',
  DB_PATH: ':memory:',
  DB_NAME: '',
  JWT_SECRET: 'test-secret',
  COOKIE_DOMAIN: '',
  SMTP_HOST: 'smtp.invalid',
  SMTP_USER: 'cms@test.invalid',
  SMTP_PASSWORD: 'x',
  RECOVERY_EMAIL: 'owner@test.invalid',
});
