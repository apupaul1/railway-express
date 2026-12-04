import type { Request, Response } from "express";
import usersService from "./users.service.ts";

const getUsers = async (req: Request, res: Response) => {
  const result = await usersService.findUsers();

  res.status(200).json({
    message: "Users retrived successful",
    data: result,
  });
};

export default {
    getUsers
}