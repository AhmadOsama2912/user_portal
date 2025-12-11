<template>
  <div class="user-dashboard">
    <!-- Summary cards -->
    <el-row v-if="summaryLoaded" :gutter="16" class="mb-3">
      <el-col
        v-for="k in kpis"
        :key="k.key"
        :xs="24"
        :sm="12"
        :md="6"
      >
        <el-card class="kpi" shadow="never">
          <div class="kpi__label">{{ k.label }}</div>
          <div class="kpi__value">{{ k.value }}</div>
        </el-card>
      </el-col>
    </el-row>

    <!-- Empty state while loading or no data -->
    <div v-if="!summaryLoaded" class="empty-state">
      <el-skeleton rows="3" animated />
    </div>
  </div>
</template>

<script>
import { getSelfSummary } from '@/api/self'

export default {
  name: 'UserDashboard',
  data() {
    return {
      summary: null,
      summaryLoaded: false
    }
  },
  computed: {
    /**
     * Build an array of KPI objects based on the summary returned from the API.
     * Fallbacks are provided in case certain keys are missing from the response.
     */
    kpis() {
      if (!this.summary) return []
      const s = this.summary
      // Attempt to extract values from a variety of possible response shapes
      const screens =
        s.screens_count ||
        s.screens ||
        (s.totals && s.totals.screens) ||
        0
      const playlists =
        s.playlists_count ||
        s.playlists ||
        (s.totals && s.totals.playlists_published) ||
        0
      const media =
        s.media_count ||
        s.contents ||
        (s.totals && s.totals.contents) ||
        0
      return [
        { key: 'screens', label: this.$t('app.kpis.screens') || 'Screens', value: screens },
        { key: 'playlists', label: this.$t('app.kpis.playlists') || 'Playlists', value: playlists },
        { key: 'media', label: this.$t('contents.all') || 'Media', value: media }
      ]
    }
  },
  created() {
    this.fetchSummary()
  },
  methods: {
    async fetchSummary() {
      try {
        const res = await getSelfSummary()
        // Some API wrappers return { data: {...} }, others may return the object directly
        this.summary = res && res.data ? res.data : res
      } catch (e) {
        // On error, default summary to empty object
        this.summary = {}
        console.error('Failed to fetch user summary', e)
      } finally {
        this.summaryLoaded = true
      }
    }
  }
}
</script>

<style scoped>
.user-dashboard {
  padding: 20px;
}
.kpi {
  text-align: center;
}
.kpi__label {
  font-size: 14px;
  color: #909399;
}
.kpi__value {
  font-size: 28px;
  font-weight: 600;
  margin-top: 8px;
}
.empty-state {
  padding: 40px 0;
}
</style>
