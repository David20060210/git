const fs = require('fs');
const path = require('path');

// 转换Vue文件为小程序格式
function convertVueToMiniprogram() {
  const pagesDir = path.join(__dirname, 'pages');
  const pageDirs = fs.readdirSync(pagesDir, { withFileTypes: true })
    .filter(dirent => dirent.isDirectory())
    .map(dirent => dirent.name);

  console.log('开始转换Vue文件为小程序格式...');
  console.log(`找到 ${pageDirs.length} 个页面目录`);

  pageDirs.forEach(pageDir => {
    const pagePath = path.join(pagesDir, pageDir);
    const vueFile = path.join(pagePath, `${pageDir}.vue`);
    
    if (fs.existsSync(vueFile)) {
      console.log(`\n处理页面: ${pageDir}`);
      
      try {
        const vueContent = fs.readFileSync(vueFile, 'utf8');
        
        // 提取模板部分
        const templateMatch = vueContent.match(/<template>([\s\S]*?)<\/template>/);
        let wxmlContent = '';
        
        if (templateMatch) {
          wxmlContent = convertTemplateToWXML(templateMatch[1]);
        } else {
          wxmlContent = `<!-- ${pageDir}/${pageDir}.wxml -->\n<view class="page-container">\n  <text>${pageDir} 页面</text>\n</view>`;
        }

        // 提取样式部分
        const styleMatch = vueContent.match(/<style[\s\S]*?>([\s\S]*?)<\/style>/);
        let wxssContent = '';
        
        if (styleMatch) {
          wxssContent = convertStyleToWXSS(styleMatch[1]);
        } else {
          wxssContent = `/* ${pageDir}/${pageDir}.wxss */\n.page-container {\n  padding: 20px;\n}`;
        }

        // 提取脚本部分
        const scriptMatch = vueContent.match(/<script>([\s\S]*?)<\/script>/);
        let jsContent = '';
        
        if (scriptMatch) {
          jsContent = convertScriptToJS(scriptMatch[1], pageDir);
        } else {
          jsContent = `// ${pageDir}/${pageDir}.js\nPage({\n  data: {},\n  onLoad(options) {},\n  onShow() {}  \n})`;
        }

        // 写入文件
        const wxmlFile = path.join(pagePath, `${pageDir}.wxml`);
        const wxssFile = path.join(pagePath, `${pageDir}.wxss`);
        const jsFile = path.join(pagePath, `${pageDir}.js`);
        
        fs.writeFileSync(wxmlFile, wxmlContent, 'utf8');
        fs.writeFileSync(wxssFile, wxssContent, 'utf8');
        fs.writeFileSync(jsFile, jsContent, 'utf8');
        
        console.log(`✅ 转换完成: ${pageDir}`);
        console.log(`  - WXML: ${wxmlFile}`);
        console.log(`  - WXSS: ${wxssFile}`);
        console.log(`  - JS: ${jsFile}`);
        
      } catch (error) {
        console.error(`❌ 转换失败: ${pageDir}`);
        console.error(`  错误: ${error.message}`);
      }
    }
  });

  console.log('\n🎉 所有Vue文件转换完成！');
}

// 将Vue模板转换为WXML
function convertTemplateToWXML(template) {
  // 替换Vue指令为小程序指令
  let wxml = template
    // 替换v-model
    .replace(/v-model="([^"]+)"/g, 'value="{{$1}}" bindinput="set$1"')
    // 替换v-for
    .replace(/v-for="([^"\}]*) in ([^"\}]*)"/g, 'wx:for="{{$2}}" wx:for-item="$1"')
    // 替换v-if
    .replace(/v-if="([^"]+)"/g, 'wx:if="{{$1}}"')
    // 替换v-else
    .replace(/v-else/g, 'wx:else')
    // 替换@click
    .replace(/@click="([^"]+)"/g, 'bindtap="$1"')
    // 替换@change
    .replace(/@change="([^"]+)"/g, 'bindchange="$1"')
    // 替换:src
    .replace(/:src="([^"]+)"/g, 'src="{{$1}}"')
    // 替换:class
    .replace(/:class="([^"]+)"/g, 'class="{{$1}}"')
    // 替换:style
    .replace(/:style="([^"]+)"/g, 'style="{{$1}}"')
    // 替换{{}}中的表达式
    .replace(/\{\{([^\}]+)\}\}/g, '{{$1}}');

  return `<!-- 转换自Vue模板 -->\n${wxml}`;
}

// 将Vue样式转换为WXSS
function convertStyleToWXSS(style) {
  // 基本保持不变，移除scoped属性
  return style.replace(/<style[^>]*>/g, '').replace(/<\/style>/g, '');
}

// 将Vue脚本转换为JS
function convertScriptToJS(script, pageName) {
  // 提取export default部分
  const exportMatch = script.match(/export default \{([\s\S]*?)\}/);
  
  if (exportMatch) {
    let jsContent = exportMatch[1];
    
    // 替换data() { return {} } 为 data: {}
    jsContent = jsContent.replace(/data\(\)\s*\{\s*return\s*\{([\s\S]*?)\}\s*\}/, 'data: {$1}');
    
    // 构建Page对象
    return `// ${pageName}/${pageName}.js\nPage({\n${jsContent}\n})`;
  } else {
    return `// ${pageName}/${pageName}.js\nPage({\n  data: {},\n  onLoad(options) {},\n  onShow() {}  \n})`;
  }
}

// 执行转换
if (require.main === module) {
  convertVueToMiniprogram();
}

module.exports = { convertVueToMiniprogram };
