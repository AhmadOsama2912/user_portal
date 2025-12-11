<template>
  <!-- A simple media library page for the user portal -->
  <div class="app-container content-page" :dir="isRTL ? 'rtl' : 'ltr'">
    <el-card shadow="never" class="media-card">
      <!-- Toolbar: upload button and refresh -->
      <div class="toolbar">
        <el-upload
          class="upload-btn"
          action="#"
          :auto-upload="false"
          :show-file-list="false"
          :on-change="onFileChange"
          :http-request="noopUpload"
          accept="image/*,video/*"
        >
          <el-button type="primary">
            {{ $t('content.btn.add_file') || 'Add File' }}
          </el-button>
        </el-upload>
        <div class="flex-spacer" />
        <el-button icon="el-icon-refresh" :loading="loading" @click="loadMedia">
          {{ $t('common.refresh') || 'Refresh' }}
        </el-button>
      </div>

      <!-- Media table -->
      <el-table v-loading="loading" :data="rows" border class="media-table">
        <el-table-column type="index" :label="'#'" width="60" align="center" />
        <el-table-column :label="$t('content.dlg.preview') || 'Preview'" width="120" align="center">
          <template slot-scope="{ row }">
            <img
              v-if="row.type === 'image'"
              :src="resolveUrl(row.url || row.src)"
              alt="thumb"
              class="thumb-img"
            >
            <i v-else class="el-icon-video-play" style="font-size: 20px;" />
          </template>
        </el-table-column>
        <el-table-column prop="name" :label="$t('common.name') || 'Name'" min-width="200" />
        <el-table-column prop="type" :label="$t('content.type') || 'Type'" width="100">
          <template slot-scope="{ row }">
            {{ row.type === 'video' ? $t('content.dlg.video') || 'Video' : $t('content.dlg.image') || 'Image' }}
          </template>
        </el-table-column>
        <el-table-column prop="created_at" :label="$t('common.created_at') || 'Uploaded'" width="180">
          <template slot-scope="{ row }">
            {{ formatDate(row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column :label="$t('common.actions') || 'Actions'" width="120" align="center">
          <template slot-scope="{ row }">
            <el-button size="mini" type="danger" @click="remove(row.id)">
              {{ $t('content.btn.delete') || 'Delete' }}
            </el-button>
          </template>
        </el-table-column>
        <template slot="empty">
          <el-empty :description="$t('content.empty_title') || 'No media files'">
            <div class="mt-1">
              <el-button type="text" @click="loadMedia">
                {{ $t('common.refresh') || 'Refresh' }}
              </el-button>
            </div>
          </el-empty>
        </template>
      </el-table>
    </el-card>
  </div>
</template>

<script>
// A simple media page component that lists uploaded media files for the user and
// allows uploading new files and deleting existing ones.
import { listMedia, uploadMedia, deleteMedia } from '@/api/media'

export default {
  name: 'MediaLibrary',
  data() {
    return {
      loading: false,
      rows: []
    }
  },
  computed: {
    isRTL() {
      // Determine RTL based on current locale stored in i18n or localStorage
      if (this.$i18n && this.$i18n.locale) {
        return this.$i18n.locale.startsWith('ar')
      }
      try {
        return (localStorage.getItem('madar_locale') || 'en').startsWith('ar')
      } catch (_) {
        return false
      }
    }
  },
  created() {
    this.loadMedia()
  },
  methods: {
    async loadMedia() {
      this.loading = true
      try {
        const res = await listMedia({})
        // The API returns either {data: [..]} or an array; normalize to rows
        this.rows = Array.isArray(res?.data) ? res.data : (res?.items || res?.data?.data || res?.data || [])
      } catch (e) {
        this.$message.error(this.extractErr(e, this.$t('content.load_fail') || 'Failed to load media'))
      } finally {
        this.loading = false
      }
    },
    onFileChange(file) {
      // Called when a file is selected from the upload component
      if (!file || !file.raw) return
      this.uploadFile(file.raw)
    },
    async uploadFile(file) {
      this.loading = true
      try {
        await uploadMedia(file)
        this.$message.success(this.$t('content.upload_success') || 'Uploaded successfully')
        this.loadMedia()
      } catch (e) {
        this.$message.error(this.extractErr(e, this.$t('content.upload_fail') || 'Upload failed'))
      } finally {
        this.loading = false
      }
    },
    async remove(id) {
      try {
        await this.$confirm(
          this.$t('content.delete_confirm') || 'Delete this file?',
          this.$t('content.btn.delete') || 'Delete',
          { type: 'warning' }
        )
        await deleteMedia(id)
        this.$message.success(this.$t('content.delete_success') || 'Deleted')
        this.loadMedia()
      } catch (_) {
        // Cancelled or error; do nothing
      }
    },
    resolveUrl(url) {
      // The backend may return relative URLs; prefix with base if needed
      if (!url) return ''
      if (url.startsWith('http') || url.startsWith('data:')) return url
      return process.env.VUE_APP_BASE_API + url
    },
    formatDate(v) {
      if (!v) return ''
      try {
        return new Date(v).toLocaleString()
      } catch (_) {
        return v
      }
    },
    noopUpload() {
      // We handle upload via on-change, so this is a no-op to satisfy el-upload
    },
    extractErr(err, fallback) {
      return (
        err?.response?.data?.message ||
        (err?.response?.data?.errors && Object.values(err.response.data.errors)[0][0]) ||
        err?.message ||
        fallback
      )
    }
  }
}
</script>

<style scoped>
.media-card {
  min-height: 400px;
}
.toolbar {
  display: flex;
  align-items: center;
  margin-bottom: 12px;
}
.flex-spacer {
  flex: 1;
}
.thumb-img {
  width: 80px;
  height: 60px;
  object-fit: cover;
  border-radius: 4px;
  border: 1px solid #eee;
}
.media-table ::v-deep .el-table .cell {
  vertical-align: middle;
}
.media-table ::v-deep .el-table .thumb-img {
  display: block;
  margin: auto;
}
</style>
