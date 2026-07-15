<template>
  <view>
  <!-- 新增顶部标题区域 -->
  <view class="header">
    <view class="title">
      <image class="logo" src="/static/logo.png"></image>
      体质调理·超准中医体质测试
    </view>
    <view class="desc">本测试来自《中医体质分类与判定》国家标准</view>
  </view>
  <!-- 顶部提示条 -->
  <view class="tip-bar" :style="{ position: 'sticky', top: '0', zIndex: 999 }">
    <text class="tip-text">体质测试以当下感受为准作答，人的体质有可能会随季节变化。</text>
  </view>
  <view class="physical-test-container">
    <!-- 问题列表 -->
    <view class="question-list">
      <!-- 问题1：性别选择 -->
      <view class="question-item">
        <!-- 序号 + 标题 -->
        <view class="question-header">
          <text class="question-number">1</text>
          <text class="question-title">请选择您的性别：</text>
        </view>
        <!-- 性别按钮 -->
        <view class="gender-group">
          <button
              class="gender-btn"
              :class="{ active: selectedGender === '男' }"
              @click="() => selectGender('男')"
          >男</button>
          <button
              class="gender-btn"
              :class="{ active: selectedGender === '女' }"
              @click="() => selectGender('女')"
          >女</button>
        </view>
      </view>

      <!-- 后端配置的问题 -->
      <view class="question-item" v-for="(temp, index) in templateList" :key="temp.id">
        <text :class="(index === 0 || templateList[index - 1].selectedOption )?'question-title':'question-title-default'">{{ temp.id + 1 }}
          {{ selectedGender === '女' && temp.question === '您的阴囊部位潮湿吗？（限男性回答）'? '您带下色黄（白带颜色发黄）吗？（限女性回答）'
              : temp.question }}</text>
        <!-- 只有前一题选择了选项，才展示当前选项组 -->
        <view class="option-group" v-if="(index === 0 || templateList[index - 1].selectedOption )">
          <button class="option-btn" :class="{ active: temp.selectedOption === '没有' }" @click="temp.selectedOption = '没有'">没有</button>
          <button class="option-btn" :class="{ active: temp.selectedOption === '很少' }" @click="temp.selectedOption = '很少'">很少</button>
          <button class="option-btn" :class="{ active: temp.selectedOption === '有时' }" @click="temp.selectedOption = '有时'">有时</button>
          <button class="option-btn" :class="{ active: temp.selectedOption === '经常' }" @click="temp.selectedOption = '经常'">经常</button>
          <button class="option-btn" :class="{ active: temp.selectedOption === '总是' }" @click="temp.selectedOption = '总是'">总是</button>
        </view>
      </view>

      <!-- 最后一个问题 -->
      <view class="question-item">
        <text :class="( templateList[templateList.length - 1].selectedOption )?'question-title':'question-title-default'">{{templateList.length+2}}  请选择您的年龄：</text>
        <!-- 年份选择器 -->
        <YearPicker @change="onYearChange" v-if="templateList[templateList.length - 1].selectedOption"></YearPicker>
      </view>
    </view>

    <!-- 提交区域 -->
    <view class="submit-section">
      <button class="submit-btn" @click="handleSubmit">提交测试</button>
      <text class="declaration-title">提交代表你已接受以下声明</text>
      <text class="declaration-text">本测试不作为诊断和治疗的依据，对于已经医生确诊的疾病，应按照医嘱积极治疗。所提及的内容仅作为生活保健的咨询建议。如遇不适请及时就医。</text>
    </view>
  </view>
  <LoadingPage v-if="isLoading"></LoadingPage>
  </view>
</template>
<script>
import YearPicker from '@/components/YearPicker/YearPicker.vue';
import Request from '../../util/request/request.js'
import LoadingPage from '@/components/LoadingPage/LoadingPage.vue';
export default {
  components: {
    YearPicker,
    LoadingPage
  },
  data() {
    return {
      templateList:[],
      selectedGender: '', // 选中的性别
      selectedYear: null, // 年龄
      isLoading: false // 加载状态
    };
  },
  onLoad: function(option) {
    console.log('userInfo:', uni.getStorageSync('userInfo'));
    Request.post('/wenjuan/template/list' ,{},
        (res) => {
          if (res.bizcode === 10000) {
            this.templateList = res.data
            console.log(this.templateList)
          }
        }, (res) => {})
  },
  methods: {
    onYearChange(year) {
      console.log('Selected year:', year);
      this.selectedYear = year;
      // 处理选中的年份
    },
    // 选择性别
    selectGender(gender) {
      this.selectedGender = gender;
    },
    handleSubmit(){
      console.log(this.selectedGender)
      console.log(this.selectedYear)
      console.log(this.templateList)
      // if(!this.selectedYear){
      //   return ;
      // }
      this.isLoading = true; // 显示加载页面
      Request.post('/tongue/wenjuan/submit' ,{'gender':this.selectedGender,'age':this.selectedYear,'wenjuanTemplates':this.templateList,'phone':uni.getStorageSync('userInfo').phone,'userId':uni.getStorageSync('userInfo').userId},
          (res) => {
            if (res.bizcode === 10000) {
              console.log('提交成功');
              uni.setStorageSync('bodyResult', res.data.bodyMain)
              uni.navigateTo({
                url: '/pages/test-result/test-result'
              });
            }else{
              console.error('提交失败');
              this.isLoading = false;
            }
          }, (res) => {})
    }
  }
};
</script>

<style scoped>
/* 页面整体容器 */
.physical-test-container {
  padding: 30rpx;
  background-color: #f8f5f0;
  min-height: 100vh;
  box-sizing: border-box;
}

/* 顶部 header */
.header {
  background: linear-gradient(135deg, #1a5f4a 0%, #2d8a6e 100%);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  padding: 40rpx 30rpx;
  border-radius: 0 0 32rpx 32rpx;
  box-shadow: 0 8rpx 24rpx rgba(26, 95, 74, 0.2);
}

.logo {
  width: 40rpx;
  height: 40rpx;
  margin-right: 16rpx;
  vertical-align: middle;
}

.title {
  font-size: 32rpx;
  color: #fff;
  font-weight: bold;
  display: flex;
  align-items: center;
}

.desc {
  margin-top: 12rpx;
  font-size: 24rpx;
  color: rgba(255, 255, 255, 0.8);
  display: block;
}

/* 顶部提示条样式 */
.tip-bar {
  background-color: #eef7f4;
  padding: 20rpx 30rpx;
  font-size: 24rpx;
  color: #1a5f4a;
  border-left: 8rpx solid #c9a66b;
  box-shadow: 0 4rpx 12rpx rgba(26, 95, 74, 0.06);
}

.tip-text {
  display: block;
  line-height: 1.6;
}

/* 问题列表 */
.question-list {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

/* 问题项整体样式 */
.question-item {
  background-color: #fff;
  border-radius: 24rpx;
  padding: 30rpx;
  box-shadow: 0 4rpx 20rpx rgba(26, 95, 74, 0.06);
  border: 1rpx solid #f0ebe3;
  transition: transform 0.25s ease;
}

.question-item:active {
  transform: scale(0.97);
}

/* 问题标题区域（序号 + 标题） */
.question-header {
  display: flex;
  align-items: center;
  gap: 16rpx;
  margin-bottom: 16rpx;
}

.question-number {
  font-size: 32rpx;
  color: #c9a66b;
  font-weight: bold;
  width: 48rpx;
  height: 48rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #eef7f4;
  border-radius: 50%;
}

.question-title {
  font-size: 30rpx;
  color: #1a5f4a;
  font-weight: bold;
  display: block;
  margin-bottom: 16rpx;
  line-height: 1.5;
}

.question-title-default {
  font-size: 30rpx;
  color: #95a5a6;
  display: block;
  margin-bottom: 16rpx;
  line-height: 1.5;
}

/* 性别选择按钮组 */
.gender-group {
  display: flex;
  gap: 20rpx;
}

.gender-btn {
  flex: 1;
  text-align: center;
  padding: 20rpx 0;
  border: 1rpx solid #1a5f4a;
  border-radius: 12rpx;
  background-color: #fff;
  color: #1a5f4a;
  font-size: 28rpx;
  transition: all 0.25s ease;
}

.gender-btn::after {
  border: none;
}

.gender-btn.active {
  background-color: #1a5f4a;
  color: #fff;
  box-shadow: 0 4rpx 16rpx rgba(26, 95, 74, 0.2);
}

.gender-btn:active {
  transform: scale(0.97);
  opacity: 0.9;
}

/* 选项按钮容器（问题 2、3、4 的选项） */
.option-group {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 16rpx;
}

/* 选项按钮样式 */
.option-btn {
  flex: 1;
  min-width: 100rpx;
  text-align: center;
  border: 1rpx solid #1a5f4a;
  color: #1a5f4a;
  background-color: #fff;
  padding: 16rpx 0;
  border-radius: 30rpx;
  font-size: 26rpx;
  transition: all 0.25s ease;
}

.option-btn::after {
  border: none;
}

/* 选项按钮选中状态 */
.option-btn.active {
  background-color: #1a5f4a;
  color: #fff;
  box-shadow: 0 4rpx 16rpx rgba(26, 95, 74, 0.2);
}

.option-btn:active {
  transform: scale(0.97);
  opacity: 0.9;
}

/* 提交区域 */
.submit-section {
  padding: 30rpx;
  text-align: center;
  margin-top: 24rpx;
  background-color: #fff;
  border-radius: 24rpx;
  box-shadow: 0 4rpx 20rpx rgba(26, 95, 74, 0.06);
  border: 1rpx solid #f0ebe3;
}

.submit-btn {
  background: linear-gradient(135deg, #1a5f4a 0%, #2d8a6e 100%);
  color: #fff;
  font-size: 32rpx;
  padding: 24rpx 0;
  border-radius: 45rpx;
  width: 80%;
  margin-bottom: 24rpx;
  box-shadow: 0 8rpx 24rpx rgba(26, 95, 74, 0.2);
  transition: all 0.25s ease;
}

.submit-btn::after {
  border: none;
}

.submit-btn:active {
  transform: scale(0.97);
  opacity: 0.9;
}

.declaration-title {
  font-size: 26rpx;
  color: #2c3e50;
  font-weight: bold;
  display: block;
  margin-bottom: 16rpx;
}

.declaration-text {
  font-size: 24rpx;
  color: #95a5a6;
  line-height: 1.6;
  display: block;
}
</style>
