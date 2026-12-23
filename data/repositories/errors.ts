/** Thrown when gated data is asked for without a verified phone number. */
export class UnverifiedError extends Error {
  constructor() {
    super('A verified phone number is required for this request.');
    this.name = 'UnverifiedError';
  }
}
