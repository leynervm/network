<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue';

const props = defineProps<{
  show: boolean;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '4xl' | '5xl';
}>();

const emit = defineEmits<{
  (e: 'close'): void;
}>();

const maxWidthClass = {
  sm: 'sm:max-w-sm',
  md: 'sm:max-w-md',
  lg: 'sm:max-w-lg',
  xl: 'sm:max-w-xl',
  '2xl': 'sm:max-w-2xl',
  '4xl': 'sm:max-w-4xl',
  '5xl': 'sm:max-w-5xl',
}[props.maxWidth ?? '2xl'];

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.show) {
    emit('close');
  }
}

onMounted(() => document.addEventListener('keydown', handleKeydown));
onUnmounted(() => document.removeEventListener('keydown', handleKeydown));
</script>

<template>
  <Teleport to="body">
    <Transition leave-active-class="duration-200">
      <div v-show="show" class="fixed inset-0 overflow-y-auto px-4 py-6 sm:px-0 z-50 flex items-center justify-center">
        <Transition
          enter-active-class="ease-out duration-300"
          enter-from-class="opacity-0"
          enter-to-class="opacity-100"
          leave-active-class="ease-in duration-200"
          leave-from-class="opacity-100"
          leave-to-class="opacity-0"
        >
          <div v-show="show" class="fixed inset-0 transform transition-all" @click="emit('close')">
            <div class="absolute inset-0 bg-gray-500 dark:bg-neutral-950 opacity-75"></div>
          </div>
        </Transition>

        <Transition
          enter-active-class="ease-out duration-300"
          enter-from-class="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
          enter-to-class="opacity-100 translate-y-0 sm:scale-100"
          leave-active-class="ease-in duration-200"
          leave-from-class="opacity-100 translate-y-0 sm:scale-100"
          leave-to-class="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
        >
          <div
            v-show="show"
            class="mb-6 bg-white dark:bg-neutral-900 rounded-2xl overflow-hidden shadow-xl transform transition-all sm:w-full sm:mx-auto relative z-10 border border-gray-200 dark:border-neutral-700 flex flex-col max-h-[90vh]"
            :class="maxWidthClass"
          >
            <div class="w-full px-4 py-2.5 shrink-0 flex items-center justify-between font-semibold text-xs text-gray-800 dark:text-gray-100 bg-gray-50/80 dark:bg-neutral-700/40 border-b border-gray-200/80 dark:border-neutral-700/60 transition-colors duration-200">
              <slot name="title" />
            </div>

            <div class="w-full px-4 py-3 text-xs text-gray-600 dark:text-neutral-300 transition-colors duration-200 overflow-y-auto flex-1">
              <slot name="content" />
            </div>

            <div v-if="$slots.footer" class="w-full px-4 py-2.5 shrink-0 flex flex-row items-center justify-end gap-2 bg-gray-50/80 dark:bg-neutral-700/40 border-t border-gray-200/80 dark:border-neutral-700/60 text-right transition-colors duration-200">
              <slot name="footer" />
            </div>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>
