// vue.config.js - UniApp项目构建配置
const path = require('path')

module.exports = {
  // 不使用默认的pages配置，让uni-app自己处理页面结构
  // 这样就能适配现有的小程序页面结构（index.js, index.wxml等）
  
  // 扩展webpack配置
  configureWebpack: {
    plugins: [],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './'),
      },
    },
  },
  
  // webpack-chain配置
  chainWebpack: config => {
    // 删除配置
    config.plugins.delete('preload-index')
    config.plugins.delete('prefetch-index')
    
    // 自定义webpack规则
    config.module
      .rule('vue')
      .use('vue-loader')
      .loader('vue-loader')
      .tap(options => {
        // 修改vue-loader选项
        return options
      })
  },
  
  // 开发服务器配置
  devServer: {
    port: 8080,
    open: false,
    overlay: {
      warnings: true,
      errors: true
    },
    // 代理配置
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        pathRewrite: {
          '^/api': ''
        }
      }
    }
  },
  
  // 是否生产环境
  productionSourceMap: false,
  
  // uView UI配置
  transpileDependencies: ['uview-ui'],
}