<template>
  <view class="u-page">
    <view class="personal">
      <view class="personal-main">
         <u-avatar :src="userInfo.sex==='男'?'https://codefut.cn/img/face-tongue/boy.png':'https://codefut.cn/img/face-tongue/girl.png'" mode="square" size="60" class="u-avatar"></u-avatar>
        <view class="personal-info">
          <view style="font-size: 25px"><u--text mode="phone" :text="userInfo.phone" format="encrypt"></u--text>
            </view>
        </view>
      </view>
    </view>
    
    <!-- 功能入口列表 -->
    <view class="n-p" v-for="(item,index) in list" :key="index" hover-class="hover-class" @click="onClick(item)">
      <view style="position: relative">
        <view class="p-left">
          <u-icon :name="item.icon" size="20" color="#757575"></u-icon>
        </view>
      </view>
      <view class="p-right">
        <view class="p-right-main">
          <view class="p-right-main-name">{{item.name}}</view>
        </view>
        <view class="lfet-a">
          <view style="position: relative">
          </view>
          <u-icon name="arrow-right" size="30" class="p-right-icon"></u-icon>
        </view>
      </view>
    </view>

    <!-- 最近诊断记录 -->
    <view class="history-section" v-if="diagnosisHistory.length > 0">
      <view class="section-title">最近诊断记录</view>
      <view class="history-list">
        <view class="history-item" v-for="(record, index) in diagnosisHistory" :key="record.id" @click="viewRecordDetail(record.id)">
          <view class="history-left">
            <view class="history-type" :class="getTypeClass(record.module_type)">{{getTypeName(record.module_type)}}</view>
            <view class="history-info">
              <text class="history-date">{{formatDate(record.created_at)}}</text>
              <text class="history-result" v-if="record.physique_name">{{record.physique_name}}</text>
            </view>
          </view>
          <view class="history-right">
            <text class="history-score" v-if="record.score">{{record.score}}分</text>
            <u-icon name="arrow-right" size="24" color="#999"></u-icon>
          </view>
        </view>
      </view>
    </view>

    <view class="" style="width: 90%;margin: 0 auto;margin-top: 200rpx;">
      <u-button type="primary" text="登出" @click="logout"></u-button>
    </view>
  </view>
</template>

<script>
import Request from '../../util/request/request.js'
export default {
  data() {
    return {
      userInfo: {},
      recordId:0,
      wenjuanId:0,
      name:'',
      avatar: 'https://codefut.cn/img/face-tongue/boy.png',
      list: [{
        name: '诊断结果',
        id: 'order',
        icon: 'order',
        iconBackground: '#33696c',
      },
        {
          name: '问卷结果',
          id: 'question',
          icon: 'info-circle',
          iconBackground: '#833456',
        }, {
          name: '密码修改',
          id: 'changepwd',
          icon: 'lock-open',
          iconBackground: '#3b2021',
        },
      ],
      diagnosisHistory: []
    }
  },
  onShow() {
    this.getUserInfo();
    this.getDiagnosisHistory();
  },
  methods: {
    onClick(item) {
      console.log(item)
      if (item.id === 'order') {
        uni.navigateTo({
          url: '../result/result?recordId='+this.recordId
        })
      }
      if (item.id === 'question') {
        uni.navigateTo({
          url: '../test-result/test-result?recordId='+this.wenjuanId
        })
      }
      if (item.id === 'changepwd') {
        uni.navigateTo({
          url: '../forget-password/forget-password'
        })
      }
    },
    getUserInfo() {
      this.userInfo = uni.getStorageSync('userInfo');
      console.log('userInfo:', uni.getStorageSync('userInfo'));
      if(!this.userInfo){
        uni.navigateTo({
          url: '/pages/login/login'
        });
        return
      }
      Request.post('/tongue/user/userInfo?userId='+ this.userInfo.id,{},
          (res) => {
            if (res.bizcode === 10000) {
                this.recordId=res.data.recordId;
              this.wenjuanId=res.data.wenjuanId;
            }
          }, (res) => {})
    },
    // 获取诊断历史记录
    getDiagnosisHistory() {
      this.userInfo = uni.getStorageSync('userInfo');
      if(!this.userInfo) return;
      
      Request.get('/tongue/diagnosis/history', {},
        (res) => {
          if (res.bizcode === 10000) {
            this.diagnosisHistory = res.data || [];
          }
        },
        (err) => {
          console.log('获取诊断历史失败:', err);
        }
      );
    },
    // 查看记录详情
    viewRecordDetail(recordId) {
      uni.navigateTo({
        url: '../result/result?recordId=' + recordId
      });
    },
    // 获取诊断类型名称
    getTypeName(moduleType) {
      const typeMap = {
        'tongue': '舌诊',
        'eye': '眼诊',
        'face': '面诊',
        'hand': '手诊',
        'voice': '语音',
        'wenjuan': '问卷'
      };
      return typeMap[moduleType] || moduleType || '诊断';
    },
    // 获取诊断类型样式类
    getTypeClass(moduleType) {
      const classMap = {
        'tongue': 'type-tongue',
        'eye': 'type-eye',
        'face': 'type-face',
        'hand': 'type-hand',
        'voice': 'type-voice',
        'wenjuan': 'type-wenjuan'
      };
      return classMap[moduleType] || 'type-default';
    },
    // 格式化日期
    formatDate(dateStr) {
      if(!dateStr) return '';
      const date = new Date(dateStr);
      return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')} ${String(date.getHours()).padStart(2,'0')}:${String(date.getMinutes()).padStart(2,'0')}`;
    },
    logout() {
      uni.removeStorageSync('userInfo')
      uni.removeStorageSync('token')
      uni.navigateTo({
        url: '../login/login'
      })
    }
  }
}
</script>

<style>
page {
  background-color: #f8f5f0;
}

.personal {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 40rpx 30rpx 50rpx;
  margin: 30rpx 30rpx 0;
  background: linear-gradient(135deg, #1a5f4a 0%, #2d8a6e 100%);
  border-radius: 28rpx;
  box-shadow: 0 8rpx 28rpx rgba(26, 95, 74, 0.2);
  position: relative;
  overflow: hidden;
}

.personal::after {
  content: '';
  position: absolute;
  top: -50%;
  right: -15%;
  width: 240rpx;
  height: 240rpx;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.08);
  pointer-events: none;
}

.personal-main {
  display: flex;
  align-items: center;
  position: relative;
  z-index: 1;
}

.personal-info {
  display: flex;
  flex-direction: column;
}

.personal-info ::v-deep .u-text {
  color: #fff !important;
}

.u-avatar {
  margin-right: 30rpx;
  border: 4rpx solid rgba(255, 255, 255, 0.3);
  border-radius: 16rpx !important;
  overflow: hidden;
}

.navbar-right {
  padding: 0 40rpx;
}

.navbar-right-icon {
  margin-left: 50rpx;
}

.hover-class {
  background-color: rgba(26, 95, 74, 0.04);
}

.n-p {
  display: flex;
  align-items: center;
  background-color: #ffffff;
  margin: 0 30rpx 24rpx;
  border-radius: 20rpx;
  box-shadow: 0 4rpx 16rpx rgba(26, 95, 74, 0.05);
  border: 1rpx solid #f0ebe3;
  transition: transform 0.25s ease;
  overflow: hidden;
}

.n-p:active {
  transform: scale(0.97);
}

.p-right-icon {
  padding: 0 40rpx;
  color: #c9a66b !important;
}

.p-left {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 72rpx;
  height: 72rpx;
  padding: 10rpx;
  margin: 20rpx;
  color: #FFFFFF;
  border-radius: 18rpx;
  background: linear-gradient(135deg, #1a5f4a 0%, #2d8a6e 100%) !important;
}

.p-right {
  height: 100rpx;
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-right: 10rpx;
}

.p-right-main {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.p-right-main-name {
  font-size: 32rpx;
  font-weight: 600;
  color: #2c3e50;
}

.p-right-main-time {
  margin-right: 20rpx;
  font-size: 24rpx;
  color: #9d9d9d;
}

/* 历史记录区域样式 */
.history-section {
  margin: 30rpx 30rpx 0;
}

.section-title {
  font-size: 32rpx;
  font-weight: bold;
  color: #2c3e50;
  margin-bottom: 20rpx;
  padding-left: 20rpx;
  border-left: 8rpx solid #1a5f4a;
  border-radius: 4rpx;
}

.history-list {
  background-color: #ffffff;
  border-radius: 24rpx;
  overflow: hidden;
  box-shadow: 0 4rpx 20rpx rgba(26, 95, 74, 0.06);
  border: 1rpx solid #f0ebe3;
}

.history-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 28rpx 30rpx;
  border-bottom: 1rpx solid #f5f0e8;
  transition: background-color 0.25s ease;
}

.history-item:active {
  background-color: rgba(26, 95, 74, 0.04);
}

.history-item:last-child {
  border-bottom: none;
}

.history-left {
  display: flex;
  align-items: center;
  flex: 1;
}

.history-type {
  font-size: 24rpx;
  padding: 10rpx 18rpx;
  border-radius: 10rpx;
  margin-right: 20rpx;
  font-weight: 500;
  min-width: 80rpx;
  text-align: center;
}

.type-tongue { background-color: #e6f7ff; color: #1890ff; }
.type-eye { background-color: #fff7e6; color: #fa8c16; }
.type-face { background-color: #f6ffed; color: #52c41a; }
.type-hand { background-color: #fff0f6; color: #eb2f96; }
.type-voice { background-color: #f9f0ff; color: #722ed1; }
.type-wenjuan { background-color: #fff2e8; color: #fa541c; }
.type-default { background-color: #f5f5f5; color: #666; }

.history-info {
  display: flex;
  flex-direction: column;
}

.history-date {
  font-size: 24rpx;
  color: #95a5a6;
  margin-bottom: 8rpx;
}

.history-result {
  font-size: 28rpx;
  color: #2c3e50;
  font-weight: 500;
}

.history-right {
  display: flex;
  align-items: center;
}

.history-score {
  font-size: 32rpx;
  color: #1a5f4a;
  font-weight: bold;
  margin-right: 16rpx;
  padding: 4rpx 16rpx;
  background: #eef7f4;
  border-radius: 20rpx;
}

/* 登出按钮自定义 */
.u-page ::v-deep .u-button--primary {
  background: linear-gradient(135deg, #1a5f4a 0%, #2d8a6e 100%) !important;
  border-radius: 48rpx !important;
  box-shadow: 0 8rpx 24rpx rgba(26, 95, 74, 0.25) !important;
  transition: all 0.25s ease !important;
}

.u-page ::v-deep .u-button--primary:active {
  transform: scale(0.97) !important;
  opacity: 0.95 !important;
  box-shadow: 0 4rpx 12rpx rgba(26, 95, 74, 0.2) !important;
}
</style>
