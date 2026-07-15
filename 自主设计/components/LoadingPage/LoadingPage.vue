<template>
  <view class="loading-page">
    <image class="loading-icon" src="https://www.codefut.cn/wenjuan/loading.gif"></image>
  </view>
</template>

<script>
export default {
  name: 'LoadingPage'
};
</script>

<style scoped>
.loading-page {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: #fff;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.loading-icon {
  width: 150px;
  height: 150px;
  margin-bottom: 20px;
}

.loading-text {
  font-size: 16px;
  color: #00b26a;
}
</style>
