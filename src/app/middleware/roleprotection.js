export const authorizeRoles = (...stafftype) => {
  return (req, res, next) => {
    if (!stafftype.includes(req.user.stafftype)) {
      return res.status(403).json({
        message: "Forbidden: You do not have access"
      });
    }
    next();
  };
};
