// 内容过滤模块

const CN_TO_ARABIC = {
  '零': '0', '〇': '0',
  '一': '1', '壹': '1', '幺': '1',
  '二': '2', '贰': '2', '两': '2',
  '三': '3', '叁': '3',
  '四': '4', '肆': '4',
  '五': '5', '伍': '5',
  '六': '6', '陆': '6',
  '七': '7', '柒': '7',
  '八': '8', '捌': '8',
  '九': '9', '玖': '9',
};

function normalizeNumerals(text) {
  return text.replace(/[零〇一二三四五六七八九壹贰叁肆伍陆柒捌玖幺两]/g, function(m) {
    return CN_TO_ARABIC[m] || m;
  });
}

function containsContactInfo(text) {
  // 原始文本检测（标准格式）
  const standardPatterns = [
    /1[3-9]\d[\s\-]?\d{4}[\s\-]?\d{4}/,
    /\d{3}[\s\-]\d{4}[\s\-]\d{4}/,
    /(\d{3,4})[\s\-]?\d{7,8}/,
    /[^0-9a-zA-Z]([1-9]\d{4,10})(?![0-9])/,
    /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/,
    /微信号[：:]?\s*[a-zA-Z][a-zA-Z0-9_-]{4,19}/,
    /[Ww][Xx][：:]?\s*[a-zA-Z][a-zA-Z0-9_-]{4,19}/,
    /[\u4e00-\u9fa5]{2,}(省|市|区|县|镇|乡|路|街|巷|道|号|村|组|栋|单元|室)/,
  ];

  for (const p of standardPatterns) {
    if (text.match(p)) return true;
  }

  // 纯中文数字 7+ 位（如 "壹叁捌零零零壹贰叁肆"）
  if (text.match(/[零〇一二三四五六七八九壹贰叁肆伍陆柒捌玖幺两]{7,}/)) return true;

  // === 归一化 + 剥离非数字 ===
  // 先转中文数字为阿拉伯数字，再剔除所有非数字字符
  const step1 = text.replace(/[\s\-\.]/g, '');
  const step2 = normalizeNumerals(step1);
  const pureDigits = step2.replace(/[^0-9]/g, '');

  // 剥离后纯数字串长 10-15 位且含有效手机号前缀
  if (pureDigits.length >= 10 && pureDigits.length <= 15) {
    // 1[3-9] 开头是手机号特征
    if (/^1[3-9]/.test(pureDigits)) return true;
    // 其他 10 位以上数字序列也拦截（可能是分段手机号/座机号/QQ号）
    if (pureDigits.length >= 10) return true;
  }

  // 邮箱（归一化后仍含 @）
  if (step2.match(/[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/)) return true;

  return false;
}

module.exports = { containsContactInfo };
