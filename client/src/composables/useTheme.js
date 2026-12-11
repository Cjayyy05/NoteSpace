import { onBeforeUnmount, onMounted, ref } from 'vue';

const STORAGE_KEY = 'notespace-theme';

const isDark = ref(
  typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
);

function applyTheme(dark) {
  isDark.value = dark;
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', dark);
  }
}

export function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function useTheme() {
  let mediaQuery = null;

  function handleSystemChange(event) {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) {
        applyTheme(event.matches);
      }
    } catch {
      applyTheme(event.matches);
    }
  }

  function toggleTheme() {
    const nextDark = !isDark.value;
    applyTheme(nextDark);
    try {
      localStorage.setItem(STORAGE_KEY, nextDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors in restricted environments
    }
  }

  onMounted(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') {
        applyTheme(saved === 'dark');
      } else if (window.matchMedia) {
        applyTheme(window.matchMedia('(prefers-color-scheme: dark)').matches);
      }
    } catch {
      // Ignore storage errors
    }

    if (window.matchMedia) {
      mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      mediaQuery.addEventListener?.('change', handleSystemChange);
    }
  });

  onBeforeUnmount(() => {
    mediaQuery?.removeEventListener?.('change', handleSystemChange);
  });

  return {
    isDark,
    toggleTheme,
  };
}
