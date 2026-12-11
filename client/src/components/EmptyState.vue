<script setup>
import BrandLogo from './BrandLogo.vue';
import PaperButton from './PaperButton.vue';
import ThemeToggle from './ThemeToggle.vue';

defineProps({
  hasNotes: {
    type: Boolean,
    default: false,
  },
  sidebarCollapsed: {
    type: Boolean,
    default: false,
  },
  isDark: {
    type: Boolean,
    required: true,
  },
});

const emit = defineEmits(['create', 'expand-sidebar', 'toggle-theme']);
</script>

<template>
  <section class="flex h-full flex-1 flex-col bg-[var(--bg-desk)]">
    <!-- Top bar shown when sidebar is collapsed so controls remain reachable -->
    <header
      v-if="sidebarCollapsed"
      class="hidden md:flex h-14 shrink-0 items-center justify-between border-b border-[var(--border-subtle)]/75 px-6"
    >
      <div class="flex items-center gap-2">
        <PaperButton
          variant="icon"
          size="icon"
          aria-label="Expand sidebar"
          title="Expand sidebar (Ctrl+B)"
          @click="emit('expand-sidebar')"
        >
          <svg
            class="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <rect x="3" y="4" width="18" height="16" rx="2.5" />
            <path d="M9 4v16" />
            <path d="m14 10 2 2-2 2" />
          </svg>
        </PaperButton>

        <div class="flex items-center gap-2 text-[var(--ink-primary)]">
          <BrandLogo :size="22" />
          <span class="text-sm font-semibold tracking-[-0.02em]">NoteSpace</span>
        </div>
      </div>

      <ThemeToggle :is-dark="isDark" @toggle="emit('toggle-theme')" />
    </header>

    <div class="flex flex-1 items-center justify-center p-6">
      <div
        class="paper-sheet animate-in fade-in zoom-in-95 duration-200 flex w-full max-w-md flex-col items-center rounded-2xl border px-8 py-12 text-center"
      >
        <div
          class="flex h-16 w-16 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-desk)] text-[var(--ink-primary)]"
        >
          <BrandLogo :size="38" />
        </div>

        <h2
          class="mt-6 font-serif text-2xl font-medium tracking-[-0.02em] text-[var(--ink-primary)]"
        >
          {{ hasNotes ? 'Select a sheet to read' : 'A quiet space for your notes' }}
        </h2>

        <p class="mt-2 max-w-xs text-sm leading-relaxed text-[var(--ink-muted)]">
          {{
            hasNotes
              ? 'Open any note from the sidebar, or pull a fresh sheet onto your workspace.'
              : 'Create your first note to begin writing in a calm, distraction-free paper workspace.'
          }}
        </p>

        <PaperButton
          variant="primary"
          size="md"
          class="mt-7"
          @click="emit('create')"
        >
          <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M10 4v12M4 10h12" />
          </svg>
          <span>{{ hasNotes ? 'New Note' : 'Create Your First Note' }}</span>
        </PaperButton>
      </div>
    </div>
  </section>
</template>
