<script setup>
import { computed, ref } from 'vue';
import BrandLogo from './BrandLogo.vue';
import DropdownMenu from './DropdownMenu.vue';
import NoteListItem from './NoteListItem.vue';
import PaperButton from './PaperButton.vue';
import ThemeToggle from './ThemeToggle.vue';

const props = defineProps({
  totalCount: {
    type: Number,
    required: true,
  },
  items: {
    type: Array,
    required: true,
  },
  searchQuery: {
    type: String,
    default: '',
  },
  hasSearchQuery: {
    type: Boolean,
    default: false,
  },
  sortBy: {
    type: String,
    default: 'updated',
  },
  selectedNoteId: {
    type: Number,
    default: null,
  },
  isCreating: {
    type: Boolean,
    default: false,
  },
  isLoading: {
    type: Boolean,
    default: false,
  },
  loadError: {
    type: String,
    default: null,
  },
  isDark: {
    type: Boolean,
    required: true,
  },
  collapsed: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits([
  'select',
  'create',
  'delete',
  'toggle-pin',
  'retry',
  'toggle-theme',
  'toggle-collapse',
  'update:searchQuery',
  'clear-search',
  'update:sortBy',
]);

const searchInputRef = ref(null);

const SORT_OPTIONS = [
  { value: 'updated', label: 'Last modified', shortLabel: 'Modified' },
  { value: 'created', label: 'Date created', shortLabel: 'Created' },
  { value: 'title', label: 'Title (A–Z)', shortLabel: 'Title' },
];

const isMac =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform || '');
const shortcutPrefix = isMac ? '⌘' : 'Ctrl+';

const activeSortLabel = computed(() => {
  const match = SORT_OPTIONS.find((opt) => opt.value === props.sortBy);
  return match ? match.shortLabel : 'Modified';
});

const matchingSavedCount = computed(
  () => props.items.filter((item) => !item._isDraft).length
);

function focusSearch() {
  searchInputRef.value?.focus();
  searchInputRef.value?.select();
}

function handleSearchKeydown(event) {
  if (event.key === 'Escape') {
    event.preventDefault();
    if (props.searchQuery) {
      emit('clear-search');
    } else {
      searchInputRef.value?.blur();
    }
  }
}

defineExpose({ focusSearch });
</script>

<template>
  <aside
    :aria-hidden="collapsed ? 'true' : undefined"
    class="sidebar-shell h-full w-full shrink-0 overflow-hidden bg-[var(--bg-sidebar)]"
    :class="
      collapsed
        ? 'md:w-0 md:border-r-0 md:opacity-0 md:pointer-events-none'
        : 'md:w-[300px] lg:w-[320px] md:border-r md:border-[var(--border-subtle)] md:opacity-100'
    "
  >
    <div class="flex h-full w-full flex-col md:w-[300px] lg:w-[320px]">
      <!-- Minimal Brand Header -->
      <div
        class="flex h-14 shrink-0 items-center justify-between border-b border-[var(--border-subtle)]/80 px-4"
      >
        <div class="flex items-center gap-2 text-[var(--ink-primary)]">
          <BrandLogo :size="26" />
          <h1 class="text-[15px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
            NoteSpace
          </h1>
        </div>

        <div class="flex items-center gap-1">
          <ThemeToggle :is-dark="isDark" @toggle="emit('toggle-theme')" />

          <div class="hidden md:flex">
            <PaperButton
              variant="icon"
              size="icon"
              aria-label="Collapse sidebar"
              title="Collapse sidebar (Ctrl+B)"
              @click="emit('toggle-collapse')"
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
                <path d="m15 10-2 2 2 2" />
              </svg>
            </PaperButton>
          </div>
        </div>
      </div>

      <!-- Primary Action & Instant Search -->
      <div class="shrink-0 space-y-2.5 px-3.5 pt-3.5 pb-2">
        <PaperButton
          variant="primary"
          size="md"
          class="w-full"
          @click="emit('create')"
        >
          <svg
            class="h-3.5 w-3.5"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            stroke-width="2.2"
          >
            <path stroke-linecap="round" stroke-linejoin="round" d="M10 4v12M4 10h12" />
          </svg>
          <span>New Note</span>
        </PaperButton>

        <!-- Search Input -->
        <div class="relative flex items-center">
          <svg
            class="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[var(--ink-muted)]"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            aria-hidden="true"
          >
            <circle cx="9" cy="9" r="5.75" />
            <path stroke-linecap="round" d="m13.5 13.5 3.25 3.25" />
          </svg>

          <label for="notes-search-input" class="sr-only">Search notes</label>
          <input
            id="notes-search-input"
            ref="searchInputRef"
            :value="searchQuery"
            type="text"
            autocomplete="off"
            spellcheck="false"
            placeholder="Search notes..."
            class="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-paper)] py-2 pl-8.5 pr-14 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] transition-colors focus:border-[var(--border-strong)] focus:outline-none"
            @input="emit('update:searchQuery', $event.target.value)"
            @keydown="handleSearchKeydown"
          />

          <button
            v-if="searchQuery"
            type="button"
            aria-label="Clear search"
            title="Clear search"
            class="btn-tactile absolute right-2 rounded-md p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] cursor-pointer"
            @click="emit('clear-search')"
          >
            <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 6l8 8M14 6l-8 8" />
            </svg>
          </button>

          <kbd
            v-else
            class="pointer-events-none absolute right-2.5 hidden rounded border border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-1.5 py-0.5 font-mono text-[9.5px] text-[var(--ink-muted)] sm:inline-block"
          >
            {{ shortcutPrefix }}K
          </kbd>
        </div>
      </div>

      <!-- Compact Count & Sort Row -->
      <div class="relative z-10 flex items-center justify-between px-4 pt-1 pb-2.5">
        <div class="flex items-center gap-1.5">
          <span
            class="text-[10.5px] font-semibold uppercase tracking-[0.11em] text-[var(--ink-muted)]"
          >
            {{ hasSearchQuery ? 'Results' : 'All Notes' }}
          </span>
          <span
            class="rounded-full bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-[var(--ink-secondary)]"
          >
            {{ hasSearchQuery ? matchingSavedCount : totalCount }}
          </span>
        </div>

        <!-- Sort Dropdown -->
        <DropdownMenu align="right" width-class="w-44" label="Sort notes">
          <template #trigger="{ toggle, isOpen }">
            <button
              type="button"
              :aria-expanded="isOpen"
              aria-haspopup="menu"
              aria-label="Sort notes"
              class="btn-tactile inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink-primary)] cursor-pointer"
              @click="toggle"
            >
              <svg
                class="h-3 w-3 text-[var(--ink-muted)]"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                aria-hidden="true"
              >
                <path stroke-linecap="round" stroke-linejoin="round" d="M3.5 6h13M6 10h8M8.5 14h3" />
              </svg>
              <span>{{ activeSortLabel }}</span>
              <svg
                class="h-3 w-3 text-[var(--ink-muted)] transition-transform duration-150"
                :class="{ 'rotate-180': isOpen }"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                aria-hidden="true"
              >
                <path stroke-linecap="round" stroke-linejoin="round" d="m6 8 4 4 4-4" />
              </svg>
            </button>
          </template>

          <template #default="{ close }">
            <button
              v-for="option in SORT_OPTIONS"
              :key="option.value"
              type="button"
              role="menuitemradio"
              :aria-checked="sortBy === option.value"
              class="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-[var(--bg-subtle)] cursor-pointer"
              :class="
                sortBy === option.value
                  ? 'font-semibold text-[var(--ink-primary)]'
                  : 'text-[var(--ink-secondary)]'
              "
              @click="
                emit('update:sortBy', option.value);
                close();
              "
            >
              <span>{{ option.label }}</span>
              <svg
                v-if="sortBy === option.value"
                class="h-3.5 w-3.5 text-[var(--ink-primary)]"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  fill-rule="evenodd"
                  d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z"
                  clip-rule="evenodd"
                />
              </svg>
            </button>
          </template>
        </DropdownMenu>
      </div>

      <!-- Unified All Notes List -->
      <div class="workspace-scroll flex-1 overflow-y-auto px-3 pb-4">
        <!-- Loading Skeletons -->
        <div v-if="isLoading" class="space-y-2 py-0.5" aria-label="Loading notes">
          <div
            v-for="n in 4"
            :key="n"
            class="animate-pulse rounded-xl border border-[var(--card-border)] bg-[var(--card-bg)] p-3.5"
          >
            <div class="h-3.5 w-2/3 rounded bg-[var(--bg-subtle)]" />
            <div class="mt-2.5 h-2.5 w-full rounded bg-[var(--bg-subtle)]/70" />
            <div class="mt-1.5 h-2.5 w-3/4 rounded bg-[var(--bg-subtle)]/60" />
          </div>
        </div>

        <!-- Error State -->
        <div
          v-else-if="loadError"
          role="alert"
          class="mt-1 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] p-4 text-left"
        >
          <p class="text-xs font-semibold text-[var(--danger-fg)]">Could not load notes</p>
          <p class="mt-1 text-xs leading-relaxed text-[var(--danger-fg)]/90">{{ loadError }}</p>
          <PaperButton
            variant="secondary"
            size="sm"
            class="mt-3"
            @click="emit('retry')"
          >
            Try again
          </PaperButton>
        </div>

        <!-- Empty Workspace State -->
        <div
          v-else-if="totalCount === 0 && !isCreating"
          class="mt-1 rounded-xl border border-dashed border-[var(--border-strong)]/80 bg-[var(--bg-paper)]/45 px-4 py-8 text-center"
        >
          <p class="font-serif text-[15px] font-medium text-[var(--ink-primary)]">No notes yet</p>
          <p class="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
            Start a fresh sheet to capture thoughts, outlines, or daily notes.
          </p>
        </div>

        <!-- Empty Search Results State -->
        <div
          v-else-if="hasSearchQuery && matchingSavedCount === 0 && !isCreating"
          class="mt-1 rounded-xl border border-dashed border-[var(--border-strong)]/80 bg-[var(--bg-paper)]/45 px-4 py-7 text-center"
        >
          <p class="font-serif text-[15px] font-medium text-[var(--ink-primary)]">
            No matching notes
          </p>
          <p class="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
            Nothing matched “{{ searchQuery.trim() }}”.
          </p>
          <PaperButton
            variant="secondary"
            size="sm"
            class="mt-3"
            @click="emit('clear-search')"
          >
            Clear search
          </PaperButton>
        </div>

        <!-- Single Unified All Notes List (includes active draft with stable key) -->
        <TransitionGroup
          v-else
          name="note-list"
          tag="div"
          aria-label="All notes"
          class="relative space-y-2 py-0.5"
        >
          <NoteListItem
            v-for="item in items"
            :key="item._clientKey ?? item.id"
            :note="item"
            :sort-by="sortBy"
            :is-active="item._isDraft || (!isCreating && item.id === selectedNoteId)"
            @select="emit('select', $event)"
            @delete="emit('delete', $event)"
            @toggle-pin="emit('toggle-pin', $event)"
          />
        </TransitionGroup>
      </div>

      <!-- Subtle Footer -->
      <div
        class="flex h-10 shrink-0 items-center justify-between border-t border-[var(--border-subtle)]/80 px-4 font-mono text-[10.5px] text-[var(--ink-muted)]"
      >
        <span class="tabular-nums">
          {{ totalCount }} {{ totalCount === 1 ? 'sheet' : 'sheets' }}
        </span>
        <span class="hidden sm:inline opacity-75">{{ shortcutPrefix }}K search · {{ shortcutPrefix }}B</span>
      </div>
    </div>
  </aside>
</template>
