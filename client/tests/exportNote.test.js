import { describe, expect, it, vi } from 'vitest';
import {
  downloadNoteAsText,
  formatPlainTextNote,
  sanitizeFilename,
} from '../src/utils/exportNote.js';

describe('exportNote utilities', () => {
  it('sanitizes unsafe characters, empty titles, and Windows reserved filenames', () => {
    expect(sanitizeFilename('  Roadmap: Q4 / 2026?  ')).toBe('Roadmap Q4 2026.txt');
    expect(sanitizeFilename('   ')).toBe('untitled-note.txt');
    expect(sanitizeFilename('...hidden...')).toBe('hidden.txt');
    expect(sanitizeFilename('CON')).toBe('CON-note.txt');
    expect(sanitizeFilename('nul')).toBe('nul-note.txt');
  });

  it('formats plain text with a clean title/body separation', () => {
    expect(formatPlainTextNote({ title: 'My Note', content: 'Line 1\nLine 2' })).toBe(
      'My Note\n\nLine 1\nLine 2\n'
    );
    expect(formatPlainTextNote({ title: 'Title Only', content: '' })).toBe('Title Only\n');
    expect(formatPlainTextNote({ title: '   ', content: 'Body' })).toBe(
      'Untitled note\n\nBody\n'
    );
  });

  it('triggers a .txt download via Blob URL and revokes the URL cleanly', () => {
    vi.useFakeTimers();
    const createUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-note');
    const revokeUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const filename = downloadNoteAsText({
      title: 'Meeting Notes',
      content: 'Follow up with team',
    });

    expect(filename).toBe('Meeting Notes.txt');
    expect(createUrlSpy).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1000);
    expect(revokeUrlSpy).toHaveBeenCalledWith('blob:mock-note');
    vi.useRealTimers();
  });
});
