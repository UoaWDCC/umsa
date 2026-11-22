import mongoose, { type ClientSession } from "mongoose";
import AdminAccessLock from "../models/AdminAccessLock.js";
export async function withAdminAccessLock<T>(
  action: (session: ClientSession) => Promise<T>,
): Promise<T> {
  await AdminAccessLock.updateOne(
    { _id: "owners" },
    { $setOnInsert: { version: 0 } },
    { upsert: true },
  );
  const session = await mongoose.startSession();
  try {
    return (await session.withTransaction(async () => {
      await AdminAccessLock.updateOne(
        { _id: "owners" },
        { $inc: { version: 1 } },
        { session },
      );
      return action(session);
    })) as T;
  } finally {
    await session.endSession();
  }
}
export class AdminAccessError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
