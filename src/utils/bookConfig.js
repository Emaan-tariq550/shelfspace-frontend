// The statuses a librarian may set by hand come from the .env file,
// not from the code. The backend decides the final rules.
const raw = import.meta.env.VITE_MANUAL_COPY_STATUSES || "";

export const COPY_STATUS_OPTIONS = raw
  .split(",")
  .map((item) => item.trim())
  .filter((item) => item !== "");