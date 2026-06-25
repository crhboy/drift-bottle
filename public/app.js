(function() {
  'use strict';

  // === 扔瓶子表单 ===
  const throwForm = document.getElementById('throwForm');
  const contentField = document.getElementById('content');
  const charCount = document.getElementById('charCount');

  if (contentField && charCount) {
    contentField.addEventListener('input', function() {
      charCount.textContent = this.value.length;
    });
  }

  if (throwForm) {
    throwForm.addEventListener('submit', async function(e) {
      e.preventDefault();
      const content = contentField.value.trim();
      if (!content) {
        showError('throwResult', '写点内容再扔吧');
        return;
      }

      const mood = document.getElementById('mood')?.value || '';
      const tags = document.getElementById('tags')?.value || '';

      const submitBtn = throwForm.querySelector('button[type="submit"]');
      submitBtn.classList.add('loading');
      submitBtn.textContent = '扔瓶中…';

      try {
        const res = await fetch('/api/bottles', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content, mood, tags })
        });
        const data = await res.json();

        if (data.ok) {
          throwForm.style.display = 'none';
          const result = document.getElementById('throwResult');
          document.getElementById('bottleIdDisplay').textContent = '瓶子 ID: ' + data.data.id;
          result.style.display = 'block';
        } else {
          showError('throwResult', data.msg || '扔瓶失败');
        }
      } catch (e) {
        showError('throwResult', '网络错误，请稍后再试');
      }

      submitBtn.classList.remove('loading');
      submitBtn.textContent = '🌊 扔进大海';
    });
  }

  // === 捞瓶子 ===
  const pickBtn = document.getElementById('pickBtn');
  const bottleCard = document.getElementById('bottleCard');
  const pickScene = document.getElementById('pickScene');
  const pickError = document.getElementById('pickError');
  const bottleGraphic = document.getElementById('bottleGraphic');
  let currentBottleId = null;

  if (pickBtn) {
    pickBtn.addEventListener('click', async function() {
      pickBtn.classList.add('loading');
      pickBtn.textContent = '捞瓶中…';
      if (bottleGraphic) bottleGraphic.style.animation = 'none';
      if (pickError) pickError.style.display = 'none';

      try {
        const exclude = currentBottleId ? '?exclude=' + currentBottleId : '';
        const res = await fetch('/api/bottles/random' + exclude);
        const data = await res.json();

        if (data.ok) {
          showBottle(data.data);
        } else {
          if (pickError) {
            pickError.textContent = data.msg || '海里没有瓶子了';
            pickError.style.display = 'block';
          }
          pickBtn.textContent = '🔮 再捞一次';
        }
      } catch (e) {
        if (pickError) {
          pickError.textContent = '网络错误';
          pickError.style.display = 'block';
        }
      }

      pickBtn.classList.remove('loading');
    });
  }

  function showBottle(bottle) {
    currentBottleId = bottle.id;
    if (pickScene) pickScene.style.display = 'none';
    if (bottleCard) {
      bottleCard.style.display = 'block';
      document.getElementById('cardContent').textContent = bottle.content;
      document.getElementById('cardTag').textContent = bottle.tags || '漂流瓶';
      document.getElementById('cardMood').textContent = bottle.mood || '';
      document.getElementById('cardDrift').textContent = bottle.drift_count;
      document.getElementById('cardReplies').textContent = bottle.reply_count;
      document.getElementById('replySection').style.display = 'none';
    }
    if (bottleGraphic) bottleGraphic.style.animation = 'float 3s ease-in-out infinite';
  }

  // === 放回大海 ===
  const relayBtn = document.getElementById('relayBtn');
  if (relayBtn) {
    relayBtn.addEventListener('click', async function() {
      if (!currentBottleId) return;
      relayBtn.classList.add('loading');
      try {
        await fetch('/api/bottles/' + currentBottleId + '/relay', { method: 'POST' });
        if (pickScene) pickScene.style.display = 'block';
        if (bottleCard) bottleCard.style.display = 'none';
        if (pickBtn) {
          pickBtn.textContent = '🔮 捞瓶子';
          pickBtn.classList.remove('loading');
        }
      } catch (e) {
        relayBtn.classList.remove('loading');
      }
    });
  }

  // === 回复功能 ===
  const replyBtn = document.getElementById('replyBtn');
  if (replyBtn) {
    replyBtn.addEventListener('click', function(e) {
      e.preventDefault();
      const section = document.getElementById('replySection');
      section.style.display = section.style.display === 'none' ? 'block' : 'none';
    });
  }

  const sendReplyBtn = document.getElementById('sendReplyBtn');
  if (sendReplyBtn) {
    sendReplyBtn.addEventListener('click', async function() {
      const content = document.getElementById('replyContent').value.trim();
      if (!content) return;

      sendReplyBtn.classList.add('loading');
      sendReplyBtn.textContent = '发送中…';

      try {
        const res = await fetch('/api/bottles/' + currentBottleId + '/reply', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content })
        });
        const data = await res.json();
        if (data.ok) {
          document.getElementById('replyContent').value = '';
          document.getElementById('replySection').style.display = 'none';
          // 刷新页面显示最新回复
          window.location.reload();
        }
      } catch (e) {}

      sendReplyBtn.classList.remove('loading');
      sendReplyBtn.textContent = '发送回复';
    });
  }

  // === 辅助函数 ===
  function showError(targetId, msg) {
    const el = document.getElementById(targetId);
    if (!el) {
      const err = document.getElementById('pickError');
      if (err) { err.textContent = msg; err.style.display = 'block'; }
      return;
    }
    const p = el.querySelector('p') || el;
    p.textContent = msg;
    p.style.color = '#ff6b6b';
  }

})();
