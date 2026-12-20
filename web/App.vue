<template>
  <el-container class="shell">
    <el-aside width="236px" class="sidebar">
      <SideNav />
    </el-aside>
    <el-main class="content">
      <router-view v-slot="{ Component }">
        <transition name="page-fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </el-main>
  </el-container>
</template>

<script setup>
import SideNav from './components/SideNav.vue';
</script>

<style scoped>
.shell {
  height: 100vh;
}

.sidebar {
  overflow: hidden;
  border-right: 1px solid rgba(255, 255, 255, 0.08);
  background: var(--sidebar-bg);
  backdrop-filter: saturate(180%) blur(20px);
}

.content {
  padding: 24px 28px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}
</style>
