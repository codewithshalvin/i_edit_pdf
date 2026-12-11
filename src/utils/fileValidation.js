import { formatFileSize } from './formatFileSize';

export const DEFAULT_MAX_FILE_SIZE = 100 * 1024 * 1024; // 100 MB
export const LARGE_FILE_WARNING_SIZE = 35 * 1024 * 1024; // 35 MB
export const DEFAULT_MAX_PAGES = 300;

/**
 * Read the first bytes of a File to verify file signatures (magic bytes).
 * @param {File} file
 * @param {number} length
 * @returns {Promise<Uint8Array>}
 */
async function readHeaderBytes(file, length = 8) {
  const slice = file.slice(0, length);
  const buffer = await slice.arrayBuffer();
  return new Uint8Array(buffer);
}

/**
 * Check if header starts with %PDF-
 * @param {Uint8Array} bytes
 */
function hasPdfSignature(bytes) {
  if (bytes.length < 5) return false;
  return (
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 && // F
    bytes[4] === 0x2d // -
  );
}

function hasJpegSignature(bytes) {
  return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

function hasPngSignature(bytes) {
  return (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  );
}

function hasDocxZipSignature(bytes) {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x50 && // P
    bytes[1] === 0x4b && // K
    (bytes[2] === 0x03 || bytes[2] === 0x05 || bytes[2] === 0x07) &&
    (bytes[3] === 0x04 || bytes[3] === 0x06 || bytes[3] === 0x08)
  );
}

/**
 * Validate uploaded files against allowed extensions, MIME types, size limits, and binary headers.
 * @param {FileList | File[]} fileList
 * @param {{
 *   allowedTypes: 'pdf' | 'jpg' | 'png' | 'images' | 'docx',
 *   maxFileSize?: number,
 *   multiple?: boolean,
 *   maxFiles?: number
 * }} options
 */
export async function validateUploadedFiles(fileList, options) {
  const files = Array.from(fileList || []);
  const {
    allowedTypes = 'pdf',
    maxFileSize = DEFAULT_MAX_FILE_SIZE,
    multiple = false,
    maxFiles = 50,
  } = options;

  const accepted = [];
  const errors = [];
  const warnings = [];

  if (files.length === 0) {
    return { accepted, errors: ['No files were selected.'], warnings };
  }

  const filesToProcess = multiple ? files.slice(0, maxFiles) : [files[0]];
  if (multiple && files.length > maxFiles) {
    warnings.push(`Only the first ${maxFiles} files were added (limit: ${maxFiles}).`);
  }

  for (const file of filesToProcess) {
    const name = file.name || 'unnamed';
    const ext = name.includes('.') ? name.split('.').pop().toLowerCase() : '';

    if (file.size === 0) {
      errors.push(`"${name}" is an empty file (0 bytes) and cannot be processed.`);
      continue;
    }

    if (file.size > maxFileSize) {
      errors.push(
        `"${name}" (${formatFileSize(file.size)}) exceeds the ${formatFileSize(maxFileSize)} limit.`
      );
      continue;
    }

    try {
      const header = await readHeaderBytes(file, 8);

      if (allowedTypes === 'pdf') {
        const mimeOk = !file.type || file.type === 'application/pdf' || file.type === 'application/x-pdf';
        if (ext !== 'pdf' || !mimeOk || !hasPdfSignature(header)) {
          errors.push(`"${name}" is not a valid PDF document.`);
          continue;
        }
      } else if (allowedTypes === 'jpg') {
        const extOk = ext === 'jpg' || ext === 'jpeg';
        const mimeOk = !file.type || file.type === 'image/jpeg' || file.type === 'image/jpg';
        if (!extOk || !mimeOk || !hasJpegSignature(header)) {
          errors.push(`"${name}" is not a valid JPG/JPEG image.`);
          continue;
        }
      } else if (allowedTypes === 'png') {
        const mimeOk = !file.type || file.type === 'image/png';
        if (ext !== 'png' || !mimeOk || !hasPngSignature(header)) {
          errors.push(`"${name}" is not a valid PNG image.`);
          continue;
        }
      } else if (allowedTypes === 'images') {
        const isJpg = (ext === 'jpg' || ext === 'jpeg') && hasJpegSignature(header);
        const isPng = ext === 'png' && hasPngSignature(header);
        if (!isJpg && !isPng) {
          errors.push(`"${name}" is not a supported JPG or PNG image.`);
          continue;
        }
      } else if (allowedTypes === 'docx') {
        if (ext === 'doc') {
          errors.push(
            `"${name}" uses the legacy .doc binary format. Please save it as .docx (Word 2007+) for browser conversion.`
          );
          continue;
        }
        const mimeOk =
          !file.type ||
          file.type ===
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
          file.type === 'application/octet-stream';
        if (ext !== 'docx' || !mimeOk || !hasDocxZipSignature(header)) {
          errors.push(`"${name}" is not a valid Word (.docx) document.`);
          continue;
        }
      }
    } catch {
      errors.push(`Unable to read "${name}". The file may be inaccessible or corrupted.`);
      continue;
    }

    if (file.size >= LARGE_FILE_WARNING_SIZE) {
      warnings.push(
        `"${name}" is large (${formatFileSize(file.size)}). Browser processing may take a little longer.`
      );
    }

    accepted.push(file);
  }

  return { accepted, errors, warnings };
}
