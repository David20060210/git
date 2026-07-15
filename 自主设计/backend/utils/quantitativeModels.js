/**
 * 基于 CIELab 色彩空间的中医四诊量化赋分模型
 * 支持：舌诊(TQS)、手诊(HQS)、面诊(FQS)、眼诊(EQS)
 */

// ========== 通用工具函数 ==========

/**
 * 计算 CIELab 色差 ΔE
 * @param {number} L - 亮度
 * @param {number} a - 红绿轴
 * @param {number} b - 黄蓝轴
 * @param {number} L0 - 参考亮度
 * @param {number} a0 - 参考红绿轴
 * @param {number} b0 - 参考黄蓝轴
 * @returns {number} ΔE 色差值
 */
function calculateDeltaE(L, a, b, L0, a0, b0) {
  return Math.sqrt(
    Math.pow(L - L0, 2) + 
    Math.pow(a - a0, 2) + 
    Math.pow(b - b0, 2)
  );
}

/**
 * 颜色得分归一化函数
 * @param {number} deltaE - 色差值
 * @param {number} maxDeltaE - 最大色差阈值（默认40）
 * @returns {number} [0,1] 之间的得分
 */
function normalizeColorScore(deltaE, maxDeltaE = 40.0) {
  return Math.max(0, 1 - deltaE / maxDeltaE);
}

/**
 * 形态异常分段映射函数
 * @param {number} M - 形态异常综合得分
 * @returns {number} [0,1] 之间的健康得分
 */
function mapMorphologyScore(M) {
  if (M < 0.1) return 1.0;
  if (M < 0.3) return 1.0 - 0.3 * (M - 0.1) / 0.2;
  if (M < 0.6) return 0.7 - 0.4 * (M - 0.3) / 0.3;
  return 0;
}

/**
 * 加权平均计算
 * @param {Array} values - 数值数组
 * @param {Array} weights - 权重数组
 * @returns {number} 加权平均值
 */
function weightedAverage(values, weights) {
  let sum = 0, weightSum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i] * weights[i];
    weightSum += weights[i];
  }
  return sum / weightSum;
}

// ========== 舌诊量化赋分模型 (TQS) ==========

const TONGUE_REF = {
  // 健康舌质参考值
  tongueBody: { L: 65.0, a: 15.0, b: 10.0 },
  // 健康舌苔参考值
  tongueCoating: { L: 70.0, a: 5.0, b: 15.0 },
  // 最大色差阈值
  maxDeltaE: 40.0,
  // 形态权重
  morphologyWeights: { size: 1.0, teeth: 1.5, crack: 1.5 },
  // 脉络权重
  veinWeights: { grade: 0.3, spots: 0.2 }
};

const TONGUE_AHP = {
  weights: { body: 0.35, coating: 0.30, morphology: 0.20, vein: 0.15 },
  lambda_max: 4.031,
  CI: 0.0103,
  RI: 0.89,
  CR: 0.0116
};

/**
 * 计算舌诊量化得分 (TQS)
 * @param {Object} params - 舌诊参数
 * @param {Object} params.tongueBody - 舌质 Lab 值 {L, a, b}
 * @param {Object} params.tongueCoating - 舌苔 Lab 值 {L, a, b}
 * @param {Object} params.morphology - 形态指标 {size, teeth, crack}
 * @param {Object} params.vein - 脉络指标 {grade, spots}
 * @returns {Object} TQS 综合得分及各维度得分
 */
function calculateTQS(params) {
  // 1. 舌质颜色得分
  const deltaE_body = calculateDeltaE(
    params.tongueBody.L, params.tongueBody.a, params.tongueBody.b,
    TONGUE_REF.tongueBody.L, TONGUE_REF.tongueBody.a, TONGUE_REF.tongueBody.b
  );
  const S_body = normalizeColorScore(deltaE_body, TONGUE_REF.maxDeltaE);

  // 2. 舌苔颜色得分
  const deltaE_coating = calculateDeltaE(
    params.tongueCoating.L, params.tongueCoating.a, params.tongueCoating.b,
    TONGUE_REF.tongueCoating.L, TONGUE_REF.tongueCoating.a, TONGUE_REF.tongueCoating.b
  );
  const S_coating = normalizeColorScore(deltaE_coating, TONGUE_REF.maxDeltaE);

  // 3. 舌体形态得分
  const morphValues = [
    params.morphology.size,
    params.morphology.teeth,
    params.morphology.crack
  ];
  const morphWeights = [
    TONGUE_REF.morphologyWeights.size,
    TONGUE_REF.morphologyWeights.teeth,
    TONGUE_REF.morphologyWeights.crack
  ];
  const M_morphology = weightedAverage(morphValues, morphWeights);
  const S_morphology = mapMorphologyScore(M_morphology);

  // 4. 舌下脉络得分
  const veinScore = (params.vein.grade - 1) * TONGUE_REF.veinWeights.grade + 
                    params.vein.spots * TONGUE_REF.veinWeights.spots;
  const S_vein = Math.max(0, 1 - veinScore / 1.0);

  // 5. 综合得分 (TQS)
  const TQS = TONGUE_AHP.weights.body * S_body +
                TONGUE_AHP.weights.coating * S_coating +
                TONGUE_AHP.weights.morphology * S_morphology +
                TONGUE_AHP.weights.vein * S_vein;

  return {
    score: Math.round(TQS * 100),
    rawScore: TQS,
    dimensions: {
      tongueBody: { score: Math.round(S_body * 100), rawScore: S_body, deltaE: deltaE_body },
      tongueCoating: { score: Math.round(S_coating * 100), rawScore: S_coating, deltaE: deltaE_coating },
      morphology: { score: Math.round(S_morphology * 100), rawScore: S_morphology, composite: M_morphology },
      vein: { score: Math.round(S_vein * 100), rawScore: S_vein }
    },
    ahp: TONGUE_AHP
  };
}

// ========== 手诊量化赋分模型 (HQS) ==========

const HAND_REF = {
  // 健康手掌颜色参考值
  palm: { L: 70.0, a: 12.0, b: 14.0 },
  // 健康甲床颜色参考值
  nail: { L: 65.0, a: 20.0, b: 12.0 },
  // 最大色差阈值
  maxDeltaE: 40.0,
  // 掌纹权重
  palmprintWeights: { heart: 1.2, head: 1.3, life: 1.5, path: 1.0 },
  // 手指形态权重
  fingerWeights: { clubbing: 1.5, joint: 1.3, tremor: 1.2 },
  // 甲象权重
  nailWeights: { bed: 1.5, unula: 1.2, ridge: 1.0, spot: 0.8 }
};

const HAND_AHP = {
  weights: { palmColor: 0.35, palmprint: 0.30, fingerMorph: 0.20, nail: 0.15 },
  lambda_max: 4.031,
  CI: 0.0103,
  RI: 0.89,
  CR: 0.0116
};

/**
 * 计算手诊量化得分 (HQS)
 * @param {Object} params - 手诊参数
 * @param {Object} params.palm - 手掌 Lab 值 {L, a, b}
 * @param {Object} params.palmprint - 掌纹指标 {heart, head, life, path}
 * @param {Object} params.fingerMorph - 手指形态指标 {clubbing, joint, tremor}
 * @param {Object} params.nail - 甲象指标 {bed, unula, ridge, spot}
 * @returns {Object} HQS 综合得分及各维度得分
 */
function calculateHQS(params) {
  // 1. 手掌颜色得分
  const deltaE_palm = calculateDeltaE(
    params.palm.L, params.palm.a, params.palm.b,
    HAND_REF.palm.L, HAND_REF.palm.a, HAND_REF.palm.b
  );
  const S_palmColor = normalizeColorScore(deltaE_palm, HAND_REF.maxDeltaE);

  // 2. 掌纹得分
  const palmprintValues = [
    params.palmprint.heart,
    params.palmprint.head,
    params.palmprint.life,
    params.palmprint.path
  ];
  const palmprintWeights = [
    HAND_REF.palmprintWeights.heart,
    HAND_REF.palmprintWeights.head,
    HAND_REF.palmprintWeights.life,
    HAND_REF.palmprintWeights.path
  ];
  const M_palmprint = weightedAverage(palmprintValues, palmprintWeights);
  const S_palmprint = mapMorphologyScore(M_palmprint);

  // 3. 手指形态得分
  const fingerValues = [
    params.fingerMorph.clubbing,
    params.fingerMorph.joint,
    params.fingerMorph.tremor
  ];
  const fingerWeights = [
    HAND_REF.fingerWeights.clubbing,
    HAND_REF.fingerWeights.joint,
    HAND_REF.fingerWeights.tremor
  ];
  const M_finger = weightedAverage(fingerValues, fingerWeights);
  const S_fingerMorph = mapMorphologyScore(M_finger);

  // 4. 甲象得分
  // 甲床颜色
  const deltaE_nail = calculateDeltaE(
    params.nail.bed.L, params.nail.bed.a, params.nail.bed.b,
    HAND_REF.nail.L, HAND_REF.nail.a, HAND_REF.nail.b
  );
  const S_nailBed = normalizeColorScore(deltaE_nail, HAND_REF.maxDeltaE);
  
  // 甲象综合
  const nailValues = [S_nailBed, params.nail.unula, params.nail.ridge, params.nail.spot];
  const nailWeights = [
    HAND_REF.nailWeights.bed,
    HAND_REF.nailWeights.unula,
    HAND_REF.nailWeights.ridge,
    HAND_REF.nailWeights.spot
  ];
  const S_nail = weightedAverage(nailValues, nailWeights);

  // 5. 综合得分 (HQS)
  const HQS = HAND_AHP.weights.palmColor * S_palmColor +
                HAND_AHP.weights.palmprint * S_palmprint +
                HAND_AHP.weights.fingerMorph * S_fingerMorph +
                HAND_AHP.weights.nail * S_nail;

  return {
    score: Math.round(HQS * 100),
    rawScore: HQS,
    dimensions: {
      palmColor: { score: Math.round(S_palmColor * 100), rawScore: S_palmColor, deltaE: deltaE_palm },
      palmprint: { score: Math.round(S_palmprint * 100), rawScore: S_palmprint, composite: M_palmprint },
      fingerMorph: { score: Math.round(S_fingerMorph * 100), rawScore: S_fingerMorph, composite: M_finger },
      nail: { score: Math.round(S_nail * 100), rawScore: S_nail, nailBed: S_nailBed }
    },
    ahp: HAND_AHP
  };
}

// ========== 面诊量化赋分模型 (FQS) ==========

const FACE_REF = {
  // 健康面色参考值
  complexion: { L: 65.0, a: 12.0, b: 15.0 },
  // 健康口唇参考值
  lip: { L: 50.0, a: 25.0, b: 15.0 },
  // 最大色差阈值
  maxDeltaE: 40.0,
  // 面部形态权重
  faceMorphWeights: { edema: 1.0, deviation: 1.5, wasting: 1.0 }
};

const FACE_AHP = {
  weights: { complexion: 0.35, lip: 0.30, morphology: 0.20, vessels: 0.15 },
  lambda_max: 4.031,
  CI: 0.0103,
  RI: 0.89,
  CR: 0.0116
};

/**
 * 计算面诊量化得分 (FQS)
 * @param {Object} params - 面诊参数
 * @param {Object} params.complexion - 面色 Lab 值 {L, a, b}
 * @param {Object} params.lip - 口唇 Lab 值 {L, a, b}
 * @param {Object} params.morphology - 面部形态指标 {edema, deviation, wasting}
 * @param {Object} params.vessels - 面部络脉指标 {telangiectasia, pigmentation, acne}
 * @returns {Object} FQS 综合得分及各维度得分
 */
function calculateFQS(params) {
  // 1. 面色得分
  const deltaE_complexion = calculateDeltaE(
    params.complexion.L, params.complexion.a, params.complexion.b,
    FACE_REF.complexion.L, FACE_REF.complexion.a, FACE_REF.complexion.b
  );
  const S_complexion = normalizeColorScore(deltaE_complexion, FACE_REF.maxDeltaE);

  // 2. 口唇得分
  const deltaE_lip = calculateDeltaE(
    params.lip.L, params.lip.a, params.lip.b,
    FACE_REF.lip.L, FACE_REF.lip.a, FACE_REF.lip.b
  );
  const S_lip = normalizeColorScore(deltaE_lip, FACE_REF.maxDeltaE);

  // 3. 面部形态得分
  const morphValues = [
    params.morphology.edema,
    params.morphology.deviation,
    params.morphology.wasting
  ];
  const morphWeights = [
    FACE_REF.faceMorphWeights.edema,
    FACE_REF.faceMorphWeights.deviation,
    FACE_REF.faceMorphWeights.wasting
  ];
  const M_morphology = weightedAverage(morphValues, morphWeights);
  const S_morphology = mapMorphologyScore(M_morphology);

  // 4. 面部络脉得分
  const vesselScore = params.vessels.telangiectasia * 0.3 + 
                      params.vessels.pigmentation * 0.2 + 
                      params.vessels.acne * 0.2;
  const S_vessels = Math.max(0, 1 - vesselScore / 1.0);

  // 5. 综合得分 (FQS)
  const FQS = FACE_AHP.weights.complexion * S_complexion +
                FACE_AHP.weights.lip * S_lip +
                FACE_AHP.weights.morphology * S_morphology +
                FACE_AHP.weights.vessels * S_vessels;

  return {
    score: Math.round(FQS * 100),
    rawScore: FQS,
    dimensions: {
      complexion: { score: Math.round(S_complexion * 100), rawScore: S_complexion, deltaE: deltaE_complexion },
      lip: { score: Math.round(S_lip * 100), rawScore: S_lip, deltaE: deltaE_lip },
      morphology: { score: Math.round(S_morphology * 100), rawScore: S_morphology, composite: M_morphology },
      vessels: { score: Math.round(S_vessels * 100), rawScore: S_vessels }
    },
    ahp: FACE_AHP
  };
}

// ========== 眼诊量化赋分模型 (EQS) ==========

const EYE_REF = {
  // 健康白睛参考值
  whiteEye: { L: 85.0, a: -2.0, b: 5.0 },
  // 健康黑睛参考值
  blackEye: { L: 40.0, a: 10.0, b: 20.0 },
  // 最大色差阈值
  maxDeltaE: 40.0,
  // 眼睑形态权重
  eyelidWeights: { edema: 1.0, ptosis: 1.5, lag: 1.0 }
};

const EYE_AHP = {
  weights: { whiteEye: 0.35, blackEye: 0.30, eyelidMorph: 0.20, vessels: 0.15 },
  lambda_max: 4.031,
  CI: 0.0103,
  RI: 0.89,
  CR: 0.0116
};

/**
 * 计算眼诊量化得分 (EQS)
 * @param {Object} params - 眼诊参数
 * @param {Object} params.whiteEye - 白睛 Lab 值 {L, a, b}
 * @param {Object} params.blackEye - 黑睛 Lab 值 {L, a, b}
 * @param {Object} params.eyelidMorph - 眼睑形态指标 {edema, ptosis, lag}
 * @param {Object} params.vessels - 目络指标 {dilation, hemorrhage, neovascularization}
 * @returns {Object} EQS 综合得分及各维度得分
 */
function calculateEQS(params) {
  // 1. 白睛得分
  const deltaE_white = calculateDeltaE(
    params.whiteEye.L, params.whiteEye.a, params.whiteEye.b,
    EYE_REF.whiteEye.L, EYE_REF.whiteEye.a, EYE_REF.whiteEye.b
  );
  const S_whiteEye = normalizeColorScore(deltaE_white, EYE_REF.maxDeltaE);

  // 2. 黑睛得分
  const deltaE_black = calculateDeltaE(
    params.blackEye.L, params.blackEye.a, params.blackEye.b,
    EYE_REF.blackEye.L, EYE_REF.blackEye.a, EYE_REF.blackEye.b
  );
  const S_blackEye = normalizeColorScore(deltaE_black, EYE_REF.maxDeltaE);

  // 3. 眼睑形态得分
  const eyelidValues = [
    params.eyelidMorph.edema,
    params.eyelidMorph.ptosis,
    params.eyelidMorph.lag
  ];
  const eyelidWeights = [
    EYE_REF.eyelidWeights.edema,
    EYE_REF.eyelidWeights.ptosis,
    EYE_REF.eyelidWeights.lag
  ];
  const M_eyelid = weightedAverage(eyelidValues, eyelidWeights);
  const S_eyelidMorph = mapMorphologyScore(M_eyelid);

  // 4. 目络得分
  const vesselScore = params.vessels.dilation * 0.25 + 
                      params.vessels.hemorrhage * 0.3 + 
                      params.vessels.neovascularization * 0.3;
  const S_vessels = Math.max(0, 1 - vesselScore / 1.0);

  // 5. 综合得分 (EQS)
  const EQS = EYE_AHP.weights.whiteEye * S_whiteEye +
                EYE_AHP.weights.blackEye * S_blackEye +
                EYE_AHP.weights.eyelidMorph * S_eyelidMorph +
                EYE_AHP.weights.vessels * S_vessels;

  return {
    score: Math.round(EQS * 100),
    rawScore: EQS,
    dimensions: {
      whiteEye: { score: Math.round(S_whiteEye * 100), rawScore: S_whiteEye, deltaE: deltaE_white },
      blackEye: { score: Math.round(S_blackEye * 100), rawScore: S_blackEye, deltaE: deltaE_black },
      eyelidMorph: { score: Math.round(S_eyelidMorph * 100), rawScore: S_eyelidMorph, composite: M_eyelid },
      vessels: { score: Math.round(S_vessels * 100), rawScore: S_vessels }
    },
    ahp: EYE_AHP
  };
}

// ========== 体质判断与建议 ==========

/**
 * 根据量化得分判断体质类型
 * @param {number} score - 量化得分 [0, 100]
 * @param {string} module - 模块名称
 * @returns {Object} 体质判断结果
 */
function determinePhysique(score, module) {
  let physique, condition, advice, riskLevel;
  
  if (score >= 90) {
    physique = '平和质';
    condition = '健康状态良好';
    riskLevel = 'low';
    advice = ['保持均衡饮食', '规律作息', '适量运动', '定期体检'];
  } else if (score >= 75) {
    physique = '亚健康倾向';
    condition = '轻度偏颇体质';
    riskLevel = 'low';
    advice = ['调整饮食结构', '增加有氧运动', '保证充足睡眠', '适当中医调理'];
  } else if (score >= 60) {
    physique = '气虚质/阳虚质';
    condition = '中度体质偏颇';
    riskLevel = 'medium';
    advice = ['建议中医辨证调理', '针对性食疗', '规律运动', '避免过度劳累'];
  } else if (score >= 40) {
    physique = '痰湿质/湿热质';
    condition = '明显体质偏颇';
    riskLevel = 'medium';
    advice = ['积极中医干预', '饮食清淡', '加强运动', '定期复查'];
  } else {
    physique = '血瘀质/气郁质';
    condition = '严重体质偏颇';
    riskLevel = 'high';
    advice = ['立即就医检查', '中医辨证治疗', '生活方式重大调整', '密切随访'];
  }

  // 根据模块调整建议
  const moduleSpecificAdvice = {
    tongue: ['舌象异常建议口腔检查', '注意脾胃调理'],
    hand: ['手部异常建议循环检查', '注意气血调养'],
    face: ['面部异常建议皮肤科检查', '注意内分泌调理'],
    eye: ['眼部异常建议眼科检查', '注意肝肾调养']
  };

  return {
    physique,
    condition,
    riskLevel,
    advice: [...advice, ...(moduleSpecificAdvice[module] || [])]
  };
}

/**
 * 获取量化分数等级
 * @param {number} score - 得分 [0, 100]
 * @returns {string} 等级描述
 */
function getScoreLevel(score) {
  if (score >= 90) return '优秀';
  if (score >= 80) return '良好';
  if (score >= 70) return '中等';
  if (score >= 60) return '及格';
  if (score >= 40) return '较差';
  return '差';
}

// ========== 模拟数据生成（用于测试） ==========

/**
 * 生成模拟舌诊数据
 * @returns {Object} 模拟舌诊参数
 */
function generateMockTongueData() {
  return {
    tongueBody: { L: 62 + Math.random() * 6, a: 13 + Math.random() * 4, b: 8 + Math.random() * 4 },
    tongueCoating: { L: 68 + Math.random() * 4, a: 4 + Math.random() * 2, b: 13 + Math.random() * 4 },
    morphology: { size: Math.random() * 0.5, teeth: Math.random() * 0.3, crack: Math.random() * 0.2 },
    vein: { grade: Math.floor(Math.random() * 4) + 1, spots: Math.floor(Math.random() * 3) }
  };
}

/**
 * 生成模拟手诊数据
 * @returns {Object} 模拟手诊参数
 */
function generateMockHandData() {
  return {
    palm: { L: 68 + Math.random() * 4, a: 11 + Math.random() * 2, b: 13 + Math.random() * 2 },
    palmprint: { heart: Math.random() * 0.3, head: Math.random() * 0.2, life: Math.random() * 0.2, path: Math.random() * 0.1 },
    fingerMorph: { clubbing: Math.random() * 0.2, joint: Math.random() * 0.15, tremor: Math.random() * 0.1 },
    nail: { bed: { L: 63 + Math.random() * 4, a: 19 + Math.random() * 2, b: 11 + Math.random() * 2 }, unula: 0.15 + Math.random() * 0.1, ridge: Math.random() * 0.2, spot: Math.random() * 0.1 }
  };
}

/**
 * 生成模拟面诊数据
 * @returns {Object} 模拟面诊参数
 */
function generateMockFaceData() {
  return {
    complexion: { L: 63 + Math.random() * 4, a: 11 + Math.random() * 2, b: 14 + Math.random() * 2 },
    lip: { L: 48 + Math.random() * 4, a: 24 + Math.random() * 2, b: 14 + Math.random() * 2 },
    morphology: { edema: Math.random() * 0.2, deviation: Math.random() * 0.1, wasting: Math.random() * 0.15 },
    vessels: { telangiectasia: Math.floor(Math.random() * 4), pigmentation: Math.floor(Math.random() * 3), acne: Math.floor(Math.random() * 3) }
  };
}

/**
 * 生成模拟眼诊数据
 * @returns {Object} 模拟眼诊参数
 */
function generateMockEyeData() {
  return {
    whiteEye: { L: 83 + Math.random() * 4, a: -3 + Math.random() * 2, b: 4 + Math.random() * 2 },
    blackEye: { L: 38 + Math.random() * 4, a: 9 + Math.random() * 2, b: 19 + Math.random() * 2 },
    eyelidMorph: { edema: Math.random() * 0.15, ptosis: Math.random() * 0.1, lag: Math.random() * 0.1 },
    vessels: { dilation: Math.floor(Math.random() * 4), hemorrhage: Math.floor(Math.random() * 3), neovascularization: Math.floor(Math.random() * 3) }
  };
}

// ========== 导出模块 ==========

module.exports = {
  // 核心计算函数
  calculateTQS,
  calculateHQS,
  calculateFQS,
  calculateEQS,
  
  // 辅助函数
  determinePhysique,
  getScoreLevel,
  calculateDeltaE,
  normalizeColorScore,
  mapMorphologyScore,
  weightedAverage,
  
  // 参考值和权重
  TONGUE_REF,
  TONGUE_AHP,
  HAND_REF,
  HAND_AHP,
  FACE_REF,
  FACE_AHP,
  EYE_REF,
  EYE_AHP,
  
  // 模拟数据生成
  generateMockTongueData,
  generateMockHandData,
  generateMockFaceData,
  generateMockEyeData
};
