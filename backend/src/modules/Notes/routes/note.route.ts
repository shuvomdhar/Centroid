import { Router } from "express";
import { requireAuth } from "@shared/middleware/requireAuth.middleware";
import NoteController from "../controllers/note.controller";

const router = Router();

// Everything in this module requires a session.
router.use(requireAuth);

router.get("/", NoteController.index);
router.post("/", NoteController.store);
router.get("/:noteId", NoteController.show);
router.patch("/:noteId", NoteController.update);
router.delete("/:noteId", NoteController.destroy);

export default router;
