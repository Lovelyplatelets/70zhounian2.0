<template>
  <div class="shell">
    <aside class="shell-sidebar">
      <h1>主题公交</h1>
      <el-menu :default-active="route.path" router class="shell-menu">
        <el-menu-item index="/audit">审核台</el-menu-item>
        <el-menu-item index="/redeem">核销台</el-menu-item>
        <el-menu-item index="/ops">配置台</el-menu-item>
      </el-menu>
      <div class="shell-user" v-if="store.profile">
        <p>{{ store.profile.nickName }}</p>
        <small>{{ store.profile.roles.join(', ') }}</small>
        <el-button size="small" @click="handleLogout">退出</el-button>
      </div>
    </aside>
    <main class="shell-content">
      <slot />
    </main>
  </div>
</template>

<script setup lang="ts">
import { useRouter, useRoute } from 'vue-router';
import { ElMessageBox } from 'element-plus';
import { useUserStore } from '../store/user';

const router = useRouter();
const route = useRoute();
const store = useUserStore();

function handleLogout() {
  ElMessageBox.confirm('确定要退出当前账号吗？', '提示', {
    type: 'warning',
  })
    .then(() => {
      store.logout();
      router.push({ name: 'login' });
    })
    .catch(() => {});
}
</script>

<style scoped>
.shell {
  display: flex;
  min-height: 100vh;
}
.shell-sidebar {
  width: 220px;
  background: #0f172a;
  color: #fff;
  padding: 24px 16px;
  display: flex;
  flex-direction: column;
}
.shell-sidebar h1 {
  font-size: 20px;
  margin: 0 0 24px;
}
.shell-menu {
  flex: 1;
  background: transparent;
  border-right: 0;
  color: #cbd5f5;
}
.shell-content {
  flex: 1;
  padding: 32px;
  background: #f4f6fb;
}
.shell-user {
  margin-top: auto;
  padding-top: 24px;
  border-top: 1px solid rgba(255, 255, 255, 0.12);
}
.shell-user p {
  margin: 0;
  font-weight: 600;
}
.shell-user small {
  display: block;
  margin-bottom: 8px;
  color: #cbd5f5;
}
</style>
