<script setup>
defineProps({
  toast: {
    type: Object,
    default: null,
  },
});

const emit = defineEmits(['dismiss']);
</script>

<template>
  <Transition name="toast">
    <div
      v-if="toast"
      :key="toast.id"
      role="status"
      aria-live="polite"
      class="fixed right-5 bottom-12 z-40 flex max-w-sm items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium shadow-lg"
      :style="
        toast.type === 'success'
          ? 'background-color: var(--bg-elevated); border-color: var(--border-paper); color: var(--ink-primary);'
          : toast.type === 'error'
            ? 'background-color: var(--danger-bg); border-color: var(--danger-border); color: var(--danger-fg);'
            : 'background-color: var(--bg-elevated); border-color: var(--border-paper); color: var(--ink-primary);'
      "
    >
      <span
        v-if="toast.type === 'success'"
        class="flex h-4 w-4 shrink-0 items-center justify-center rounded-full"
        style="background-color: var(--status-saved-bg); color: var(--status-saved-fg);"
      >
        <svg class="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
          <path
            fill-rule="evenodd"
            d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z"
            clip-rule="evenodd"
          />
        </svg>
      </span>
      <svg
        v-else-if="toast.type === 'error'"
        class="h-4 w-4 shrink-0"
        viewBox="0 0 20 20"
        fill="currentColor"
      >
        <path
          fill-rule="evenodd"
          d="M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-8-5a.75.75 0 0 1 .75.75v4.5a.75.75 0 0 1-1.5 0v-4.5A.75.75 0 0 1 10 5Zm0 10a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
          clip-rule="evenodd"
        />
      </svg>
      <span
        v-else
        class="h-2 w-2 shrink-0 rounded-full"
        style="background-color: var(--ink-muted);"
      />

      <span class="leading-relaxed">{{ toast.message }}</span>

      <button
        type="button"
        aria-label="Dismiss notification"
        class="ml-1 rounded-md p-0.5 text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-primary)] cursor-pointer"
        @click="emit('dismiss')"
      >
        <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M6 6l8 8M14 6l-8 8" />
        </svg>
      </button>
    </div>
  </Transition>
</template>
