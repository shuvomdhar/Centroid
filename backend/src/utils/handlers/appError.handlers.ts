export default class AppErrorHandler extends Error {
  statusCode: number;
  errorCode: string;
  isOperational: boolean;

  constructor(
    message: string,
    statusCode: number = 400,
    errorCode: string = "",
    isOperational: boolean = true
  ) {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.isOperational = isOperational;

    Error.captureStackTrace(this, this.constructor);
  }
}
