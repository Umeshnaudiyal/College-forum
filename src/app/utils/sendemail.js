import nodemailer from "nodemailer";

export const sendEmail = async ({
  userEmail, // receiver email
  subject,
  message, // full HTML template
  replyToEmail, // optional (lead email)
}) => {
  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.SEND_EMAIL_USER,
        pass: process.env.SEND_EMAIL_PASS,
      },
    });
    
    await transporter.sendMail({
      from: `"CollegeForum" <${process.env.SEND_EMAIL_USER}>`,

      // ✅ Send to actual receiver
      to: userEmail,

      // ✅ Reply should go to student email (if provided)
      replyTo: replyToEmail || process.env.SEND_EMAIL_USER,

      subject: subject,
      html: message,
    });

    console.log("✅ Email sent successfully to:", userEmail);
  } catch (error) {
    console.error("❌ Email Send Error:", error);
  }
};
