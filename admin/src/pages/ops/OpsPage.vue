<template>
  <AdminShell>
    <div class="page-header">
      <div>
        <h2>配置台</h2>
        <p>维护线路、打卡点及库存信息</p>
      </div>
      <el-button type="primary" @click="loadData" :loading="loading">刷新</el-button>
    </div>

    <el-row :gutter="24">
      <el-col :span="14">
        <el-card>
          <h3>线路 & 打卡点</h3>
          <el-table :data="lines" size="small">
            <el-table-column prop="name" label="线路" width="160" />
            <el-table-column prop="checkpoints" label="打卡点">
              <template #default="{ row }">
                {{ (row.checkpoints || []).join('、') }}
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
      <el-col :span="10">
        <el-card>
          <h3>新增线路</h3>
          <el-form label-position="top" :model="lineForm">
            <el-form-item label="线路名称">
              <el-input v-model="lineForm.name" />
            </el-form-item>
            <el-form-item label="打卡点（逗号分隔）">
              <el-input v-model="lineForm.checkpoints" />
            </el-form-item>
            <el-button type="primary" @click="handleSaveLine" :loading="saving">保存</el-button>
          </el-form>
        </el-card>
        <el-card class="mt">
          <h3>礼遇库存</h3>
          <el-table :data="inventory" size="small">
            <el-table-column prop="level" label="等级" width="80" />
            <el-table-column prop="stock" label="库存" width="100" />
            <el-table-column prop="redeemed" label="已核销" width="100" />
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </AdminShell>
</template>

<script setup lang="ts">
import { reactive, ref, onMounted } from 'vue';
import { ElMessage } from 'element-plus';
import AdminShell from '../../components/AdminShell.vue';
import { fetchOpsLines, saveOpsLine, fetchInventory } from '../../services/api';

const loading = ref(false);
const saving = ref(false);
const lines = ref<any[]>([]);
const inventory = ref<any[]>([]);
const lineForm = reactive({
  name: '',
  checkpoints: '',
});

async function loadData() {
  loading.value = true;
  try {
    const [lineRes, inventoryRes] = await Promise.all([fetchOpsLines(), fetchInventory()]);
    lines.value = lineRes.items;
    inventory.value = inventoryRes.items;
  } catch (error: any) {
    ElMessage.error(error.message || '加载失败');
  } finally {
    loading.value = false;
  }
}

async function handleSaveLine() {
  if (!lineForm.name) {
    ElMessage.warning('请输入线路名称');
    return;
  }
  saving.value = true;
  try {
    await saveOpsLine({
      name: lineForm.name,
      checkpoints: lineForm.checkpoints.split(',').map((item) => item.trim()).filter(Boolean),
    });
    ElMessage.success('已保存');
    lineForm.name = '';
    lineForm.checkpoints = '';
    loadData();
  } catch (error: any) {
    ElMessage.error(error.message || '保存失败');
  } finally {
    saving.value = false;
  }
}

onMounted(loadData);
</script>

<style scoped>
.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24px;
}

.mt {
  margin-top: 24px;
}
</style>
