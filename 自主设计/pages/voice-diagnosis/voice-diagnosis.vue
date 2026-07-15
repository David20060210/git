<template>
  <view class="diagnosis-page">
    <!-- 顶部 header -->
    <view class="header">
      <view class="header-title">
        <image class="logo" src="/static/logo.png"></image>
        <text class="title-text">语音诊断</text>
      </view>
      <text class="header-desc">通过语音录音分析，结合中医闻诊理论，评估健康状况</text>
    </view>

    <!-- 提示条 -->
    <view class="tip-bar">
      <text class="tip-text">🎤 录音提示：请在安静环境中录制，用正常语速朗读或说话，时长不超过60秒</text>
    </view>

    <view class="content-area">
      <!-- 录音区域 -->
      <view class="section-card">
        <text class="section-title">语音录制</text>

        <!-- 录音按钮 -->
        <view class="record-area">
          <button class="record-btn" :class="{ recording: isRecording }" @click="toggleRecording">
            <text v-if="!isRecording" class="record-icon">🎤</text>
            <text v-else class="record-icon">⏹</text>
          </button>
          <text class="record-status" v-if="!isRecording && !audioPath">点击开始录音</text>
          <text class="record-status" v-if="isRecording">录音中... {{ formatTime(recordDuration) }}</text>
          <text class="record-status" v-if="!isRecording && audioPath">录音完成 · {{ formatTime(recordDuration) }}</text>
        </view>

        <!-- 录音播放 -->
        <view class="playback-area" v-if="audioPath">
          <button class="play-btn" @click="playAudio">
            <text class="play-icon">{{ isPlaying ? '⏸' : '▶' }}</text>
            <text class="play-text">{{ isPlaying ? '暂停' : '播放' }}</text>
          </button>
          <button class="re-record-btn" @click="resetRecording">重新录音</button>
        </view>
      </view>

      <!-- 基本信息 -->
      <view class="section-card">
        <text class="section-title">基本信息</text>
        <view class="gender-group">
          <button class="gender-btn" :class="{ active: selectedGender === '男' }" @click="selectedGender = '男'">男</button>
          <button class="gender-btn" :class="{ active: selectedGender === '女' }" @click="selectedGender = '女'">女</button>
        </view>
        <view class="age-input-row">
          <text class="input-label">年龄</text>
          <input class="age-input" type="number" placeholder="请输入年龄" v-model="age" />
        </view>
      </view>

      <!-- 特征选择 -->
      <view class="section-card">
        <text class="section-title">症状特征（可多选）</text>
        <view class="feature-grid" v-if="features.length > 0">
          <button
            v-for="item in features"
            :key="item.id"
            class="feature-btn"
            :class="{ active: selectedFeatures.includes(item.id) }"
            @click="toggleFeature(item.id)"
          >{{ item.name }}</button>
        </view>
        <text v-else class="loading-text">正在加载特征列表...</text>
      </view>

      <!-- 附加描述 -->
      <view class="section-card">
        <text class="section-title">附加描述（可选）</text>
        <textarea class="desc-textarea" placeholder="请输入您的其他症状或描述..." v-model="description" maxlength="500"></textarea>
      </view>

      <!-- 提交按钮 -->
      <button class="submit-btn" :disabled="submitting" @click="handleSubmit">
        <text v-if="!submitting">开始分析</text>
        <text v-else>分析中...</text>
      </button>

      <!-- 结果展示 -->
      <view class="result-area" v-if="showResult">
        <view class="result-header">
          <text class="result-title">分析结果</text>
        </view>

        <!-- 评分卡片 -->
        <view class="score-card">
          <view class="score-left">
            <text class="score-number">{{ resultData.score }}</text>
            <text class="score-label">健康评分</text>
          </view>
          <view class="score-right">
            <text class="physique-text">{{ resultData.physique }}</text>
            <text class="condition-text">{{ resultData.condition }}</text>
          </view>
        </view>

        <!-- 风险提示 -->
        <view class="result-card" v-if="resultData.risk_warning">
          <text class="card-title">⚠️ 风险提示</text>
          <text class="card-content">{{ resultData.risk_warning }}</text>
        </view>

        <!-- 调理建议 -->
        <view class="result-card" v-if="resultData.advice && resultData.advice.length > 0">
          <text class="card-title">💡 调理建议</text>
          <view class="advice-list">
            <view class="advice-item" v-for="(advice, idx) in resultData.advice" :key="idx">
              <text class="advice-bullet">•</text>
              <text class="advice-text">{{ advice }}</text>
            </view>
          </view>
        </view>

        <!-- 穴位按摩 -->
        <view class="result-card" v-if="resultData.acupressure">
          <text class="card-title">💆 按摩穴位建议</text>
          <text class="card-content">{{ resultData.acupressure }}</text>
        </view>

        <!-- 选中特征回顾 -->
        <view class="result-card" v-if="resultData.feature_names && resultData.feature_names.length > 0">
          <text class="card-title">已选特征</text>
          <view class="feature-tags">
            <text class="feature-tag" v-for="(fname, idx) in resultData.feature_names" :key="idx">{{ fname }}</text>
          </view>
        </view>

        <!-- 描述回顾 -->
        <view class="result-card" v-if="resultData.description">
          <text class="card-title">诊断描述</text>
          <text class="card-content">{{ resultData.description }}</text>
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
      isRecording: false,
      isPlaying: false,
      audioPath: '',
      recordDuration: 0,
      durationTimer: null,
      recorderManager: null,
      innerAudioContext: null,
      selectedGender: '',
      age: '',
      features: [],
      selectedFeatures: [],
      description: '',
      submitting: false,
      showResult: false,
      resultData: {}
    }
  },
  onLoad() {
    this.recorderManager = uni.getRecorderManager()
    this.recorderManager.onStop((res) => {
      this.isRecording = false
      this.audioPath = res.tempFilePath
      clearInterval(this.durationTimer)
      this.durationTimer = null
    })
    this.recorderManager.onError((err) => {
      console.error('录音错误', err)
      this.isRecording = false
      clearInterval(this.durationTimer)
      uni.showToast({ title: '录音失败，请重试', icon: 'none' })
    })

    this.innerAudioContext = uni.createInnerAudioContext()
    this.innerAudioContext.onEnded(() => {
      this.isPlaying = false
    })
    this.innerAudioContext.onError((err) => {
      console.error('播放错误', err)
      this.isPlaying = false
    })

    this.loadFeatures()
  },
  onUnload() {
    if (this.isRecording) {
      this.recorderManager.stop()
    }
    if (this.isPlaying) {
      this.innerAudioContext.stop()
    }
    if (this.durationTimer) {
      clearInterval(this.durationTimer)
    }
    this.innerAudioContext.destroy()
  },
  methods: {
    loadFeatures() {
      Request.get('/module/voice/features', (res) => {
        if (res.bizcode === 10000 && res.data && res.data.features) {
          this.features = res.data.features
        }
      }, (err) => {
        console.error('加载特征失败', err)
      })
    },
    toggleRecording() {
      if (this.isRecording) {
        this.recorderManager.stop()
      } else {
        this.audioPath = ''
        this.recordDuration = 0
        this.isRecording = true
        this.recorderManager.start({
          format: 'mp3',
          duration: 60000
        })
        this.durationTimer = setInterval(() => {
          this.recordDuration++
          if (this.recordDuration >= 60) {
            this.recorderManager.stop()
          }
        }, 1000)
      }
    },
    playAudio() {
      if (this.isPlaying) {
        this.innerAudioContext.pause()
        this.isPlaying = false
      } else {
        this.innerAudioContext.src = this.audioPath
        this.innerAudioContext.play()
        this.isPlaying = true
      }
    },
    resetRecording() {
      this.audioPath = ''
      this.recordDuration = 0
      this.isPlaying = false
    },
    formatTime(seconds) {
      const m = Math.floor(seconds / 60)
      const s = seconds % 60
      return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s
    },
    toggleFeature(id) {
      const idx = this.selectedFeatures.indexOf(id)
      if (idx > -1) {
        this.selectedFeatures.splice(idx, 1)
      } else {
        this.selectedFeatures.push(id)
      }
    },
    handleSubmit() {
      if (!this.audioPath) {
        uni.showToast({ title: '请先录制语音', icon: 'none' })
        return
      }
      if (!this.selectedGender) {
        uni.showToast({ title: '请选择性别', icon: 'none' })
        return
      }
      if (!this.age) {
        uni.showToast({ title: '请输入年龄', icon: 'none' })
        return
      }
      if (this.selectedFeatures.length === 0) {
        uni.showToast({ title: '请至少选择一个特征', icon: 'none' })
        return
      }

      this.submitting = true
      uni.showLoading({ title: '分析中...' })

      const body = {
        gender: this.selectedGender,
        age: parseInt(this.age),
        features: this.selectedFeatures,
        imageData: this.audioPath,
        description: this.description
      }

      Request.post('/module/voice/analyze', body, (res) => {
        uni.hideLoading()
        this.submitting = false
        if (res.bizcode === 10000 && res.data) {
          this.resultData = res.data
          this.showResult = true
          uni.showToast({ title: '分析完成', icon: 'success' })
        } else {
          uni.showToast({ title: '分析失败，请重试', icon: 'none' })
        }
      }, (err) => {
        uni.hideLoading()
        this.submitting = false
        uni.showToast({ title: '网络异常，请重试', icon: 'none' })
      })
    }
  }
}
</script>

<style scoped>
.diagnosis-page {
  background-color: #f8f5f0;
  min-height: 100vh;
  padding-bottom: 40rpx;
}

/* Header */
.header {
  background: linear-gradient(135deg, #1a5f4a 0%, #2d8a6e 100%);
  padding: 40rpx 30rpx 50rpx;
  border-radius: 0 0 32rpx 32rpx;
  box-shadow: 0 8rpx 24rpx rgba(26, 95, 74, 0.2);
}
.header-title {
  display: flex;
  align-items: center;
  margin-bottom: 16rpx;
}
.logo {
  width: 44rpx;
  height: 44rpx;
  margin-right: 16rpx;
  border-radius: 12rpx;
}
.title-text {
  font-size: 40rpx;
  color: #fff;
  font-weight: bold;
  letter-spacing: 2rpx;
}
.header-desc {
  font-size: 24rpx;
  color: rgba(255, 255, 255, 0.85);
  line-height: 1.5;
}

/* Tip bar */
.tip-bar {
  background-color: #eef7f4;
  margin: 24rpx 30rpx 0;
  padding: 20rpx 24rpx;
  border-radius: 12rpx;
  border-left: 8rpx solid #c9a66b;
}
.tip-text {
  font-size: 24rpx;
  color: #1a5f4a;
  line-height: 1.5;
}

/* Content */
.content-area {
  padding: 30rpx;
}

/* Section card */
.section-card {
  background-color: #ffffff;
  border-radius: 24rpx;
  padding: 30rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 4rpx 20rpx rgba(26, 95, 74, 0.06);
  border: 1rpx solid #f0ebe3;
  transition: transform 0.25s ease, box-shadow 0.25s ease;
}
.section-card:active {
  transform: scale(0.98);
}
.section-title {
  font-size: 32rpx;
  font-weight: bold;
  color: #1a5f4a;
  margin-bottom: 24rpx;
  display: block;
  position: relative;
  padding-left: 20rpx;
  line-height: 1.4;
}
.section-title::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 8rpx;
  height: 28rpx;
  background: linear-gradient(180deg, #c9a66b 0%, #1a5f4a 100%);
  border-radius: 4rpx;
}

/* Record area */
.record-area {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40rpx 0;
}
.record-btn {
  width: 150rpx;
  height: 150rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #1a5f4a 0%, #2d8a6e 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  box-shadow: 0 6rpx 20rpx rgba(26, 95, 74, 0.3);
  transition: all 0.25s ease;
}
.record-btn:active {
  transform: scale(0.94);
  opacity: 0.9;
}
.record-btn.recording {
  background: linear-gradient(135deg, #d9534f 0%, #c9302c 100%);
  animation: pulse 1.2s infinite;
}
@keyframes pulse {
  0% { transform: scale(1); box-shadow: 0 6rpx 20rpx rgba(217, 83, 79, 0.3); }
  50% { transform: scale(1.08); box-shadow: 0 10rpx 32rpx rgba(217, 83, 79, 0.45); }
  100% { transform: scale(1); box-shadow: 0 6rpx 20rpx rgba(217, 83, 79, 0.3); }
}
.record-icon {
  font-size: 56rpx;
  color: #fff;
}
.record-status {
  font-size: 26rpx;
  color: #5a6b7b;
  margin-top: 24rpx;
  font-weight: 500;
}

/* Playback */
.playback-area {
  display: flex;
  gap: 20rpx;
  margin-top: 24rpx;
}
.play-btn {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10rpx;
  height: 80rpx;
  background: linear-gradient(135deg, #1a5f4a 0%, #2d8a6e 100%);
  border: none;
  border-radius: 40rpx;
  color: #fff;
  font-size: 28rpx;
  box-shadow: 0 4rpx 12rpx rgba(26, 95, 74, 0.2);
  transition: all 0.25s ease;
}
.play-btn:active {
  transform: scale(0.96);
  opacity: 0.9;
}
.play-icon {
  font-size: 32rpx;
}
.play-text {
  font-size: 28rpx;
}
.re-record-btn {
  width: 200rpx;
  height: 80rpx;
  background-color: #fff;
  border: 1rpx solid #c9a66b;
  border-radius: 40rpx;
  color: #1a5f4a;
  font-size: 26rpx;
  transition: all 0.25s ease;
}
.re-record-btn:active {
  transform: scale(0.96);
  background-color: #fdfbf7;
}

/* Gender */
.gender-group {
  display: flex;
  gap: 20rpx;
  margin-bottom: 24rpx;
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
.gender-btn:active {
  transform: scale(0.96);
  opacity: 0.9;
}
.gender-btn.active {
  background: linear-gradient(135deg, #1a5f4a 0%, #2d8a6e 100%);
  color: #fff;
  box-shadow: 0 4rpx 12rpx rgba(26, 95, 74, 0.2);
  border-color: transparent;
}

/* Age input */
.age-input-row {
  display: flex;
  align-items: center;
}
.input-label {
  font-size: 28rpx;
  color: #2c3e50;
  margin-right: 20rpx;
  font-weight: 500;
}
.age-input {
  flex: 1;
  height: 80rpx;
  border: 1rpx solid #e8e0d5;
  border-radius: 16rpx;
  padding: 0 24rpx;
  font-size: 28rpx;
  background-color: #fbf9f7;
  color: #2c3e50;
  transition: border-color 0.25s ease, box-shadow 0.25s ease;
}
.age-input:focus {
  border-color: #1a5f4a;
  box-shadow: 0 0 0 2rpx rgba(26, 95, 74, 0.1);
}

/* Feature grid */
.feature-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}
.feature-btn {
  width: auto;
  padding: 14rpx 28rpx;
  border: 1rpx solid #1a5f4a;
  border-radius: 30rpx;
  background-color: #fff;
  color: #1a5f4a;
  font-size: 26rpx;
  line-height: 1.5;
  transition: all 0.25s ease;
}
.feature-btn:active {
  transform: scale(0.94);
}
.feature-btn.active {
  background: linear-gradient(135deg, #1a5f4a 0%, #2d8a6e 100%);
  color: #fff;
  box-shadow: 0 4rpx 12rpx rgba(26, 95, 74, 0.2);
  border-color: transparent;
}
.loading-text {
  font-size: 26rpx;
  color: #95a5a6;
}

/* Textarea */
.desc-textarea {
  width: 100%;
  height: 150rpx;
  border: 1rpx solid #e8e0d5;
  border-radius: 16rpx;
  padding: 20rpx;
  font-size: 26rpx;
  box-sizing: border-box;
  background-color: #fbf9f7;
  color: #2c3e50;
  transition: border-color 0.25s ease, box-shadow 0.25s ease;
}
.desc-textarea:focus {
  border-color: #1a5f4a;
  box-shadow: 0 0 0 2rpx rgba(26, 95, 74, 0.1);
}

/* Submit button */
.submit-btn {
  width: 90%;
  height: 90rpx;
  background: linear-gradient(135deg, #1a5f4a 0%, #2d8a6e 100%);
  color: #fff;
  font-size: 32rpx;
  border-radius: 45rpx;
  margin: 30rpx auto;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 6rpx 20rpx rgba(26, 95, 74, 0.3);
  transition: all 0.25s ease;
}
.submit-btn:active {
  transform: scale(0.97);
  opacity: 0.9;
}
.submit-btn[disabled] {
  opacity: 0.5;
}

/* Result area */
.result-area {
  margin-top: 20rpx;
}
.result-header {
  text-align: center;
  margin-bottom: 24rpx;
}
.result-title {
  font-size: 36rpx;
  font-weight: bold;
  color: #1a5f4a;
}

/* Score card */
.score-card {
  background: linear-gradient(135deg, #1a5f4a 0%, #2d8a6e 100%);
  border-radius: 24rpx;
  padding: 40rpx;
  margin-bottom: 24rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  box-shadow: 0 8rpx 24rpx rgba(26, 95, 74, 0.2);
  position: relative;
  overflow: hidden;
}
.score-card::after {
  content: '';
  position: absolute;
  right: -40rpx;
  top: -40rpx;
  width: 160rpx;
  height: 160rpx;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.08);
}
.score-left {
  text-align: center;
  position: relative;
  z-index: 1;
}
.score-number {
  font-size: 72rpx;
  font-weight: bold;
  color: #c9a66b;
  display: block;
  line-height: 1;
}
.score-label {
  font-size: 24rpx;
  color: rgba(255, 255, 255, 0.85);
  margin-top: 8rpx;
}
.score-right {
  text-align: right;
  position: relative;
  z-index: 1;
}
.physique-text {
  font-size: 32rpx;
  color: #fff;
  font-weight: bold;
  display: block;
  margin-bottom: 12rpx;
}
.condition-text {
  font-size: 26rpx;
  color: rgba(255, 255, 255, 0.85);
}

/* Result card */
.result-card {
  background-color: #fff;
  border-radius: 24rpx;
  padding: 30rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 4rpx 20rpx rgba(26, 95, 74, 0.06);
  border: 1rpx solid #f0ebe3;
  transition: transform 0.25s ease;
}
.result-card:active {
  transform: scale(0.98);
}
.card-title {
  font-size: 30rpx;
  font-weight: bold;
  color: #1a5f4a;
  margin-bottom: 16rpx;
  display: block;
}
.card-content {
  font-size: 26rpx;
  color: #5a6b7b;
  line-height: 1.8;
}

/* Advice list */
.advice-list {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}
.advice-item {
  display: flex;
  align-items: flex-start;
}
.advice-bullet {
  font-size: 28rpx;
  color: #c9a66b;
  margin-right: 12rpx;
  line-height: 1.8;
}
.advice-text {
  font-size: 26rpx;
  color: #5a6b7b;
  line-height: 1.8;
  flex: 1;
}

/* Feature tags */
.feature-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}
.feature-tag {
  font-size: 24rpx;
  color: #1a5f4a;
  background-color: #f8f5f0;
  padding: 10rpx 24rpx;
  border-radius: 24rpx;
  border: 1rpx solid #e8d5b0;
}
</style>
