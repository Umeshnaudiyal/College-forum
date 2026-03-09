import cron from "node-cron";
import staffSchema from "../models/staff-schema.js";
import loginlog from "../models/Attendance-schema.js";
import mongoose from "mongoose";
import { sendreminderMail } from "../utils/remindermail.js";

export const collegeLoginReminderCron = () => {
  cron.schedule(
    "05 13 * * *", // ⏰ 9:45 AM
    async () => {
      try {
        // 🔹 Today start (IST safe)
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);

        // 🔹 Users who HAVE logged in today
        const loggedInToday = await loginlog.distinct("user", {
          loginTime: { $gte: todayStart },
        });

        // 🔹 Find staff who did NOT log in today
        const inactiveStaff = await staffSchema
          .find({
            isDeleted: false,
            _id: {
              $nin: loggedInToday.map((id) => new mongoose.Types.ObjectId(id)),
            },
          })
          .select("email name");

        for (const user of inactiveStaff) {
          await sendreminderMail({
            to: user.email,
            subject: "Action Required: Login Pending on CollegeForum",
            html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
          <title>Login Reminder</title>
        </head>
        <body style="margin:0; padding:0; background-color:#f4f6f8; font-family: Arial, Helvetica, sans-serif;">
          
          <table width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td align="center" style="padding: 30px 15px;">
                
                <table width="100%" max-width="600px" cellpadding="0" cellspacing="0" 
                  style="background:#ffffff; border-radius:8px; overflow:hidden; box-shadow:0 4px 10px rgba(0,0,0,0.05);">
                  
                  <!-- Header -->
                  <tr>
                    <td style="background:#1e40af; padding:20px; text-align:center;">
                      <h1 style="color:#ffffff; margin:0; font-size:22px;">
                        CollegeForum
                      </h1>
                    </td>
                  </tr>

                  <!-- Body -->
                  <tr>
                    <td style="padding:30px; color:#333333;">
                      <p style="font-size:16px; margin-top:0;">
                        Hi <strong>${user.name || "Team"}</strong>,
                      </p>

                      <p style="font-size:15px; line-height:1.6;">
                        This is a gentle reminder that you have not logged in to 
                        <strong>CollegeForum</strong> today.
                      </p>

                      <p style="font-size:15px; line-height:1.6;">
                        Please log in to review your leads, updates, and important
                        notifications assigned to your college.
                      </p>

                      <!-- CTA Button -->
                      <div style="text-align:center; margin:30px 0;">
                        <a href="https://collegeforum.in/login-page"
                          style="
                            background:#1e40af;
                            color:#ffffff;
                            text-decoration:none;
                            padding:12px 24px;
                            border-radius:6px;
                            font-size:15px;
                            display:inline-block;
                          ">
                          Login to CollegeForum
                        </a>
                      </div>

                      <p style="font-size:14px; color:#555;">
                        If you have already logged in, please ignore this message.
                      </p>

                      <p style="margin-bottom:0; font-size:14px;">
                        Regards,<br/>
                        <strong>CollegeForum Team</strong>
                      </p>
                    </td>
                  </tr>

                  <!-- Footer -->
                  <tr>
                    <td style="background:#f1f5f9; padding:15px; text-align:center; font-size:12px; color:#666;">
                      © ${new Date().getFullYear()} CollegeForum. All rights reserved.
                    </td>
                  </tr>

                </table>

              </td>
            </tr>
          </table>

        </body>
      </html>
    `,
          });
        }

        console.log("🟢 Logged in today IDs:", loggedInToday);
        console.log("🔴 Inactive staff count:", inactiveStaff.length);

        console.log(
          `✅ Reminder sent to ${inactiveStaff.length} inactive staff users`,
        );
      } catch (error) {
        console.error("❌ Login reminder cron error:", error);
      }
    },
    {
      timezone: "Asia/Kolkata",
    },
  );
};

export const sendCollegeLoginReminder = async () => {
  try {
    console.log("🔥 Login reminder function started");

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const loggedInToday = await loginlog.distinct("user", {
      loginTime: { $gte: todayStart },
    });

    console.log("👤 Logged in today:", loggedInToday.length);

    const inactiveStaff = await staffSchema.find({
      isDeleted: false,
      _id: { $nin: loggedInToday },
    });

    console.log("🚫 Inactive staff:", inactiveStaff.length);
  } catch (err) {
    console.error("❌ Reminder error:", err);
  }
};

export const counsellorInactivityWarningCron = () => {
  cron.schedule(
    "24 13 * * *", // ⏰ 1:00 PM IST
    async () => {
      try {
        console.log("⚠️ Counsellor inactivity warning cron started");

        // 🔹 3 days ago (start of day)
        const threeDaysAgo = new Date();
        threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
        threeDaysAgo.setHours(0, 0, 0, 0);

        // 🔹 Users active in last 3 days
        const activeLast3Days = await loginlog.distinct("user", {
          loginTime: { $gte: threeDaysAgo },
        });

        // 🔹 Counsellors inactive for 3 days
        const inactiveCounsellors = await staffSchema
          .find({
            role: "counsellor",
            isDeleted: false,
            _id: { $nin: activeLast3Days },
          })
          .select("email name college");

        console.log(
          "🚫 Inactive counsellors (3 days):",
          inactiveCounsellors.length,
        );

        for (const user of inactiveCounsellors) {
          await sendreminderMail({
            to: user.email,
            subject:
              "Important Notice: Account Activity Required – CollegeForum",
            html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Account Activity Required</title>
</head>

<body style="margin:0; padding:0; background-color:#f4f6f8; font-family: Arial, Helvetica, sans-serif;">

<table width="100%" cellpadding="0" cellspacing="0">
  <tr>
    <td align="center" style="padding:40px 15px;">

      <table width="100%" max-width="640px" cellpadding="0" cellspacing="0"
        style="background:#ffffff; border-radius:8px; overflow:hidden; box-shadow:0 6px 16px rgba(0,0,0,0.08);">

        <!-- Header -->
        <tr>
          <td style="background:#991b1b; padding:22px; text-align:center;">
            <h1 style="color:#ffffff; margin:0; font-size:22px;">
              CollegeForum – Account Activity Warning
            </h1>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="padding:32px; color:#333333;">

            <p style="font-size:16px; margin-top:0;">
              Dear <strong>${user.name || "Counsellor"}</strong>,
            </p>

            <p style="font-size:15px; line-height:1.7;">
              This is an official notification regarding the activity status of
              your <strong>CollegeForum counsellor account</strong>.
            </p>

            <p style="font-size:15px; line-height:1.7;">
              Our records indicate that your account has not been actively used
              in recent days. As per platform usage and compliance guidelines,
              counsellors are expected to log in regularly to manage assigned
              leads and student communications.
            </p>

            <!-- Warning Box -->
            <div style="
              background:#fff1f2;
              border-left:4px solid #dc2626;
              padding:16px;
              margin:24px 0;
              font-size:14px;
              color:#7f1d1d;
            ">
              <strong>Action Required:</strong><br/>
              If your account remains inactive for the next
              <strong>three (3) consecutive days</strong>, it may be
              <strong>temporarily marked as inactive or disabled</strong>.
              This may restrict your access to leads and platform features.
            </div>

            <p style="font-size:15px; line-height:1.7;">
              To avoid any service disruption, please log in to your
              CollegeForum account within the next three days.
            </p>

            <!-- CTA -->
            <div style="text-align:center; margin:32px 0;">
              <a href="https://collegeforum.in/login"
                style="
                  background:#991b1b;
                  color:#ffffff;
                  text-decoration:none;
                  padding:14px 30px;
                  border-radius:6px;
                  font-size:15px;
                  font-weight:bold;
                  display:inline-block;
                ">
                Login to CollegeForum
              </a>
            </div>

            <p style="font-size:14px; color:#555;">
              If you have already logged in recently, please disregard this
              message. For assistance, contact your college administrator or
              the CollegeForum support team.
            </p>

            <p style="margin-bottom:0; font-size:14px;">
              Sincerely,<br/>
              <strong>CollegeForum Team</strong>
            </p>

          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background:#f1f5f9; padding:16px; text-align:center; font-size:12px; color:#666;">
            © ${new Date().getFullYear()} CollegeForum. All rights reserved.<br/>
            This is an automated system notification. Please do not reply.
          </td>
        </tr>

      </table>

    </td>
  </tr>
</table>

</body>
</html>
`,
          });
        }

        console.log("✅ Counsellor inactivity warning completed");
      } catch (error) {
        console.error("❌ Counsellor inactivity warning cron error:", error);
      }
    },
    {
      timezone: "Asia/Kolkata",
    },
  );
};
