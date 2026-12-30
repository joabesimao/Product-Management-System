export abstract class DatabaseHealth {
  abstract check(): Promise<void>;
}
