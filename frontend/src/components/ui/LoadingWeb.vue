<script setup lang="ts">
defineProps<{
  show: boolean;
  title?: string;
  subtitle?: string;
  detail?: string;
}>();
</script>

<template>
  <Transition
    enter-active-class="transition-opacity duration-150 ease-out"
    enter-from-class="opacity-0"
    enter-to-class="opacity-100"
    leave-active-class="transition-opacity duration-150 ease-in"
    leave-from-class="opacity-100"
    leave-to-class="opacity-0"
  >
    <div v-if="show" class="preloader flex-col gap-4 px-4">
      <div class="loader loader-next"></div>
      <div
        v-if="title || subtitle || detail"
        class="max-w-md w-full rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white/95 dark:bg-neutral-900/95 px-5 py-3.5 text-center shadow-lg"
      >
        <p v-if="title" class="text-xs font-bold uppercase tracking-wider text-neutral-800 dark:text-neutral-100">
          {{ title }}
        </p>
        <p v-if="subtitle" class="mt-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
          {{ subtitle }}
        </p>
        <p v-if="detail" class="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
          {{ detail }}
        </p>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.preloader {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 99999;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #f8fafc;
  background: radial-gradient(circle at center, rgba(248, 250, 252, 0.88) 20%, rgba(255, 255, 255, 0.92) 100%);
  backdrop-filter: blur(3px);
  pointer-events: auto;
}

:global(html.dark) .preloader {
  background-color: #0a0a0a;
  background: radial-gradient(circle at center, rgba(23, 23, 23, 0.85) 20%, rgba(10, 10, 10, 0.92) 100%);
}

.loader-next {
  display: block;
  position: relative;
  width: 72px;
  height: 72px;
  border-radius: 50%;
  border: 3px solid transparent;
  border-top-color: #71717a;
  border-right-color: #71717a;
  animation: spinNext 1.2s cubic-bezier(0.5, 0, 0.5, 1) infinite;
  will-change: transform;
}

.loader-next:before {
  content: "";
  position: absolute;
  top: 6px;
  left: 6px;
  right: 6px;
  bottom: 6px;
  border-radius: 50%;
  border: 2.5px solid transparent;
  border-top-color: #dc2626;
  border-left-color: #dc2626;
  animation: spinNextRev 1.8s linear infinite;
  will-change: transform;
}

.loader-next:after {
  content: "";
  position: absolute;
  top: 14px;
  left: 14px;
  right: 14px;
  bottom: 14px;
  border-radius: 50%;
  border: 2px solid transparent;
  border-top-color: #b91c1c;
  animation: spinNext 0.9s ease-in-out infinite;
  will-change: transform;
}

@keyframes spinNext {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

@keyframes spinNextRev {
  0% {
    transform: rotate(360deg);
  }
  100% {
    transform: rotate(0deg);
  }
}
</style>
