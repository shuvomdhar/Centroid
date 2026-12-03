import { Router } from "express";
import AuthController from "../controllers/auth.controller";
import { requireAuth } from "@shared/middleware/requireAuth.middleware";

const router = Router();

router.get("/", requireAuth, AuthController.me);
router.get("/bootstrap", requireAuth, AuthController.bootstrap);
router.delete("/", requireAuth, AuthController.archive);

export default router;
