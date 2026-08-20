CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    message TEXT NOT NULL,
    source TEXT NOT NULL,
    destination TEXT NOT NULL,
    receive_date TEXT NOT NULL,
    provider TEXT NOT NULL DEFAULT 'yemot',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(source, receive_date, provider)
);

CREATE INDEX IF NOT EXISTS idx_messages_receive_date ON messages(receive_date DESC);
