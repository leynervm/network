import Swal from 'sweetalert2';

export const Toast = Swal.mixin({
  toast: true,
  position: 'top-end',
  showConfirmButton: false,
  timer: 2000,
  timerProgressBar: true,
  didOpen: (toast) => {
    toast.addEventListener('mouseenter', Swal.stopTimer);
    toast.addEventListener('mouseleave', Swal.resumeTimer);
  },
});

export function showToast(title: string, icon: 'success' | 'error' | 'info' | 'warning' = 'success') {
  Toast.fire({ icon, title });
}

export function showAlert(
  title: string,
  text: string,
  icon: 'success' | 'error' | 'info' | 'warning' = 'success'
) {
  return Swal.fire({
    title,
    text,
    icon,
    showCancelButton: false,
    allowOutsideClick: false,
    confirmButtonColor: '#3085d6',
    confirmButtonText: 'CERRAR',
    allowEscapeKey: true,
  });
}

export async function confirmDialog(title: string, text = 'Esta acción no se puede deshacer.') {
  const result = await Swal.fire({
    title,
    text,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#d33',
    cancelButtonColor: '#6b7280',
    confirmButtonText: 'Sí, continuar',
    cancelButtonText: 'Cancelar',
  });
  return result.isConfirmed;
}
