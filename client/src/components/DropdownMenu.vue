<script setup>
import { nextTick, onBeforeUnmount, ref, watch } from 'vue';

defineProps({
  align: {
    type: String,
    default: 'right', // 'right' | 'left'
  },
  widthClass: {
    type: String,
    default: 'w-48',
  },
  label: {
    type: String,
    default: 'Menu',
  },
});

const isOpen = ref(false);
const containerRef = ref(null);
const menuRef = ref(null);

function toggle() {
  isOpen.value = !isOpen.value;
}

function close({ restoreFocus = false } = {}) {
  isOpen.value = false;
  if (restoreFocus) {
    containerRef.value?.querySelector('button')?.focus();
  }
}

function handlePointerDown(event) {
  if (containerRef.value && !containerRef.value.contains(event.target)) {
    close();
  }
}

function handleKeydown(event) {
  if (event.key === 'Escape') {
    event.preventDefault();
    close({ restoreFocus: true });
    return;
  }

  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    const items = Array.from(
      menuRef.value?.querySelectorAll('[role="menuitem"], [role="menuitemradio"]') || []
    ).filter((el) => !el.disabled && el.offsetParent !== null);

    if (items.length === 0) return;
    event.preventDefault();
    const currentIndex = items.indexOf(document.activeElement);
    const delta = event.key === 'ArrowDown' ? 1 : -1;
    const nextIndex =
      currentIndex === -1
        ? event.key === 'ArrowDown'
          ? 0
          : items.length - 1
        : (currentIndex + delta + items.length) % items.length;
    items[nextIndex]?.focus();
  }
}

watch(isOpen, async (open) => {
  if (open) {
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeydown);
    await nextTick();
  } else {
    window.removeEventListener('pointerdown', handlePointerDown);
    window.removeEventListener('keydown', handleKeydown);
  }
});

onBeforeUnmount(() => {
  window.removeEventListener('pointerdown', handlePointerDown);
  window.removeEventListener('keydown', handleKeydown);
});

defineExpose({ close, toggle });
</script>

<template>
  <div ref="containerRef" class="relative inline-flex">
    <slot name="trigger" :is-open="isOpen" :toggle="toggle" :close="close" />

    <Transition name="menu-pop">
      <div
        v-if="isOpen"
        ref="menuRef"
        role="menu"
        :aria-label="label"
        class="absolute top-full z-30 mt-1.5 origin-top rounded-xl border border-[var(--border-paper)] bg-[var(--bg-elevated)] p-1 shadow-lg"
        :class="[
          widthClass,
          align === 'left' ? 'left-0 origin-top-left' : 'right-0 origin-top-right',
        ]"
      >
        <slot :close="close" />
      </div>
    </Transition>
  </div>
</template>
