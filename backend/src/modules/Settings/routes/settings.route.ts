import { Router } from "express";
import SettingsController from "../controllers/settings.controller";
import { requireAuth } from "@shared/middleware/requireAuth.middleware";

const router = Router();

router.get("/appearance", requireAuth, SettingsController.showAppearance);
router.patch("/appearance", requireAuth, SettingsController.updateAppearance);

export default router;
