require('dotenv').config();
const { createApp } = require('./app');
const { openDb } = require('./db');

const port = Number(process.env.PORT || 3040);
const db = openDb(process.env.DB_PATH);
const app = createApp({ db });

const server = app.listen(port, '127.0.0.1', () => {
  console.log(`tarjeta-viva: http://127.0.0.1:${port}`);
});

function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
