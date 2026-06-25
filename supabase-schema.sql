-- ============================================
-- 漂流瓶 · Supabase 数据库建表脚本
-- 用法：在 Supabase 后台 → SQL Editor 中运行
-- ============================================

-- 1. 瓶子表
CREATE TABLE IF NOT EXISTS bottles (
  id TEXT PRIMARY KEY,
  content TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'text',
  tags TEXT DEFAULT '',
  mood TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  drift_count INTEGER DEFAULT 0,
  last_pick_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT TRUE,
  reply_count INTEGER DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_bottles_active ON bottles(is_active);
CREATE INDEX IF NOT EXISTS idx_bottles_created ON bottles(created_at DESC);

-- 2. 捞瓶日志
CREATE TABLE IF NOT EXISTS pick_logs (
  id TEXT PRIMARY KEY,
  bottle_id TEXT NOT NULL REFERENCES bottles(id) ON DELETE CASCADE,
  picked_at TIMESTAMPTZ DEFAULT NOW(),
  relayed BOOLEAN DEFAULT TRUE,
  reply_text TEXT DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_pick_logs_bottle ON pick_logs(bottle_id);
CREATE INDEX IF NOT EXISTS idx_pick_logs_time ON pick_logs(picked_at DESC);

-- 3. 回复表
CREATE TABLE IF NOT EXISTS replies (
  id TEXT PRIMARY KEY,
  bottle_id TEXT NOT NULL REFERENCES bottles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  is_read BOOLEAN DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_replies_bottle ON replies(bottle_id);
CREATE INDEX IF NOT EXISTS idx_replies_time ON replies(created_at DESC);

-- ============================================
-- RPC 函数：随机捞一个瓶子
-- 用法：supabase.rpc('random_bottle', { exclude_ids: ['id1','id2'] })
-- ============================================
CREATE OR REPLACE FUNCTION random_bottle(exclude_ids TEXT[])
RETURNS SETOF bottles
LANGUAGE sql
AS $$
  SELECT * FROM bottles
  WHERE is_active = TRUE
    AND (exclude_ids IS NULL OR exclude_ids = '{}' OR id != ALL(exclude_ids))
  ORDER BY RANDOM()
  LIMIT 1;
$$;

-- ============================================
-- RPC 函数：增加漂流次数
-- ============================================
CREATE OR REPLACE FUNCTION increment_drift(bottle_id TEXT)
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE bottles
  SET drift_count = drift_count + 1, last_pick_at = NOW()
  WHERE id = bottle_id;
END;
$$;

-- ============================================
-- RPC 函数：增加回复计数
-- ============================================
CREATE OR REPLACE FUNCTION increment_reply_count(bottle_id TEXT)
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE bottles
  SET reply_count = reply_count + 1
  WHERE id = bottle_id;
END;
$$;
