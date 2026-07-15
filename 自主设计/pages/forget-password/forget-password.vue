<template>
    <view class="forget-password">
        <view class="header">
            <text class="back" @tap="goBack">返回</text>
            <text class="title">忘记密码</text>
        </view>
        
        <view class="form">
            <view class="form-item">
                <text class="label">手机号</text>
                <input 
                    type="number"
                    v-model="form.phone"
                    maxlength="11"
                    placeholder="请输入手机号"
                    :placeholder-style="placeholderStyle"
                />
            </view>
            
            <view class="form-item verify">
                <text class="label">验证码</text>
                <input 
                    type="number"
                    v-model="form.verifyCode"
                    maxlength="6"
                    placeholder="请输入验证码"
                    :placeholder-style="placeholderStyle"
                />
                <text 
                    class="verify-btn"
                    :class="{ disabled: counting }"
                    @tap="getVerifyCode"
                >{{ counting ? `${counter}s` : '获取验证码' }}</text>
            </view>
            
            <view class="form-item">
                <text class="label">新密码</text>
                <input 
                    type="password"
                    v-model="form.password"
                    placeholder="请输入新密码"
                    :placeholder-style="placeholderStyle"
                />
            </view>
            
            <view class="form-item">
                <text class="label">确认密码</text>
                <input 
                    type="password"
                    v-model="form.confirmPassword"
                    placeholder="请再次输入新密码"
                    :placeholder-style="placeholderStyle"
                />
            </view>
            
            <button class="submit-btn" @tap="handleSubmit">重置密码</button>
        </view>
    </view>
</template>

<script>
export default {
    data() {
        return {
            form: {
                phone: '',
                verifyCode: '',
                password: '',
                confirmPassword: ''
            },
            counting: false,
            counter: 60,
            placeholderStyle: 'color: #bbb; font-size: 28rpx;'
        }
    },
    methods: {
        goBack() {
            uni.navigateBack()
        },
        
        getVerifyCode() {
            if (this.counting) return
            
            if (!this.form.phone) {
                uni.showToast({
                    title: '请输入手机号',
                    icon: 'none'
                })
                return
            }
            
            if (!/^1[3-9]\d{9}$/.test(this.form.phone)) {
                uni.showToast({
                    title: '手机号格式不正确',
                    icon: 'none'
                })
                return
            }
            
            this.counting = true
            this.counter = 60
            const timer = setInterval(() => {
                this.counter--
                if (this.counter <= 0) {
                    clearInterval(timer)
                    this.counting = false
                }
            }, 1000)
            
            uni.showToast({
                title: '验证码已发送',
                icon: 'success'
            })
        },
        
        handleSubmit() {
            if (!this.form.phone || !this.form.verifyCode || 
                !this.form.password || !this.form.confirmPassword) {
                uni.showToast({
                    title: '请填写完整信息',
                    icon: 'none'
                })
                return
            }
            
            if (this.form.password !== this.form.confirmPassword) {
                uni.showToast({
                    title: '两次密码不一致',
                    icon: 'none'
                })
                return
            }
            
            uni.showToast({
                title: '密码重置成功',
                icon: 'success',
                duration: 2000,
                success: () => {
                    setTimeout(() => {
                        uni.navigateBack()
                    }, 2000)
                }
            })
        }
    }
}
</script>

<style lang="scss" scoped>
.forget-password {
    min-height: 100vh;
    background: linear-gradient(180deg, #f8f5f0 0%, #eef7f4 100%);
    padding: 40rpx;
}

.header {
    position: relative;
    text-align: center;
    margin-bottom: 80rpx;
    padding-top: 20rpx;
    
    .back {
        position: absolute;
        left: 0;
        top: 50%;
        transform: translateY(-50%);
        font-size: 28rpx;
        color: #1a5f4a;
        font-weight: 500;
        padding: 10rpx 20rpx;
        transition: all 0.25s ease;
        
        &:active {
            opacity: 0.7;
            transform: translateY(-50%) scale(0.95);
        }
    }
    
    .title {
        font-size: 36rpx;
        font-weight: 600;
        color: #2c3e50;
    }
}

.form {
    .form-item {
        margin-bottom: 36rpx;
        
        .label {
            font-size: 28rpx;
            color: #2c3e50;
            margin-bottom: 16rpx;
            display: block;
            font-weight: 500;
        }
        
        input {
            height: 96rpx;
            background: #fff;
            border-radius: 20rpx;
            padding: 0 32rpx;
            font-size: 30rpx;
            color: #2c3e50;
            border: 1rpx solid #e8e0d5;
            transition: all 0.25s ease;
            
            &:focus {
                border-color: #1a5f4a;
                box-shadow: 0 0 0 4rpx rgba(26, 95, 74, 0.08);
            }
        }
        
        &.verify {
            position: relative;
            
            input {
                padding-right: 200rpx;
            }
            
            .verify-btn {
                position: absolute;
                right: 12rpx;
                top: 50%;
                transform: translateY(-35%);
                font-size: 24rpx;
                color: #1a5f4a;
                background: #eef7f4;
                padding: 14rpx 26rpx;
                border-radius: 30rpx;
                border: 1rpx solid #d8ece5;
                font-weight: 500;
                transition: all 0.25s ease;
                
                &:active {
                    transform: translateY(-35%) scale(0.95);
                    opacity: 0.9;
                }
                
                &.disabled {
                    color: #95a5a6;
                    background: #f5f5f0;
                    border-color: #e8e0d5;
                }
            }
        }
    }
}

.submit-btn {
    width: 100%;
    height: 96rpx;
    line-height: 96rpx;
    background: linear-gradient(135deg, #1a5f4a 0%, #2d8a6e 100%);
    color: #fff;
    font-size: 34rpx;
    font-weight: 600;
    border-radius: 48rpx;
    margin-top: 60rpx;
    box-shadow: 0 8rpx 24rpx rgba(26, 95, 74, 0.25);
    transition: all 0.25s ease;
    
    &:active {
        transform: scale(0.97);
        opacity: 0.95;
        box-shadow: 0 4rpx 12rpx rgba(26, 95, 74, 0.2);
    }
}

.input-placeholder {
    color: #95a5a6;
    font-size: 28rpx;
}
</style>
