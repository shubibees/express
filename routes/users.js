import { Router } from "express";
import { prisma } from "../lib/prisma";
/* GET users listing. */
const router = Router();
router.get("/", async function (req, res, next) {
  const users = await prisma.user.findMany();
  res.json(users);
});

export default router;
