import mongoose from "mongoose";

const contactschema = new mongoose.Schema({
  name: {
    type: String,
  },
  phone: {
    type: Number,
    required: true,
  },
});

const Contact = new mongoose.model("contact", contactschema);

export default Contact;
