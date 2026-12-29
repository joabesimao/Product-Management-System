export abstract class DatabaseHealth {
  /** Rejects when the database does not answer. */
  abstract check(): Promise<void>;
}
