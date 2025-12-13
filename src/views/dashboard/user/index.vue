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
          <div class="kpi__row">
            <div class="kpi__icon" :style="{ background: k.iconBg }">
              <i :class="k.icon" :style="{ color: k.iconColor }" />
            </div>

            <div class="kpi__meta">
              <div class="kpi__label">{{ k.label }}</div>
              <div class="kpi__value">{{ k.value }}</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- Charts -->
    <div v-if="metricsLoaded" class="chart-container">
      <div id="screenStatusChart" class="chart" />
      <div id="metricsBarChart" class="chart chart--mt" />
    </div>

    <!-- Loading state -->
    <div v-if="!summaryLoaded" class="empty-state">
      <el-skeleton rows="3" animated />
    </div>
  </div>
</template>

<script>
import * as selfApi from '@/api/self'

// Works with both echarts v4 (default export) and v5 (namespace export)
import * as EChartsNS from 'echarts'
const echarts = EChartsNS.default || EChartsNS

const COLOR_GREEN = '#0acd7f'
const COLOR_DARK = '#013334'
const COLOR_BG = '#f9ffff'

export default {
  name: 'UserDashboard',
  data() {
    return {
      summary: {},
      summaryLoaded: false,

      metrics: {},
      metricsLoaded: false,

      // DO NOT start with "_" in Vue2 data
      charts: {
        pie: null,
        bar: null
      },

      resizeHandler: null
    }
  },

  computed: {
    kpis() {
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

      const map = {
        screens: { icon: 'el-icon-monitor', iconBg: 'rgba(10,205,127,0.12)', iconColor: COLOR_GREEN },
        active: { icon: 'el-icon-circle-check', iconBg: 'rgba(10,205,127,0.12)', iconColor: COLOR_GREEN },
        offline: { icon: 'el-icon-circle-close', iconBg: 'rgba(1,51,52,0.10)', iconColor: COLOR_DARK },
        playlists: { icon: 'el-icon-notebook-2', iconBg: 'rgba(10,205,127,0.12)', iconColor: COLOR_GREEN },
        supervisors: { icon: 'el-icon-user-solid', iconBg: 'rgba(1,51,52,0.10)', iconColor: COLOR_DARK },
        media: { icon: 'el-icon-picture-outline', iconBg: 'rgba(10,205,127,0.12)', iconColor: COLOR_GREEN }
      }

      return [
        { key: 'screens', label: this.$t('app.kpis.screens') || 'Screens', value: screens, ...map.screens },
        { key: 'active', label: this.$t('app.kpis.active_screens') || 'Active Screens', value: active, ...map.active },
        { key: 'offline', label: this.$t('app.kpis.offline_screens') || 'Offline Screens', value: offline, ...map.offline },
        { key: 'playlists', label: this.$t('app.kpis.playlists') || 'Playlists', value: playlists, ...map.playlists },
        { key: 'supervisors', label: this.$t('app.kpis.supervisors') || 'Supervisors', value: supervisors, ...map.supervisors },
        { key: 'media', label: this.$t('app.kpis.media') || (this.$t('contents.all') || 'Media'), value: media, ...map.media }
      ]
    }
  },

  created() {
    this.fetchSummary()
    this.fetchMetrics()
  },

  mounted() {
    // keep a stable reference for removeEventListener
    this.resizeHandler = () => this.onResize()
    window.addEventListener('resize', this.resizeHandler)
  },

  beforeDestroy() {
    if (this.resizeHandler) window.removeEventListener('resize', this.resizeHandler)
    this.disposeCharts()
  },

  methods: {
    onResize() {
      if (this.charts.pie) this.charts.pie.resize()
      if (this.charts.bar) this.charts.bar.resize()
    },

    disposeCharts() {
      if (this.charts.pie) {
        this.charts.pie.dispose()
        this.charts.pie = null
      }
      if (this.charts.bar) {
        this.charts.bar.dispose()
        this.charts.bar = null
      }
    },

    async fetchSummary() {
      try {
        // call only if it exists (avoids "Object(...) is not a function")
        const fn =
          selfApi.getSelfSummary ||
          selfApi.getUserSummary ||
          selfApi.getDashboardSummary ||
          null

        if (!fn) {
          this.summary = {}
          return
        }

        const res = await fn()
        this.summary = res && res.data ? res.data : res
      } catch (e) {
        this.summary = {}
        console.error('Failed to fetch user summary', e)
      } finally {
        this.summaryLoaded = true
      }
    },

    async fetchMetrics() {
      try {
        const fn = selfApi.getDashboardMetrics || null
        if (!fn) {
          this.metrics = {}
          return
        }
        const res = await fn()
        this.metrics = res && res.data ? res.data : res
      } catch (e) {
        this.metrics = {}
        console.error('Failed to fetch dashboard metrics', e)
      } finally {
        this.metricsLoaded = true
        this.$nextTick(() => {
          this.drawScreenStatusChart()
          this.drawMetricsBarChart()
        })
      }
    },

    drawScreenStatusChart() {
      const dom = document.getElementById('screenStatusChart')
      if (!dom) return

      if (this.charts.pie) this.charts.pie.dispose()
      this.charts.pie = echarts.init(dom)

      const data = [
        { value: this.metrics.active_screens || 0, name: this.$t('app.kpis.active_screens') || 'Active' },
        { value: this.metrics.offline_screens || 0, name: this.$t('app.kpis.offline_screens') || 'Offline' }
      ]

      this.charts.pie.setOption({
        backgroundColor: COLOR_BG,
        color: [COLOR_GREEN, COLOR_DARK],
        tooltip: { trigger: 'item' },
        legend: { orient: 'horizontal', bottom: 0, textStyle: { color: COLOR_DARK }},
        series: [{
          name: 'Screen Status',
          type: 'pie',
          radius: ['40%', '70%'],
          label: { show: true, color: COLOR_DARK },
          labelLine: { lineStyle: { color: COLOR_DARK }},
          data
        }]
      })
    },

    drawMetricsBarChart() {
      const dom = document.getElementById('metricsBarChart')
      if (!dom) return

      if (this.charts.bar) this.charts.bar.dispose()
      this.charts.bar = echarts.init(dom)

      const m = this.metrics || {}
      const screens = m.screens || 0
      const active = m.active_screens || 0
      const offline = m.offline_screens !== undefined ? m.offline_screens : Math.max(screens - active, 0)
      const playlists = m.playlists || 0
      const supervisors = m.supervisors || 0
      const media = m.media_items || 0

      const categories = [
        this.$t('app.kpis.screens') || 'Screens',
        this.$t('app.kpis.active_screens') || 'Active',
        this.$t('app.kpis.offline_screens') || 'Offline',
        this.$t('app.kpis.playlists') || 'Playlists',
        this.$t('app.kpis.supervisors') || 'Supervisors',
        this.$t('app.kpis.media') || 'Media'
      ]

      const values = [screens, active, offline, playlists, supervisors, media]
      const barColors = [COLOR_GREEN, COLOR_GREEN, COLOR_DARK, COLOR_GREEN, COLOR_DARK, COLOR_GREEN]

      this.charts.bar.setOption({
        backgroundColor: COLOR_BG,
        tooltip: { trigger: 'axis' },
        grid: { left: 24, right: 24, top: 24, bottom: 48, containLabel: true },
        xAxis: {
          type: 'category',
          data: categories,
          axisLabel: { color: COLOR_DARK },
          axisLine: { lineStyle: { color: 'rgba(1,51,52,0.25)' }}
        },
        yAxis: {
          type: 'value',
          axisLabel: { color: COLOR_DARK },
          splitLine: { lineStyle: { color: 'rgba(1,51,52,0.10)' }},
          axisLine: { lineStyle: { color: 'rgba(1,51,52,0.25)' }}
        },
        series: [{
          type: 'bar',
          data: values,
          barMaxWidth: 40,
          itemStyle: {
            color: (p) => barColors[p.dataIndex] || COLOR_GREEN,
            borderRadius: [8, 8, 0, 0]
          }
        }]
      })
    }
  }
}
</script>

<style scoped>
.user-dashboard {
  padding: 20px;
}

.kpi {
  border-radius: 14px;
  border: 1px solid rgba(1, 51, 52, 0.10);
  background: #fff;
}

.kpi__row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.kpi__icon {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 44px;
}

.kpi__icon i {
  font-size: 20px;
}

.kpi__meta {
  min-width: 0;
}

.kpi__label {
  font-size: 13px;
  color: rgba(1, 51, 52, 0.65);
  line-height: 1.2;
}

.kpi__value {
  font-size: 28px;
  font-weight: 700;
  margin-top: 6px;
  color: #111;
}

.empty-state {
  padding: 40px 0;
}

.chart-container {
  margin-top: 20px;
}

.chart {
  width: 100%;
  height: 300px;
  border-radius: 14px;
  border: 1px solid rgba(1, 51, 52, 0.10);
  background: #f9ffff;
  padding: 12px;
  box-sizing: border-box;
}

.chart--mt {
  margin-top: 24px;
}
</style>
