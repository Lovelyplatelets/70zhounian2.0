<template>
  <div class="login-page">
    <el-card class="login-card">
      <div class="login-header">
        <h2>七十年主题公�?· 管理�?/h2>
        <p>请使用审�?核销账号登录</p>
      </div>
      <el-form :model="form" label-position="top" @submit.prevent>
        <el-form-item label="账号">
          <el-input v-model="form.account" placeholder="请输入账�? />
        </el-form-item>
        <el-form-item label="密码">
          <el-input v-model="form.password" show-password placeholder="请输入密�? />
        </el-form-item>
        <el-button type="primary" round block :loading="loading" @click="handleLogin">
          登录
        </el-button>
      </el-form>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';\nimport { ElMessage } from 'element-plus';
import { useRouter } from 'vue-router';
import { useUserStore } from '../../store/user';

const store = useUserStore();
const router = useRouter();
const form = reactive({ account: '', password: '' });
const loading = ref(false);

async function handleLogin() {
  if (!form.account || !form.password) {
    ElMessage.error('请输入账号和密码');
    return;
  }
  loading.value = true;
  try {
    await store.login(form.account, form.password);
    router.push('/audit');
  } catch (error: any) {
    ElMessage.error(error.message || '登录失败');
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #111c44, #1d4ed8);
  padding: 24px;
}
.login-card {
  width: 420px;
  border-radius: 24px;
}
.login-header {
  margin-bottom: 24px;
}
.login-header h2 {
  margin: 0 0 8px;
}
.login-header p {
  margin: 0;
  color: #64748b;
}
</style>
