import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent } from 'vue';
import NoteListItem from '../src/components/NoteListItem.vue';
import AppSidebar from '../src/components/AppSidebar.vue';
import ConfirmDialog from '../src/components/ConfirmDialog.vue';
import ThemeToggle from '../src/components/ThemeToggle.vue';
import { useTheme } from '../src/composables/useTheme.js';

describe('NoteSpace UI components', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
    window.matchMedia = vi.fn().mockReturnValue({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
  });

  it('NoteListItem renders only one pin icon (the right-hand pin button) on pinned notes', async () => {
    const pinnedNote = {
      id: 5,
      title: 'Important Spec',
      content: 'Details here',
      isPinned: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };

    const wrapper = mount(NoteListItem, {
      props: { note: pinnedNote, isActive: true },
    });

    // Only 2 SVGs total: delete button (left) + pin button (rightmost edge)
    expect(wrapper.findAll('svg').length).toBe(2);
    const buttons = wrapper.findAll('button');
    expect(buttons[0].attributes('aria-label')).toBe('Delete Important Spec');
    expect(buttons[1].attributes('aria-label')).toBe('Unpin Important Spec');
    expect(buttons[1].attributes('aria-pressed')).toBe('true');

    // Both title and preview enforce single-line ellipsis truncation for uniform card height
    expect(wrapper.find('h3').classes()).toContain('truncate');
    expect(wrapper.find('p').classes()).toContain('truncate');

    const pinBtn = buttons[1];

    // Active state attributes
    const card = wrapper.find('[role="button"]');
    expect(card.classes()).toContain('note-card-active');
    expect(card.attributes('aria-current')).toBe('true');

    // Clicking pin emits toggle-pin without selecting card
    await pinBtn.trigger('click');
    expect(wrapper.emitted('toggle-pin')).toHaveLength(1);
    expect(wrapper.emitted('select')).toBeUndefined();

    // Keyboard Enter on card selects note
    await card.trigger('keydown.enter');
    expect(wrapper.emitted('select')).toEqual([[5]]);
  });

  it('AppSidebar renders a single unified All Notes list including active drafts without duplicate headers', () => {
    const items = [
      {
        id: 1,
        title: 'Pinned Top',
        content: 'Body',
        isPinned: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: null,
        _isDraft: true,
        _clientKey: 'draft-1',
        title: 'New Idea',
        content: '',
        isPinned: false,
      },
    ];

    const wrapper = mount(AppSidebar, {
      props: {
        totalCount: 1,
        items,
        isCreating: true,
        isDark: false,
      },
    });

    expect(wrapper.text()).toContain('All Notes');
    expect(wrapper.text()).not.toContain('Personal Workspace');
    expect(wrapper.findAllComponents(NoteListItem).length).toBe(2);
  });

  it('ConfirmDialog emits confirm and cancel and closes on Escape key', async () => {
    const wrapper = mount(ConfirmDialog, {
      props: {
        open: true,
        title: 'Delete this sheet?',
        message: 'Cannot be undone.',
        confirmLabel: 'Delete Note',
        cancelLabel: 'Cancel',
      },
      global: {
        stubs: { Teleport: true },
      },
    });

    expect(wrapper.text()).toContain('Delete this sheet?');
    const buttons = wrapper.findAll('button');
    const confirmBtn = buttons.find((b) => b.text().includes('Delete Note'));
    const cancelBtn = buttons.find((b) => b.text().includes('Cancel'));
    expect(confirmBtn).toBeDefined();
    expect(cancelBtn).toBeDefined();

    await confirmBtn.trigger('click');
    expect(wrapper.emitted('confirm')).toHaveLength(1);

    await cancelBtn.trigger('click');
    expect(wrapper.emitted('cancel')).toHaveLength(1);

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(wrapper.emitted('cancel')).toHaveLength(2);
  });

  it('useTheme and ThemeToggle switch light and dark mode and persist to localStorage', async () => {
    const Host = defineComponent({
      components: { ThemeToggle },
      setup() {
        return useTheme();
      },
      template: '<ThemeToggle :is-dark="isDark" @toggle="toggleTheme" />',
    });

    const wrapper = mount(Host);
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    await wrapper.find('button').trigger('click');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('notespace-theme')).toBe('dark');

    await wrapper.find('button').trigger('click');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(localStorage.getItem('notespace-theme')).toBe('light');
  });
});
