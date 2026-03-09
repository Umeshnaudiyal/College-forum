import User from "../models/User.js";
import bcrypt from "bcrypt";

const loginuser = async (req, res) => {
  let err = 1;
  let msg = "A bad request is detected.";
  console.log("Auth API Request received", req.body);

  if (req.body) {
    msg = "User not found.";
    const user = await User.findOne({ email: req.body.username });

    if (user?._id) {
      msg = "Invalid credentials supplied.";

      if (await bcrypt.compare(req.body.password, user.password)) {
        return res.send({
          ok: 1,
          msg: "You reached to authenticate api path successfully",
          credentials: req.body,
          authUser: user,
        });
      }
    }
  }

  if (err) {
    res.status(500).send({
      ok: 0,
      msg: msg,
    });
  }
};

export default loginuser;
