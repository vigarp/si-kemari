<script setup lang="ts">
const { semesters, classes, fetchContext } = useAcademicContext()

const semesterForm = reactive({ code: '', name: '', isActive: true })
const classForm = reactive({ code: '', name: '', programStudy: 'Sistem Informasi', semesterId: '', isDefault: true })
const cloneForm = reactive({ sourceClassId: '', targetClassId: '' })
const feedback = ref<{ type: 'success' | 'error'; text: string } | null>(null)

const semesterOptions = computed(() => semesters.value.map((s) => ({ label: `${s.code} — ${s.name}`, value: s.id })))
const classOptions = computed(() => classes.value.map((c) => ({ label: `${c.code} — ${c.name}`, value: c.id })))

async function createSemester(): Promise<void> {
  feedback.value = null
  try {
    await $fetch('/api/admin/semesters', { method: 'POST', body: semesterForm })
    semesterForm.code = ''
    semesterForm.name = ''
    await fetchContext(true)
    feedback.value = { type: 'success', text: 'Semester berhasil disimpan.' }
  } catch (err) {
    feedback.value = { type: 'error', text: err instanceof Error ? err.message : 'Gagal menyimpan semester.' }
  }
}

async function removeSemester(id: string): Promise<void> {
  await $fetch(`/api/admin/semesters/${id}`, { method: 'DELETE' })
  await fetchContext(true)
}

async function createClass(): Promise<void> {
  feedback.value = null
  try {
    await $fetch('/api/admin/classes', { method: 'POST', body: classForm })
    classForm.code = ''
    classForm.name = ''
    await fetchContext(true)
    feedback.value = { type: 'success', text: 'Kelas berhasil disimpan.' }
  } catch (err) {
    feedback.value = { type: 'error', text: err instanceof Error ? err.message : 'Gagal menyimpan kelas.' }
  }
}

async function removeClass(id: string): Promise<void> {
  await $fetch(`/api/admin/classes/${id}`, { method: 'DELETE' })
  await fetchContext(true)
}

async function handleClone(): Promise<void> {
  feedback.value = null
  try {
    const res = await $fetch<{ message: string }>('/api/admin/classes/clone-members', {
      method: 'POST',
      body: cloneForm,
    })
    feedback.value = { type: 'success', text: res.message }
  } catch (err) {
    feedback.value = { type: 'error', text: err instanceof Error ? err.message : 'Gagal menyalin mahasiswa.' }
  }
}

onMounted(() => {
  if (!classForm.semesterId && semesters.value[0]) {
    classForm.semesterId = semesters.value[0].id
  }
})
</script>

<template>
  <div class="space-y-4">
    <UAlert
      v-if="feedback"
      :color="feedback.type === 'success' ? 'success' : 'error'"
      variant="subtle"
      :description="feedback.text"
    />

    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <UCard>
        <template #header>
          <h2 class="text-sm font-bold">Semester</h2>
        </template>
        <div class="space-y-3">
          <form class="space-y-2" @submit.prevent="createSemester">
            <UInput v-model="semesterForm.code" placeholder="Kode (mis. 20262)" size="sm" class="w-full" required />
            <UInput v-model="semesterForm.name" placeholder="Nama (mis. Genap 2026/2027)" size="sm" class="w-full" required />
            <div class="flex items-center justify-between">
              <UCheckbox v-model="semesterForm.isActive" label="Semester aktif" />
              <UButton type="submit" size="xs" color="primary">Simpan</UButton>
            </div>
          </form>

          <div class="divide-y divide-slate-200 dark:divide-slate-800 pt-2">
            <div v-for="s in semesters" :key="s.id" class="py-2 flex items-center justify-between text-xs">
              <div>
                <span class="font-semibold">{{ s.code }}</span> — {{ s.name }}
                <UBadge v-if="s.isActive" color="success" variant="subtle" size="xs" class="ml-1">Aktif</UBadge>
              </div>
              <UButton icon="i-lucide-trash-2" color="error" variant="ghost" size="xs" aria-label="Hapus semester" @click="removeSemester(s.id)" />
            </div>
          </div>
        </div>
      </UCard>

      <UCard>
        <template #header>
          <h2 class="text-sm font-bold">Kelas</h2>
        </template>
        <div class="space-y-3">
          <form class="space-y-2" @submit.prevent="createClass">
            <USelect v-model="classForm.semesterId" :items="semesterOptions" placeholder="Pilih semester" size="sm" class="w-full" />
            <UInput v-model="classForm.code" placeholder="Kode kelas (mis. 04SIFE003)" size="sm" class="w-full" required />
            <UInput v-model="classForm.name" placeholder="Nama kelas" size="sm" class="w-full" required />
            <div class="flex items-center justify-between">
              <UCheckbox v-model="classForm.isDefault" label="Kelas default" />
              <UButton type="submit" size="xs" color="primary">Simpan</UButton>
            </div>
          </form>

          <div class="divide-y divide-slate-200 dark:divide-slate-800 pt-2">
            <div v-for="c in classes" :key="c.id" class="py-2 flex items-center justify-between text-xs">
              <div>
                <span class="font-semibold">{{ c.code }}</span> — {{ c.name }}
                <UBadge v-if="c.isDefault" color="primary" variant="subtle" size="xs" class="ml-1">Default</UBadge>
              </div>
              <UButton icon="i-lucide-trash-2" color="error" variant="ghost" size="xs" aria-label="Hapus kelas" @click="removeClass(c.id)" />
            </div>
          </div>
        </div>
      </UCard>
    </div>

    <UCard>
      <template #header>
        <h2 class="text-sm font-bold">Salin Mahasiswa Antar Kelas / Semester</h2>
      </template>
      <form class="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end" @submit.prevent="handleClone">
        <UFormField label="Kelas Asal">
          <USelect v-model="cloneForm.sourceClassId" :items="classOptions" placeholder="Pilih asal" size="sm" class="w-full" />
        </UFormField>
        <UFormField label="Kelas Tujuan">
          <USelect v-model="cloneForm.targetClassId" :items="classOptions" placeholder="Pilih tujuan" size="sm" class="w-full" />
        </UFormField>
        <UButton type="submit" size="sm" color="primary" icon="i-lucide-copy" block>
          Salin Anggota
        </UButton>
      </form>
    </UCard>
  </div>
</template>
