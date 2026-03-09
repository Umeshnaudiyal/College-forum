import Contact from "../models/dsomcontact.js";

export const createcontact = async (req, res) => {
  try {
    // Validate fields
    if (!req.body.name || !req.body.phone) {
      return res.status(400).json({
        success: false,
        message: "Name and phone are required",
      });
    }

    // Create new contact
    const contact = new Contact(req.body);
    await contact.save();

    return res.status(201).json({
      success: true,
      message: "Contact saved successfully",
      data: contact,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};
