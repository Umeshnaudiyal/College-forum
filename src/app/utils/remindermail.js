import nodemailer from "nodemailer";

export const sendreminderMail = async ({ to, subject, html }) => {
  const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  await transporter.sendMail({
    from: `"CollegeForum" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html,
  });
};
