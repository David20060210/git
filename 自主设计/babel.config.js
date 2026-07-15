// babel.config.js - UniApp项目的Babel配置
module.exports = {
  presets: [
    '@vue/app'
  ],
  plugins: [
    [
      'import',
      {
        libraryName: 'uview-ui',
        libraryDirectory: 'src/components'
      }
    ]
  ]
}