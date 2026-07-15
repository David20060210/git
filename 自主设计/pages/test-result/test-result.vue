<template>
  <view>
  <view class="container" v-if="!empty">
    <!-- 头部Logo -->
    <view class="toplogoBox">
<!--      <image src="https://www.codefut.cn/wenjuan/wenjuan_icon.png" class="toplogo"></image>-->
      <image src="https://www.codefut.cn/wenjuan/tips.png" class="toprightimg"></image>
    </view>

    <!-- 标题与体质图标 -->
    <view class="hf-home-title-conent">
      <view class="hf-home-title-conent-title">
        <image :src="wenjuanResult.picUrl"  style="height: 77px"/>
      </view>

      <!-- 兼有体质提示 -->
      <view class="hf-home-top-tizhi">
      <view class="jianyoutizhi">
        <view class="jianyoutizhibox">
          <text class="jianyoutizhitext">兼有体质</text>
          <text class="jianyoutizhilist">{{ wenjuanResult.jianyou_str }}</text>
        </view>
      </view>
      </view>
    </view>

    <!-- 柱状图 -->
    <view class="hf-home-title-chart">
      <view class="hf-home-title-chart-tu">
        <view v-for="(score, index) in scoreResult" :key="index" class="hf-home-title-chart-item">
          <view class="hf-home-title-chart-zhu-bag" :style="{ height: 100-(score.score) + 'px' }"></view>
          <view :class="['hf-home-title-chart-zhu', { 'zhu-color1': score.active }]" :style="{ height: score.score + 'px' }"></view>
          <view class="hf-home-title-chart-zi">{{ score.label }}</view>
        </view>
<!--        <div class="panding">-->
<!--          <span>判定</span>-->
<!--        </div>-->
      </view>
    </view>

    <!-- 测评分数 -->
    <view class="ceshibox">
      <view class="ceshiWrapss">
        <view class="ceshipingfen">
          <span class="ceshifenshu">{{ wenjuanResult.test_score }}</span>
          <span class="fenshu">分</span>
        </view>
        <div class="ceshiyouxiu">
          <span>你的体质在 {{ wenjuanResult.ageGroup }} 岁的{{wenjuanResult.gender}}性中,
            <span style="color: #d9534f;  font-weight: 500;">优于{{ wenjuanResult.win_over_people_rate }}%</span>的人。
          </span>
        </div>
      </view>
      <div class="hf-home-title-chart-bottom-content">
        {{ wenjuanResult.description }}
      </div>
    </view>

    <!-- 定位信息 -->
    <div class="dingwei">
      <div class="hf-home-title-chart-bottom-div">本测试来自中华中医药学会颁布的国家标准</div>
    </div>

    <!-- 问答列表 -->
    <view class="result-list">
      <view v-for="(faq, index) in wenjuanResult.explain" :key="index" class="result-list-items">
        <view class="result-list-item-title flexrow" @click="toggleFAQ(index)">
          <text class="wentiindex">{{ index + 1 }}</text>
          <text class="list-item-title-txt">{{ faq.title }}</text>
        </view>
        <div v-if="faq.status" class="result-list-item-content">
          <div v-for="(ans, idx) in faq.content[0].content" :key="idx" class="list-item-content-item flexrow">
            <rich-text :nodes="ans" class="list-item-content-item-txt"></rich-text>
          </div>
        </div>
      </view>
      <view  class="result-list-items">
        <view class="result-list-item-title flexrow" @click="toggleAd()">
          <text class="wentiindex">{{ wenjuanResult.explain.length + 1 }}</text>
          <text class="list-item-title-txt">{{wenjuanResult.tizhi_name}}日常建议</text>
        </view>
        <view v-if="adSstatus" class="tablebox">
          <ul class="tablebox_hearder">
            <li  :class="['tab_li', { 'li_current': activeIndex === index }]" v-for="(ad,index) in content_blocks" :key="index" @click="clickAd(index)">
              {{ ad.group_title}}</li>
          </ul>
          <view >
            <view  class="count"  v-for="bb in content_blocks_list" v-if="content_blocks_list.length>1">
              <rich-text v-html="bb.content"></rich-text>
            </view>
            <view  class="count"  v-for="bb in content_blocks_list" v-if="content_blocks_list.length==1">
              <view style="font-weight: 900;">{{bb.content}}</view>
              <view style="margin-top: 10px">{{bb.description}}</view>
            </view>
        </view>
      </view>
    </view>

    <!-- 节气调理指南 -->
    <view class="lingqudao">
      <div class="lingtop">
        <p style=" font-size: 16px;font-weight: 900;">免费领取节气调理指南</p>
        <span style="font-size: 12px;line-height: 40px">微信关注体质调理公众号，马上领取</span>
      </div>
      <div class="lingbottom">
        <div class="lingbottomleft">
          <b>如何关注公众号？</b>
          <p>1.截图保存二维码，微信扫一扫识别</p>
          <p>2.微信搜索“体质调理”，关注公众号</p>
        </div>
        <div class="lingbottomright">
          <image src="https://www.codefut.cn/wenjuan/qrcode.jpg" mode="aspectFit" />
        </div>
      </div>
    </view>

      <view class="tebingzhi-tips" >
        <view class="tips-content">
          <span style="width: 59px;height: 1px; background: #1a5f4a;"></span>
          <text class="tips-text">我是{{bodyTypeMain}}质，该怎么办？</text>
          <span style="width: 59px;height: 1px; background: #1a5f4a;"></span>
        </view>
        <button class="lingqu-btn" open-type="contact">领取节气调理指南</button>
      </view>
    <view class="reTestssss" @click="reTest">
      重新测试
    </view>

    <!-- 底部版权 -->
    <view class="bottomtext">
      体质调理，为超过 4000 万用户提供了个性化健康定制服务，成立 14 年，是国内领先的健康服务平台。
    </view>
  </view>
  </view>
  <view v-if="empty"><o-empty /></view>
  </view>
</template>

<script>
import Request from "../../util/request/request";

export default {
  data() {
    return {
      userInfo:{},
      bodyTypeMain:'',
      wenjuanResult:{},
      scoreResult:[],
      content_blocks:[],
      content_blocks_list:[],
      activeIndex: 0,
      resultScore: 25,
      betterPercent: 15,
      chartBottomText: "气郁体质就是体内的气郁结不通，疏肝行气是重点。",
      adSstatus: false,
      empty: true
    };
  },
  onLoad: function(options) {

    Request.post('/tongue/wenjuan/getUserBodyInfoById?recordId='+options.recordId ,{},
        (res) => {
          if (res.bizcode === 10000) {
            this.empty = false
            if(res.data&&res.data.wenjuanResult){
              console.log(JSON.parse(res.data.wenjuanResult))
              let scoreResult=JSON.parse(res.data.score);
              this.bodyTypeMain=res.data.bodyTypeMain;
              this.scoreResult = scoreResult
                  .filter(item => item.label !== '平和')  // 剔除“平和质”
                  .map(item => ({
                    ...item,
                    active: item.label === res.data.bodyTypeMain  // 标记主体质
                  }));
              this.wenjuanResult=JSON.parse(res.data.wenjuanResult)
              this.wenjuanResult.explain=JSON.parse(this.wenjuanResult.explain)
              this.content_blocks = JSON.parse(this.wenjuanResult.solarterm_info).content_blocks
              this.content_blocks_list=this.content_blocks[0].lists//默认第一个
              console.log(this.content_blocks_list)
            }else{
              this.reTest()
            }
          }
        }, (res) => {})
  },
  methods: {
    toggleAd(){
      if(this.adSstatus){
        this.adSstatus=false
      }else{
        this.adSstatus=true
      }
    },
    clickAd(index){
      console.log(index)
      this.activeIndex = index;
      this.content_blocks_list=this.content_blocks[index].lists
    },
    reTest(){
      uni.navigateTo({
        url: '/pages/test/test'
      });
    },
    toggleFAQ(index) {
      this.wenjuanResult.explain[index].status = !this.wenjuanResult.explain[index].status;
    }
  }
};
</script>

<style>
/* 主容器 */
.container {
  background: linear-gradient(180deg, #eef7f4 0%, #f8f5f0 60%, #f8f5f0 100%);
  min-height: 100vh;
  padding: 20px;
  box-sizing: border-box;
}

.tab_li {
  list-style: none;
  height: 40px;
  line-height: 40px;
  width: 20%;
  text-align: center;
  color: #2d8a6e;
  font-size: 14px;
  transition: all 0.25s ease;
}

.tab_li.li_current {
  color: #1a5f4a;
  font-weight: bold;
  border-bottom: 2px solid #c9a66b;
}

.tebingzhi-tips {
  margin-top: 20px;
  text-align: center;
}

.tips-content {
  display: flex;
  align-items: center;
  justify-content: center;
}

.tips-text {
  font-size: 16px;
  color: #1a5f4a;
  margin-left: 10px;
  margin-right: 10px;
  font-weight: bold;
}

.lingqu-btn {
  background: linear-gradient(135deg, #1a5f4a 0%, #2d8a6e 100%);
  color: #fff;
  border-radius: 45rpx;
  margin-top: 50px;
  width: 60%;
  height: 90rpx;
  line-height: 90rpx;
  font-size: 28rpx;
  box-shadow: 0 8rpx 24rpx rgba(26, 95, 74, 0.2);
  transition: all 0.25s ease;
}

.lingqu-btn::after {
  border: none;
}

.lingqu-btn:active {
  transform: scale(0.97);
  opacity: 0.9;
}

.tablebox_hearder {
  width: 96%;
  height: 40px;
  display: flex;
  -webkit-box-align: center;
  -ms-flex-align: center;
  align-items: center;
  margin-left: -4%;
  font-size: 14px;
  color: #2d8a6e;
  border-bottom: 1px solid #e8f7ef;
}

.result-list-items {
  position: relative;
  background: #fff;
  border-radius: 20rpx;
  margin-bottom: 16rpx;
  overflow: hidden;
  box-shadow: 0 4rpx 20rpx rgba(26, 95, 74, 0.06);
  border: 1rpx solid #f0ebe3;
  transition: transform 0.25s ease;
}

.result-list-items:active {
  transform: scale(0.97);
}

.tablebox {
  position: relative;
  background: #fff;
  border-radius: 20rpx;
  padding: 0 20rpx 20rpx;
}

.list-item-content-item {
  width: 650rpx;
  font-size: 14rpx;
  color: #333;
  margin-top: 20rpx;
}

.flexrow {
  display: flex;
}

.list-item-content-item-txt {
  width: 378px;
  background: #f8f5f0;
  border-radius: 12rpx;
  line-height: 2.0;
  padding: 10px 15px;
  font-size: 14px;
  color: #5a6b7b;
}

.reTestssss {
  color: #1a5f4a;
  font-size: 28rpx;
  text-align: center;
  margin-top: 20px;
  height: 90rpx;
  line-height: 90rpx;
  background: #fff;
  border-radius: 45rpx;
  width: 100%;
  box-shadow: 0 4rpx 20rpx rgba(26, 95, 74, 0.06);
  border: 1rpx solid #f0ebe3;
  transition: all 0.25s ease;
  text-decoration: none;
}

.reTestssss:active {
  transform: scale(0.97);
  opacity: 0.9;
}

.count {
  font-size: 14px;
  margin-top: 10px;
  padding: 10px 15px;
  -webkit-box-sizing: border-box;
  box-sizing: border-box;
  line-height: 20px;
  background: #f8f5f0;
  color: #5a6b7b;
  border-radius: 12rpx;
}

/* Logo 区域 */
.toplogoBox {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 10px 0;
}

.toprightimg {
  width: 400rpx;
  height: 50rpx;
  margin: 0 auto;
}

.hf-home-top-tizhi {
  width: 100%;
  display: flex;
  padding-bottom: 20rpx;
  border-bottom: 1px solid #e8d5b0;
  margin-bottom: 20px;
}

/* 体质图标与说明 */
.hf-home-title-conent {
  position: relative;
  width: 92%;
  margin-left: 4%;
  background: #fff;
  border-radius: 24rpx;
  padding: 24rpx;
  box-shadow: 0 4rpx 20rpx rgba(26, 95, 74, 0.06);
  border: 1rpx solid #f0ebe3;
}

.hf-home-title-conent-title {
  width: 156px;
  margin: 0 auto;
  height: 77px;
  padding: 20px 0 30px;
}

.hf-home-title-conent-title image {
  width: 100%;
  border-radius: 16rpx;
}

.jianyoutizhi {
  margin-top: 10px;
}

.jianyoutizhibox {
  display: flex;
  align-items: flex-start;
}

.jianyoutizhitext {
  font-size: 14px;
  width: 65px;
  height: 45px;
  border: 1px solid #e8d5b0;
  color: #2d8a6e;
  text-align: center;
  line-height: 17px;
  padding: 4px;
  margin-right: 10px;
  border-radius: 8rpx;
  background: #eef7f4;
  flex-shrink: 0;
}

.jianyoutizhilist {
  font-size: 12px;
  color: #666;
  line-height: 1.6;
}

.dingwei {
  width: 55%;
  height: auto;
  position: relative;
  -webkit-box-pack: justify;
  -ms-flex-pack: justify;
  justify-content: space-between;
  padding-left: 15px;
  margin: 20px 0 10px;
}

.hf-home-title-chart-bottom-div {
  text-align: center;
  color: #999;
  font-size: 10px;
  font-family: STFangsong;
  font-weight: 500;
  padding-bottom: 2px;
  border-bottom: 1px solid #999;
  margin-top: 5px;
}

.hf-home-title-chart-bottom-content {
  width: 100%;
  margin-top: 15px;
  font-size: 14px;
  color: #1a5f4a;
  font-weight: 900;
  line-height: 20px;
  font-family: STFangsong;
}

/* 柱状图 */
.hf-home-title-chart {
  margin-top: 20px;
  background: #fff;
  border-radius: 24rpx;
  padding: 24rpx;
  box-shadow: 0 4rpx 20rpx rgba(26, 95, 74, 0.06);
  border: 1rpx solid #f0ebe3;
}

.hf-home-title-chart-item {
  display: inline-block;
  text-align: center;
  width: 10%;
  margin-right: 2%;
}

.hf-home-title-chart-zhu-bag {
  height: 100px;
  background: #f8f5f0;
  border-radius: 5px;
}

.hf-home-title-chart-zhu {
  position: relative;
  top: 0;
  width: 100%;
  background-color: #2d8a6e;
  transition: all 0.3s ease-in-out;
  border-radius: 5px 5px 0 0;
}

.zhu-color1 {
  background-color: #c9a66b;
}

.hf-home-title-chart-zi {
  font-size: 12px;
  margin-top: 5px;
  color: #5a6b7b;
}

.panding {
  text-align: center;
  margin-top: 10px;
}

/* 分数展示 */
.ceshibox {
  margin-top: 20px;
  width: 92%;
  background: #fff;
  border-radius: 24rpx;
  padding: 15px;
  box-shadow: 0 4rpx 20rpx rgba(26, 95, 74, 0.06);
  border: 1rpx solid #f0ebe3;
}

.ceshiWrapss {
  display: flex;
  align-items: center;
  padding: 10px;
  border-radius: 10px;
  border-bottom: 1px dashed #e8d5b0;
}

.ceshipingfen {
  font-size: 24px;
  font-weight: bold;
  width: 65px;
  height: 39px;
  background: #eef7f4;
  border: 1px solid #e8d5b0;
  border-radius: 12rpx;
  color: #1a5f4a;
  display: flex;
  justify-content: center;
  align-items: center;
}

.ceshiyouxiu {
  margin-top: 0;
  font-size: 14px;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 500;
  margin-left: 10px;
  color: #5a6b7b;
}

.fenshu {
  font-size: 16px;
}

/* FAQ 问答折叠 */
.result-list {
  margin-top: 20px;
}

.result-list-item-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background-color: #fbf9f5;
  padding: 20rpx 24rpx;
  border-radius: 20rpx 20rpx 0 0;
  width: 100%;
  height: 80rpx;
  -webkit-box-align: center;
  -ms-flex-align: center;
  align-items: center;
  -webkit-box-pack: justify;
  -ms-flex-pack: justify;
  justify-content: space-between;
  font-size: 16px;
  color: #1a5f4a;
  box-sizing: border-box;
  transition: all 0.25s ease;
}

.result-list-item-title:active {
  opacity: 0.85;
}

.wentiindex {
  font-size: 16px;
  margin-right: 10px;
  color: #c9a66b;
  font-weight: bold;
}

.list-item-title-txt {
  flex: 1;
  padding-left: 18rpx;
  font-family: STFangsong;
  font-weight: 900;
}

.list-item-title-down {
  width: 16px;
  height: 16px;
}

.result-list-item-content {
  margin-top: 10px;
  padding: 10px;
  background-color: #fff;
  border-left: 4px solid #c9a66b;
  margin-bottom: 10px;
  border-radius: 0 12rpx 12rpx 0;
}

/* 底部按钮 */
.btns {
  margin-top: 30px;
  text-align: center;
}

.chickNumberPops {
  background: linear-gradient(135deg, #1a5f4a 0%, #2d8a6e 100%);
  color: white;
  padding: 15px;
  border-radius: 45rpx;
  font-size: 16px;
  box-shadow: 0 8rpx 24rpx rgba(26, 95, 74, 0.2);
}

/* 节气调理指南 */
.lingqudao {
  width: 335px;
  height: 210px;
  background: #fff;
  border: 1px solid #e8d5b0;
  border-radius: 24rpx;
  margin: 0 auto;
  margin-top: 24rpx;
  overflow: hidden;
  box-shadow: 0 4rpx 20rpx rgba(26, 95, 74, 0.06);
}

.lingtop {
  height: 76px;
  background: linear-gradient(135deg, #1a5f4a 0%, #2d8a6e 100%);
  border: 1px solid #1a5f4a;
  border-radius: 24rpx 24rpx 0 0;
  color: #fff;
  padding: 0 20px;
  padding-top: 20px;
}

.lingbottom {
  height: 134px;
  display: flex;
  margin-top: 10px;
  padding: 20px;
}

.lingbottomleft {
  flex: 1;
  color: #2d8a6e;
  font-size: 12px;
  line-height: 20px;
}

.lingbottomleft b {
  color: #1a5f4a;
  display: block;
  margin-bottom: 8px;
}

.lingbottomright image {
  width: 80px;
  height: 80px;
  border-radius: 12rpx;
}

/* 版权信息 */
.bottomtext {
  font-size: 12px;
  color: #95a5a6;
  margin-bottom: 100px;
  padding: 0 30px 0 35px;
  padding-left: 0;
  line-height: 18px;
  text-align: left;
}
</style>
