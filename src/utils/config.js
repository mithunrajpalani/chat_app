export const getBackendUrl = () => {
  if (import.meta.env.VITE_BACKEND_URL) {
    // Make sure we strip any trailing slash
    return import.meta.env.VITE_BACKEND_URL.replace(/\/$/, '');
  }
  const host = window.location.hostname;
  return `${window.location.protocol}//${host}:5001`;
};
