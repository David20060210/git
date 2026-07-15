const { pool, withTransaction, withRetry } = require('../db');
const path = require('path');
const fs = require('fs');

// 模拟AI舌诊分析（返回完整结构化结果）
function simulateTongueAnalysis(gender, age, tfImage, ffImage, tbImage) {
  // 九种体质
  const physiques = [
    { name: '平和质', score: 90, desc: '体形匀称健壮，面色润泽，精力充沛，睡眠良好，胃纳佳，二便正常' },
    { name: '气虚质', score: 65, desc: '容易疲乏，气短懒言，语音低弱，易出汗，舌淡红边有齿痕' },
    { name: '阳虚质', score: 60, desc: '平素畏冷，手足不温，喜热饮食，精神不振，舌淡胖嫩' },
    { name: '阴虚质', score: 62, desc: '手足心热，口燥咽干，鼻微干，喜冷饮，大便干燥，舌红少津' },
    { name: '痰湿质', score: 58, desc: '体形肥胖，腹部肥满，口黏苔腻，身重不爽，舌体胖大苔白腻' },
    { name: '湿热质', score: 55, desc: '面垢油光，易生痤疮，口苦口干，身重困倦，大便黏滞不畅' },
    { name: '血瘀质', score: 50, desc: '肤色晦黯，色素沉着，容易出现瘀斑，口唇黯淡，舌黯或有瘀点' },
    { name: '气郁质', score: 56, desc: '神情抑郁，情感脆弱，烦闷不乐，舌淡红，苔薄白' },
    { name: '特禀质', score: 54, desc: '过敏体质，常见哮喘、风团、咽痒、鼻塞、喷嚏等' }
  ];
  
  // 随机选择一种体质（加权）
  const idx = Math.floor(Math.random() * physiques.length);
  const p = physiques[idx];
  
  const features = [
    {
      feature_category: '舌质',
      feature_group: '颜色',
      feature_name: '舌质淡白',
      feature_situation: '偏虚',
      feature_interpret: '舌质淡白多见于气虚或阳虚体质，提示气血不足或阳气虚弱。'
    },
    {
      feature_category: '舌苔',
      feature_group: '苔色',
      feature_name: '舌苔白',
      feature_situation: '正常',
      feature_interpret: '舌苔薄白为正常表现，若苔白厚腻则提示痰湿内蕴。'
    },
    {
      feature_category: '舌形',
      feature_group: '形态',
      feature_name: '舌形胖大',
      feature_situation: '异常',
      feature_interpret: '舌体胖大伴有齿痕，多见于脾虚湿盛或阳虚水湿内停。'
    }
  ];
  
  const advices = {
    food: [
      { title: '宜食温补', advice: '多食用山药、红枣、桂圆、枸杞等温补脾胃的食材' },
      { title: '忌食生冷', advice: '避免冰饮、生冷瓜果等损伤阳气的食物' },
      { title: '均衡饮食', advice: '五谷为养，五果为助，五畜为益，五菜为充' }
    ],
    music: [
      { title: '宫调式音乐', advice: '聆听《十面埋伏》《阳关三叠》等宫调音乐，健脾强身' },
      { title: '羽调式音乐', advice: '聆听《梅花三弄》《流水》等羽调音乐，滋阴补肾' }
    ],
    sleep: [
      { title: '子午觉', advice: '晚上11点前入睡，中午小憩15-30分钟，养心安神' },
      { title: '规律作息', advice: '保持作息规律，避免熬夜伤阴' }
    ],
    sport: [
      { title: '太极拳', advice: '每日练习太极拳30分钟，调和气血，强身健体' },
      { title: '八段锦', advice: '每日练习八段锦20分钟，舒展筋骨，调理脏腑' },
      { title: '散步', advice: '饭后百步走，活到九十九，促进消化吸收' }
    ],
    treatment: [
      { title: '艾灸足三里', advice: '每周艾灸足三里穴2-3次，每次15分钟，温补脾胃' },
      { title: '按摩涌泉', advice: '每晚睡前按摩涌泉穴100次，引火归元，滋阴降火' },
      { title: '中药调理', advice: '建议至正规中医门诊辨证施治，遵医嘱用药' }
    ]
  };
  
  return {
    score: p.score,
    physique_name: p.name,
    main_result: p.desc,
    physique_analysis: `${p.name}体质人群${p.desc}。根据您的舌象特征分析，您的体质倾向于${p.name}，建议在日常生活中注意调养。`,
    risk_warning: idx === 0 ? '目前健康状况良好，建议保持良好的生活习惯' : '建议定期体检，如有不适请及时就医，在医生指导下调理',
    features: features,
    advices: advices,
    tf_url: tfImage || '',
    ff_url: ffImage || '',
    tb_url: tbImage || ''
  };
}

// 开始舌诊
async function startDetection(req, res) {
  try {
    const { age, gender, tfImage, ffImage, tbImage } = req.body;
    if (!age || !gender) {
      return res.json({ bizcode: 400, bizmsg: '年龄和性别不能为空' });
    }
    const userId = req.userId;
    
    // 模拟AI分析
    await new Promise(r => setTimeout(r, 800));
    const result = simulateTongueAnalysis(gender, age, tfImage, ffImage, tbImage);
    
    // 保存到数据库（事务保护 + 重试）
    // 两张表的写入放在同一事务中，保证数据一致性
    const recordId = await withRetry(async () => {
      return await withTransaction(async (conn) => {
        const [recordResult] = await conn.query(
          'INSERT INTO diagnosis_records (user_id, record_type, image_path, image_path_2, image_path_3, gender, age, score, physique_name, main_result, physique_analysis, risk_warning, status) VALUES (?, "tongue", ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, "completed")',
          [userId, tfImage || '', ffImage || '', tbImage || '', gender, parseInt(age), result.score, result.physique_name, result.main_result, result.physique_analysis, result.risk_warning]
        );
        const rid = recordResult.insertId;
        
        // 保存诊断结果详情（在同一事务中）
        await conn.query(
          'INSERT INTO diagnosis_results (record_id, tongue_color, tongue_coating, tongue_shape, sublingual_veins, constitution_type, health_status, suggestions, features, advices) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [
            rid,
            '舌质淡白', '舌苔白', '舌形胖大', '舌下络脉正常',
            result.physique_name, result.main_result,
            JSON.stringify(result.advices),
            JSON.stringify(result.features),
            JSON.stringify(result.advices)
          ]
        );
        return rid;
      });
    }, 3);
    
    return res.json({
      bizcode: 10000,
      bizmsg: '诊断完成',
      data: {
        id: recordId,
        ...result
      }
    });
  } catch (error) {
    console.error('舌诊失败:', error);
    return res.json({ bizcode: 500, bizmsg: '服务器内部错误' });
  }
}

// 获取诊断详情
async function getDetectionInfo(req, res) {
  try {
    const recordId = req.query.recordId;
    if (!recordId) {
      return res.json({ bizcode: 400, bizmsg: '记录ID不能为空' });
    }
    
    const [records] = await pool.query(
      'SELECT dr.*, drt.tongue_color, drt.tongue_coating, drt.tongue_shape, drt.sublingual_veins, drt.constitution_type, drt.health_status, drt.suggestions, drt.features, drt.advices FROM diagnosis_records dr LEFT JOIN diagnosis_results drt ON dr.id = drt.record_id WHERE dr.id = ?',
      [recordId]
    );
    
    if (records.length === 0) {
      return res.json({ bizcode: 10004, bizmsg: '记录不存在' });
    }
    
    const r = records[0];
    
    // 解析JSON字段
    let features = [];
    let advices = {};
    let suggestions = '';
    try { features = typeof r.features === 'string' ? JSON.parse(r.features) : (r.features || []); } catch(e) {}
    try { advices = typeof r.advices === 'string' ? JSON.parse(r.advices) : (r.advices || {}); } catch(e) {}
    try { suggestions = typeof r.suggestions === 'string' ? (r.suggestions.startsWith('{') || r.suggestions.startsWith('[') ? JSON.parse(r.suggestions) : r.suggestions) : r.suggestions; } catch(e) {}
    
    // 如果advices为空，用默认结构
    if (!advices || !advices.food) {
      advices = {
        food: [{ title: '均衡饮食', advice: '保持饮食均衡，荤素搭配' }],
        music: [{ title: '舒缓音乐', advice: '适当聆听舒缓音乐，放松心情' }],
        sleep: [{ title: '规律作息', advice: '保持规律作息，早睡早起' }],
        sport: [{ title: '适量运动', advice: '每日适量运动，增强体质' }],
        treatment: [{ title: '中医调理', advice: '建议至正规中医门诊咨询' }]
      };
    }
    
    return res.json({
      bizcode: 10000,
      bizmsg: 'success',
      data: {
        id: r.id,
        score: r.score,
        physique_name: r.physique_name,
        main_result: r.main_result,
        physique_analysis: r.physique_analysis,
        risk_warning: r.risk_warning,
        features: features,
        advices: advices,
        tf_url: r.image_path,
        ff_url: r.image_path_2,
        tb_url: r.image_path_3,
        diagnosis_date: r.diagnosis_date
      }
    });
  } catch (error) {
    console.error('获取诊断详情失败:', error);
    return res.json({ bizcode: 500, bizmsg: '服务器内部错误' });
  }
}

// 获取诊断历史
async function getDiagnosisHistory(req, res) {
  try {
    const userId = req.userId;
    const { page = 1, limit = 10 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    
    const [totalResult] = await pool.query('SELECT COUNT(*) as total FROM diagnosis_records WHERE user_id = ?', [userId]);
    const [records] = await pool.query(
      'SELECT id, record_type, image_path, gender, age, score, physique_name, main_result, diagnosis_date, status FROM diagnosis_records WHERE user_id = ? ORDER BY diagnosis_date DESC LIMIT ? OFFSET ?',
      [userId, parseInt(limit), offset]
    );
    
    return res.json({
      bizcode: 10000,
      bizmsg: 'success',
      data: {
        list: records,
        total: totalResult[0].total,
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('获取诊断历史失败:', error);
    return res.json({ bizcode: 500, bizmsg: '服务器内部错误' });
  }
}

// 获取诊断详情（旧版兼容）
async function getDiagnosisDetail(req, res) {
  return getDetectionInfo(req, res);
}

module.exports = {
  startDetection,
  getDetectionInfo,
  getDiagnosisHistory,
  getDiagnosisDetail
};
