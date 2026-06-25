const { createClient } = require('@supabase/supabase-js');
const { uid } = require('uid');

// === 配置：启动时从环境变量读取 ===
// 去 https://supabase.com 注册 → 新建项目 → 左侧 Project Settings → API
// SUPABASE_URL 就是 Project URL
// SUPABASE_KEY 就是 anon/public key
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ 请设置环境变量 SUPABASE_URL 和 SUPABASE_KEY');
  console.error('   在 Supabase 后台 → Project Settings → API 中获取');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

function now() {
  return new Date().toISOString();
}

// ===== 扔瓶子 =====
async function createBottle({ content, type = 'text', tags = '', mood = '' }) {
  const id = uid(16);
  const { data, error } = await supabase.from('bottles').insert({
    id,
    content,
    type,
    tags,
    mood,
    created_at: now(),
    drift_count: 0,
    is_active: true,
    reply_count: 0
  }).select('id').single();

  if (error) throw error;
  return { id };
}

// ===== 捞瓶子（随机取一条）=====
async function pickRandomBottle(excludeIds = []) {
  // 用 PostgreSQL 的 ORDER BY RANDOM()，通过 RPC 调用
  const { data, error } = await supabase.rpc('random_bottle', {
    exclude_ids: excludeIds.length > 0 ? excludeIds : null
  });

  if (error) throw error;
  return data || null;
}

// ===== 记录捞起事件 =====
async function logPick({ bottleId, replyText = '', relayed = 1 }) {
  const pickId = uid(16);

  const { error: pickError } = await supabase.from('pick_logs').insert({
    id: pickId,
    bottle_id: bottleId,
    picked_at: now(),
    relayed: relayed ? true : false,
    reply_text: replyText
  });
  if (pickError) throw pickError;

  // 更新漂流次数
  const { error: updateError } = await supabase.rpc('increment_drift', {
    bottle_id: bottleId
  });
  if (updateError) throw updateError;

  return { pickId };
}

// ===== 放回瓶子 =====
async function relayBottle(bottleId) {
  const { error } = await supabase.rpc('increment_drift', {
    bottle_id: bottleId
  });
  if (error) throw error;
}

// ===== 回复瓶子 =====
async function replyToBottle({ bottleId, content }) {
  const id = uid(16);

  const { error: replyError } = await supabase.from('replies').insert({
    id,
    bottle_id: bottleId,
    content,
    created_at: now(),
    is_read: false
  });
  if (replyError) throw replyError;

  // 更新回复计数
  const { error: countError } = await supabase.rpc('increment_reply_count', {
    bottle_id: bottleId
  });
  if (countError) throw countError;

  return { id };
}

// ===== 查询漂流日志 =====
async function getBottleLogs(bottleId) {
  const { data, error } = await supabase
    .from('pick_logs')
    .select('*')
    .eq('bottle_id', bottleId)
    .order('picked_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

// ===== 查询回复 =====
async function getBottleReplies(bottleId) {
  const { data, error } = await supabase
    .from('replies')
    .select('*')
    .eq('bottle_id', bottleId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

// ===== 获取瓶子详情 =====
async function getBottle(id) {
  const { data, error } = await supabase
    .from('bottles')
    .select('*')
    .eq('id', id)
    .single();

  if (error) return null;
  return data;
}

// ===== 获取瓶子列表 =====
async function getAllBottles(limit = 50) {
  const { data, error } = await supabase
    .from('bottles')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw error;
  return data || [];
}

module.exports = {
  createBottle,
  pickRandomBottle,
  logPick,
  relayBottle,
  replyToBottle,
  getBottleLogs,
  getBottleReplies,
  getBottle,
  getAllBottles
};
