export class ServerJSXComponentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ServerJSXComponentError';
  }
}
