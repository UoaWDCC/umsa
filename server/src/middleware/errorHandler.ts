import { ErrorRequestHandler } from "express";
import { sendError } from "../utils/apiError.js";

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (process.env.NODE_ENV !== "test") {
    console.error(
      "Request failed",
      err instanceof Error ? err.name : "Unknown error",
    );
  }

  sendError(res, 500, "INTERNAL_ERROR", "Something went wrong");
};
