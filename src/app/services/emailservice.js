import nodemailer from "nodemailer";

export const sendLeadEmail = async ({ to, subject, html }) => {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.SEND_EMAIL_USER,
      pass: process.env.SEND_EMAIL_PASS,
    },
  });

  await transporter.sendMail({
    from: `"College Forum" <${process.env.EMAIL}>`,
    to,
    subject,
    html,
  });
};
