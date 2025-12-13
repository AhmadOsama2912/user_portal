<template>
  <div class="app-container" :dir="isRTL ? 'rtl' : 'ltr'">
    <el-card shadow="never">
      <h3 class="mb-3">{{ $t('supervisors.create_title') || (isRTL ? 'إنشاء مشرف' : 'Create Supervisor') }}</h3>
      <el-form :model="form" :rules="rules" ref="formRef" label-width="120px" :label-position="isRTL ? 'right' : 'left'">
        <el-form-item :label="$t('users.name') || 'Name'" prop="name">
          <el-input v-model.trim="form.name" />
        </el-form-item>
        <el-form-item :label="$t('common.email') || 'Email'" prop="email">
          <el-input v-model.trim="form.email" />
        </el-form-item>
        <el-form-item :label="$t('common.role') || 'Role'" prop="role">
          <el-select v-model="form.role" placeholder="Select role" style="width: 100%">
            <el-option :label="$t('users.roles.manager') || 'Manager'" value="manager" />
            <el-option :label="$t('users.roles.supervisor') || 'Supervisor'" value="supervisor" />
          </el-select>
        </el-form-item>
        <el-form-item :label="$t('common.password') || 'Password'" prop="password">
          <el-input v-model.trim="form.password" type="password" autocomplete="new-password" />
        </el-form-item>
        <el-form-item :label="$t('common.confirm_password') || 'Confirm Password'" prop="password_confirmation">
          <el-input v-model.trim="form.password_confirmation" type="password" autocomplete="new-password" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="submitting" @click="submit">{{ $t('common.create') || 'Create' }}</el-button>
          <el-button @click="reset">{{ $t('common.reset') || 'Reset' }}</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script>
import { createSupervisor } from '@/api/supervisors'

export default {
  name: 'CreateSupervisor',
  data() {
    const emailValidator = (_rule, value, callback) => {
      if (!value) return callback(new Error('Email is required'))
      const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      return re.test(value) ? callback() : callback(new Error('Invalid email'))
    }
    const confirmPassword = (_rule, value, callback) => {
      if (value !== this.form.password) return callback(new Error('Passwords do not match'))
      callback()
    }
    return {
      submitting: false,
      form: {
        name: '',
        email: '',
        role: 'supervisor',
        password: '',
        password_confirmation: ''
      },
      rules: {
        name: [{ required: true, message: 'Name is required', trigger: 'blur' }],
        email: [{ validator: emailValidator, trigger: 'blur' }],
        role: [{ required: true, message: 'Role is required', trigger: 'change' }],
        password: [{ required: true, message: 'Password is required', trigger: 'blur' }],
        password_confirmation: [{ validator: confirmPassword, trigger: 'blur' }]
      }
    }
  },
  computed: {
    isRTL() {
      return (this.$i18n?.locale || 'ar') === 'ar'
    }
  },
  methods: {
    async submit() {
      this.$refs.formRef.validate(async valid => {
        if (!valid) return
        this.submitting = true
        try {
          await createSupervisor(this.form)
          this.$message.success(this.isRTL ? 'تم إنشاء المشرف بنجاح' : 'Supervisor created successfully')
          this.reset()
        } catch (e) {
          this.$message.error(this.isRTL ? 'فشل إنشاء المشرف' : 'Failed to create supervisor')
        } finally {
          this.submitting = false
        }
      })
    },
    reset() {
      this.form = {
        name: '',
        email: '',
        role: 'supervisor',
        password: '',
        password_confirmation: ''
      }
      if (this.$refs.formRef) this.$refs.formRef.clearValidate()
    }
  }
}
</script>

<style scoped>
.mb-3 {
  margin-bottom: 16px;
}
</style>