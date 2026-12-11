import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/services/notesApi.js', () => ({
  fetchNotes: vi.fn(),
  createNote: vi.fn(),
  updateNote: vi.fn(),
  setNotePinned: vi.fn(),
  duplicateNote: vi.fn(),
  deleteNote: vi.fn(),
}));

import * as api from '../src/services/notesApi.js';
import { useNotes } from '../src/composables/useNotes.js';

const SAMPLE_NOTES = [
  {
    id: 1,
    title: 'Zebra Roadmap',
    content: 'Milestones for Q4 launch',
    isPinned: false,
    createdAt: '2026-01-01T10:00:00.000Z',
    updatedAt: '2026-01-03T10:00:00.000Z',
  },
  {
    id: 2,
    title: 'Alpha Design',
    content: 'Warm archival paper texture tokens',
    isPinned: true,
    createdAt: '2026-01-02T10:00:00.000Z',
    updatedAt: '2026-01-02T10:00:00.000Z',
  },
  {
    id: 3,
    title: 'Beta Checklist',
    content: 'Verify SQLite migration and tests',
    isPinned: false,
    createdAt: '2026-01-04T10:00:00.000Z',
    updatedAt: '2026-01-04T10:00:00.000Z',
  },
];

describe('useNotes composable', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    window.matchMedia = vi.fn().mockReturnValue({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
  });

  it('loads notes, keeps pinned notes at top, and sorts by updated, created, and title', async () => {
    api.fetchNotes.mockResolvedValue([...SAMPLE_NOTES]);
    const store = useNotes();

    await store.loadNotes({ autoSelectFirst: true });

    // Default sort: updated DESC, pinned first -> Alpha Design (pinned), Beta Checklist, Zebra Roadmap
    expect(store.visibleNotesOrdered.value.map((n) => n.id)).toEqual([2, 3, 1]);
    expect(store.selectedNoteId.value).toBe(2);

    // Sort by title (A-Z) -> pinned Alpha stays first, then Beta, Zebra
    store.setSortBy('title');
    expect(store.visibleNotesOrdered.value.map((n) => n.title)).toEqual([
      'Alpha Design',
      'Beta Checklist',
      'Zebra Roadmap',
    ]);

    // Sort by created DESC -> pinned Alpha first, then Beta (Jan 4), Zebra (Jan 1)
    store.setSortBy('created');
    expect(store.visibleNotesOrdered.value.map((n) => n.id)).toEqual([2, 3, 1]);
  });

  it('filters notes instantaneously by title and content', async () => {
    api.fetchNotes.mockResolvedValue([...SAMPLE_NOTES]);
    const store = useNotes();
    await store.loadNotes();

    // Content-only match
    store.searchQuery.value = 'paper texture';
    expect(store.sidebarItems.value.map((n) => n.id)).toEqual([2]);

    // Title match (case-insensitive)
    store.searchQuery.value = 'ZEBRA';
    expect(store.sidebarItems.value.map((n) => n.id)).toEqual([1]);

    // Clear search
    store.clearSearch();
    expect(store.sidebarItems.value.length).toBe(3);
  });

  it('validates empty titles and hands off draft key seamlessly on save without card jump', async () => {
    api.fetchNotes.mockResolvedValue([SAMPLE_NOTES[1]]); // 1 pinned note (id: 2)
    api.createNote.mockResolvedValue({
      id: 10,
      title: 'Seamless Sheet',
      content: 'No jumping card',
      isPinned: false,
      createdAt: '2026-01-05T10:00:00.000Z',
      updatedAt: '2026-01-05T10:00:00.000Z',
    });

    const store = useNotes();
    await store.loadNotes();

    store.startNewNote();
    const initialSheetKey = store.sheetKey.value;
    // Draft sits right after pinned note (index 1) with a stable _clientKey
    expect(store.sidebarItems.value.length).toBe(2);
    expect(store.sidebarItems.value[0].id).toBe(2);
    expect(store.sidebarItems.value[1]._isDraft).toBe(true);
    const draftKey = store.sidebarItems.value[1]._clientKey;
    expect(draftKey).toBeTruthy();

    // Empty title rejected client-side
    const invalidResult = await store.saveCurrentNote();
    expect(invalidResult).toBe(false);
    expect(store.validationError.value).toContain('enter a title');

    // Fill and save -> saved note inherits exact draft _clientKey at same index (1) and keeps sheetKey
    store.draft.title = 'Seamless Sheet';
    store.draft.content = 'No jumping card';
    const saved = await store.saveCurrentNote();

    expect(saved).toBe(true);
    expect(store.mode.value).toBe('view');
    expect(store.selectedNoteId.value).toBe(10);
    expect(store.sheetKey.value).toBe(initialSheetKey);
    expect(store.sidebarItems.value.length).toBe(2);
    expect(store.sidebarItems.value[1].id).toBe(10);
    expect(store.sidebarItems.value[1]._clientKey).toBe(draftKey);
    expect(store.sidebarItems.value[1]._isDraft).toBeUndefined();
  });

  it('pins notes without discarding unsaved draft edits and guards unsaved navigation', async () => {
    api.fetchNotes.mockResolvedValue([SAMPLE_NOTES[0], SAMPLE_NOTES[2]]);
    api.setNotePinned.mockResolvedValue({ ...SAMPLE_NOTES[2], isPinned: true });

    const store = useNotes();
    await store.loadNotes();
    expect(store.selectedNoteId.value).toBe(3);

    // Modify draft without saving
    store.draft.content = 'Unsaved edits in progress';
    expect(store.isDirty.value).toBe(true);

    // Pinning keeps unsaved draft intact
    await store.togglePinNote(store.selectedNote.value);
    expect(store.draft.content).toBe('Unsaved edits in progress');
    expect(store.selectedNote.value.isPinned).toBe(true);

    // Switching notes triggers unsaved-changes guard instead of silently losing edits
    store.selectNote(1);
    expect(store.selectedNoteId.value).toBe(3);
    expect(store.pendingDiscardAction.value).not.toBeNull();

    // Canceling keeps current note
    store.cancelDiscardNavigation();
    expect(store.selectedNoteId.value).toBe(3);

    // Confirming switches cleanly
    store.selectNote(1);
    store.confirmDiscardNavigation();
    expect(store.selectedNoteId.value).toBe(1);
    expect(store.isDirty.value).toBe(false);
  });

  it('duplicates a note and opens the new unpinned copy', async () => {
    api.fetchNotes.mockResolvedValue([SAMPLE_NOTES[1]]);
    api.duplicateNote.mockResolvedValue({
      id: 99,
      title: 'Alpha Design (Copy)',
      content: SAMPLE_NOTES[1].content,
      isPinned: false,
      createdAt: '2026-01-06T10:00:00.000Z',
      updatedAt: '2026-01-06T10:00:00.000Z',
    });

    const store = useNotes();
    await store.loadNotes();

    store.duplicateNote(store.selectedNote.value);
    await vi.waitFor(() => expect(store.selectedNoteId.value).toBe(99));

    expect(store.draft.title).toBe('Alpha Design (Copy)');
    expect(store.selectedNote.value.isPinned).toBe(false);
  });

  it('respects prefers-reduced-motion when deleting the active note', async () => {
    vi.useFakeTimers();
    api.fetchNotes.mockResolvedValue([SAMPLE_NOTES[0], SAMPLE_NOTES[2]]);
    api.deleteNote.mockResolvedValue({ id: 3 });

    // Reduced motion ON -> immediate switch with no tearingNote overlay
    window.matchMedia = vi.fn().mockReturnValue({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });

    const store = useNotes();
    await store.loadNotes();
    store.requestDelete(store.selectedNote.value);
    await store.confirmDelete();

    expect(store.tearingNote.value).toBeNull();
    expect(store.selectedNoteId.value).toBe(1);

    // Reduced motion OFF -> triggers tearingNote snapshot for 470ms before settling
    window.matchMedia = vi.fn().mockReturnValue({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    api.deleteNote.mockResolvedValue({ id: 1 });

    store.requestDelete(store.selectedNote.value);
    await store.confirmDelete();
    expect(store.tearingNote.value).not.toBeNull();
    expect(store.tearingNote.value.title).toBe('Zebra Roadmap');

    vi.advanceTimersByTime(470);
    expect(store.tearingNote.value).toBeNull();
    expect(store.mode.value).toBe('idle');
    vi.useRealTimers();
  });
});
