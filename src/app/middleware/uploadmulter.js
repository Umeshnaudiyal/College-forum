import multer from "multer";
import path from "path";
import fs from "fs";

// ===============================
// FIELDNAME => CATEGORY MAPPING
// ===============================
const FIELD_MAP = {
  collegeLogo: "collegeLogos",
  collegeCoverPhoto: "collegeCoverPhotos",
  profilePhoto: "profilephoto",
  leadfile: "leadfile",
  collegephotogallery: "collegePhotoGallery",
  collegeownerphoto: "collegeownerphoto",
  collegebrochure: "collegebrochure",
  feestructure: "feestructure",
  featuredImage: "featuredImage",
  editorimage: "editorimage",
  qrCode: "qrCode",
  whatsappAttachment: "whatsapptemplate",
  emailAttachment: "emailtemplate",
  banner: "bannerdir",
  mainImage: "hostelmainimages",
  galleryImages: "hostelgalleryimages",
  ogImage: "hosteldirectoryog",
  resultfeaturedImage: "resultfeaturedimagedir",
  admitcardfeaturedImage: "admitcardfeaturedimagedir",
  userAvatar: "useravatar",
  admissionFeaturedImage: "admissionFeaturedImage",
  pdf: "questionpaperpdf",
  boardLogo: "baordlogoimage",
  questionBankFeaturedImage: "questionbankfeaturedImage",
  authorAvatar: "authoravatatarImage",
  adBanner: "adbanner",
  file: "file",
};

// ===============================
// AUTO YEAR/MONTH PATH CREATOR
// ===============================
function getUploadPath(category) {
  const now = new Date();
  const year = now.getFullYear().toString();
  const month = String(now.getMonth() + 1).padStart(2, "0");

  const uploadDir = path.join("uploads", year, month, category);

  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  return uploadDir;
}

// ===============================
// MULTER STORAGE
// ===============================
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const category = FIELD_MAP[file.fieldname];

    if (!category) {
      return cb(new Error("Invalid field name: " + file.fieldname));
    }

    const uploadPath = getUploadPath(category);
    cb(null, uploadPath);
  },

  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    const filename = `${file.fieldname}-${Date.now()}-${Math.round(
      Math.random() * 1e9,
    )}${ext}`;

    cb(null, filename);
  },
});

// ===============================
// MULTER CONFIG
// ===============================
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|webp|xls|xlsx|pdf/;
    const isValid = allowed.test(path.extname(file.originalname).toLowerCase());

    if (isValid) cb(null, true);
    else
      cb(
        new Error(
          "Only jpeg, jpg, png, webp, xls, xlsx, pdf files are allowed",
        ),
      );
  },
});

export default upload;
