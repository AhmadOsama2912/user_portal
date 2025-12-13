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

    <!-- Charts: screen status and metrics overview -->
    <div v-if="metricsLoaded" class="chart-container">
      <div id="screenStatusChart" style="width: 100%; height: 300px;" />
      <div id="metricsBarChart" style="width: 100%; height: 300px; margin-top: 24px;" />
    </div>

    <!-- Empty state while loading or no data -->
    <div v-if="!summaryLoaded" class="empty-state">
      <el-skeleton rows="3" animated />
    </div>
  </div>
</template>

<script>
import { getDashboardMetrics } from '@/api/self'
import echarts from 'echarts'

export default {
  name: 'UserDashboard',
  data() {
    return {
      summary: null,
      summaryLoaded: false,
      metrics: null,
      metricsLoaded: false
    }
  },
  computed: {
    /**
     * Build an array of KPI objects based on the summary returned from the API.
     * Fallbacks are provided in case certain keys are missing from the response.
     */
    kpis() {
      // Prefer metrics if available, otherwise fall back to summary values
      const m = this.metrics || {}
      const s = this.summary || {}
      const screens =
        m.screens ||
        s.screens_count ||
        s.screens ||
        (s.totals && s.totals.screens) ||
        0
      const active = m.active_screens || 0
      const offline =
        m.offline_screens !== undefined
          ? m.offline_screens
          : Math.max(screens - active, 0)
      const playlists =
        m.playlists ||
        s.playlists_count ||
        s.playlists ||
        (s.totals && s.totals.playlists_published) ||
        0
      const supervisors = m.supervisors || 0
      const media =
        m.media_items ||
        s.media_count ||
        s.contents ||
        (s.totals && s.totals.contents) ||
        0
      return [
        { key: 'screens', label: this.$t('app.kpis.screens') || 'Screens', value: screens },
        { key: 'active', label: this.$t('app.kpis.active_screens') || 'Active Screens', value: active },
        { key: 'offline', label: this.$t('app.kpis.offline_screens') || 'Offline Screens', value: offline },
        { key: 'playlists', label: this.$t('app.kpis.playlists') || 'Playlists', value: playlists },
        { key: 'supervisors', label: this.$t('app.kpis.supervisors') || 'Supervisors', value: supervisors },
        { key: 'media', label: this.$t('contents.all') || 'Media', value: media }
      ]
    }
  },
  created() {
    this.fetchSummary()
    this.fetchMetrics()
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
    },
    async fetchMetrics() {
      try {
        const res = await getDashboardMetrics()
        this.metrics = res && res.data ? res.data : res
      } catch (e) {
        this.metrics = {}
        console.error('Failed to fetch dashboard metrics', e)
      } finally {
        this.metricsLoaded = true
        // draw chart after DOM updates
        this.$nextTick(() => {
          this.drawScreenStatusChart()
          this.drawMetricsBarChart()
        })
      }
    },
    drawScreenStatusChart() {
      if (!this.metrics) return
      const dom = document.getElementById('screenStatusChart')
      if (!dom) return
      const chart = echarts.init(dom)
      const data = [
        {
          value: this.metrics.active_screens || 0,
          name: this.$t('app.kpis.active_screens') || 'Active'
        },
        {
          value: this.metrics.offline_screens || 0,
          name: this.$t('app.kpis.offline_screens') || 'Offline'
        }
      ]
      const option = {
        tooltip: { trigger: 'item' },
        legend: { orient: 'horizontal', bottom: 0 },
        series: [
          {
            name: 'Screen Status',
            type: 'pie',
            radius: ['40%', '70%'],
            avoidLabelOverlap: false,
            label: { show: true, position: 'outside' },
            data
          }
        ]
      }
      chart.setOption(option)
    },
    /**
     * Draw a bar chart summarizing key counts: screens, playlists, supervisors, media items.
     * Uses ECharts to render a bar chart with counts provided by metrics.
     */
    drawMetricsBarChart() {
      if (!this.metrics) return
      const dom = document.getElementById('metricsBarChart')
      if (!dom) return
      const chart = echarts.init(dom)
      const categories = []
      const values = []
      // Extract counts with fallbacks
      const m = this.metrics || {}
      const screens = m.screens || 0
      const active = m.active_screens || 0
      const offline = m.offline_screens !== undefined ? m.offline_screens : Math.max(screens - active, 0)
      const playlists = m.playlists || 0
      const supervisors = m.supervisors || 0
      const media = m.media_items || 0
      categories.push(
        this.$t('app.kpis.screens') || 'Screens',
        this.$t('app.kpis.active_screens') || 'Active',
        this.$t('app.kpis.offline_screens') || 'Offline',
        this.$t('app.kpis.playlists') || 'Playlists',
        this.$t('app.kpis.supervisors') || 'Supervisors',
        this.$t('app.kpis.media') || 'Media'
      )
      values.push(screens, active, offline, playlists, supervisors, media)
      const option = {
        tooltip: { trigger: 'axis' },
        xAxis: { type: 'category', data: categories },
        yAxis: { type: 'value' },
        series: [
          {
            type: 'bar',
            data: values,
            barMaxWidth: 40
          }
        ]
      }
      chart.setOption(option)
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

.chart-container {
  margin-top: 20px;
}
</style>
