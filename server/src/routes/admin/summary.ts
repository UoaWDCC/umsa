import { Router } from "express";
import SiteRecord from "../../models/SiteRecord.js";

const router = Router();
router.get("/", async (_req, res) => {
  const counts = await SiteRecord.aggregate<{ _id: string; total: number }>([
    { $group: { _id: "$resource", total: { $sum: 1 } } },
  ]);
  res.json(Object.fromEntries(counts.map((row) => [row._id, row.total])));
});
export default router;
