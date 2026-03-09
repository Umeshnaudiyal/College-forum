import nodemailer from "nodemailer";

export const sendOtpEmail = async (email, otp) => {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS, // App password
    },
  });

  await transporter.sendMail({
    from: `"CollegeForum" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: "Your CollegeForum Login OTP",
    html: `
      <div style="margin:0;padding:0;background:#f4f6f8;font-family:Arial,Helvetica,sans-serif;">
        <div style="max-width:600px;margin:40px auto;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.1);">

          <!-- Header -->
          <div style="background:linear-gradient(135deg,#0d9488,#14b8a6);padding:20px;text-align:center;">
            <h1 style="color:#ffffff;margin:0;font-size:24px;letter-spacing:1px;">
              CollegeForum
            </h1>
            <p style="color:#e6fffa;margin:5px 0 0;font-size:14px;">
              India's Smart Education Platform
            </p>
          </div>

          <!-- Body -->
          <div style="padding:30px;color:#1f2933;">
            <h2 style="margin-top:0;font-size:22px;">Verify Your Login</h2>

            <p style="font-size:15px;line-height:1.6;color:#4b5563;">
              Hello,<br/>
              We received a request to login to your <b>CollegeForum</b> account.  
              Please use the following One-Time Password (OTP) to continue:
            </p>

            <!-- OTP Box -->
            <div style="margin:30px 0;text-align:center;">
              <div style="
                display:inline-block;
                background:#f0fdfa;
                border:2px dashed #14b8a6;
                color:#0f766e;
                padding:15px 30px;
                font-size:32px;
                font-weight:bold;
                letter-spacing:8px;
                border-radius:8px;
              ">
                ${otp}
              </div>
            </div>

            <p style="font-size:14px;color:#374151;line-height:1.6;">
              ⏱ This OTP is valid for <b>5 minutes</b> only.  
              For your security, please do not share this OTP with anyone.
            </p>

            <p style="font-size:14px;color:#6b7280;margin-top:25px;">
              If you did not request this, you can safely ignore this email.
            </p>

            <hr style="border:none;border-top:1px solid #e5e7eb;margin:30px 0;" />

            <p style="font-size:13px;color:#9ca3af;">
              Need help? Contact us at <a href="mailto:support@collegeforum.in" style="color:#0d9488;text-decoration:none;">contact@collegeforum.in</a>
            </p>
          </div>

          <!-- Footer -->
          <div style="background:#f9fafb;padding:15px;text-align:center;font-size:12px;color:#9ca3af;">
            © ${new Date().getFullYear()} CollegeForum. All rights reserved.
          </div>

        </div>
      </div>
    `,
  });
};
