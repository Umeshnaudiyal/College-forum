import axios from "axios";

/* ============================
   ✅ OTP WhatsApp Template
============================ */
const buildOtpWhatsAppMessage = (fullName, otp) => {
  return `Hello ${fullName || "User"}, 👋

Thank you for choosing *CollegeForum*.

Your One-Time Password (OTP) for verification is:

🔐 *${otp}*

This OTP is valid for *5 minutes*.

For your security, please do not share this OTP with anyone.

Regards,  
*CollegeForum Support Team* 🎓`;
};

/* ============================
   ✅ Send OTP via WhatsApp
============================ */
export const sendOtpWhatsApp = async (mobile, fullName, otp) => {
  try {
    if (!mobile) {
      console.log("❌ Mobile number is missing");
      return;
    }

    // ✅ Build Professional OTP Message
    const message = buildOtpWhatsAppMessage(fullName, otp);

    // ✅ WhatsApp API Call
    const res = await axios.get(
      "https://wabot.adxventure.com/api/user/send-media-message",
      {
        params: {
          recipient: `91${mobile}`, // Indian number format
          apikey: process.env.WHATSAPP_API_KEY,
          text: message,
        },
      },
    );

    console.log("✅ WhatsApp OTP Sent Successfully:", res.data);
  } catch (err) {
    console.log("❌ WhatsApp OTP Error:", err.response?.data || err.message);
  }
};
