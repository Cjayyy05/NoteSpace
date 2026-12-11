<script setup>
import { computed } from 'vue';

const props = defineProps({
  variant: {
    type: String,
    default: 'secondary', // 'primary' | 'secondary' | 'ghost' | 'danger' | 'danger-ghost' | 'icon'
  },
  size: {
    type: String,
    default: 'sm', // 'sm' | 'md' | 'icon'
  },
  type: {
    type: String,
    default: 'button',
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  loading: {
    type: Boolean,
    default: false,
  },
});

const variantClass = computed(() => {
  switch (props.variant) {
    case 'primary':
      return 'bg-[var(--accent-bg)] text-[var(--accent-fg)] border border-transparent shadow-xs hover:bg-[var(--accent-bg-hover)] disabled:bg-[var(--bg-subtle)] disabled:text-[var(--ink-faint)] disabled:shadow-none';
    case 'danger':
      return 'bg-[var(--danger-solid)] text-white border border-transparent shadow-xs hover:bg-[var(--danger-solid-hover)] disabled:opacity-55';
    case 'danger-ghost':
      return 'bg-transparent text-[var(--ink-muted)] border border-transparent hover:bg-[var(--danger-bg)] hover:text-[var(--danger-fg)] hover:border-[var(--danger-border)] disabled:opacity-45';
    case 'ghost':
      return 'bg-transparent text-[var(--ink-secondary)] border border-transparent hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] disabled:opacity-45';
    case 'icon':
      return 'bg-transparent text-[var(--ink-muted)] border border-transparent hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] disabled:opacity-45';
    case 'secondary':
    default:
      return 'bg-[var(--bg-paper)] text-[var(--ink-secondary)] border border-[var(--border-subtle)] hover:bg-[var(--bg-sidebar-hover)] hover:text-[var(--ink-primary)] hover:border-[var(--border-strong)] disabled:opacity-45';
  }
});

const sizeClass = computed(() => {
  switch (props.size) {
    case 'md':
      return 'px-4 py-2 text-xs font-semibold rounded-xl gap-2';
    case 'icon':
      return 'h-8 w-8 rounded-lg justify-center';
    case 'sm':
    default:
      return 'px-3 py-1.5 text-xs font-semibold rounded-lg gap-1.5';
  }
});
</script>

<template>
  <button
    :type="type"
    :disabled="disabled || loading"
    class="btn-tactile inline-flex items-center justify-center select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink-primary)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--bg-paper)] disabled:cursor-not-allowed cursor-pointer"
    :class="[variantClass, sizeClass]"
  >
    <svg
      v-if="loading"
      class="h-3.5 w-3.5 animate-spin shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" />
      <path
        class="opacity-80"
        fill="currentColor"
        d="M4 12a8 8 0 0 1 8-8v3a5 5 0 0 0-5 5H4Z"
      />
    </svg>
    <slot />
  </button>
</template>
