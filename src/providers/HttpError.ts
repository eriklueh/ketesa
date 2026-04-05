/**
 * Custom HTTP error class that replaces react-admin's HttpError.
 * Used across the data layer for consistent error handling.
 */
export class HttpError extends Error {
  readonly status: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly body: any;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(message: string, status: number, body?: any) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.body = body;
  }
}
