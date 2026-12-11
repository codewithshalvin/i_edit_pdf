/**
 * Trigger a browser file download from a Blob or Uint8Array and clean up the object URL.
 * @param {Blob | Uint8Array} data
 * @param {string} filename
 * @param {string} mimeType
 */
export function downloadBlob(data, filename, mimeType = 'application/pdf') {
  const blob = data instanceof Blob ? data : new Blob([data], { type: mimeType });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // Release memory shortly after the browser starts reading the download stream
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1500);
}

/**
 * Strip extension from a filename safely.
 * @param {string} filename
 * @returns {string}
 */
export function getBaseName(filename) {
  if (!filename) return 'document';
  const lastDot = filename.lastIndexOf('.');
  return lastDot > 0 ? filename.slice(0, lastDot) : filename;
}
