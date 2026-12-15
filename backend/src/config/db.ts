import { MongoClient } from "mongodb";
import config from "./index.ts";

export const client = new MongoClient(config.DB_URI as string);

export async function connectToMongoDB() {
  try {
    await client.connect();
    console.log("You successfully connected to MongoDB!");
    return client;
  } catch (err) {
    console.dir(err);
  }
}

export const db = client.db(config.DB_NAME);

// Call this only when your application terminates
export async function disconnectFromMongoDB() {
  await client.close();
}
