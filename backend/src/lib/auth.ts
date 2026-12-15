import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { db, client } from "../config/db.ts";
import config from "../config/index.ts";

const trustedOrigins = config.BETTER_AUTH_TRUSTED_ORIGINS
  ? config.BETTER_AUTH_TRUSTED_ORIGINS.split(",").map((origin) => origin.trim())
  : ["http://localhost:3000"];

export const auth = betterAuth({
  baseURL: config.BETTER_AUTH_URL,
  emailAndPassword: {
    enabled: true,
  },
  user: {
    additionalFields: {
      role: {
        type: ["user", "operator", "admin"],
        input: false,
        defaultValue: "user",
      },
    },
  },
  database: mongodbAdapter(db, {
    client,
  }),
  trustedOrigins,
});

type Session = typeof auth.$Infer.Session