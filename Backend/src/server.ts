import app from "./app.js";
import { config } from "./config/config.js";
import { pool } from "./config/db.js";

pool;
pool
  .query("SELECT current_database() AS db, current_user AS usr")
  .then((r) => console.log("Connected to PostgreSQL database:", r.rows[0]))
  .catch((err) => {
    console.error("Failed to connect to PostgreSQL database:", err);
    process.exit(1);
  });

app.listen(config.PORT, () => {
  console.log(
    `Server running in ${config.NODE_ENV} mode on port ${config.PORT}`,
  );
});
