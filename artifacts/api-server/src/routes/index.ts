import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import usersRouter from "./users.js";
import dashboardRouter from "./dashboard.js";
import organisationsRouter from "./organisations.js";
import contactsRouter from "./contacts.js";
import communicationsRouter from "./communications.js";
import templatesRouter from "./templates.js";
import composerRouter from "./composer.js";
import discoveryRouter from "./discovery.js";
import notificationsRouter from "./notifications.js";
import configRouter from "./config.js";
import exportRouter from "./export.js";
import accessRequestsRouter from "./access_requests.js";
import migrateRouter from "./migrate.js";

const router: IRouter = Router();

router.use(migrateRouter);
router.use(healthRouter);
router.use(authRouter);
router.use(accessRequestsRouter);
router.use(usersRouter);
router.use(dashboardRouter);
router.use(organisationsRouter);
router.use(contactsRouter);
router.use(communicationsRouter);
router.use(templatesRouter);
router.use(composerRouter);
router.use(discoveryRouter);
router.use(notificationsRouter);
router.use(configRouter);
router.use(exportRouter);

export default router;
