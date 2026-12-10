const express = require('express');

function templatesRouter() {
  const router = express.Router();
  router.get('/', (req, res) => {
    const rows = req.app.locals.db.prepare('SELECT id, name, description, accent, background, text_color, is_premium FROM templates WHERE active = 1 ORDER BY rowid').all();
    res.json({ data: rows });
  });
  return router;
}

module.exports = { templatesRouter };
