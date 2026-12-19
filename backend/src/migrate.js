import "dotenv/config";
import { migrate } from "./database.js";

migrate();
console.log("Database migrations completed.");
