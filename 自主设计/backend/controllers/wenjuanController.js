const { pool, withTransaction, withRetry } = require('../db');

// 九种体质计算标准（基于中医体质分类与判定标准）
const PHYSIQUE_QUESTIONS = {
  '气虚质': [2, 3],          // 容易疲乏、说话声音低弱
  '阳虚质': [5, 25, 26],     // 怕冷、吃凉不舒服、受凉腹泻
  '阴虚质': [18, 19, 20],    // 口唇干裂、口干咽燥、眼睛干涩
  '痰湿质': [14, 22, 23],    // 额部油脂、身体沉重、腹部肥满
  '湿热质': [15, 17],        // 面部油腻、痤疮
  '血瘀质': [8, 9, 10, 13],  // 健忘、黑眼圈、唇黯、瘀斑
  '气郁质': [4, 7],          // 闷闷不乐、失眠
  '特禀质': [11, 12],        // 皮肤过敏、荨麻疹
  '平和质': [1, 6]           // 精力充沛、适应力强
};

const SCORE_MAP = { '没有': 1, '很少': 2, '有时': 3, '经常': 4, '总是': 5 };

function calculatePhysique(answers) {
  const scores = {};
  for (const [physique, qIds] of Object.entries(PHYSIQUE_QUESTIONS)) {
    let total = 0;
    let count = 0;
    for (const qId of qIds) {
      const ans = answers.find(a => a.id === qId);
      if (ans && SCORE_MAP[ans.selectedOption]) {
        total += SCORE_MAP[ans.selectedOption];
        count++;
      }
    }
    // 平和质反向计分（没有=5, 总是=1）
    if (physique === '平和质') {
      total = 0;
      for (const qId of qIds) {
        const ans = answers.find(a => a.id === qId);
        if (ans) {
          const reverseMap = { '没有': 5, '很少': 4, '有时': 3, '经常': 2, '总是': 1 };
          total += reverseMap[ans.selectedOption] || 3;
        }
      }
    }
    scores[physique] = count > 0 ? Math.round((total / count) * 20) : 0;
  }
  
  // 找出最高分体质
  let mainPhysique = '平和质';
  let maxScore = 0;
  for (const [k, v] of Object.entries(scores)) {
    if (v > maxScore) {
      maxScore = v;
      mainPhysique = k;
    }
  }
  
  // 兼夹体质（第二高）
  let subPhysique = '';
  let secondScore = 0;
  for (const [k, v] of Object.entries(scores)) {
    if (k !== mainPhysique && v > secondScore) {
      secondScore = v;
      subPhysique = k;
    }
  }
  
  return { main: mainPhysique, sub: subPhysique, scores };
}

// 获取问卷模板列表
async function getTemplateList(req, res) {
  try {
    const [rows] = await pool.query('SELECT id, question, question_type, options, sort_order, gender_specific FROM wenjuan_templates ORDER BY sort_order ASC');
    const formatted = rows.map(r => ({
      id: r.id,
      question: r.question,
      questionType: r.question_type,
      options: typeof r.options === 'string' ? JSON.parse(r.options) : (r.options || []),
      sortOrder: r.sort_order,
      genderSpecific: r.gender_specific,
      selectedOption: ''
    }));
    return res.json({ bizcode: 10000, bizmsg: 'success', data: formatted });
  } catch (error) {
    console.error('获取问卷模板失败:', error);
    return res.json({ bizcode: 500, bizmsg: '服务器内部错误' });
  }
}

// 提交问卷
async function submitWenjuan(req, res) {
  try {
    const { gender, age, wenjuanTemplates, phone, userId } = req.body;
    const uid = userId || req.userId;
    if (!wenjuanTemplates || !Array.isArray(wenjuanTemplates) || wenjuanTemplates.length === 0) {
      return res.json({ bizcode: 400, bizmsg: '问卷答案不能为空' });
    }
    
    // 计算体质
    const answers = wenjuanTemplates.map(t => ({
      id: t.id,
      selectedOption: t.selectedOption
    }));
    const result = calculatePhysique(answers);
    
    // 保存到数据库（事务保护 + 重试）
    const insertResult = await withRetry(async () => {
      return await withTransaction(async (conn) => {
        const [res] = await conn.query(
          'INSERT INTO wenjuan_submissions (user_id, gender, age, answers, body_main, body_sub, result_score) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [
            uid,
            gender,
            parseInt(age),
            JSON.stringify(wenjuanTemplates),
            result.main,
            result.sub,
            JSON.stringify(result.scores)
          ]
        );
        return res;
      });
    }, 3);
    
    return res.json({
      bizcode: 10000,
      bizmsg: '提交成功',
      data: {
        id: insertResult.insertId,
        bodyMain: result.main,
        bodySub: result.sub,
        scores: result.scores
      }
    });
  } catch (error) {
    console.error('提交问卷失败:', error);
    return res.json({ bizcode: 500, bizmsg: '服务器内部错误' });
  }
}

// 获取问卷结果
async function getWenjuanResult(req, res) {
  try {
    const recordId = req.query.recordId;
    if (!recordId) {
      // 获取当前用户最新问卷结果
      const [rows] = await pool.query('SELECT * FROM wenjuan_submissions WHERE user_id = ? ORDER BY submitted_at DESC LIMIT 1', [req.userId]);
      if (rows.length === 0) {
        return res.json({ bizcode: 10004, bizmsg: '暂无问卷记录' });
      }
      const r = rows[0];
      return res.json({
        bizcode: 10000,
        bizmsg: 'success',
        data: {
          id: r.id,
          bodyMain: r.body_main,
          bodySub: r.body_sub,
          scores: typeof r.result_score === 'string' ? JSON.parse(r.result_score) : r.result_score,
          answers: typeof r.answers === 'string' ? JSON.parse(r.answers) : r.answers,
          gender: r.gender,
          age: r.age,
          submittedAt: r.submitted_at
        }
      });
    }
    
    const [rows] = await pool.query('SELECT * FROM wenjuan_submissions WHERE id = ?', [recordId]);
    if (rows.length === 0) {
      return res.json({ bizcode: 10004, bizmsg: '记录不存在' });
    }
    const r = rows[0];
    return res.json({
      bizcode: 10000,
      bizmsg: 'success',
      data: {
        id: r.id,
        bodyMain: r.body_main,
        bodySub: r.body_sub,
        scores: typeof r.result_score === 'string' ? JSON.parse(r.result_score) : r.result_score,
        answers: typeof r.answers === 'string' ? JSON.parse(r.answers) : r.answers,
        gender: r.gender,
        age: r.age,
        submittedAt: r.submitted_at
      }
    });
  } catch (error) {
    console.error('获取问卷结果失败:', error);
    return res.json({ bizcode: 500, bizmsg: '服务器内部错误' });
  }
}

module.exports = {
  getTemplateList,
  submitWenjuan,
  getWenjuanResult
};
