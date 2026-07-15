// 微信小程序入口文件
// 添加uni API兼容层，使所有uni API调用可以正常工作

// 创建uni对象，将所有方法映射到wx对象
window.uni = {
  // 导航相关
  navigateTo: wx.navigateTo,
  redirectTo: wx.redirectTo,
  switchTab: wx.switchTab,
  reLaunch: wx.reLaunch,
  navigateBack: wx.navigateBack,
  pageScrollTo: wx.pageScrollTo,
  
  // 网络相关
  request: wx.request,
  uploadFile: wx.uploadFile,
  downloadFile: wx.downloadFile,
  
  // 数据存储
  getStorageSync: wx.getStorageSync,
  setStorageSync: wx.setStorageSync,
  removeStorageSync: wx.removeStorageSync,
  getStorage: wx.getStorage,
  setStorage: wx.setStorage,
  removeStorage: wx.removeStorage,
  
  // 交互反馈
  showToast: wx.showToast,
  showLoading: wx.showLoading,
  hideToast: wx.hideToast,
  hideLoading: wx.hideLoading,
  showActionSheet: wx.showActionSheet,
  showModal: wx.showModal,
  
  // 系统信息
  getSystemInfoSync: wx.getSystemInfoSync,
  getSystemInfo: wx.getSystemInfo,
  getNetworkType: wx.getNetworkType,
  onNetworkStatusChange: wx.onNetworkStatusChange,
  
  // 媒体
  chooseImage: wx.chooseImage,
  previewImage: wx.previewImage,
  saveImageToPhotosAlbum: wx.saveImageToPhotosAlbum,
  createVideoContext: wx.createVideoContext,
  
  // 文件
  saveFile: wx.saveFile,
  
  // 剪贴板
  setClipboardData: wx.setClipboardData,
  
  // 其他
  makePhoneCall: wx.makePhoneCall,
  hideKeyboard: wx.hideKeyboard,
  setNavigationBarTitle: wx.setNavigationBarTitle,
  
  // 查询
  createSelectorQuery: function() {
    return wx.createSelectorQuery();
  },
  createIntersectionObserver: function(context) {
    return wx.createIntersectionObserver(context);
  },
  
  // 插件相关
  requireNativePlugin: function(pluginName) {
    console.log('请求原生插件:', pluginName);
    // 返回一个空对象，避免错误
    return {};
  },
  
  // 常用工具方法
  upx2px: function(upx) {
    // 简单实现，将upx转换为px (微信小程序中1upx ≈ 1px)
    return upx;
  },
  
  // 添加拦截器
  addInterceptor: function(options) {
    console.log('添加拦截器:', options);
  }
};

// 全局方法，挂载到wx全局对象上
wx.$app = {
  // 页面跳转函数
  navigateTo: function(url) {
    wx.navigateTo({
      url: url
    });
  },
  
  // 返回上一页
  navigateBack: function() {
    wx.navigateBack();
  },
  
  // 显示加载提示
  showLoading: function(title) {
    wx.showLoading({
      title: title || '加载中'
    });
  },
  
  // 隐藏加载提示
  hideLoading: function() {
    wx.hideLoading();
  },
  
  // 显示提示框
  showToast: function(title, icon = 'success') {
    wx.showToast({
      title: title,
      icon: icon
    });
  },
  
  // 获取系统信息
  getSystemInfoSync: function() {
    try {
      return wx.getSystemInfoSync();
    } catch (e) {
      console.error('获取系统信息失败:', e);
      return {
        model: '',
        pixelRatio: 1,
        screenWidth: 375,
        screenHeight: 667,
        windowWidth: 375,
        windowHeight: 667,
        language: '',
        version: '1.0.0',
        platform: '',
        isDev: false
      };
    }
  },
  
  // 安全存储，使用微信小程序的存储API
  storage: {
    setItem: function(key, value) {
      wx.setStorage({
        key: key,
        data: value
      });
    },
    getItem: function(key) {
      try {
        const value = wx.getStorageSync(key);
        return value;
      } catch (e) {
        console.error('获取存储失败:', e);
        return null;
      }
    },
    removeItem: function(key) {
      wx.removeStorage({
        key: key
      });
    }
  },
  
  // 错误处理
  handleError: function(error) {
    console.error('应用错误:', error);
  }
};

console.log('小程序入口文件初始化完成，uni API兼容层已添加');