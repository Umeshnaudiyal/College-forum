import nodemailer from "nodemailer";

const sendfollowupMail = async ({ to, subject, html, attachments = [] }) => {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.SEND_EMAIL_USER,
      pass: process.env.SEND_EMAIL_PASS,
    },
  });

  await transporter.sendMail({
    from: `"Admission Team" <${process.env.MAIL_USER}>`,
    to,
    subject,
    html,
    attachments,
  });
};

export default sendfollowupMail;
