import cron from "node-cron";
import { sendDailyLeadReport } from "../services/leadreport.js";

export const startCronJobs = () => {
  cron.schedule("21 13 * * *", async () => {
    console.log("⏰ Running Daily Lead Report...");
    await sendDailyLeadReport();
  });
};
