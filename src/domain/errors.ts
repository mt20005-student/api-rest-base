export type DomainErrorKind =
  | "NotFound"
  | "Validation"
  | "Conflicto"
  | "DatabaseError";

export class DomainError extends Error {
  public readonly kind: DomainErrorKind;
  public readonly statusCode: number;

  private constructor(kind: DomainErrorKind, message: string, statusCode: number) {
    super(message);
    this.name = "DomainError";
    this.kind = kind;
    this.statusCode = statusCode;
  }

  static notFound(message: string): DomainError {
    return new DomainError("NotFound", message, 404);
  }

  static validation(message: string): DomainError {
    return new DomainError("Validation", message, 400);
  }

  static conflicto(message: string): DomainError {
    return new DomainError("Conflicto", message, 409);
  }

  static databaseError(message: string): DomainError {
    return new DomainError("DatabaseError", message, 500);
  }
}
