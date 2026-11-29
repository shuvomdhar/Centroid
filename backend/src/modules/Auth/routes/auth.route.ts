import { Router } from "express";
import AuthController from "../controllers/auth.controller";
import { requireAuth } from "@shared/middleware/requireAuth.middleware";

const router = Router();

router.get("/", requireAuth, AuthController.me);
router.delete("/", requireAuth, AuthController.archive);

export default router;
