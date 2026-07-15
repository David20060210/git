// eye-diagnosis/eye-diagnosis.js
Page({

  name: 'EyeDiagnosis',
  data() {
    return {
      imagePath: '',
      selectedGender: '',
      selectedYear: null,
      showYearPicker: false,
      eyeDescription: '',
      showResult: false,
      showLoading: false,
      resultDate: '',
      yearList: [],
      selectedFeatures: [],
      diagnosisResult: {
        eyeWhiteColor: '清白有光泽',
        eyeFeaturesResult: '健康状态良好',
        overallCondition: '基本良好',
        constitutionType: '平和质',
        attentionPoints: '保持良好作息',
        advices: [
          '均衡饮食，多吃蔬菜水果，保证营养均衡',
          '保持适量运动，每天至少30分钟中等强度活动',
          '保持充足睡眠，建议每晚7-8小时高质量睡眠'
        ],
        acupressurePoints: '可按摩太阳穴、睛明穴、攒竹穴，每个穴位按摩2-3分钟，每日1-2次，有助于眼部保健'
      
})