/** The biggest file the admin takes. Alone here so the browser can check before sending. */
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

export const megabytes = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;
