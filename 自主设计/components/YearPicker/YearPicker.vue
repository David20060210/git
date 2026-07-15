<template>
  <view class="year-picker">
    <picker :range="years" @change="onChange" mode="selector">
      <view class="selected-year">
        {{ selectedYear || '选择年龄' }}
      </view>
    </picker>
  </view>
</template>

<script>
export default {
  data() {
    return {
      years: [],
      selectedYear: ''
    };
  },
  created() {
    this.generateYears();
  },
  methods: {
    generateYears() {
      const currentYear = new Date().getFullYear();
      for (let i = 1; i <= 100; i++) {
        this.years.push(i + '岁');
      }
    },
    onChange(event) {
      const year = this.years[event.detail.value];
      this.selectedYear = year;
      // 只返回数字部分
      this.$emit('change', parseInt(year));
    }
  }
};
</script>

<style scoped>
.year-picker {
  width: 100px;
}

.selected-year {
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
  background-color: #f5f5f5;
  color: #333;
  text-align: center;
  font-size: 14px;
}
</style>

