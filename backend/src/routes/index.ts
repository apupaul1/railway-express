import { Router } from "express";
import { UserRouter } from "../modules/users/users.routes.ts";

const router = Router()

router.use('/users', UserRouter)

export default router