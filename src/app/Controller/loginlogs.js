import loginlog from "../models/Attendance-schema.js";

// 🎯 When user logs in

export const recordLogin = async (userId) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0); // beginning of the day

  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  // 🔍 Check if the user already logged in today
  const existingLog = await loginlog.findOne({
    user: userId,
    loginTime: {
      $gte: today, // loginTime >= today 00:00
      $lt: tomorrow, // loginTime < tomorrow 00:00
    },
  });

  if (existingLog) {
    // 👌 Already logged in today → return existing log
    return existingLog;
  }

  // 🆕 Create new log for new day
  const newLog = await loginlog.create({
    user: userId,
    loginTime: new Date(),
    logoutTime: null,
  });

  return newLog;
};

export const getloginlogs = async (req, res) => {
  try {
    const { _id } = req.params;
    const recorduser = await loginlog.find({ _id });

    res.status(200).json(recorduser);
  } catch (err) {
    res.status(500).json({
      message: err.message,
    });
  }
};

export const recordLogout = async (userId) => {
  const log = await loginlog
    .findOne({
      user: userId,
      logoutTime: null,
    })
    .sort({ loginTime: -1 });

  if (!log) return null;    

  log.logoutTime = new Date();
  await log.save();

  return log;
};
