-- Base de datos de Ragnarok Fit (Cloudflare D1).
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner','trainer','client')),
  full_name TEXT NOT NULL,
  phone TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','disabled')),
  trainer_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  last_sign_in_at TEXT
);
-- Solo puede existir un dueño.
CREATE UNIQUE INDEX users_un_dueno ON users(role) WHERE role = 'owner';

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);
CREATE INDEX sessions_user ON sessions(user_id);

-- Intentos fallidos, para frenar a quien pruebe contraseñas.
CREATE TABLE login_attempts (
  key TEXT PRIMARY KEY,
  failures INTEGER NOT NULL,
  window_start INTEGER NOT NULL
);

CREATE TABLE physical_profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  age INTEGER CHECK (age > 0 AND age < 130),
  sex TEXT CHECK (sex IN ('male','female')),
  height_cm REAL CHECK (height_cm > 0 AND height_cm < 300),
  goal TEXT CHECK (goal IN ('lose_fat','gain_muscle','maintain','performance','other'))
);

CREATE TABLE measurements (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  weight_kg REAL NOT NULL CHECK (weight_kg > 0),
  height_cm REAL NOT NULL CHECK (height_cm > 0),
  arm_relaxed_cm REAL,
  arm_flexed_cm REAL,
  calf_cm REAL,
  mid_thigh_cm REAL,
  waist_cm REAL,
  hip_cm REAL,
  created_by TEXT,
  created_at TEXT NOT NULL,
  deleted_at TEXT
);
CREATE INDEX measurements_user ON measurements(user_id, created_at);

CREATE TABLE recommendations (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  admin_id TEXT NOT NULL,
  content TEXT NOT NULL CHECK (length(content) > 0 AND length(content) <= 5000),
  created_at TEXT NOT NULL,
  deleted_at TEXT
);
CREATE INDEX recommendations_client ON recommendations(client_id, created_at);

-- Archivos pequeños (la foto del coach), en base64.
CREATE TABLE assets (
  name TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
