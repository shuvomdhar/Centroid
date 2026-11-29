import { Router } from "express";
import { requireAuth } from "@shared/middleware/requireAuth.middleware";
import SafekeyController from "../controllers/safekey.controller";

const router = Router();

// Every Safekey route requires a Centroid session.
router.use(requireAuth);

// Vaults
router.get("/folders", SafekeyController.foldersIndex);
router.post("/folders", SafekeyController.foldersStore);
router.get("/folders/:folderId", SafekeyController.foldersShow);
router.patch("/folders/:folderId", SafekeyController.foldersUpdate);
router.delete("/folders/:folderId", SafekeyController.foldersDestroy);

// Custom fields
router.get("/folders/:folderId/columns", SafekeyController.columnsIndex);
router.post("/folders/:folderId/columns", SafekeyController.columnsStore);
router.put(
  "/folders/:folderId/columns/order",
  SafekeyController.columnsReorder
);
router.patch("/columns/:columnId", SafekeyController.columnsUpdate);
router.delete("/columns/:columnId", SafekeyController.columnsDestroy);

// Entries
router.get("/folders/:folderId/items", SafekeyController.itemsIndex);
router.post("/folders/:folderId/items", SafekeyController.itemsStore);
router.get("/items/:itemId", SafekeyController.itemsShow);
router.patch("/items/:itemId", SafekeyController.itemsUpdate);
router.delete("/items/:itemId", SafekeyController.itemsDestroy);
router.get("/items/:itemId/reveal/:columnId", SafekeyController.itemsReveal);

// Cross-vault search
router.get("/search", SafekeyController.search);

export default router;
