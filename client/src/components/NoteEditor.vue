<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { countWords, formatFullTimestamp } from '../utils/formatters.js';
import BrandLogo from './BrandLogo.vue';
import DropdownMenu from './DropdownMenu.vue';
import PaperButton from './PaperButton.vue';
import ThemeToggle from './ThemeToggle.vue';

const props = defineProps({
  mode: {
    type: String,
    required: true, // 'view' | 'create'
  },
  sheetKey: {
    type: String,
    required: true,
  },
  transitionKind: {
    type: String,
    default: 'switch', // 'create' | 'switch'
  },
  note: {
    type: Object,
    default: null,
  },
  draft: {
    type: Object,
    required: true,
  },
  isDirty: {
    type: Boolean,
    default: false,
  },
  canSave: {
    type: Boolean,
    default: false,
  },
  isSaving: {
    type: Boolean,
    default: false,
  },
  isDuplicating: {
    type: Boolean,
    default: false,
  },
  validationError: {
    type: String,
    default: null,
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

const emit = defineEmits([
  'save',
  'discard',
  'delete',
  'toggle-pin',
  'duplicate',
  'download',
  'back',
  'clear-error',
  'expand-sidebar',
  'toggle-theme',
  'create',
]);

const titleInputRef = ref(null);

const wordCount = computed(() => countWords(props.draft.content));
const charCount = computed(() => props.draft.content.length);
const titleLength = computed(() => props.draft.title.length);

const statusInfo = computed(() => {
  if (props.isSaving) {
    return {
      label: 'Saving…',
      pillStyle: 'background-color: var(--status-draft-bg); color: var(--status-draft-fg);',
      dotStyle: 'background-color: var(--status-draft-dot);',
      pulse: true,
    };
  }
  if (props.mode === 'create') {
    return {
      label: 'Fresh sheet',
      pillStyle: 'background-color: var(--status-draft-bg); color: var(--status-draft-fg);',
      dotStyle: 'background-color: var(--status-draft-dot);',
      pulse: false,
    };
  }
  if (props.isDirty) {
    return {
      label: 'Unsaved',
      pillStyle: 'background-color: var(--status-dirty-bg); color: var(--status-dirty-fg);',
      dotStyle: 'background-color: var(--status-dirty-dot);',
      pulse: false,
    };
  }
  return {
    label: 'Saved',
    pillStyle: 'background-color: var(--status-saved-bg); color: var(--status-saved-fg);',
    dotStyle: 'background-color: var(--status-saved-dot);',
    pulse: false,
  };
});

async function focusTitleIfCreating() {
  if (props.mode === 'create') {
    await nextTick();
    titleInputRef.value?.focus();
  }
}

watch(() => props.sheetKey, focusTitleIfCreating, { immediate: true });

watch(
  () => props.validationError,
  async (error) => {
    if (error) {
      await nextTick();
      titleInputRef.value?.focus();
    }
  }
);

function handleKeydown(event) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
    event.preventDefault();
    if (props.canSave) {
      emit('save');
    }
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown);
});
</script>

<template>
  <section class="flex h-full flex-1 flex-col bg-[var(--bg-desk)] min-w-0">
    <!-- Top Workspace Toolbar -->
    <header
      class="relative z-20 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)]/75 bg-[var(--bg-desk)]/95 px-3 backdrop-blur-xs sm:px-6"
    >
      <div class="flex items-center gap-2 min-w-0">
        <!-- Mobile Back Button -->
        <div class="md:hidden -ml-1.5 flex">
          <PaperButton
            variant="ghost"
            size="sm"
            @click="emit('back')"
          >
            <svg class="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12.5 5 7.5 10l5 5" />
            </svg>
            <span>Notes</span>
          </PaperButton>
        </div>

        <!-- Desktop Expand Sidebar Controls (shown cleanly when sidebar is collapsed) -->
        <Transition name="note-switch">
          <div v-if="sidebarCollapsed" class="hidden md:flex items-center gap-1.5 mr-1">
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

            <div class="flex items-center gap-1.5 pl-0.5 pr-1 text-[var(--ink-primary)]">
              <BrandLogo :size="20" />
              <span class="text-xs font-semibold tracking-[-0.015em]">NoteSpace</span>
            </div>

            <ThemeToggle :is-dark="isDark" @toggle="emit('toggle-theme')" />

            <PaperButton
              variant="ghost"
              size="icon"
              aria-label="New note"
              title="New note"
              @click="emit('create')"
            >
              <svg class="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M10 4v12M4 10h12" />
              </svg>
            </PaperButton>

            <span class="mx-1 h-4 w-px bg-[var(--border-subtle)]" aria-hidden="true" />
          </div>
        </Transition>

        <!-- Status Pill -->
        <div
          class="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] font-medium transition-colors duration-200"
          :style="statusInfo.pillStyle"
        >
          <span
            class="h-1.5 w-1.5 rounded-full"
            :class="{ 'animate-pulse': statusInfo.pulse }"
            :style="statusInfo.dotStyle"
          />
          <span>{{ statusInfo.label }}</span>
        </div>
      </div>

      <!-- Right Action Controls -->
      <div class="flex shrink-0 items-center gap-1 sm:gap-2">
        <PaperButton
          v-if="(mode === 'view' && isDirty) || mode === 'create'"
          variant="secondary"
          size="sm"
          class="whitespace-nowrap"
          :disabled="isSaving"
          @click="emit('discard')"
        >
          {{ mode === 'create' ? 'Cancel' : 'Discard' }}
        </PaperButton>

        <!-- Pin Toggle (Saved Note) -->
        <PaperButton
          v-if="mode === 'view' && note"
          variant="icon"
          size="icon"
          :disabled="isSaving"
          :aria-pressed="note.isPinned"
          :aria-label="note.isPinned ? 'Unpin note' : 'Pin note'"
          :title="note.isPinned ? 'Unpin note' : 'Pin note'"
          :class="note.isPinned ? 'bg-[var(--bg-subtle)] text-[var(--ink-primary)]' : ''"
          @click="emit('toggle-pin', note)"
        >
          <svg
            class="h-4 w-4"
            viewBox="0 0 24 24"
            :fill="note.isPinned ? 'currentColor' : 'none'"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M12 17v5" />
            <path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" />
          </svg>
        </PaperButton>

        <!-- More Note Actions Menu (Duplicate, Download .txt, plus mobile Theme & Delete) -->
        <DropdownMenu align="right" width-class="w-48" label="Note actions">
          <template #trigger="{ toggle, isOpen }">
            <PaperButton
              variant="icon"
              size="icon"
              :disabled="isSaving || isDuplicating"
              :aria-expanded="isOpen"
              aria-haspopup="menu"
              aria-label="More note actions"
              title="More actions"
              @click="toggle"
            >
              <svg class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <circle cx="4.5" cy="10" r="1.4" />
                <circle cx="10" cy="10" r="1.4" />
                <circle cx="15.5" cy="10" r="1.4" />
              </svg>
            </PaperButton>
          </template>

          <template #default="{ close }">
            <button
              v-if="mode === 'view' && note"
              type="button"
              role="menuitem"
              :disabled="isDuplicating"
              class="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] disabled:opacity-50 cursor-pointer"
              @click="
                close();
                emit('duplicate', note);
              "
            >
              <svg
                class="h-3.5 w-3.5 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <rect x="9" y="9" width="11" height="11" rx="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
              <span>Duplicate note</span>
            </button>

            <button
              type="button"
              role="menuitem"
              class="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] cursor-pointer"
              @click="
                close();
                emit('download');
              "
            >
              <svg
                class="h-3.5 w-3.5 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M12 3v12m0 0-4-4m4 4 4-4" />
                <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
              </svg>
              <span>Download as .txt</span>
            </button>

            <button
              type="button"
              role="menuitem"
              class="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] md:hidden cursor-pointer"
              @click="
                close();
                emit('toggle-theme');
              "
            >
              <svg
                v-if="isDark"
                class="h-3.5 w-3.5 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
              <svg
                v-else
                class="h-3.5 w-3.5 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" />
              </svg>
              <span>{{ isDark ? 'Switch to light mode' : 'Switch to dark mode' }}</span>
            </button>

            <template v-if="mode === 'view' && note">
              <div class="my-1 border-t border-[var(--border-subtle)]/70 sm:hidden" />
              <button
                type="button"
                role="menuitem"
                class="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[var(--danger-fg)] transition-colors hover:bg-[var(--danger-bg)] sm:hidden cursor-pointer"
                @click="
                  close();
                  emit('delete', note);
                "
              >
                <svg class="h-3.5 w-3.5 shrink-0" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M4 6h12M8 6V4.5A1.5 1.5 0 0 1 9.5 3h1A1.5 1.5 0 0 1 12 4.5V6m-6 0 .75 9.5A1.5 1.5 0 0 0 8.25 17h3.5a1.5 1.5 0 0 0 1.5-1.5L14 6"
                  />
                </svg>
                <span>Delete note</span>
              </button>
            </template>
          </template>
        </DropdownMenu>

        <div v-if="mode === 'view' && note" class="hidden sm:flex">
          <PaperButton
            variant="danger-ghost"
            size="sm"
            :disabled="isSaving"
            :aria-label="`Delete ${note.title}`"
            title="Delete note"
            @click="emit('delete', note)"
          >
            <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M4 6h12M8 6V4.5A1.5 1.5 0 0 1 9.5 3h1A1.5 1.5 0 0 1 12 4.5V6m-6 0 .75 9.5A1.5 1.5 0 0 0 8.25 17h3.5a1.5 1.5 0 0 0 1.5-1.5L14 6"
              />
            </svg>
            <span>Delete</span>
          </PaperButton>
        </div>

        <PaperButton
          variant="primary"
          size="sm"
          class="whitespace-nowrap"
          :disabled="!canSave"
          :loading="isSaving"
          @click="emit('save')"
        >
          <span class="sm:hidden">Save</span>
          <span class="hidden sm:inline">
            {{ mode === 'create' ? 'Save Note' : 'Save Changes' }}
          </span>
        </PaperButton>
      </div>
    </header>

    <!-- Desk Canvas & Elevated Paper Sheet -->
    <div class="workspace-scroll flex-1 overflow-y-auto px-0 py-0 sm:px-6 sm:py-6 lg:px-10">
      <Transition
        :name="transitionKind === 'create' ? '' : 'note-switch'"
        mode="out-in"
      >
        <article
          :key="sheetKey"
          class="paper-sheet mx-auto flex min-h-full w-full max-w-[760px] flex-col px-6 py-8 sm:rounded-2xl sm:border sm:px-12 sm:py-12"
          :class="{ 'paper-enter-create': transitionKind === 'create' }"
        >
          <!-- Editorial Metadata Row -->
          <div
            v-if="mode === 'view' && note"
            class="mb-5 flex flex-col gap-0.5 font-mono text-[11px] text-[var(--ink-muted)] sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-3 sm:gap-y-1"
          >
            <span
              v-if="note.isPinned"
              class="inline-flex w-fit items-center gap-1 rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 font-sans text-[10.5px] font-medium text-[var(--ink-primary)]"
            >
              <svg class="h-2.5 w-2.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M16 3a1 1 0 0 1 .707.293l4 4a1 1 0 0 1-.14 1.533l-3.79 2.527-.65 3.897a1 1 0 0 1-1.693.543L11.5 12.86l-5.793 5.793a1 1 0 0 1-1.414-1.414L10.086 11.446 7.153 8.513a1 1 0 0 1 .543-1.693l3.897-.65 2.527-3.79A1 1 0 0 1 16 3Z" />
              </svg>
              Pinned
            </span>
            <span>Updated {{ formatFullTimestamp(note.updatedAt) }}</span>
            <span aria-hidden="true" class="hidden text-[var(--ink-faint)] sm:inline">•</span>
            <span>Created {{ formatFullTimestamp(note.createdAt) }}</span>
          </div>

          <div
            v-else
            class="mb-5 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink-muted)]"
          >
            New Note
          </div>

          <!-- Editorial Serif Title Field -->
          <div>
            <label for="note-title-input" class="sr-only">Note title</label>
            <input
              id="note-title-input"
              ref="titleInputRef"
              v-model="draft.title"
              type="text"
              maxlength="200"
              placeholder="Untitled note"
              autocomplete="off"
              class="w-full bg-transparent font-serif text-[28px] font-medium leading-[1.2] tracking-[-0.02em] text-[var(--ink-primary)] placeholder:text-[var(--ink-faint)] focus:outline-none sm:text-[34px]"
              @input="emit('clear-error')"
            />

            <Transition name="note-switch">
              <p
                v-if="validationError"
                role="alert"
                class="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3 py-1.5 text-xs font-medium text-[var(--danger-fg)]"
              >
                <svg class="h-3.5 w-3.5 shrink-0" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fill-rule="evenodd"
                    d="M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-8-5a.75.75 0 0 1 .75.75v4.5a.75.75 0 0 1-1.5 0v-4.5A.75.75 0 0 1 10 5Zm0 10a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
                    clip-rule="evenodd"
                  />
                </svg>
                <span>{{ validationError }}</span>
              </p>
            </Transition>
          </div>

          <hr class="my-6 border-[var(--border-subtle)]/75" />

          <!-- Distraction-Free Prose Content -->
          <label for="note-content-input" class="sr-only">Note content</label>
          <textarea
            id="note-content-input"
            v-model="draft.content"
            placeholder="Begin writing on this sheet..."
            class="min-h-[340px] w-full flex-1 resize-none bg-transparent text-[15.5px] leading-[1.8] text-[var(--ink-secondary)] placeholder:text-[var(--ink-faint)] focus:outline-none sm:text-base"
          />
        </article>
      </Transition>
    </div>

    <!-- Subtle Status Footer -->
    <footer
      class="flex h-10 shrink-0 items-center justify-between border-t border-[var(--border-subtle)]/70 bg-[var(--bg-desk)] px-5 font-mono text-[11px] text-[var(--ink-muted)] sm:px-6"
    >
      <div class="flex items-center gap-3 tabular-nums">
        <span>{{ wordCount }} {{ wordCount === 1 ? 'word' : 'words' }}</span>
        <span aria-hidden="true" class="text-[var(--ink-faint)]">·</span>
        <span>{{ charCount.toLocaleString() }} {{ charCount === 1 ? 'char' : 'chars' }}</span>
        <template v-if="titleLength >= 150">
          <span aria-hidden="true" class="text-[var(--ink-faint)]">·</span>
          <span :style="titleLength >= 200 ? 'color: var(--status-dirty-fg);' : ''">
            Title {{ titleLength }}/200
          </span>
        </template>
      </div>

      <span class="hidden sm:inline opacity-80">
        <kbd
          class="rounded border border-[var(--border-subtle)] bg-[var(--bg-paper)] px-1.5 py-0.5 text-[10px] text-[var(--ink-secondary)]"
        >Ctrl</kbd>
        +
        <kbd
          class="rounded border border-[var(--border-subtle)] bg-[var(--bg-paper)] px-1.5 py-0.5 text-[10px] text-[var(--ink-secondary)]"
        >S</kbd>
        to save
      </span>
    </footer>
  </section>
</template>
