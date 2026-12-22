/** A value as the server sent it: its shape follows the YAML, so the reader narrows it where it uses it. */
export type ServerValue = unknown

/** Values by field name, as the server sent them. */
export type ServerValues = Record<string, ServerValue>
