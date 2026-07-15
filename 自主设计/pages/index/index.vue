<template>
  <view class="home-page">
    <!-- 顶部 banner -->
    <view class="banner">
      <view class="banner-content">
        <text class="banner-title">中医智能健康诊断</text>
        <text class="banner-subtitle">传承千年智慧 · 守护现代健康</text>
      </view>
    </view>

    <!-- 诊断模块入口 -->
    <view class="section">
      <view class="section-title">
        <text class="title-text">🔍 诊断模块</text>
        <text class="title-desc">选择诊断方式，开始您的健康评估</text>
      </view>

      <view class="module-grid">
        <!-- 舌诊 -->
        <view class="module-card tongue" @click="goDiagnosis('tongue')">
          <view class="module-icon">👅</view>
          <view class="module-info">
            <text class="module-name">舌诊</text>
            <text class="module-desc">舌象分析体质</text>
          </view>
          <view class="module-arrow">›</view>
        </view>

        <!-- 眼诊 -->
        <view class="module-card eye" @click="goDiagnosis('eye')">
          <view class="module-icon">👁️</view>
          <view class="module-info">
            <text class="module-name">眼诊</text>
            <text class="module-desc">眼部特征分析</text>
          </view>
          <view class="module-arrow">›</view>
        </view>

        <!-- 面诊 -->
        <view class="module-card face" @click="goDiagnosis('face')">
          <view class="module-icon">😊</view>
          <view class="module-info">
            <text class="module-name">面诊</text>
            <text class="module-desc">面部气色分析</text>
          </view>
          <view class="module-arrow">›</view>
        </view>

        <!-- 手诊 -->
        <view class="module-card hand" @click="goDiagnosis('hand')">
          <view class="module-icon">✋</view>
          <view class="module-info">
            <text class="module-name">手诊</text>
            <text class="module-desc">手部特征分析</text>
          </view>
          <view class="module-arrow">›</view>
        </view>

        <!-- 语音诊断 -->
        <view class="module-card voice" @click="goDiagnosis('voice')">
          <view class="module-icon">🎤</view>
          <view class="module-info">
            <text class="module-name">语音诊断</text>
            <text class="module-desc">声音特征分析</text>
          </view>
          <view class="module-arrow">›</view>
        </view>

        <!-- 问诊 -->
        <view class="module-card inquiry" @click="goDiagnosis('inquiry')">
          <view class="module-icon">📝</view>
          <view class="module-info">
            <text class="module-name">问诊</text>
            <text class="module-desc">症状自评分析</text>
          </view>
          <view class="module-arrow">›</view>
        </view>
      </view>
    </view>

    <!-- 健康提示 -->
    <view class="tips-section">
      <view class="tips-card">
        <text class="tips-title">💡 温馨提示</text>
        <text class="tips-text">本系统基于中医理论结合AI算法分析，结果仅供参考，不能替代专业医疗诊断。如有不适请及时就医。</text>
      </view>
    </view>

    <!-- 最近诊断记录 -->
    <view class="history-section" v-if="recentRecords.length > 0">
      <view class="section-title">
        <text class="title-text">📋 最近诊断</text>
      </view>
      <view class="history-list">
        <view
          v-for="record in recentRecords"
          :key="record.id"
          class="history-item"
          @click="goResult(record)"
        >
          <view class="history-icon">{{ getModuleIcon(record.record_type) }}</view>
          <view class="history-info">
            <text class="history-name">{{ getModuleName(record.record_type) }}</text>
            <text class="history-time">{{ formatTime(record.created_at) }}</text>
          </view>
          <view class="history-score">
            <text class="score-value">{{ record.score }}</text>
            <text class="score-label">分</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import Request from '../../util/request/request.js'

export default {
  data() {
    return {
      recentRecords: []
    }
  },
  onShow() {
    this.loadRecentRecords()
  },
  methods: {
    goDiagnosis(type) {
      // 检查登录状态
      const userInfo = uni.getStorageSync('userInfo')
      if (!userInfo) {
        uni.showToast({ title: '请先登录', icon: 'none' })
        setTimeout(() => {
          uni.navigateTo({ url: '/pages/login/login' })
        }, 1000)
        return
      }

      const urlMap = {
        tongue: '/pages/tongue-diagnosis/tongue-diagnosis',
        eye: '/pages/eye-diagnosis/eye-diagnosis',
        face: '/pages/face-diagnosis/face-diagnosis',
        hand: '/pages/hand-diagnosis/hand-diagnosis',
        voice: '/pages/voice-diagnosis/voice-diagnosis',
        inquiry: '/pages/inquiry-diagnosis/inquiry-diagnosis'
      }
      const url = urlMap[type]
      if (url) {
        uni.navigateTo({ url })
      }
    },
    loadRecentRecords() {
      const userInfo = uni.getStorageSync('userInfo')
      if (!userInfo) return

      Request.get('/module/history?page=1&limit=5', (res) => {
        if (res.bizcode === 10000) {
          this.recentRecords = res.data.list || []
        }
      }, () => {})
    },
    goResult(record) {
      if (record.record_type === 'tongue') {
        uni.navigateTo({ url: '/pages/result/result?recordId=' + record.id })
      } else {
        // 其他模块的结果展示可以在对应页面内查看
        uni.showToast({ title: '请进入对应诊断模块查看', icon: 'none' })
      }
    },
    getModuleIcon(type) {
      const icons = {
        tongue: '👅', eye: '👁️', face: '😊',
        hand: '✋', voice: '🎤', inquiry: '📝'
      }
      return icons[type] || '📋'
    },
    getModuleName(type) {
      const names = {
        tongue: '舌诊', eye: '眼诊', face: '面诊',
        hand: '手诊', voice: '语音诊断', inquiry: '问诊'
      }
      return names[type] || type
    },
    formatTime(time) {
      if (!time) return ''
      const d = new Date(time)
      const m = (d.getMonth() + 1).toString().padStart(2, '0')
      const day = d.getDate().toString().padStart(2, '0')
      const h = d.getHours().toString().padStart(2, '0')
      const min = d.getMinutes().toString().padStart(2, '0')
      return `${m}-${day} ${h}:${min}`
    }
  }
}
</script>

<style scoped>
.home-page {
  min-height: 100vh;
  background-color: #f8f5f0;
  padding-bottom: 40rpx;
}

/* Banner */
.banner {
  background: linear-gradient(135deg, #1a5f4a 0%, #2d8a6e 100%);
  padding: 60rpx 40rpx 70rpx;
  color: #fff;
  border-radius: 0 0 40rpx 40rpx;
  box-shadow: 0 8rpx 30rpx rgba(26, 95, 74, 0.2);
  position: relative;
}
.banner::after {
  content: '';
  position: absolute;
  top: -40%;
  right: -20%;
  width: 320rpx;
  height: 320rpx;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.06);
  pointer-events: none;
}
.banner-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  z-index: 1;
}
.banner-title {
  font-size: 44rpx;
  font-weight: bold;
  margin-bottom: 14rpx;
  letter-spacing: 2rpx;
}
.banner-subtitle {
  font-size: 26rpx;
  opacity: 0.85;
  letter-spacing: 2rpx;
}

/* Section */
.section {
  padding: 30rpx;
}
.section-title {
  margin-bottom: 24rpx;
  padding-left: 20rpx;
  border-left: 8rpx solid #1a5f4a;
  border-radius: 4rpx;
}
.title-text {
  font-size: 36rpx;
  font-weight: bold;
  color: #2c3e50;
  display: block;
  margin-bottom: 8rpx;
}
.title-desc {
  font-size: 24rpx;
  color: #5a6b7b;
}

/* Module Grid */
.module-grid {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}
.module-card {
  display: flex;
  align-items: center;
  background: #fff;
  border-radius: 24rpx;
  padding: 30rpx;
  box-shadow: 0 4rpx 20rpx rgba(26, 95, 74, 0.06);
  border: 1rpx solid #f0ebe3;
  transition: transform 0.25s ease, box-shadow 0.25s ease;
}
.module-card:active {
  transform: scale(0.97);
  box-shadow: 0 2rpx 10rpx rgba(26, 95, 74, 0.04);
}
.module-icon {
  font-size: 56rpx;
  width: 100rpx;
  height: 100rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  margin-right: 26rpx;
  transition: transform 0.25s ease;
}
.module-card:active .module-icon {
  transform: scale(0.95);
}
.module-info {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.module-name {
  font-size: 32rpx;
  font-weight: bold;
  color: #2c3e50;
  margin-bottom: 8rpx;
}
.module-desc {
  font-size: 24rpx;
  color: #5a6b7b;
}
.module-arrow {
  font-size: 44rpx;
  color: #c9a66b;
  font-weight: 300;
}

/* 不同模块的图标背景色 */
.module-card.tongue .module-icon { background: #fff3e0; }
.module-card.eye .module-icon { background: #e3f2fd; }
.module-card.face .module-icon { background: #fce4ec; }
.module-card.hand .module-icon { background: #f3e5f5; }
.module-card.voice .module-icon { background: #e8f5e9; }
.module-card.inquiry .module-icon { background: #fff8e1; }

/* Tips */
.tips-section {
  padding: 0 30rpx 30rpx;
}
.tips-card {
  background: #eef7f4;
  border-radius: 16rpx;
  padding: 26rpx 28rpx;
  border: 1rpx solid #d8ece5;
  position: relative;
  overflow: hidden;
}
.tips-card::before {
  content: '';
  position: absolute;
  left: 0;
  top: 20rpx;
  bottom: 20rpx;
  width: 8rpx;
  background: #c9a66b;
  border-radius: 0 4rpx 4rpx 0;
}
.tips-title {
  font-size: 28rpx;
  font-weight: bold;
  color: #1a5f4a;
  display: block;
  margin-bottom: 10rpx;
  position: relative;
  z-index: 1;
}
.tips-text {
  font-size: 24rpx;
  color: #5a6b7b;
  line-height: 1.7;
  position: relative;
  z-index: 1;
}

/* History */
.history-section {
  padding: 0 30rpx 40rpx;
}
.history-list {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}
.history-item {
  display: flex;
  align-items: center;
  background: #fff;
  border-radius: 20rpx;
  padding: 26rpx 30rpx;
  box-shadow: 0 4rpx 16rpx rgba(26, 95, 74, 0.05);
  border: 1rpx solid #f0ebe3;
  transition: transform 0.25s ease;
}
.history-item:active {
  transform: scale(0.97);
}
.history-icon {
  font-size: 40rpx;
  width: 76rpx;
  height: 76rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f8f5f0;
  border-radius: 50%;
  margin-right: 22rpx;
}
.history-info {
  flex: 1;
}
.history-name {
  font-size: 30rpx;
  font-weight: 600;
  color: #2c3e50;
  display: block;
  margin-bottom: 6rpx;
}
.history-time {
  font-size: 22rpx;
  color: #95a5a6;
}
.history-score {
  display: flex;
  align-items: baseline;
  background: linear-gradient(135deg, #1a5f4a 0%, #2d8a6e 100%);
  padding: 8rpx 18rpx;
  border-radius: 30rpx;
}
.score-value {
  font-size: 36rpx;
  font-weight: bold;
  color: #fff;
}
.score-label {
  font-size: 22rpx;
  color: rgba(255, 255, 255, 0.85);
  margin-left: 4rpx;
}
</style>
