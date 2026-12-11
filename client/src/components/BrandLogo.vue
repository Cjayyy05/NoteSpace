<script setup>
defineProps({
  size: {
    type: [Number, String],
    default: 28,
  },
});
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    class="shrink-0"
  >
    <g transform="translate(0, 1)">
      <!-- Rounded note sheet with dog-ear fold -->
      <path
        d="M21.5 14H36.8C37.9 14 38.95 14.44 39.73 15.22L45.78 21.27C46.56 22.05 47 23.1 47 24.2V45.5C47 48.54 44.54 51 41.5 51H21.5C18.46 51 16 48.54 16 45.5V19.5C16 16.46 18.46 14 21.5 14Z"
        stroke="currentColor"
        stroke-width="3.8"
        stroke-linejoin="round"
      />
      <!-- Folded corner inner crease -->
      <path
        d="M36.5 14.6V21.5C36.5 23.16 37.84 24.5 39.5 24.5H46.4"
        stroke="currentColor"
        stroke-width="3.4"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <!-- Three rounded text lines -->
      <path
        d="M23.5 28.5H33.5M23.5 34.5H38.5M23.5 40.5H33.5"
        stroke="currentColor"
        stroke-width="3.6"
        stroke-linecap="round"
      />
      <!-- Four-point star above top-right -->
      <path
        d="M50.5 7.5C51.15 11.8 52.5 13.15 56.8 13.8C52.5 14.45 51.15 15.8 50.5 20.1C49.85 15.8 48.5 14.45 44.2 13.8C48.5 13.15 49.85 11.8 50.5 7.5Z"
        fill="currentColor"
      />
      <!-- Sweeping orbital swoosh -->
      <path
        d="M47.8 25.4C54.3 26.8 57 31.4 53.6 36.8C49.8 42.8 38.7 48.2 26.5 49.6C16 50.8 8.3 48.3 7.7 43.4C7.3 40.2 10.6 36.7 15.8 34C12.3 37.1 11.4 40.1 12.6 42.2C14.7 45.6 22.8 46.2 32.3 43.9C41.8 41.6 49.5 36.6 51.1 32.1C52.1 29.3 50.6 26.9 47.8 25.4Z"
        fill="currentColor"
      />
    </g>
  </svg>
</template>
