const WINDOWS_RESERVED_NAMES = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;

export function sanitizeFilename(rawTitle) {
  let base = (rawTitle || '')
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^\.+|\.+$/g, '')
    .slice(0, 100)
    .trim();

  if (!base) {
    base = 'untitled-note';
  } else if (WINDOWS_RESERVED_NAMES.test(base)) {
    base = `${base}-note`;
  }

  return `${base}.txt`;
}

export function formatPlainTextNote({ title, content }) {
  const cleanTitle = (title || 'Untitled note').trim() || 'Untitled note';
  const cleanContent = typeof content === 'string' ? content : '';

  if (!cleanContent) {
    return `${cleanTitle}\n`;
  }

  return `${cleanTitle}\n\n${cleanContent}\n`;
}

export function downloadNoteAsText({ title, content }) {
  const filename = sanitizeFilename(title);
  const body = formatPlainTextNote({ title, content });

  const blob = new Blob([body], { type: 'text/plain;charset=utf-8' });
  const objectUrl = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  link.style.display = 'none';

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 1000);

  return filename;
}
