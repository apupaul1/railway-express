import express, { type Express, type Request, type Response } from "express";
import router from "./routes/index.ts";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./lib/auth.ts";
import cors from "cors";
import config from "./config/index.ts";

const app: Express = express();

app.use(express.json());
app.use(cors({ origin: config.FRONTEND_URL, credentials: true }));

app.all("/api/auth/{*sp}", toNodeHandler(auth));
app.use("/api/v1", router);


app.get("/", (req: Request, res: Response) => {
  res.send("Hello World!");
});

export default app;
