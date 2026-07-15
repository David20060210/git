// index/index.js
Page({
  data: {
    gender: '',
    age: '',
    tfImage: 'https://www.codefut.cn/img/face-tongue/demo/demo_tf_image.jpg',
    ffImage: 'https://www.codefut.cn/img/face-tongue/demo/demo_ff_image.jpg',
    tbImage: 'https://www.codefut.cn/img/face-tongue/demo/demo_tb_image.jpg',
    fileList1: [],
    fileList2: [],
    fileList3: []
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

  // 设置性别
  setGender(e) {
    this.setData({
      gender: e.detail.value
    });
  },

  // 设置年龄
  setAge(e) {
    this.setData({
      age: e.detail.value
    });
  },

  // 选择图片
  chooseImage(e) {
    const type = e.currentTarget.dataset.type;
    const that = this;

    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success(res) {
        const tempFilePaths = res.tempFilePaths;
        const fileListKey = `fileList${type}`;
        that.setData({
          [fileListKey]: [{ url: tempFilePaths[0], status: 'success' }]
        });
      }
    });
  },

  // 删除图片
  deletePic(e) {
    const name = e.currentTarget.dataset.name;
    const index = e.currentTarget.dataset.index;
    const fileListKey = `fileList${name}`;
    const fileList = this.data[fileListKey];
    fileList.splice(index, 1);
    this.setData({
      [fileListKey]: fileList
    });
  },

  // 开始诊断
  startDetection() {
    const { gender, age } = this.data;
    
    if (!age || age < 3 || age > 120) {
      wx.showToast({
        title: '请输入有效年龄',
        icon: 'none'
      });
      return;
    }

    if (!gender) {
      wx.showToast({
        title: '请选择性别',
        icon: 'none'
      });
      return;
    }

    // 模拟诊断，跳转到结果页面
    wx.navigateTo({
      url: '/pages/result/result?recordId=123'
    });
  }
})