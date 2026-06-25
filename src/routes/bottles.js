const express = require('express');
const router = express.Router();
const db = require('../db');
const { containsContactInfo } = require('../filter');

// 扔瓶子 API
router.post('/bottles', async (req, res) => {
  const { content, type, tags, mood } = req.body;
  if (!content || content.trim().length === 0) {
    return res.json({ ok: false, msg: '内容不能为空' });
  }
  if (content.length > 500) {
    return res.json({ ok: false, msg: '内容不能超过 500 字' });
  }
  if (containsContactInfo(content)) {
    return res.json({ ok: false, msg: '内容包含联系方式，请删除后重新提交' });
  }

  try {
    const result = await db.createBottle({
      content: content.trim(),
      type: type || 'text',
      tags: tags || '',
      mood: mood || ''
    });
    res.json({ ok: true, data: result });
  } catch (e) {
    console.error(e);
    res.json({ ok: false, msg: '扔瓶失败，请稍后再试' });
  }
});

// 捞瓶子 API
router.get('/bottles/random', async (req, res) => {
  try {
    const excluded = req.query.exclude ? req.query.exclude.split(',') : [];
    const bottle = await db.pickRandomBottle(excluded);
    if (!bottle) {
      return res.json({ ok: false, msg: '海里没有瓶子了，去扔一个吧！' });
    }
    await db.logPick({ bottleId: bottle.id, relayed: 1 });
    res.json({ ok: true, data: bottle });
  } catch (e) {
    console.error(e);
    res.json({ ok: false, msg: '捞瓶失败' });
  }
});

// 放回瓶子 API
router.post('/bottles/:id/relay', async (req, res) => {
  try {
    const bottle = await db.getBottle(req.params.id);
    if (!bottle) return res.json({ ok: false, msg: '瓶子不存在' });
    await db.relayBottle(bottle.id);
    res.json({ ok: true, msg: '瓶子已放回大海' });
  } catch (e) {
    console.error(e);
    res.json({ ok: false, msg: '操作失败' });
  }
});

// 回复瓶子 API
router.post('/bottles/:id/reply', async (req, res) => {
  const { content } = req.body;
  if (!content || content.trim().length === 0) {
    return res.json({ ok: false, msg: '回复内容不能为空' });
  }
  if (containsContactInfo(content)) {
    return res.json({ ok: false, msg: '回复内容包含联系方式，请删除后重新提交' });
  }
  try {
    const bottle = await db.getBottle(req.params.id);
    if (!bottle) return res.json({ ok: false, msg: '瓶子不存在' });
    const result = await db.replyToBottle({ bottleId: bottle.id, content: content.trim() });
    res.json({ ok: true, data: result });
  } catch (e) {
    console.error(e);
    res.json({ ok: false, msg: '回复失败' });
  }
});

// 获取瓶子详情 API
router.get('/bottles/:id', async (req, res) => {
  try {
    const bottle = await db.getBottle(req.params.id);
    if (!bottle) return res.json({ ok: false, msg: '瓶子不存在' });
    const [logs, replies] = await Promise.all([
      db.getBottleLogs(bottle.id),
      db.getBottleReplies(bottle.id)
    ]);
    res.json({ ok: true, data: { bottle, logs, replies } });
  } catch (e) {
    console.error(e);
    res.json({ ok: false, msg: '查询失败' });
  }
});

// 获取所有瓶子列表 API
router.get('/bottles', async (req, res) => {
  try {
    const bottles = await db.getAllBottles(50);
    res.json({ ok: true, data: bottles });
  } catch (e) {
    console.error(e);
    res.json({ ok: false, msg: '查询失败' });
  }
});

module.exports = router;
