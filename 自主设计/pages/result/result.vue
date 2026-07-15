<template>
  <view>
  <view class="result-page" v-if="!empty">
    <!-- 顶部评分区域 -->
    <view class="score-card">
      <view class="score-box">
        <text class="score-number">{{ data.score }}</text>
        <text class="score-label">综合评分</text>
      </view>
      <view class="result-info">
        <text class="main-result">{{ data.physique_name }}</text>
        <text class="sub-result" v-if="subResult">{{ subResult }}</text>
      </view>
    </view>

    <!-- 温馨提示 -->
    <view class="tip-card">
      <image src="/static/images/warning.png" class="warning-icon" />
      <text class="tip-text">温馨提示：本报告基于AI算法分析，结果仅供参考，不能替代专业医疗诊断</text>
    </view>

    <!-- 内容展开区域 -->
    <view class="content-section">
      <!-- 舌象特征分析 -->
      <u-collapse :border="false">
        <u-collapse-item title="舌象特征分析" name="1">
          <view class="analysis-detail-container">
            <!-- 舌色分析 -->
            <view class="analysis-item" v-for="feature in data.features">
              <view class="item-header">
                <view class="tag-group">
                  <text class="tag">{{feature.feature_category}}</text>
                  <text class="">{{feature.feature_group}}</text>
                  <text :class="feature.feature_situation==='正常'?'status-dot green':'status-dot red'"></text>
                </view>
                <text class="item-title">{{feature.feature_name}}</text>
              </view>
              <view class="item-content">
                <text class="content-text">{{feature.feature_interpret}}</text>
              </view>
            </view>
          </view>
        </u-collapse-item>

        <!-- 体质分析 -->
        <u-collapse-item title="体质分析" name="2">
          <view class="analysis-content">
            <text class="analysis-title">{{data.physique_analysis}}</text>
          </view>
        </u-collapse-item>

        <!-- 个性化健康建议 -->
        <u-collapse-item title="个性化健康建议" name="3">
          <view class="health-advice-container">
            <!-- 饮食建议 -->
            <view class="advice-section">
              <view class="section-header">
                <text class="section-title">饮食建议</text>
              </view>
              <view class="advice-item" v-for="food in data.advices.food">
                <view class="item-header">
                  <text class="bullet">•</text>
                  <text class="item-title">{{food.title}}</text>
                </view>
                <view class="item-content">
                  <text class="content-text">{{food.advice}}</text>
                </view>
              </view>
            </view>

            <!-- 音乐调理 -->
            <view class="advice-section">
              <view class="section-header">
                <text class="section-title">音乐调理</text>
              </view>
              <view class="advice-item" v-for="music in data.advices.music">
                <view class="item-header">
                  <text class="bullet">•</text>
                  <text class="item-title">{{music.title}}</text>
                </view>
                <view class="item-content">
                  <text class="content-text">{{music.advice}}</text>
                </view>
              </view>
            </view>

            <!-- 作息建议 -->
            <view class="advice-section">
              <view class="section-header">
                <text class="section-title">作息建议</text>
              </view>
              <view class="advice-item" v-for="sleep in data.advices.sleep">
                <view class="item-header">
                  <text class="bullet">•</text>
                  <text class="item-title">{{sleep.title}}</text>
                </view>
                <view class="item-content">
                  <text class="content-text">{{sleep.advice}}</text>
                </view>
              </view>
            </view>

            <!-- 运动方案 -->
            <view class="advice-section">
              <view class="section-header">
                <text class="section-title">运动方案</text>
              </view>
              <view class="advice-item" v-for="sport in data.advices.sport">
                <view class="item-header">
                  <text class="bullet">•</text>
                  <text class="item-title">{{sport.title}}</text>
                </view>
                <view class="item-content">
                  <text class="content-text">{{sport.advice}}</text>
                </view>
              </view>
            </view>

            <!-- 中医调理 -->
            <view class="advice-section">
              <view class="section-header">
                <text class="section-title">中医调理</text>
              </view>
              <view class="advice-item" v-for="treatment in data.advices.treatment">
                <view class="item-header">
                  <text class="bullet">•</text>
                  <text class="item-title">{{treatment.title}}</text>
                </view>
                <view class="item-content">
                  <text class="content-text">{{treatment.advice}}</text>
                </view>
              </view>
            </view>

          </view>
        </u-collapse-item>


        <!-- 健康风险预警 -->
        <u-collapse-item title="健康风险预警" name="4">
          <view class="analysis-content">
            <text class="analysis-detail" style="color: #e45656">{{ data.risk_warning }}</text>
          </view>
        </u-collapse-item>

        <!-- 舌象照片 -->
        <u-collapse-item title="舌象照片" name="5">
          <view class="image-container">
            <image :src="data.tf_url" mode="aspectFill" class="tongue-image" />
          </view>
        </u-collapse-item>
      </u-collapse>
    </view>
  </view>

  <view class="result-page" v-if="empty">
  <o-empty />
  </view>
  </view>
</template>

<script>
import Request from '../../util/request/request.js'
export default {
  data() {
    return {
      score: 0,
      mainResult: '',
      subResult: '',
      tongueColor: '',
      tongueShape: '',
      tongueCoating: '',
      constitutionType: '',
      constitutionFeatures: '',
      dietAdvice: '',
      sleepAdvice: '',
      exerciseAdvice: '',
      riskWarning: '',
      riskRecommendation: '',
      tongueImage: '',
      data: {},
      userInfo:{},
      empty: true
    }
  },
  onLoad(options) {
    this.getDetectionInfo(options.recordId);
  },
  methods: {
    getDetectionInfo(recordId) {
      // 获取url参数
      Request.post('/tongue/ai/detectionInfo?recordId='+recordId, { }, (res) => {
        if (res.bizcode == 10000) {
          this.empty=false;
          this.data = res.data;
          // 设置数据
          this.score = data.score || 0;
          this.physique_name=data.physique_name
          this.mainResult = data.mainResult || '';
          this.subResult = data.subResult || '';
          this.tongueColor = data.tongueColor || '';
          this.tongueShape = data.tongueShape || '';
          this.tongueCoating = data.tongueCoating || '';
          this.constitutionType = data.constitutionType || '';
          this.constitutionFeatures = data.constitutionFeatures || '';
          this.dietAdvice = data.dietAdvice || '';
          this.sleepAdvice = data.sleepAdvice || '';
          this.exerciseAdvice = data.exerciseAdvice || '';
          this.riskWarning = data.riskWarning || '';
          this.riskRecommendation = data.riskRecommendation || '';
          this.tongueImage = data.tongueImage || '';
        }
      }, (res) => {
        uni.showToast({
          title: '获取诊断信息失败',
          icon: 'none'
        });
      })
    }
  }
}
</script>

<style scoped>
.result-page {
  background-color: #f8f5f0;
  min-height: 100vh;
  padding: 30rpx;
  box-sizing: border-box;
}

/* 顶部评分卡片 */
.score-card {
  background: linear-gradient(135deg, #1a5f4a 0%, #2d8a6e 100%);
  border-radius: 24rpx;
  padding: 40rpx;
  margin-bottom: 24rpx;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  box-shadow: 0 8rpx 24rpx rgba(26, 95, 74, 0.2);
  transition: transform 0.25s ease, opacity 0.25s ease;
}

.score-card:active {
  transform: scale(0.97);
  opacity: 0.95;
}

.score-box {
  text-align: center;
  position: relative;
}

.score-number {
  font-size: 72rpx;
  font-weight: bold;
  color: #c9a66b;
  display: block;
  line-height: 1;
  margin-bottom: 12rpx;
}

.score-label {
  font-size: 24rpx;
  color: rgba(255, 255, 255, 0.8);
}

.result-info {
  text-align: right;
  max-width: 60%;
}

.main-result {
  font-size: 36rpx;
  font-weight: bold;
  margin-bottom: 8rpx;
  display: block;
}

.sub-result {
  font-size: 26rpx;
  color: rgba(255, 255, 255, 0.85);
  display: block;
}

/* 温馨提示卡片 */
.tip-card {
  background-color: #eef7f4;
  border-radius: 12rpx;
  padding: 20rpx;
  margin-bottom: 24rpx;
  border: 1rpx solid #e8d5b0;
  display: flex;
  align-items: flex-start;
  position: relative;
  overflow: hidden;
}

.tip-card::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 8rpx;
  background-color: #c9a66b;
}

.warning-icon {
  width: 28rpx;
  height: 28rpx;
  margin-right: 16rpx;
  margin-top: 4rpx;
  flex-shrink: 0;
}

.tip-text {
  font-size: 24rpx;
  color: #1a5f4a;
  line-height: 1.6;
}

/* 内容区域 */
.content-section {
  background-color: #fff;
  border-radius: 24rpx;
  padding: 24rpx;
  box-shadow: 0 4rpx 20rpx rgba(26, 95, 74, 0.06);
  border: 1rpx solid #f0ebe3;
}

/* u-collapse 内容区卡片化 */
::v-deep .u-collapse-item {
  margin-bottom: 16rpx;
  border-radius: 20rpx;
  overflow: hidden;
  background-color: #fbf9f5;
  border: 1rpx solid #f0ebe3;
}

::v-deep .u-collapse-item__header {
  background-color: #fbf9f5;
  padding: 24rpx;
}

::v-deep .u-collapse-item__content {
  background-color: #fbf9f5;
  padding: 0 24rpx 24rpx;
}

::v-deep .u-collapse-item__content__text {
  color: #5a6b7b;
  font-size: 26rpx;
  line-height: 1.8;
}

/* 分析内容样式 */
.analysis-content {
  padding: 16rpx;
  background-color: #fff;
  border-radius: 16rpx;
}

.analysis-title {
  font-size: 28rpx;
  color: #5a6b7b;
  line-height: 1.8;
}

.analysis-detail {
  font-size: 28rpx;
  color: #d9534f !important;
  line-height: 1.8;
}

/* 图片容器 */
.image-container {
  padding: 16rpx;
  background-color: #fff;
  border-radius: 16rpx;
}

.tongue-image {
  width: 100%;
  height: 320rpx;
  border-radius: 16rpx;
  object-fit: cover;
}

/* 分析详情 */
.analysis-detail-container {
  padding: 16rpx;
  background-color: #fff;
  border-radius: 16rpx;
}

.analysis-item {
  margin-bottom: 20rpx;
  background-color: #f8f5f0;
  border-radius: 16rpx;
  padding: 24rpx;
  border: 1rpx solid #f0ebe3;
  transition: transform 0.25s ease;
}

.analysis-item:last-child {
  margin-bottom: 0;
}

.analysis-item:active {
  transform: scale(0.97);
}

.item-header {
  display: flex;
  align-items: center;
  margin-bottom: 16rpx;
  flex-wrap: wrap;
}

.tag-group {
  display: flex;
  align-items: center;
  margin-right: 16rpx;
  margin-bottom: 8rpx;
  flex-wrap: wrap;
}

.tag {
  font-size: 22rpx;
  padding: 6rpx 16rpx;
  border-radius: 24rpx;
  background-color: #eef7f4;
  color: #1a5f4a;
  margin-right: 12rpx;
  margin-bottom: 8rpx;
}

.status-dot {
  width: 16rpx;
  height: 16rpx;
  border-radius: 50%;
  margin-left: 8rpx;
  flex-shrink: 0;
}

.red {
  background-color: #d9534f;
}

.green {
  background-color: #2d8a6e;
}

.item-title {
  font-size: 30rpx;
  font-weight: bold;
  color: #2c3e50;
}

.item-content {
  padding-top: 16rpx;
  border-top: 1rpx solid #f0ebe3;
}

.content-text {
  font-size: 26rpx;
  color: #5a6b7b;
  line-height: 1.8;
}

/* 健康建议 */
.health-advice-container {
  padding: 16rpx;
  background-color: #fff;
  border-radius: 16rpx;
}

.advice-section {
  margin-bottom: 24rpx;
  background-color: #f8f5f0;
  border-radius: 20rpx;
  padding: 24rpx;
  border: 1rpx solid #f0ebe3;
  transition: transform 0.25s ease;
}

.advice-section:last-child {
  margin-bottom: 0;
}

.advice-section:active {
  transform: scale(0.97);
}

.section-header {
  margin-bottom: 16rpx;
  padding-bottom: 12rpx;
  border-bottom: 1rpx solid #e8d5b0;
}

.section-title {
  font-size: 30rpx;
  font-weight: bold;
  color: #1a5f4a;
  position: relative;
  padding-left: 20rpx;
}

.section-title::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 8rpx;
  height: 28rpx;
  background-color: #c9a66b;
  border-radius: 4rpx;
}

.advice-item {
  margin-bottom: 16rpx;
  padding-bottom: 16rpx;
  border-bottom: 1rpx solid #f0ebe3;
}

.advice-item:last-child {
  margin-bottom: 0;
  padding-bottom: 0;
  border-bottom: none;
}

.bullet {
  font-size: 28rpx;
  margin-right: 12rpx;
  color: #c9a66b;
}
</style>
