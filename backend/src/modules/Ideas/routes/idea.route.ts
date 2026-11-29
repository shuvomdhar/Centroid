import { Router } from "express";
import { requireAuth } from "@shared/middleware/requireAuth.middleware";
import IdeaController from "../controllers/idea.controller";

const router = Router();

// Everything in this module requires a session.
router.use(requireAuth);

router.get("/", IdeaController.index);
router.post("/", IdeaController.store);
router.get("/:ideaId", IdeaController.show);
router.patch("/:ideaId", IdeaController.update);
router.patch("/:ideaId/move", IdeaController.move);
router.delete("/:ideaId", IdeaController.destroy);

export default router;
