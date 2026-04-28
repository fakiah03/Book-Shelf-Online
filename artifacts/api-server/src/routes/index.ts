import { Router, type IRouter } from "express";
import healthRouter from "./health";
import meRouter from "./me";
import booksRouter from "./books";
import cartRouter from "./cart";
import ordersRouter from "./orders";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(meRouter);
router.use(booksRouter);
router.use(cartRouter);
router.use(ordersRouter);
router.use(adminRouter);

export default router;
