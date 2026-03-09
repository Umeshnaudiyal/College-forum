import nodemailer from "nodemailer";

export const sendHostelMail = async (to, subject, html) => {
  const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    auth: {
      user: process.env.SEND_EMAIL_USER, // your gmail
      pass: process.env.SEND_EMAIL_PASS, // app password
    },
  });

  await transporter.sendMail({
    from: `"Hostel Leads" <${process.env.MAIL_USER}>`,
    to, // can be array
    subject,
    html,
  });
};
