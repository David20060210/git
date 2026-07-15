// tongue-diagnosis/tongue-diagnosis.js
Page({
  data: {
    imagePath: '',
    selectedGender: '',
    selectedYear: '',
    tongueDescription: '',
    selectedFeatures: [],
    showResultPreview: false,
    diagnosisResult: {
      tongueColor: '红润有光泽',
      tongueCoating: '薄白均匀',
      tongueShape: '大小适中',
      overallCondition: '基本良好',
      constitutionType: '平和质',
      attentionPoints: '保持良好作息',
      advice1: '均衡饮食，多吃蔬菜水果',
      advice2: '保持适量运动，增强体质',
      advice3: '保持充足睡眠，避免熬夜',
      acupressurePoints: '可按摩足三里、关元穴、气海穴'
    },
    isLoading: false,
    diagnosisDate: '',
    tongueFeatures: [
      { id: 1, name: '舌质红' },
      { id: 2, name: '舌质淡' },
      { id: 3, name: '舌苔厚' },
      { id: 4, name: '舌苔黄' },
      { id: 5, name: '舌苔白' },
      { id: 6, name: '舌体胖大' },
      { id: 7, name: '舌体瘦小' },
      { id: 8, name: '齿痕舌' },
      { id: 9, name: '裂纹舌' }
    ]
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {

  },

  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady() {

  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {

  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide() {

  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {

  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {

  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {

  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {

  },

  chooseImage() {
    console.log('开始选择图片...');
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        console.log('选择图片成功:', res);
        if (res.tempFilePaths && res.tempFilePaths.length > 0) {
          const imagePath = res.tempFilePaths[0];
          console.log('图片路径:', imagePath);
          
          // 立即更新数据，确保图片显示
          this.setData({
            imagePath: imagePath
          }, () => {
            // 回调函数中确认更新成功
            console.log('imagePath已更新:', this.data.imagePath);
            
            // 验证图片是否正确加载
            wx.getImageInfo({
              src: imagePath,
              success: (info) => {
                console.log('图片信息:', info);
              },
              fail: (err) => {
                console.error('获取图片信息失败:', err);
              }
            });
          });
        } else {
          console.error('未获取到图片路径');
          wx.showToast({
            title: '选择图片失败',
            icon: 'none'
          });
        }
      },
      fail: (err) => {
        console.error('选择图片失败:', err);
        // 检查是否是用户取消
        if (err.errMsg === 'chooseImage:fail cancel') {
          console.log('用户取消了选择图片');
        } else {
          wx.showToast({
            title: '选择图片失败',
            icon: 'none'
          });
        }
      },
      complete: (res) => {
        console.log('选择图片完成:', res);
      }
    });
  },
  
  // 图片加载成功事件
  imageLoad(e) {
    console.log('图片加载成功:', e);
  },
  
  // 图片加载失败事件
  imageError(e) {
    console.error('图片加载失败:', e);
    wx.showToast({
      title: '图片加载失败',
      icon: 'none'
    });
    // 重置图片路径，允许重新选择
    this.setData({
      imagePath: ''
    });
  },

  selectGender(e) {
    const gender = e.currentTarget.dataset.value;
    this.setData({
      selectedGender: gender
    });
  },

  showYearPicker() {
    // 简单的年龄选择
    wx.showActionSheet({
      itemList: Array.from({length: 100}, (_, i) => `${i + 1}岁`),
      success: (res) => {
        this.setData({
          selectedYear: res.tapIndex + 1
        });
      }
    });
  },

  setTongueDescription(e) {
    this.setData({
      tongueDescription: e.detail.value
    });
  },

  toggleFeature(e) {
    const featureId = e.currentTarget.dataset.id;
    const selectedFeatures = this.data.selectedFeatures;
    const index = selectedFeatures.indexOf(featureId);
    if (index === -1) {
      selectedFeatures.push(featureId);
    } else {
      selectedFeatures.splice(index, 1);
    }
    this.setData({
      selectedFeatures: selectedFeatures
    });
  },

  handleSubmit() {
    console.log('开始诊断...');
    console.log('当前数据:', this.data);
    
    // 验证必填项
    if (!this.data.imagePath) {
      console.error('缺少图片');
      wx.showToast({
        title: '请先上传舌部照片',
        icon: 'none'
      });
      return;
    }
    
    if (!this.data.selectedGender) {
      console.error('缺少性别');
      wx.showToast({
        title: '请选择性别',
        icon: 'none'
      });
      return;
    }
    
    if (!this.data.selectedYear) {
      console.error('缺少年龄');
      wx.showToast({
        title: '请选择年龄',
        icon: 'none'
      });
      return;
    }
    
    try {
      // 生成诊断结果
      console.log('开始生成诊断结果...');
      this.generateDiagnosisResult();
      console.log('诊断结果生成成功');
      
      // 显示结果预览
      console.log('显示结果预览...');
      this.setData({
        showResultPreview: true,
        diagnosisDate: new Date().toLocaleDateString()
      });
      console.log('结果预览已显示');
      
      // 验证结果是否正确
      console.log('诊断结果:', this.data.diagnosisResult);
    } catch (error) {
      console.error('诊断过程出错:', error);
      wx.showToast({
        title: '诊断失败，请重试',
        icon: 'none'
      });
    }
  },

  generateDiagnosisResult() {
    console.log('生成诊断结果...');
    console.log('选中的特征:', this.data.selectedFeatures);
    
    // 重置为默认值
    const diagnosisResult = {
      tongueColor: '红润有光泽',
      tongueCoating: '薄白均匀',
      tongueShape: '大小适中',
      overallCondition: '基本良好',
      constitutionType: '平和质',
      attentionPoints: '保持良好作息',
      advice1: '均衡饮食，多吃蔬菜水果',
      advice2: '保持适量运动，增强体质',
      advice3: '保持充足睡眠，避免熬夜',
      acupressurePoints: '可按摩足三里、关元穴、气海穴'
    };
    
    // 根据选中特征更新结果
    const selectedFeatures = this.data.selectedFeatures;
    
    if (selectedFeatures.includes(1)) {
      console.log('应用特征: 舌质红');
      diagnosisResult.tongueColor = '舌质偏红';
      diagnosisResult.constitutionType = '阴虚质';
      diagnosisResult.advice1 = '多喝水，多吃滋阴食物';
    }
    if (selectedFeatures.includes(2)) {
      console.log('应用特征: 舌质淡');
      diagnosisResult.tongueColor = '舌质淡白';
      diagnosisResult.constitutionType = '气虚质';
      diagnosisResult.advice1 = '多吃补气食物，如黄芪、党参';
    }
    if (selectedFeatures.includes(3)) {
      console.log('应用特征: 舌苔厚');
      diagnosisResult.tongueCoating = '舌苔厚腻';
      diagnosisResult.overallCondition = '脾胃不和';
      diagnosisResult.advice1 = '饮食清淡，避免油腻';
    }
    if (selectedFeatures.includes(4)) {
      console.log('应用特征: 舌苔黄');
      diagnosisResult.tongueCoating = '舌苔黄腻';
      diagnosisResult.overallCondition = '有内热';
      diagnosisResult.advice1 = '多喝水，多吃清热食物';
    }
    if (selectedFeatures.includes(5)) {
      console.log('应用特征: 舌苔白');
      diagnosisResult.tongueCoating = '舌苔白厚';
    }
    if (selectedFeatures.includes(6)) {
      console.log('应用特征: 舌体胖大');
      diagnosisResult.tongueShape = '舌体胖大';
      diagnosisResult.constitutionType = '痰湿质';
      diagnosisResult.advice1 = '多运动，少吃甜食';
    }
    if (selectedFeatures.includes(7)) {
      console.log('应用特征: 舌体瘦小');
      diagnosisResult.tongueShape = '舌体瘦小';
      diagnosisResult.constitutionType = '阴虚质';
    }
    if (selectedFeatures.includes(8)) {
      console.log('应用特征: 齿痕舌');
      diagnosisResult.tongueShape = '齿痕舌';
      diagnosisResult.constitutionType = '脾虚质';
      diagnosisResult.advice1 = '多吃健脾食物，如山药、薏米';
    }
    if (selectedFeatures.includes(9)) {
      console.log('应用特征: 裂纹舌');
      diagnosisResult.tongueShape = '裂纹舌';
      diagnosisResult.constitutionType = '阴虚质';
      diagnosisResult.advice1 = '多喝水，多吃滋阴食物';
    }
    
    // 更新结果
    console.log('更新诊断结果:', diagnosisResult);
    this.setData({
      diagnosisResult: diagnosisResult
    });
    console.log('诊断结果已更新到data中');
  }
})