// request.js - 统一请求工具
// 当前指向本地后端（8990端口）
// 如需切换线上，改为：requestUrl: 'https://www.codefut.cn/ysapp-prod'

const ports = {
  requestUrl: 'http://localhost:8990'
  // requestUrl: 'https://www.codefut.cn/ysapp-prod'
}

const post = (url, data, successCallBack, failCallback) => {
  console.log('请求url:' + url)
  console.log('请求参数:' + JSON.stringify(data))
  let token = uni.getStorageSync('token');
  uni.request({
    url: ports.requestUrl + url,
    method: 'post',
    data: data,
    header: {
      'content-type': 'application/json',
      'Authorization': token ? 'Bearer ' + token : '',
      'X-Yunshang-Token': token,
    },
    success: res => {
      console.log('响应:', res.statusCode, res.data)
      if (res.statusCode === 200) {
        if (res.data.bizcode == 2006 || res.data.bizcode == 401 || res.data.bizcode == 403) {
          uni.showToast({ title: '会话失效，请重新登录', icon: 'none', duration: 1000 })
          setTimeout(() => {
            uni.navigateTo({ url: '../login/login' })
          }, 1000)
        } else {
          successCallBack(res.data);
        }
      } else {
        toast('请求出现异常')
        if (failCallback) failCallback(res);
      }
    },
    fail: res => {
      console.log('请求失败', res)
      toast('网络请求异常，请检查后端服务是否启动')
      if (failCallback) failCallback(res);
    }
  })
}

const get = (url, successCallBack, failCallback) => {
  let token = uni.getStorageSync('token');
  uni.request({
    url: ports.requestUrl + url,
    method: 'get',
    header: {
      'Authorization': token ? 'Bearer ' + token : '',
      'X-Yunshang-Token': token,
    },
    success: res => {
      if (res.statusCode === 200) {
        if (res.data.bizcode == 2006 || res.data.bizcode == 401 || res.data.bizcode == 403) {
          uni.showToast({ title: '会话失效，请重新登录', icon: 'none', duration: 1000 })
          setTimeout(() => {
            uni.navigateTo({ url: '../login/login' })
          }, 1000)
        } else {
          successCallBack(res.data);
        }
      } else {
        toast('请求出现异常')
        if (failCallback) failCallback(res);
      }
    },
    fail: res => {
      console.log('请求失败', res)
      toast('网络请求异常')
      if (failCallback) failCallback(res);
    }
  })
}

const toast = (msg) => {
  uni.showToast({ icon: 'none', title: msg, duration: 2000 });
}

export default {
  ports,
  post,
  get,
  toast
}
