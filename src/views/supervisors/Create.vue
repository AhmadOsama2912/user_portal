<template>
  <div class="app-container" :dir="isRTL ? 'rtl' : 'ltr'">
    <el-card shadow="never">
      <div class="head">
        <h3 class="mb-0">{{ isRTL ? 'إدارة المستخدمين' : 'Users Management' }}</h3>

        <div class="head-actions">
          <el-input
            v-model.trim="search"
            :placeholder="isRTL ? 'بحث بالاسم أو البريد أو اسم المستخدم' : 'Search name / email / username'"
            clearable
            style="width: 320px"
            @clear="reloadActiveTab"
            @keyup.enter.native="reloadActiveTab"
          />

          <el-button
            v-if="activeTab === 'supervisors'"
            type="primary"
            icon="el-icon-plus"
            @click="openCreate"
          >
            {{ $t('supervisors.create_title') || (isRTL ? 'إضافة مشرف' : 'Add Supervisor') }}
          </el-button>
        </div>
      </div>

      <el-tabs v-model="activeTab" @tab-click="onTabChange">
        <!-- Supervisors (Editable) -->
        <el-tab-pane :label="isRTL ? 'المشرفون' : 'Supervisors'" name="supervisors">
          <el-table
            v-loading="loading"
            :data="supervisors.data"
            border
            style="width: 100%"
          >
            <!-- Name: fallback to username because backend may not have "name" column -->
            <el-table-column :label="isRTL ? 'الاسم' : 'Name'" min-width="160">
              <template slot-scope="{ row }">
                {{ row.name || row.username || '-' }}
              </template>
            </el-table-column>

            <el-table-column prop="username" :label="isRTL ? 'اسم المستخدم' : 'Username'" min-width="160" />
            <el-table-column prop="email" :label="isRTL ? 'البريد' : 'Email'" min-width="220" />

            <el-table-column :label="isRTL ? 'الصلاحيات' : 'Abilities'" min-width="260">
              <template slot-scope="{ row }">
                <el-tag
                  v-for="a in (row.abilities || [])"
                  :key="a"
                  size="mini"
                  class="mr-1"
                >
                  {{ abilityLabel(a) }}
                </el-tag>
                <span v-if="!(row.abilities && row.abilities.length)" class="muted">
                  {{ isRTL ? 'لا يوجد' : 'None' }}
                </span>
              </template>
            </el-table-column>

            <el-table-column :label="isRTL ? 'إجراءات' : 'Actions'" width="140" align="center">
              <template slot-scope="{ row }">
                <el-button type="text" icon="el-icon-edit" @click="openEdit(row)">
                  {{ isRTL ? 'تعديل' : 'Edit' }}
                </el-button>
              </template>
            </el-table-column>
          </el-table>

          <div class="pager">
            <el-pagination
              background
              layout="prev, pager, next, sizes, total"
              :total="supervisors.total"
              :page-size="perPage"
              :current-page="page"
              @size-change="onPerPageChange"
              @current-change="onPageChange"
            />
          </div>
        </el-tab-pane>

        <!-- Managers (Read only) -->
        <el-tab-pane :label="isRTL ? 'المدراء' : 'Managers'" name="managers">
          <el-alert
            class="mb-2"
            :title="$t('supervisors.manager_full_access') || (isRTL ? 'المدير لديه صلاحيات كاملة ولا يمكن تعديل المدراء من هذه الصفحة.' : 'Managers have full access and cannot be edited from this page.')"
            type="info"
            :closable="false"
            show-icon
          />

          <el-table
            v-loading="loading"
            :data="managers.data"
            border
            style="width: 100%"
          >
            <el-table-column :label="isRTL ? 'الاسم' : 'Name'" min-width="160">
              <template slot-scope="{ row }">
                {{ row.name || row.username || '-' }}
              </template>
            </el-table-column>

            <el-table-column prop="username" :label="isRTL ? 'اسم المستخدم' : 'Username'" min-width="160" />
            <el-table-column prop="email" :label="isRTL ? 'البريد' : 'Email'" min-width="220" />

            <el-table-column :label="isRTL ? 'الدور' : 'Role'" width="140" align="center">
              <template>
                <el-tag type="success">{{ isRTL ? 'مدير' : 'Manager' }}</el-tag>
              </template>
            </el-table-column>
          </el-table>

          <div class="pager">
            <el-pagination
              background
              layout="prev, pager, next, sizes, total"
              :total="managers.total"
              :page-size="perPage"
              :current-page="page"
              @size-change="onPerPageChange"
              @current-change="onPageChange"
            />
          </div>
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <!-- Create / Edit Supervisor Dialog -->
    <el-dialog
      :title="dialogTitle"
      :visible.sync="dialogVisible"
      width="560px"
      @close="onDialogClose"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="150px"
        :label-position="isRTL ? 'right' : 'left'"
      >
        <el-form-item :label="$t('users.name') || (isRTL ? 'الاسم' : 'Name')" prop="name">
          <el-input v-model.trim="form.name" />
        </el-form-item>

        <el-form-item :label="$t('users.username') || (isRTL ? 'اسم المستخدم' : 'Username')" prop="username">
          <el-input v-model.trim="form.username" />
        </el-form-item>

        <el-form-item :label="$t('common.email') || (isRTL ? 'البريد' : 'Email')" prop="email">
          <el-input v-model.trim="form.email" />
        </el-form-item>

        <el-form-item :label="$t('common.role') || (isRTL ? 'الدور' : 'Role')">
          <el-tag type="info">{{ isRTL ? 'مشرف' : 'Supervisor' }}</el-tag>
        </el-form-item>

        <el-form-item
          :label="$t('supervisors.abilities.title') || (isRTL ? 'صلاحيات المشرف' : 'Supervisor Abilities')"
          prop="abilities"
        >
          <el-checkbox-group v-model="form.abilities">
            <el-checkbox v-for="a in abilitiesOptions" :key="a.key" :label="a.key">
              {{ a.label }}
            </el-checkbox>
          </el-checkbox-group>

          <div class="help-text">
            {{ $t('supervisors.abilities.hint') || (isRTL ? 'اختر الصلاحيات التي سيتم منحها لهذا المشرف.' : 'Select the abilities this supervisor will have.') }}
          </div>
        </el-form-item>

        <el-form-item
          :label="$t('common.password') || (isRTL ? 'كلمة المرور' : 'Password')"
          prop="password"
        >
          <el-input
            v-model.trim="form.password"
            type="password"
            autocomplete="new-password"
            :placeholder="mode === 'edit' ? (isRTL ? 'اتركه فارغاً إذا لا تريد تغييره' : 'Leave blank to keep current') : ''"
          />
        </el-form-item>

        <el-form-item
          :label="$t('common.confirm_password') || (isRTL ? 'تأكيد كلمة المرور' : 'Confirm Password')"
          prop="password_confirmation"
        >
          <el-input
            v-model.trim="form.password_confirmation"
            type="password"
            autocomplete="new-password"
            :placeholder="mode === 'edit' ? (isRTL ? 'اتركه فارغاً إذا لا تريد تغييره' : 'Leave blank to keep current') : ''"
          />
        </el-form-item>
      </el-form>

      <span slot="footer" class="dialog-footer">
        <el-button @click="dialogVisible = false">{{ isRTL ? 'إلغاء' : 'Cancel' }}</el-button>
        <el-button type="primary" :loading="submitting" @click="submit">
          {{ mode === 'create' ? (isRTL ? 'إنشاء' : 'Create') : (isRTL ? 'حفظ' : 'Save') }}
        </el-button>
      </span>
    </el-dialog>
  </div>
</template>

<script>
import { createSupervisor, listUsers, updateSupervisor } from '@/api/supervisors'

const DEFAULT_ABILITIES = ['content:change', 'devices:assign', 'content:add', 'bulk:send']

export default {
  name: 'UsersManagement',

  data() {
    const emailValidator = (_rule, value, callback) => {
      if (!value) return callback(new Error(this.isRTL ? 'البريد الإلكتروني مطلوب' : 'Email is required'))
      const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      return re.test(value)
        ? callback()
        : callback(new Error(this.isRTL ? 'بريد إلكتروني غير صالح' : 'Invalid email'))
    }

    const confirmPassword = (_rule, value, callback) => {
      // edit: password optional, validate match only if provided
      if (this.mode === 'edit' && !this.form.password && !value) return callback()
      if (value !== this.form.password) {
        return callback(new Error(this.isRTL ? 'كلمات المرور غير متطابقة' : 'Passwords do not match'))
      }
      callback()
    }

    const passwordRule = (_rule, value, callback) => {
      if (this.mode === 'create') {
        if (!value) return callback(new Error(this.isRTL ? 'كلمة المرور مطلوبة' : 'Password is required'))
        if (value.length < 8) return callback(new Error(this.isRTL ? 'يجب أن تكون 8 أحرف على الأقل' : 'Min 8 characters'))
      } else if (value && value.length < 8) {
        return callback(new Error(this.isRTL ? 'يجب أن تكون 8 أحرف على الأقل' : 'Min 8 characters'))
      }
      callback()
    }

    const abilitiesValidator = (_rule, value, callback) => {
      if (!Array.isArray(value) || value.length === 0) {
        return callback(new Error(this.isRTL ? 'اختر صلاحية واحدة على الأقل' : 'Select at least one ability'))
      }
      callback()
    }

    return {
      activeTab: 'supervisors',

      loading: false,
      submitting: false,
      search: '',

      page: 1,
      perPage: 20,

      supervisors: { data: [], total: 0 },
      managers: { data: [], total: 0 },

      dialogVisible: false,
      mode: 'create', // create | edit
      editingId: null,

      form: {
        name: '',
        username: '',
        email: '',
        abilities: [...DEFAULT_ABILITIES],
        password: '',
        password_confirmation: ''
      },

      rules: {
        name: [{ required: true, message: 'Name is required', trigger: 'blur' }],
        username: [{ required: true, message: 'Username is required', trigger: 'blur' }],
        email: [{ validator: emailValidator, trigger: 'blur' }],
        abilities: [{ validator: abilitiesValidator, trigger: 'change' }],
        password: [{ validator: passwordRule, trigger: 'blur' }],
        password_confirmation: [{ validator: confirmPassword, trigger: 'blur' }]
      }
    }
  },

  computed: {
    isRTL() {
      return (this.$i18n && this.$i18n.locale ? this.$i18n.locale : 'ar') === 'ar'
    },

    dialogTitle() {
      if (this.mode === 'create') {
        return this.$t('supervisors.create_title') || (this.isRTL ? 'إضافة مشرف' : 'Add Supervisor')
      }
      return this.isRTL ? 'تعديل المشرف' : 'Edit Supervisor'
    },

    abilitiesOptions() {
      return [
        {
          key: 'content:change',
          label: this.$t('supervisors.abilities.change_content') || (this.isRTL ? 'تغيير المحتوى' : 'Change Content')
        },
        {
          key: 'devices:assign',
          label: this.$t('supervisors.abilities.assign_devices') || (this.isRTL ? 'تعيين الأجهزة' : 'Assign Devices')
        },
        {
          key: 'content:add',
          label: this.$t('supervisors.abilities.add_content') || (this.isRTL ? 'إضافة محتوى' : 'Add Content')
        },
        {
          key: 'bulk:send',
          label: this.$t('supervisors.abilities.bulk_action') || (this.isRTL ? 'إرسال إجراءات جماعية' : 'Send Bulk Actions')
        }
      ]
    }
  },

  created() {
    this.reloadActiveTab()
  },

  methods: {
    // Normalize response to handle both:
    // - axios response { data: paginatorObject }
    // - direct paginatorObject
    normalizePagination(res) {
      const payload =
        res &&
        res.data &&
        typeof res.data === 'object' &&
        !Array.isArray(res.data) &&
        Array.isArray(res.data.data)
          ? res.data
          : res

      if (!payload || typeof payload !== 'object') return { data: [], total: 0 }

      const rows = Array.isArray(payload.data) ? payload.data : []
      const total = Number.isFinite(payload.total) ? payload.total : rows.length

      return { ...payload, data: rows, total }
    },

    abilityLabel(key) {
      const map = {
        'content:change': this.$t('supervisors.abilities.change_content') || (this.isRTL ? 'تغيير المحتوى' : 'Change Content'),
        'devices:assign': this.$t('supervisors.abilities.assign_devices') || (this.isRTL ? 'تعيين الأجهزة' : 'Assign Devices'),
        'content:add': this.$t('supervisors.abilities.add_content') || (this.isRTL ? 'إضافة محتوى' : 'Add Content'),
        'bulk:send': this.$t('supervisors.abilities.bulk_action') || (this.isRTL ? 'إرسال إجراءات جماعية' : 'Send Bulk Actions')
      }
      return map[key] || key
    },

    onTabChange() {
      this.page = 1
      this.reloadActiveTab()
    },

    onPerPageChange(n) {
      this.perPage = n
      this.page = 1
      this.reloadActiveTab()
    },

    onPageChange(p) {
      this.page = p
      this.reloadActiveTab()
    },

    async reloadActiveTab() {
      this.loading = true
      try {
        const baseParams = {
          page: this.page,
          per_page: this.perPage,
          q: this.search || undefined
        }

        if (this.activeTab === 'supervisors') {
          const res = await listUsers({ ...baseParams, role: 'supervisor' })
          const payload = this.normalizePagination(res)
          this.supervisors.data = payload.data
          this.supervisors.total = payload.total
        } else {
          const res = await listUsers({ ...baseParams, role: 'manager' })
          const payload = this.normalizePagination(res)
          this.managers.data = payload.data
          this.managers.total = payload.total
        }
      } catch (e) {
        this.$message.error(this.isRTL ? 'فشل تحميل البيانات' : 'Failed to load data')
      } finally {
        this.loading = false
      }
    },

    openCreate() {
      this.mode = 'create'
      this.editingId = null
      this.form = {
        name: '',
        username: '',
        email: '',
        abilities: [...DEFAULT_ABILITIES],
        password: '',
        password_confirmation: ''
      }
      this.dialogVisible = true
      this.$nextTick(() => {
        if (this.$refs.formRef) this.$refs.formRef.clearValidate()
      })
    },

    openEdit(row) {
      this.mode = 'edit'
      this.editingId = row.id
      this.form = {
        name: row.name || row.username || '',
        username: row.username || '',
        email: row.email || '',
        abilities: Array.isArray(row.abilities) ? [...row.abilities] : [],
        password: '',
        password_confirmation: ''
      }
      this.dialogVisible = true
      this.$nextTick(() => {
        if (this.$refs.formRef) this.$refs.formRef.clearValidate()
      })
    },

    onDialogClose() {
      if (this.$refs.formRef) this.$refs.formRef.clearValidate()
    },

    async submit() {
      this.$refs.formRef.validate(async(valid) => {
        if (!valid) return

        this.submitting = true
        try {
          if (this.mode === 'create') {
            await createSupervisor({
              ...this.form,
              role: 'supervisor'
            })
            this.$message.success(this.isRTL ? 'تم إنشاء المشرف بنجاح' : 'Supervisor created successfully')
          } else {
            const payload = {
              name: this.form.name,
              username: this.form.username,
              email: this.form.email,
              abilities: this.form.abilities
            }

            if (this.form.password) {
              payload.password = this.form.password
              payload.password_confirmation = this.form.password_confirmation
            }

            await updateSupervisor(this.editingId, payload)
            this.$message.success(this.isRTL ? 'تم تحديث المشرف بنجاح' : 'Supervisor updated successfully')
          }

          this.dialogVisible = false
          this.reloadActiveTab()
        } catch (e) {
          this.$message.error(this.isRTL ? 'فشلت العملية' : 'Operation failed')
        } finally {
          this.submitting = false
        }
      })
    }
  }
}
</script>

<style scoped>
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}

.head-actions {
  display: flex;
  gap: 10px;
  align-items: center;
}

.mb-0 {
  margin: 0;
}

.pager {
  margin-top: 14px;
  display: flex;
  justify-content: flex-end;
}

.help-text {
  margin-top: 8px;
  font-size: 12px;
  color: #909399;
  line-height: 1.4;
}

.muted {
  color: #909399;
}

.mr-1 {
  margin-right: 6px;
}

.mb-2 {
  margin-bottom: 12px;
}
</style>
