import "../env.js";
import mongoose from "mongoose";
import connectDB from "../db/connection.js";
import AdminUser from "../src/models/AdminUser.js";
import { PERMISSIONS } from "../src/utils/adminAccess.js";
const email = process.argv[2]?.trim().toLowerCase();
async function run() {
  if (!email || !/^\S+@\S+\.\S+$/.test(email))
    throw new Error(
      "Usage: pnpm --filter server exec tsx scripts/set-owner.ts email@example.com",
    );
  await connectDB();
  const result = await AdminUser.updateOne(
    { email },
    { $set: { role: "owner", permissions: [...PERMISSIONS] } },
  );
  if (!result.matchedCount)
    throw new Error(
      "No existing admin has that email. No account or password was created.",
    );
  console.log(`Owner access enabled for ${email}`);
}
run()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
