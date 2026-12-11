<script setup>
import { computed } from 'vue';
import { formatRelativeTime, getNoteExcerpt } from '../utils/formatters.js';

const props = defineProps({
  note: {
    type: Object,
    required: true,
  },
  isActive: {
    type: Boolean,
    default: false,
  },
  sortBy: {
    type: String,
    default: 'updated',
  },
});

const emit = defineEmits(['select', 'delete', 'toggle-pin']);

const isDraft = computed(() => Boolean(props.note._isDraft));
const excerpt = computed(() => getNoteExcerpt(props.note.content, 105));
const timestampLabel = computed(() => {
  if (isDraft.value) return 'Unsaved draft';
  if (props.sortBy === 'created') {
    return `Created ${formatRelativeTime(props.note.createdAt)}`;
  }
  return formatRelativeTime(props.note.updatedAt);
});

function handleCardSelect() {
  if (isDraft.value) return;
  emit('select', props.note.id);
}

function handleCardKeydown(event) {
  if (event.target !== event.currentTarget) return;
  event.preventDefault();
  handleCardSelect();
}
</script>

<template>
  <div
    role="button"
    tabindex="0"
    :aria-current="isActive ? 'true' : undefined"
    class="note-card group relative flex flex-col gap-1.5 rounded-xl border px-3.5 py-3 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink-primary)]"
    :class="{ 'note-card-active': isActive }"
    @click="handleCardSelect"
    @keydown.enter="handleCardKeydown"
    @keydown.space="handleCardKeydown"
  >
    <span
      class="absolute inset-y-2.5 left-0 w-[3px] rounded-r-full bg-[var(--ink-primary)] transition-all duration-200"
      :class="isActive ? 'opacity-100 scale-y-100' : 'opacity-0 scale-y-50'"
      aria-hidden="true"
    />

    <div class="flex min-h-[22px] items-center justify-between gap-2">
      <h3
        class="min-w-0 flex-1 truncate text-[13.5px] font-semibold leading-5 tracking-[-0.01em] transition-colors duration-150"
        :class="isActive ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-primary)]/90'"
      >
        {{ note.title }}
      </h3>

      <span
        v-if="isDraft"
        class="shrink-0 rounded-full bg-[var(--bg-paper)] px-2 py-0.5 text-[10px] font-semibold text-[var(--ink-secondary)]"
      >
        Draft
      </span>

      <div v-else class="flex shrink-0 items-center gap-0.5">
        <button
          type="button"
          :aria-label="`Delete ${note.title}`"
          title="Delete note"
          class="btn-tactile rounded-md p-1 text-[var(--ink-muted)] opacity-100 sm:opacity-0 hover:bg-[var(--danger-bg)] hover:text-[var(--danger-fg)] focus:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--danger-solid)] group-hover:opacity-100 cursor-pointer"
          @click.stop="emit('delete', note)"
        >
          <svg
            class="h-3.5 w-3.5"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            stroke-width="1.75"
            aria-hidden="true"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M4 6h12M8 6V4.5A1.5 1.5 0 0 1 9.5 3h1A1.5 1.5 0 0 1 12 4.5V6m-6 0 .75 9.5A1.5 1.5 0 0 0 8.25 17h3.5a1.5 1.5 0 0 0 1.5-1.5L14 6"
            />
          </svg>
        </button>

        <button
          type="button"
          :aria-label="note.isPinned ? `Unpin ${note.title}` : `Pin ${note.title}`"
          :aria-pressed="note.isPinned"
          :title="note.isPinned ? 'Unpin note' : 'Pin note'"
          class="btn-tactile rounded-md p-1 transition-opacity focus:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink-primary)] cursor-pointer"
          :class="
            note.isPinned
              ? 'text-[var(--ink-primary)] opacity-100 hover:bg-[var(--bg-subtle)]'
              : 'text-[var(--ink-muted)] opacity-100 sm:opacity-0 group-hover:opacity-100 hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]'
          "
          @click.stop="emit('toggle-pin', note)"
        >
          <svg
            class="h-3.5 w-3.5"
            viewBox="0 0 24 24"
            :fill="note.isPinned ? 'currentColor' : 'none'"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M12 17v5" />
            <path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" />
          </svg>
        </button>
      </div>
    </div>

    <p
      class="truncate text-xs leading-5"
      :class="excerpt ? 'text-[var(--ink-secondary)]' : 'italic text-[var(--ink-muted)]'"
    >
      {{ excerpt || (isDraft ? 'Fresh sheet — not saved yet' : 'Empty sheet') }}
    </p>

    <div class="flex items-center justify-between pt-0.5 font-mono text-[10.5px] text-[var(--ink-muted)]">
      <span>{{ timestampLabel }}</span>
    </div>
  </div>
</template>
