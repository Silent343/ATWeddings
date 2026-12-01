export const MESSAGE_WORD_LIMIT = 999;
export const MAX_CONTACT_BODY_BYTES = 64 * 1024;

export const normalizeContactMessage = (value) => String(value ?? "")
  .normalize("NFC")
  .replace(/\r\n?/g, "\n")
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
  .trim();

export const countMessageWords = (value) => normalizeContactMessage(value).match(/\S+/gu)?.length ?? 0;

export const messageLimitError = (wordCount) => wordCount > MESSAGE_WORD_LIMIT
  ? "El mensaje puede tener hasta " + MESSAGE_WORD_LIMIT + " palabras."
  : "";
