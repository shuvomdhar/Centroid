import { Router } from "express";
import ResponseHandler from "@utils/handlers/response.handlers";
import HealthRouter from "@modules/Health/routes/health.route";
import ReadyRouter from "@modules/Health/routes/ready.route";
import AuthRouter from "@modules/Auth/routes/auth.route";
import ProfileRouter from "@modules/Profile/routes/profile.route";
import SettingsRouter from "@modules/Settings/routes/settings.route";
import SessionsRouter from "@modules/Sessions/routes/session.route";
import ApplicationsRouter from "@modules/Applications/routes/application.route";
import NotesRouter from "@modules/Notes/routes/note.route";
import IdeasRouter from "@modules/Ideas/routes/idea.route";
import SafekeyRouter from "@modules/Safekey/routes/safekey.route";
import ExpenseRouter from "@modules/ExpenseTracker/routes/expense.route";
import PasswordRouter from "@modules/Password/routes/password.route";

const router = Router();

router.get("/", (_, res): any => {
  return ResponseHandler.sendSuccess(res, "Welcome to Centroid API V1.0");
});

router.get("/time", (_, res): any => {
  return ResponseHandler.sendSuccess(res, "Current server time", {
    time: new Date().toISOString(),
  });
});

router.use("/health", HealthRouter);
router.use("/ready", ReadyRouter);
router.use("/me", AuthRouter);
router.use("/profile", ProfileRouter);
router.use("/settings", SettingsRouter);
router.use("/sessions", SessionsRouter);
router.use("/applications", ApplicationsRouter);
router.use("/notes", NotesRouter);
router.use("/ideas", IdeasRouter);
router.use("/safekey", SafekeyRouter);
router.use("/expense-tracker", ExpenseRouter);
router.use("/password", PasswordRouter);

// Register further feature routers here.

export default router;
