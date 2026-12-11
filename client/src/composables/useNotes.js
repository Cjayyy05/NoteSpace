import { computed, reactive, ref } from 'vue';
import {
  createNote,
  deleteNote,
  duplicateNote as duplicateNoteApi,
  fetchNotes,
  setNotePinned,
  updateNote,
} from '../services/notesApi.js';
import { downloadNoteAsText } from '../utils/exportNote.js';
import { prefersReducedMotion } from './useTheme.js';

const SORT_STORAGE_KEY = 'notespace-sort-by';
const VALID_SORT_MODES = new Set(['updated', 'created', 'title']);

function readSavedSortMode() {
  try {
    const saved = localStorage.getItem(SORT_STORAGE_KEY);
    if (saved && VALID_SORT_MODES.has(saved)) {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return 'updated';
}

function compareNotes(a, b, sortBy) {
  if (sortBy === 'title') {
    const titleDiff = a.title.localeCompare(b.title, undefined, {
      sensitivity: 'base',
      numeric: true,
    });
    if (titleDiff !== 0) return titleDiff;
  } else if (sortBy === 'created') {
    const createdDiff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    if (createdDiff !== 0) return createdDiff;
  }

  const updatedDiff = new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  return updatedDiff !== 0 ? updatedDiff : b.id - a.id;
}

export function useNotes() {
  const notes = ref([]);
  const selectedNoteId = ref(null);
  const mode = ref('idle'); // 'idle' | 'view' | 'create'

  // Search & sort state
  const searchQuery = ref('');
  const sortBy = ref(readSavedSortMode()); // 'updated' | 'created' | 'title'

  // Motion & seamless draft-to-saved handoff state
  const sheetTransitionKind = ref('switch'); // 'create' | 'switch'
  const sheetKey = ref('idle');
  const createCounter = ref(0);
  const activeDraftKey = ref(null);
  const tearingNote = ref(null);
  let tearTimer = null;

  const draft = reactive({
    title: '',
    content: '',
  });

  const isLoading = ref(false);
  const isSaving = ref(false);
  const isDeleting = ref(false);
  const isDuplicating = ref(false);
  const pinningIds = new Set();

  const loadError = ref(null);
  const validationError = ref(null);

  const noteToDelete = ref(null);
  const pendingDiscardAction = ref(null);

  const toast = ref(null);
  let toastTimer = null;

  const selectedNote = computed(
    () => notes.value.find((note) => note.id === selectedNoteId.value) || null
  );

  const normalizedQuery = computed(() => searchQuery.value.trim().toLowerCase());
  const hasSearchQuery = computed(() => normalizedQuery.value.length > 0);

  const filteredSortedNotes = computed(() => {
    const query = normalizedQuery.value;
    const filtered = query
      ? notes.value.filter(
          (note) =>
            note.title.toLowerCase().includes(query) ||
            note.content.toLowerCase().includes(query)
        )
      : notes.value;

    return [...filtered].sort((a, b) => compareNotes(a, b, sortBy.value));
  });

  const pinnedNotes = computed(() =>
    filteredSortedNotes.value.filter((note) => note.isPinned)
  );

  const unpinnedNotes = computed(() =>
    filteredSortedNotes.value.filter((note) => !note.isPinned)
  );

  const visibleNotesOrdered = computed(() => [
    ...pinnedNotes.value,
    ...unpinnedNotes.value,
  ]);

  // Unified sidebar list: inserts the active unsaved draft at its exact natural slot
  // (right after pinned notes) using a stable _clientKey that transfers to the saved note
  // on save, eliminating any TransitionGroup exit/enter jump or duplicate card flicker.
  const sidebarItems = computed(() => {
    if (mode.value !== 'create' || !activeDraftKey.value) {
      return visibleNotesOrdered.value;
    }

    const draftItem = {
      id: null,
      _isDraft: true,
      _clientKey: activeDraftKey.value,
      title: draft.title.trim() || 'Untitled note',
      content: draft.content,
      isPinned: false,
      createdAt: null,
      updatedAt: null,
    };

    return [...pinnedNotes.value, draftItem, ...unpinnedNotes.value];
  });

  const isDirty = computed(() => {
    if (mode.value === 'create') {
      return draft.title.trim().length > 0 || draft.content.length > 0;
    }
    if (mode.value === 'view' && selectedNote.value) {
      return (
        draft.title !== selectedNote.value.title ||
        draft.content !== selectedNote.value.content
      );
    }
    return false;
  });

  const canSave = computed(() => {
    if (isSaving.value) return false;
    if (mode.value === 'create') return true;
    if (mode.value === 'view') return isDirty.value;
    return false;
  });

  function showToast(message, type = 'success') {
    if (toastTimer) {
      clearTimeout(toastTimer);
    }
    toast.value = {
      id: Date.now(),
      type,
      message,
    };
    toastTimer = setTimeout(() => {
      toast.value = null;
    }, 3400);
  }

  function dismissToast() {
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    toast.value = null;
  }

  function setSortBy(nextSort) {
    if (!VALID_SORT_MODES.has(nextSort)) return;
    sortBy.value = nextSort;
    try {
      localStorage.setItem(SORT_STORAGE_KEY, nextSort);
    } catch {
      // Ignore storage errors
    }
  }

  function clearSearch() {
    searchQuery.value = '';
  }

  function syncDraftFromNote(note) {
    draft.title = note ? note.title : '';
    draft.content = note ? note.content : '';
    validationError.value = null;
  }

  function runWithUnsavedGuard(action) {
    if (isDirty.value) {
      pendingDiscardAction.value = action;
      return false;
    }
    action();
    return true;
  }

  function confirmDiscardNavigation() {
    const action = pendingDiscardAction.value;
    pendingDiscardAction.value = null;
    if (action) {
      action();
    }
  }

  function cancelDiscardNavigation() {
    pendingDiscardAction.value = null;
  }

  async function loadNotes({ autoSelectFirst = true } = {}) {
    isLoading.value = true;
    loadError.value = null;

    try {
      const data = await fetchNotes();
      notes.value = data;

      if (selectedNoteId.value !== null) {
        const stillExists = notes.value.find((n) => n.id === selectedNoteId.value);
        if (stillExists) {
          mode.value = 'view';
          sheetTransitionKind.value = 'switch';
          sheetKey.value = `note-${stillExists.id}`;
          syncDraftFromNote(stillExists);
        } else {
          selectedNoteId.value = null;
          mode.value = 'idle';
          sheetKey.value = 'idle';
          syncDraftFromNote(null);
        }
      } else if (
        autoSelectFirst &&
        visibleNotesOrdered.value.length > 0 &&
        mode.value === 'idle'
      ) {
        const first = visibleNotesOrdered.value[0];
        selectedNoteId.value = first.id;
        mode.value = 'view';
        sheetTransitionKind.value = 'switch';
        sheetKey.value = `note-${first.id}`;
        syncDraftFromNote(first);
      }
    } catch (error) {
      loadError.value = error.message || 'Failed to load notes.';
    } finally {
      isLoading.value = false;
    }
  }

  function selectNote(id, onOpened) {
    if (mode.value === 'view' && selectedNoteId.value === id) {
      onOpened?.();
      return;
    }

    runWithUnsavedGuard(() => {
      const target = notes.value.find((note) => note.id === id);
      if (!target) return;
      activeDraftKey.value = null;
      selectedNoteId.value = target.id;
      mode.value = 'view';
      sheetTransitionKind.value = 'switch';
      sheetKey.value = `note-${target.id}`;
      syncDraftFromNote(target);
      onOpened?.();
    });
  }

  function startNewNote(onOpened) {
    if (mode.value === 'create' && !isDirty.value) {
      validationError.value = null;
      createCounter.value += 1;
      activeDraftKey.value = `draft-${createCounter.value}`;
      sheetTransitionKind.value = 'create';
      sheetKey.value = `create-${createCounter.value}`;
      onOpened?.();
      return;
    }

    runWithUnsavedGuard(() => {
      selectedNoteId.value = null;
      mode.value = 'create';
      createCounter.value += 1;
      activeDraftKey.value = `draft-${createCounter.value}`;
      sheetTransitionKind.value = 'create';
      sheetKey.value = `create-${createCounter.value}`;
      syncDraftFromNote(null);
      onOpened?.();
    });
  }

  function clearValidationError() {
    if (validationError.value) {
      validationError.value = null;
    }
  }

  function discardChanges(onExitedCreate) {
    if (mode.value === 'view' && selectedNote.value) {
      syncDraftFromNote(selectedNote.value);
      showToast('Unsaved changes discarded.', 'info');
      return;
    }

    if (mode.value === 'create') {
      activeDraftKey.value = null;
      sheetTransitionKind.value = 'switch';
      if (visibleNotesOrdered.value.length > 0) {
        const first = visibleNotesOrdered.value[0];
        selectedNoteId.value = first.id;
        mode.value = 'view';
        sheetKey.value = `note-${first.id}`;
        syncDraftFromNote(first);
      } else {
        selectedNoteId.value = null;
        mode.value = 'idle';
        sheetKey.value = 'idle';
        syncDraftFromNote(null);
      }
      onExitedCreate?.();
    }
  }

  async function saveCurrentNote() {
    const trimmedTitle = draft.title.trim();

    if (!trimmedTitle) {
      validationError.value = 'Please enter a title before saving your note.';
      return false;
    }

    if (trimmedTitle.length > 200) {
      validationError.value = 'Title must be 200 characters or fewer.';
      return false;
    }

    validationError.value = null;
    isSaving.value = true;

    try {
      if (mode.value === 'create') {
        const created = await createNote({
          title: trimmedTitle,
          content: draft.content,
        });
        // Preserve the draft's stable render key and editor sheetKey so the card
        // morphs in place without jumping down or remounting the editor sheet.
        const savedWithKey = activeDraftKey.value
          ? { ...created, _clientKey: activeDraftKey.value }
          : created;

        notes.value = [savedWithKey, ...notes.value];
        selectedNoteId.value = created.id;
        mode.value = 'view';
        activeDraftKey.value = null;
        sheetTransitionKind.value = 'switch';
        syncDraftFromNote(savedWithKey);
        showToast('Note saved to workspace.', 'success');
        return true;
      }

      if (mode.value === 'view' && selectedNoteId.value !== null) {
        const updated = await updateNote(selectedNoteId.value, {
          title: trimmedTitle,
          content: draft.content,
        });
        notes.value = notes.value.map((note) =>
          note.id === updated.id
            ? { ...updated, ...(note._clientKey ? { _clientKey: note._clientKey } : {}) }
            : note
        );
        syncDraftFromNote(updated);
        showToast('Changes saved.', 'success');
        return true;
      }

      return false;
    } catch (error) {
      if (error.code === 'VALIDATION_ERROR') {
        validationError.value = error.message;
      } else {
        showToast(error.message || 'Could not save the note.', 'error');
      }
      return false;
    } finally {
      isSaving.value = false;
    }
  }

  async function togglePinNote(note) {
    if (!note || note._isDraft || pinningIds.has(note.id)) return;
    const nextPinned = !note.isPinned;
    pinningIds.add(note.id);

    try {
      const updated = await setNotePinned(note.id, nextPinned);
      notes.value = notes.value.map((item) =>
        item.id === updated.id
          ? { ...updated, ...(item._clientKey ? { _clientKey: item._clientKey } : {}) }
          : item
      );
      showToast(updated.isPinned ? 'Note pinned to top.' : 'Note unpinned.', 'success');
    } catch (error) {
      showToast(error.message || 'Could not update pin status.', 'error');
    } finally {
      pinningIds.delete(note.id);
    }
  }

  function duplicateNote(note, onOpened) {
    if (!note || note._isDraft || isDuplicating.value) return;

    runWithUnsavedGuard(async () => {
      isDuplicating.value = true;
      try {
        const created = await duplicateNoteApi(note.id);
        notes.value = [created, ...notes.value];
        activeDraftKey.value = null;
        selectedNoteId.value = created.id;
        mode.value = 'view';
        createCounter.value += 1;
        sheetTransitionKind.value = 'create';
        sheetKey.value = `note-${created.id}-dup-${createCounter.value}`;
        syncDraftFromNote(created);
        onOpened?.();
        showToast('Note duplicated.', 'success');
      } catch (error) {
        showToast(error.message || 'Could not duplicate the note.', 'error');
      } finally {
        isDuplicating.value = false;
      }
    });
  }

  function downloadCurrentNote() {
    if (mode.value !== 'view' && mode.value !== 'create') return;
    const filename = downloadNoteAsText({
      title: draft.title,
      content: draft.content,
    });
    showToast(`Downloaded ${filename}`, 'info');
  }

  function requestDelete(note) {
    if (!note || note._isDraft) return;
    noteToDelete.value = note;
  }

  function cancelDelete() {
    if (isDeleting.value) return;
    noteToDelete.value = null;
  }

  function finishPostDeleteSelection(deletedIndex, onDeletedActive) {
    sheetTransitionKind.value = 'switch';
    const remainingOrdered = visibleNotesOrdered.value;
    const nextNote =
      remainingOrdered[deletedIndex] ||
      remainingOrdered[deletedIndex - 1] ||
      remainingOrdered[0] ||
      null;

    if (nextNote) {
      selectedNoteId.value = nextNote.id;
      mode.value = 'view';
      sheetKey.value = `note-${nextNote.id}`;
      syncDraftFromNote(nextNote);
    } else {
      selectedNoteId.value = null;
      mode.value = 'idle';
      sheetKey.value = 'idle';
      syncDraftFromNote(null);
    }
    onDeletedActive?.();
  }

  async function confirmDelete(onDeletedActive) {
    const target = noteToDelete.value;
    if (!target) return;

    isDeleting.value = true;

    try {
      await deleteNote(target.id);

      const orderedBefore = visibleNotesOrdered.value;
      const deletedIndex = orderedBefore.findIndex((n) => n.id === target.id);
      const wasActive = selectedNoteId.value === target.id && mode.value === 'view';
      const snapshot = {
        id: target.id,
        title: wasActive ? draft.title || target.title : target.title,
        content: wasActive ? draft.content : target.content,
        updatedAt: target.updatedAt,
      };

      notes.value = notes.value.filter((n) => n.id !== target.id);
      noteToDelete.value = null;

      if (wasActive && !prefersReducedMotion()) {
        if (tearTimer) clearTimeout(tearTimer);
        tearingNote.value = snapshot;
        selectedNoteId.value = null;
        mode.value = 'idle';
        sheetKey.value = 'tearing';
        syncDraftFromNote(null);

        tearTimer = setTimeout(() => {
          tearingNote.value = null;
          finishPostDeleteSelection(deletedIndex, onDeletedActive);
        }, 470);
      } else if (wasActive) {
        finishPostDeleteSelection(deletedIndex, onDeletedActive);
      }

      showToast('Note deleted.', 'success');
    } catch (error) {
      noteToDelete.value = null;
      showToast(error.message || 'Could not delete the note.', 'error');
    } finally {
      isDeleting.value = false;
    }
  }

  return {
    notes,
    visibleNotesOrdered,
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
  };
}
