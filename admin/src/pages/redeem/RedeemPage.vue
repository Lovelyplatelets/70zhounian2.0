<template>
  <AdminShell>
    <div class="page-header">
      <div>
        <h2>核销台</h2>
        <p>输入券码或扫码后校验核销状态</p>
      </div>
    </div>

    <el-card>
      <el-form :inline="true" @submit.prevent>
        <el-form-item label="券码">
          <el-input v-model="code" placeholder="请输入券码" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleVerify" :loading="verifying">校验</el-button>
        </el-form-item>
      </el-form>

      <el-result
        v-if="voucher"
        class="result"
        :title="`等级：${voucher.level}`"
        :sub-title="`状态：${voucher.status}`"
        icon="success"
      >
        <template #extra>
          <p>用户：{{ voucher.userId }}</p>
          <p>发放时间：{{ formatTime(voucher.issuedAt) }}</p>
          <el-button type="success" @click="handleConfirm" :disabled="voucher.status === 'redeemed'" :loading="confirming">
            确认核销
          </el-button>
        </template>
      </el-result>
    </el-card>
  </AdminShell>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import dayjs from 'dayjs';
import { ElMessage } from 'element-plus';
import AdminShell from '../../components/AdminShell.vue';
import { verifyVoucherApi, confirmVoucherApi } from '../../services/api';

const code = ref('');
const voucher = ref<any | null>(null);
const verifying = ref(false);
const confirming = ref(false);

function formatTime(value: number) {
  return dayjs(value).format('YYYY-MM-DD HH:mm');
}

async function handleVerify() {
  if (!code.value) {
    ElMessage.warning('请输入券码');
    return;
  }
  verifying.value = true;
  try {
    voucher.value = await verifyVoucherApi(code.value);
    ElMessage.success('校验成功');
  } catch (error: any) {
    voucher.value = null;
    ElMessage.error(error.message || '校验失败');
  } finally {
    verifying.value = false;
  }
}

async function handleConfirm() {
  if (!voucher.value) return;
  confirming.value = true;
  try {
    await confirmVoucherApi(voucher.value.code);
    ElMessage.success('核销完成');
    voucher.value.status = 'redeemed';
  } catch (error: any) {
    ElMessage.error(error.message || '核销失败');
  } finally {
    confirming.value = false;
  }
}
</script>

<style scoped>
.page-header {
  margin-bottom: 24px;
}
.result {
  margin-top: 24px;
}
</style>
