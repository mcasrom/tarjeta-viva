-- Migración Fase 5: visitas y plantilla Pro
ALTER TABLE cards ADD COLUMN views INTEGER NOT NULL DEFAULT 0;
ALTER TABLE cards ADD COLUMN is_premium INTEGER NOT NULL DEFAULT 0;
ALTER TABLE templates ADD COLUMN is_premium INTEGER NOT NULL DEFAULT 0;

INSERT OR IGNORE INTO templates (id, name, description, accent, background, text_color, is_premium, active, created_at)
VALUES ('pro', 'Pro', 'Contraste editorial y acabado premium. Plantilla de demostración.', '#f0b65b', '#111f24', '#fffdf8', 1, 1, datetime('now'));
