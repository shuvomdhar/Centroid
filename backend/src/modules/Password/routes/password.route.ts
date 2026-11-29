import { Router } from "express";
import { requireAuth } from "@shared/middleware/requireAuth.middleware";
import PasswordController from "../controllers/password.controller";

const router = Router();

router.use(requireAuth);

router.post("/verify-email", PasswordController.verify);
router.post("/change", PasswordController.change);

export default router;
