<script setup>
import { nextTick, onBeforeUnmount, ref, watch } from 'vue';
import PaperButton from './PaperButton.vue';

const props = defineProps({
  open: {
    type: Boolean,
    default: false,
  },
  title: {
    type: String,
    required: true,
  },
  message: {
    type: String,
    required: true,
  },
  confirmLabel: {
    type: String,
    default: 'Confirm',
  },
  cancelLabel: {
    type: String,
    default: 'Cancel',
  },
  variant: {
    type: String,
    default: 'danger', // 'danger' | 'warning'
  },
  isProcessing: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(['confirm', 'cancel']);

const cancelWrapperRef = ref(null);
let previouslyFocusedElement = null;

function handleKeydown(event) {
  if (event.key === 'Escape' && props.open && !props.isProcessing) {
    emit('cancel');
  }
}

watch(
  () => props.open,
  async (isOpen) => {
    if (isOpen) {
      previouslyFocusedElement = document.activeElement;
      window.addEventListener('keydown', handleKeydown);
      await nextTick();
      cancelWrapperRef.value?.querySelector('button')?.focus();
    } else {
      window.removeEventListener('keydown', handleKeydown);
      if (previouslyFocusedElement && typeof previouslyFocusedElement.focus === 'function') {
        previouslyFocusedElement.focus();
      }
      previouslyFocusedElement = null;
    }
  },
  { immediate: true }
);

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown);
});
</script>

<template>
  <Teleport to="body">
    <Transition name="dialog-backdrop">
      <div
        v-if="open"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        class="fixed inset-0 z-50 flex items-center justify-center p-4"
      >
        <!-- Backdrop -->
        <div
          class="fixed inset-0 bg-black/35 dark:bg-black/60 backdrop-blur-[3px]"
          aria-hidden="true"
          @click="!isProcessing && emit('cancel')"
        />

        <!-- Animated Modal Card -->
        <Transition name="dialog-panel" appear>
          <div
            class="relative z-10 w-full max-w-md rounded-2xl border border-[var(--border-paper)] bg-[var(--bg-elevated)] p-6 shadow-2xl"
          >
            <div class="flex items-start gap-4">
              <div
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                :style="
                  variant === 'danger'
                    ? 'background-color: var(--danger-bg); color: var(--danger-fg); border-color: var(--danger-border);'
                    : 'background-color: var(--status-dirty-bg); color: var(--status-dirty-fg); border-color: var(--border-subtle);'
                "
              >
                <svg
                  v-if="variant === 'danger'"
                  class="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
                  />
                </svg>
                <svg
                  v-else
                  class="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"
                  />
                </svg>
              </div>

              <div class="min-w-0 flex-1">
                <h3
                  id="confirm-dialog-title"
                  class="font-serif text-lg font-medium tracking-[-0.015em] text-[var(--ink-primary)]"
                >
                  {{ title }}
                </h3>
                <p class="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)] break-words">
                  {{ message }}
                </p>
              </div>
            </div>

            <div class="mt-6 flex items-center justify-end gap-2.5">
              <div ref="cancelWrapperRef">
                <PaperButton
                  variant="secondary"
                  size="md"
                  :disabled="isProcessing"
                  @click="emit('cancel')"
                >
                  {{ cancelLabel }}
                </PaperButton>
              </div>

              <PaperButton
                :variant="variant === 'danger' ? 'danger' : 'primary'"
                size="md"
                :loading="isProcessing"
                @click="emit('confirm')"
              >
                {{ confirmLabel }}
              </PaperButton>
            </div>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>
