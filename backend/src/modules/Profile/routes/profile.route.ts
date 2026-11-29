import { Router } from "express";
import ProfileController from "../controllers/profile.controller";
import { requireAuth } from "@shared/middleware/requireAuth.middleware";

const router = Router();

router.get("/", requireAuth, ProfileController.show);
router.patch("/", requireAuth, ProfileController.update);

export default router;
