<template>
  <AdminShell>
    <div class="page-header">
      <div>
        <h2>审核台</h2>
        <p>处理乘客上传的打卡照片，人工复核后发放票根</p>
      </div>
      <el-button type="primary" @click="loadData" :loading="loading">刷新</el-button>
    </div>

    <el-table :data="checkins" v-loading="loading" stripe @row-click="openDrawer">
      <el-table-column prop="userId" label="用户" width="200" />
      <el-table-column prop="lineId" label="线路" width="160" />
      <el-table-column prop="checkpointId" label="打卡点" />
      <el-table-column prop="createdAt" label="提交时间" :formatter="formatTime" width="200" />
      <el-table-column label="操作" width="140">
        <template #default="{ row }">
          <el-button type="primary" link @click.stop="openDrawer(row)">查看</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-drawer v-model="drawerVisible" size="40%" :title="drawerTitle">
      <div v-if="selected">
        <p>用户：{{ selected.userId }}</p>
        <p>线路：{{ selected.lineId }} ｜ 打卡点：{{ selected.checkpointId }}</p>
        <p>上传时间：{{ formatTime(selected, null, selected.createdAt) }}</p>
        <el-image v-if="selected.mediaUrl" style="width: 100%; max-height: 360px" :src="selected.mediaUrl" fit="cover" />
        <el-alert v-else title="MVP 阶段使用 mediaKey 提示" :closable="false" type="info" class="mt" />
        <el-space class="mt">
          <el-button type="success" @click="handleDecision('pass')" :loading="actionLoading">通过</el-button>
          <el-button type="danger" @click="handleDecision('reject')" :loading="actionLoading">拒绝</el-button>
        </el-space>
      </div>
    </el-drawer>
  </AdminShell>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import dayjs from 'dayjs';
import { ElMessage } from 'element-plus';
import AdminShell from '../../components/AdminShell.vue';
import { fetchAuditCheckins, auditCheckin } from '../../services/api';

const checkins = ref<any[]>([]);
const loading = ref(false);
const drawerVisible = ref(false);
const selected = ref<any | null>(null);
const actionLoading = ref(false);

const drawerTitle = computed(() => (selected.value ? `审核 ${selected.value.lineId}` : '审核详情'));

function formatTime(_: any, __: any, value: number) {
  return dayjs(value).format('YYYY-MM-DD HH:mm');
}

function openDrawer(row: any) {
  selected.value = row;
  drawerVisible.value = true;
}

async function loadData() {
  loading.value = true;
  try {
    const res = await fetchAuditCheckins();
    checkins.value = res.items;
  } catch (error: any) {
    ElMessage.error(error.message || '加载失败');
  } finally {
    loading.value = false;
  }
}

async function handleDecision(action: 'pass' | 'reject') {
  if (!selected.value) return;
  actionLoading.value = true;
  try {
    await auditCheckin(selected.value._id, action);
    ElMessage.success('已提交');
    drawerVisible.value = false;
    loadData();
  } catch (error: any) {
    ElMessage.error(error.message || '操作失败');
  } finally {
    actionLoading.value = false;
  }
}

onMounted(loadData);
</script>

<style scoped>
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.mt {
  margin-top: 16px;
}
</style>
