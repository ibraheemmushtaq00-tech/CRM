import "server-only";
import { MongoClient, Db } from "mongodb";

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || "crm";

if (!uri) {
  throw new Error("MONGODB_URI is not defined in environment variables");
}

declare global {
  // eslint-disable-next-line no-var
  var _mongoClient: MongoClient | undefined;
  // eslint-disable-next-line no-var
  var _mongoDb: Db | undefined;
}

export async function getMongoClient(): Promise<MongoClient> {
  if (global._mongoClient) return global._mongoClient;

  const client = new MongoClient(uri!, {
    maxPoolSize: 10,
  });
  await client.connect();
  global._mongoClient = client;
  return client;
}

export async function getDb(): Promise<Db> {
  if (global._mongoDb) return global._mongoDb;

  const client = await getMongoClient();
  global._mongoDb = client.db(dbName);
  return global._mongoDb;
}
