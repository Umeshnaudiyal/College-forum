import mongoose from "mongoose";
import Lead from "./models/lead.js";

await mongoose.connect(process.env.MONGO_URI);

await Lead.updateMany(
  { isRejected: { $exists: false } },
  { $set: { isRejected: false, isAdmitted: false } },
);

console.log("Migration done");
process.exit();
