import { AsyncLocalStorage } from "async_hooks";
import { Request } from "express";

type RequestContext = {
  req: Request;
};

export const requestContext = new AsyncLocalStorage<RequestContext>();

export const getRequest = (): Request | undefined => {
  return requestContext.getStore()?.req;
};

export const runWithRequest = <T>(req: Request, callback: () => T): T => {
  return requestContext.run({ req }, callback);
};
