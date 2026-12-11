<script setup>
import { formatFullTimestamp } from '../utils/formatters.js';

defineProps({
  note: {
    type: Object,
    required: true,
  },
});
</script>

<template>
  <div
    class="pointer-events-none select-none flex h-full flex-1 flex-col bg-[var(--bg-desk)] overflow-hidden"
    aria-hidden="true"
  >
    <!-- Matching toolbar placeholder so sheet aligns seamlessly -->
    <div class="h-14 shrink-0 border-b border-[var(--border-subtle)]/70" />

    <div class="relative flex-1 overflow-hidden px-0 py-0 sm:px-6 sm:py-6 lg:px-10">
      <div class="relative mx-auto h-full w-full max-w-[760px]">
        <!-- Left Torn Paper Half -->
        <div
          class="paper-sheet paper-tear-half-left absolute inset-0 flex flex-col px-6 py-8 sm:rounded-2xl sm:border sm:px-12 sm:py-12"
        >
          <div class="mb-4 font-mono text-[11px] text-[var(--ink-muted)]">
            Updated {{ formatFullTimestamp(note.updatedAt) }}
          </div>
          <h2
            class="font-serif text-[28px] font-medium leading-[1.2] tracking-[-0.02em] text-[var(--ink-primary)] sm:text-[34px] truncate"
          >
            {{ note.title || 'Untitled note' }}
          </h2>
          <hr class="my-6 border-[var(--border-subtle)]/70" />
          <p
            class="whitespace-pre-wrap text-[15.5px] leading-[1.8] text-[var(--ink-secondary)] line-clamp-10 sm:text-base"
          >
            {{ note.content }}
          </p>
        </div>

        <!-- Right Torn Paper Half -->
        <div
          class="paper-sheet paper-tear-half-right absolute inset-0 flex flex-col px-6 py-8 sm:rounded-2xl sm:border sm:px-12 sm:py-12"
        >
          <div class="mb-4 font-mono text-[11px] text-[var(--ink-muted)]">
            Updated {{ formatFullTimestamp(note.updatedAt) }}
          </div>
          <h2
            class="font-serif text-[28px] font-medium leading-[1.2] tracking-[-0.02em] text-[var(--ink-primary)] sm:text-[34px] truncate"
          >
            {{ note.title || 'Untitled note' }}
          </h2>
          <hr class="my-6 border-[var(--border-subtle)]/70" />
          <p
            class="whitespace-pre-wrap text-[15.5px] leading-[1.8] text-[var(--ink-secondary)] line-clamp-10 sm:text-base"
          >
            {{ note.content }}
          </p>
        </div>

        <!-- Subtle Center Tear Seam Highlight -->
        <div
          class="paper-tear-seam absolute inset-y-4 left-1/2 w-[2px] -translate-x-1/2 rounded-full bg-[var(--ink-muted)]/35"
        />
      </div>
    </div>

    <div class="h-10 shrink-0" />
  </div>
</template>
