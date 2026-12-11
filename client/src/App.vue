<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import AppSidebar from './components/AppSidebar.vue';
import NoteEditor from './components/NoteEditor.vue';
import EmptyState from './components/EmptyState.vue';
import PaperTearEffect from './components/PaperTearEffect.vue';
import ConfirmDialog from './components/ConfirmDialog.vue';
import ToastNotice from './components/ToastNotice.vue';
import { useNotes } from './composables/useNotes.js';
import { useTheme } from './composables/useTheme.js';

const SIDEBAR_STORAGE_KEY = 'notespace-sidebar-collapsed';

const { isDark, toggleTheme } = useTheme();
const sidebarRef = ref(null);

const {
  notes,
  sidebarItems,
  searchQuery,
  hasSearchQuery,
  sortBy,
  selectedNoteId,
  selectedNote,
  mode,
  sheetTransitionKind,
  sheetKey,
  tearingNote,
  draft,
  isLoading,
  isSaving,
  isDeleting,
  isDuplicating,
  loadError,
  validationError,
  noteToDelete,
  pendingDiscardAction,
  toast,
  isDirty,
  canSave,
  loadNotes,
  setSortBy,
  clearSearch,
  selectNote,
  startNewNote,
  saveCurrentNote,
  togglePinNote,
  duplicateNote,
  downloadCurrentNote,
  discardChanges,
  clearValidationError,
  requestDelete,
  cancelDelete,
  confirmDelete,
  runWithUnsavedGuard,
  confirmDiscardNavigation,
  cancelDiscardNavigation,
  dismissToast,
} = useNotes();

// Desktop collapsible sidebar state (persisted)
const sidebarCollapsed = ref(false);
// Mobile master-detail view state ('list' | 'editor')
const mobileView = ref('list');

function persistSidebar(collapsed) {
  sidebarCollapsed.value = collapsed;
  try {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed));
  } catch {
    // Ignore storage errors
  }
}

function toggleSidebar() {
  persistSidebar(!sidebarCollapsed.value);
}

async function focusSearchBar() {
  if (window.innerWidth >= 768) {
    if (sidebarCollapsed.value) {
      persistSidebar(false);
    }
    await nextTick();
    sidebarRef.value?.focusSearch();
    return;
  }

  // On mobile, ensure list pane is visible before focusing search
  if (mobileView.value === 'editor') {
    runWithUnsavedGuard(async () => {
      mobileView.value = 'list';
      if (mode.value === 'create' || isDirty.value) {
        discardChanges();
      }
      await nextTick();
      sidebarRef.value?.focusSearch();
    });
  } else {
    sidebarRef.value?.focusSearch();
  }
}

function handleSelectNote(id) {
  selectNote(id, () => {
    mobileView.value = 'editor';
  });
}

function handleStartNewNote() {
  startNewNote(() => {
    mobileView.value = 'editor';
  });
}

function handleDuplicateNote(note) {
  duplicateNote(note, () => {
    mobileView.value = 'editor';
  });
}

function handleBackToList() {
  runWithUnsavedGuard(() => {
    mobileView.value = 'list';
    if (mode.value === 'create' || isDirty.value) {
      discardChanges();
    }
  });
}

function handleDiscard() {
  discardChanges(() => {
    if (notes.value.length === 0) {
      mobileView.value = 'list';
    }
  });
}

function handleConfirmDelete() {
  confirmDelete(() => {
    if (notes.value.length === 0) {
      mobileView.value = 'list';
    }
  });
}

function isEditableElement(el) {
  if (!el) return false;
  const tag = el.tagName?.toLowerCase();
  return tag === 'input' || tag === 'textarea' || el.isContentEditable;
}

function handleGlobalKeydown(event) {
  const key = event.key.toLowerCase();

  // Ctrl+K / Cmd+K focuses search (expanding sidebar if collapsed)
  if ((event.ctrlKey || event.metaKey) && key === 'k') {
    event.preventDefault();
    focusSearchBar();
    return;
  }

  // '/' focuses search when not actively typing inside an input/textarea
  if (
    event.key === '/' &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.altKey &&
    !isEditableElement(document.activeElement)
  ) {
    event.preventDefault();
    focusSearchBar();
    return;
  }

  // Ctrl+B / Cmd+B toggles desktop sidebar
  if ((event.ctrlKey || event.metaKey) && key === 'b') {
    if (window.innerWidth >= 768) {
      event.preventDefault();
      toggleSidebar();
    }
  }
}

function handleBeforeUnload(event) {
  if (isDirty.value) {
    event.preventDefault();
    event.returnValue = '';
  }
}

onMounted(() => {
  try {
    sidebarCollapsed.value = localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
  } catch {
    sidebarCollapsed.value = false;
  }

  loadNotes({ autoSelectFirst: true });
  window.addEventListener('keydown', handleGlobalKeydown);
  window.addEventListener('beforeunload', handleBeforeUnload);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleGlobalKeydown);
  window.removeEventListener('beforeunload', handleBeforeUnload);
});
</script>

<template>
  <div class="flex h-dvh w-full overflow-hidden bg-[var(--bg-desk)] text-[var(--ink-primary)]">
    <!-- Collapsible Sidebar on desktop, full-screen list on mobile when mobileView === 'list' -->
    <div
      class="h-full w-full md:w-auto md:flex"
      :class="mobileView === 'list' ? 'flex' : 'hidden'"
    >
      <AppSidebar
        ref="sidebarRef"
        :total-count="notes.length"
        :items="sidebarItems"
        :search-query="searchQuery"
        :has-search-query="hasSearchQuery"
        :sort-by="sortBy"
        :selected-note-id="selectedNoteId"
        :is-creating="mode === 'create'"
        :is-loading="isLoading"
        :load-error="loadError"
        :is-dark="isDark"
        :collapsed="sidebarCollapsed"
        @select="handleSelectNote"
        @create="handleStartNewNote"
        @delete="requestDelete"
        @toggle-pin="togglePinNote"
        @retry="loadNotes({ autoSelectFirst: true })"
        @toggle-theme="toggleTheme"
        @toggle-collapse="toggleSidebar"
        @update:search-query="searchQuery = $event"
        @clear-search="clearSearch"
        @update:sort-by="setSortBy"
      />
    </div>

    <!-- Main Paper Workspace -->
    <main
      class="h-full min-w-0 flex-1 md:flex"
      :class="mobileView === 'editor' ? 'flex' : 'hidden'"
    >
      <PaperTearEffect v-if="tearingNote" :note="tearingNote" />

      <NoteEditor
        v-else-if="mode === 'view' || mode === 'create'"
        :mode="mode"
        :sheet-key="sheetKey"
        :transition-kind="sheetTransitionKind"
        :note="selectedNote"
        :draft="draft"
        :is-dirty="isDirty"
        :can-save="canSave"
        :is-saving="isSaving"
        :is-duplicating="isDuplicating"
        :validation-error="validationError"
        :sidebar-collapsed="sidebarCollapsed"
        :is-dark="isDark"
        @save="saveCurrentNote"
        @discard="handleDiscard"
        @delete="requestDelete"
        @toggle-pin="togglePinNote"
        @duplicate="handleDuplicateNote"
        @download="downloadCurrentNote"
        @back="handleBackToList"
        @clear-error="clearValidationError"
        @expand-sidebar="toggleSidebar"
        @toggle-theme="toggleTheme"
        @create="handleStartNewNote"
      />

      <EmptyState
        v-else
        :has-notes="notes.length > 0"
        :sidebar-collapsed="sidebarCollapsed"
        :is-dark="isDark"
        @create="handleStartNewNote"
        @expand-sidebar="toggleSidebar"
        @toggle-theme="toggleTheme"
      />
    </main>

    <!-- Animated Delete Confirmation Modal -->
    <ConfirmDialog
      :open="Boolean(noteToDelete)"
      title="Delete this sheet?"
      :message="
        noteToDelete
          ? `Are you sure you want to permanently delete “${noteToDelete.title}”? This action cannot be undone.`
          : ''
      "
      confirm-label="Delete Note"
      cancel-label="Cancel"
      variant="danger"
      :is-processing="isDeleting"
      @confirm="handleConfirmDelete"
      @cancel="cancelDelete"
    />

    <!-- Animated Unsaved Changes Confirmation Modal -->
    <ConfirmDialog
      :open="Boolean(pendingDiscardAction)"
      title="Discard unsaved changes?"
      message="You have unsaved edits on this sheet. If you leave now, those changes will be lost."
      confirm-label="Discard Changes"
      cancel-label="Keep Editing"
      variant="warning"
      @confirm="confirmDiscardNavigation"
      @cancel="cancelDiscardNavigation"
    />

    <!-- Animated Toast Feedback -->
    <ToastNotice :toast="toast" @dismiss="dismissToast" />
  </div>
</template>
