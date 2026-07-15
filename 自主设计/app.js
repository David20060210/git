// UniApp应用入口文件
// 这是一个标准的UniApp App入口配置
App({
  // 全局数据
  globalData: {
    userInfo: null,
    hasLogin: false
  },

  // 应用启动时执行
  onLaunch: function() {
    console.log('App Launch');
    
    // 使用uni-app的安全API进行初始化
    this.initApp();
  },

  // 应用显示时执行
  onShow: function() {
    console.log('App Show');
  },

  // 应用隐藏时执行
  onHide: function() {
    console.log('App Hide');
  },

  // 应用错误处理
  onError: function(error) {
    // 使用uni-app的方式记录错误
    console.error('App Error:', error);
    
    // 错误处理不涉及任何文件系统操作
  },

  // 初始化应用
  initApp: function() {
    try {
      console.log('应用初始化中...');
      
      // 检查网络状态 - 使用wx API而非uni API
      if (typeof wx !== 'undefined') {
        wx.getNetworkType({
          success: function(res) {
            console.log('网络类型:', res.networkType);
          }
        });
      }
      
      console.log('应用初始化完成');
    } catch (error) {
      console.error('初始化错误:', error);
    }
  },

  // 日志记录方法
  log: function(message) {
    console.log('[APP]', message);
  },

  // 错误记录方法
  error: function(message) {
    console.error('[APP ERROR]', message);
  }
})