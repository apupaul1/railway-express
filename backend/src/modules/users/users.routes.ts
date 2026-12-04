import { Router } from "express";
import usersController from "./users.controller.ts";

export const UserRouter = Router();

UserRouter.get("/", usersController.getUsers);
