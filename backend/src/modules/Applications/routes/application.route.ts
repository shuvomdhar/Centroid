import { Router } from "express";
import ApplicationController from "../controllers/application.controller";
import { requireAuth } from "@shared/middleware/requireAuth.middleware";

const router = Router();

// Read-only registry. There are deliberately no create/update/delete routes.
router.get("/", requireAuth, ApplicationController.index);
router.get("/:key", requireAuth, ApplicationController.show);

export default router;
