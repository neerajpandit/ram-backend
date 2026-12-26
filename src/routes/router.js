import express from 'express'
import userRouter from "../routes/userRoute.js";
import logRouter from "../routes/logRoute.js";
import captchaRouter from "../routes/captchaRoute.js";
import prakoshthRouter from "../routes/prakoshthRoute.js";
import multiRouter from "../routes/multiRouter.js";
import memberRouter from "../routes/memberRoute.js";
import designationRouter from "../routes/designationRoutes.js";
import memberPositionAssignmentRouter from "../routes/memberPositionAssignmentRoutes.js";
import eventRouter from "../routes/eventRoutes.js";
import dashboardRouter from "../routes/dashboardRoute.js";
import memberStatisticsRouter from "../routes/memberStatisticsRoutes.js";
import getInTouchRouter from "../routes/getInTouchRoutes.js";
import positionApplicationRouter from "../routes/positionApplicationRoute.js"
import publicRouter from "../routes/publicRouter.js";

const routers = express.Router()


routers.use("/v1/public", publicRouter);
routers.use("/v1/users", userRouter);
routers.use("/v1/logs-dashboard", logRouter);
routers.use("/v1/captcha", captchaRouter);
routers.use("/v1/prakoshth",prakoshthRouter)
routers.use("/v1/multi", multiRouter);
routers.use("/v1/member", memberRouter);
routers.use("/v1/designations", designationRouter);
routers.use("/v1/position-assignments", memberPositionAssignmentRouter);
routers.use("/v1/events", eventRouter);
routers.use("/v1/dashboard",dashboardRouter);
routers.use("/v1/member-statistics",memberStatisticsRouter);
routers.use("/v1/get-touch",getInTouchRouter);
routers.use("/v1/position-applications",positionApplicationRouter);

export default routers;