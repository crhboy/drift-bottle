const express = require('express');
const router = express.Router();
const db = require('../db');

// 首页
router.get('/', (req, res) => {
  res.render('index');
});

// 扔瓶子页
router.get('/throw', (req, res) => {
  res.render('throw');
});

// 捞瓶子页
router.get('/pick', (req, res) => {
  res.render('pick');
});

// 我的瓶子页
router.get('/my', async (req, res) => {
  try {
    const bottles = await db.getAllBottles(20);
    res.render('my', { bottles });
  } catch (e) {
    console.error(e);
    res.render('my', { bottles: [] });
  }
});

// 瓶子详情页
router.get('/bottle/:id', async (req, res) => {
  try {
    const bottle = await db.getBottle(req.params.id);
    if (!bottle) return res.status(404).send('瓶子不见了');
    const [logs, replies] = await Promise.all([
      db.getBottleLogs(bottle.id),
      db.getBottleReplies(bottle.id)
    ]);
    res.render('bottle', { bottle, logs, replies });
  } catch (e) {
    console.error(e);
    res.status(500).send('出错了');
  }
});

module.exports = router;
