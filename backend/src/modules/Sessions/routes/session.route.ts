import { Router } from "express";
import SessionController from "../controllers/session.controller";
import { requireAuth } from "@shared/middleware/requireAuth.middleware";

const router = Router();

router.get("/", requireAuth, SessionController.index);
router.delete("/:sessionId", requireAuth, SessionController.destroy);

export default router;
