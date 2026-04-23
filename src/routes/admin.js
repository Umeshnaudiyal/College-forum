import express from "express";
import {
  CreateDepartment,
  getDepartmentById,
  getDepartments,
  updateDepartment,
} from "../app/Controller/DepartmentController.js";
import {
  CreateCourse,
  deletecourse,
  getcollegebycourseid,
  getcourse,
  getcoursebycity,
  getCourseBySlug,
  getcoursesbyid,
  getFooterCourses,
  getPopularCourses,
  updatecourse,
} from "../app/Controller/CourseController.js";
import upload from "../app/middleware/uploadmulter.js";
import {
  createCollege,
  deletecollege,
  editCollegeHighlight,
  getcollege,
  getCollegeBySlugName,
  getCollegeHighlightByCollege,
  getCollegesByCity,
  getCollegesByState,
  getCollegesForDashboard,
  getCollegeUniversities,
  getdashboarddata,
  getdashboarddatabycolgid,
  getDashboardStats,
  getFooterUniversities,
  getNaacColleges,
  getscollegeid,
  importCollegesFromExcel,
  searchColleges,
  searchcollegeSuggestions,
  submitAdmissionEnquiry,
  toggleCollegeApproval,
  toggleCollegeStatus,
  updateCollege,
  upsertCollegeHighlight,
} from "../app/Controller/collegeController.js";
import {
  activateStaff,
  createStaff,
  deletestaff,
  getAllStaff,
  getDailyStaffLogs,
  getstaffbycollegeid,
  getStaffDailyDetail,
  updatestaff,
} from "../app/Controller/staffController.js";
import {
  admitLead,
  assignDownloadLeadToMain,
  createLead,
  createQuestionPaperDownloadLead,
  exportLeadsCSV,
  getAllLead,
  getFilteredLeads,
  getfollowuplead,
  getleadbycollegeId,
  getLeadCounts,
  getLeadCountsByCollegeId,
  getLeadFilters,
  getPendingDownloadLeads,
  rejectLead,
  sendBrochureTrack,
  sendLeadOtp,
  updatelead,
  updateLeadStage,
  updateVerification,
  verifyLeadOtp,
} from "../app/Controller/leadController.js";
import { addFollowUp } from "../app/Controller/followUpController.js";
import { uploadbulkLeads } from "../app/Controller/bulkleadController.js";
import {
  CreateUniversity,
  getUniversity,
  softDeleteUniversity,
  updateUniversity,
} from "../app/Controller/universityController.js";
import {
  createFeeStructure,
  getFeeStructure,
  getFeeStructurebycollegeId,
  updateFeeStructure,
} from "../app/Controller/feestructure.js";
import {
  createRating,
  getAllRatingsForAdmin,
  getRatings,
  softDeleteRating,
  updateMyRating,
  updateRatingStatus,
} from "../app/Controller/ratingController.js";
import {
  createBlog,
  getAllBlogs,
  getBlog,
  getBlogById,
  getBlogsByExamsCategory,
  getBlogsByNewsCategory,
  getBlogsForDashboard,
  getnewsByCollegeId,
  getnewsforcollege,
  softDeleteBlog,
  toggleBlogApproval,
  updateBlog,
} from "../app/Controller/Blog.js";
import { createcontact } from "../app/Controller/dsomcontact.js";
import {
  createBankDetails,
  getAllBankDetails,
  getBankDetailsBycollegeId,
  getBankDetailsById,
  updateBankDetails,
} from "../app/Controller/bankdetailsController.js";
import {
  addTemplate,
  editTemplate,
  getAllTemplates,
  getMyTemplates,
  softDeleteTemplate,
} from "../app/Controller/templateController.js";
import {
  createFaq,
  getFaqs,
  softDeleteFaq,
  updateFaq,
} from "../app/Controller/faqcontroller.js";
import {
  protectLocalUser,
  requireuAth,
} from "../app/middleware/localusermiddleware.js";
import { sendOtp, verifyOtp } from "../app/Controller/localusercontroller.js";
import {
  getAllContacts,
  getContactById,
  submitContactForm,
} from "../app/Controller/contactController.js";
import {
  createFollowUpStatus,
  deleteFollowUpStatus,
  getAllFollowUpStatus,
  getFollowUpStatusById,
  updateFollowUpStatus,
} from "../app/Controller/followupstatusschema.js";
import {
  createBanner,
  deleteBanner,
  getAllBanners,
  restoreBanner,
  softDeleteBanner,
  updateBanner,
} from "../app/Controller/coursebanner.js";
import {
  createHostel,
  deleteHostel,
  getAllHostels,
  getHostelById,
  getHostelBySlug,
  updateHostel,
} from "../app/Controller/hostelController.js";
import {
  createHostelReview,
  getAllHostelReviewsForAdmin,
  getHostelReviews,
  softDeleteHostelReview,
  updateHostelReviewStatus,
} from "../app/Controller/hostelratingController.js";
import {
  createHostelDirectory,
  deleteHostelDirectory,
  getAllDirectories,
  getDirectoryByCollege,
  getDirectoryById,
  getDirectoryBySlug,
  getDirectoryColleges,
  updateHostelDirectory,
} from "../app/Controller/hosteldirectory.js";
import {
  createHostelLead,
  getAllHostelLeads,
  getSingleHostelLead,
  restoreHostelLead,
  softDeleteHostelLead,
} from "../app/Controller/hostelleadController.js";
import {
  createCollegeResult,
  getAllCollegeResults,
  getCollegeResultById,
  getCollegeResultBySlug,
  permanentDeleteCollegeResult,
  restoreCollegeResult,
  softDeleteCollegeResult,
  updateCollegeResult,
} from "../app/Controller/resultcontroller.js";
import {
  createCollegeAdmitCard,
  deleteCollegeAdmitCard,
  getAllCollegeAdmitCards,
  getCollegeAdmitCardById,
  getCollegeAdmitCardBySlug,
  getPublishedCollegeAdmitCards,
  updateCollegeAdmitCard,
} from "../app/Controller/admitcardController.js";
import { updateUserProfile } from "../app/Controller/Createuser.js";
import {
  createAdmissionPage,
  deleteAdmissionPage,
  getAdmissionBySlug,
  getAdmissionPage,
  getAllAdmissions,
  restoreAdmissionPage,
  updateAdmissionPage,
} from "../app/Controller/admissionController.js";
import {
  createQuestionPaper,
  downloadQuestionPaperZip,
  getAllQuestionPapers,
  getBoardLandingData,
  getBoardPapers,
  getBranchesByCourse,
  getCourseLandingData,
  getFeaturedQuestionPapers,
  getPYQLandingData,
  getQuestionPaperById,
  getQuestionPaperBySlug,
  restoreQuestionPaper,
  softDeleteQuestionPaper,
  togglePublishQuestionPaper,
  updateQuestionPaper,
} from "../app/Controller/questionPaperController.js";
import {
  createAward,
  deleteAward,
  getAwardsByCollege,
  updateAward,
} from "../app/Controller/awardController.js";
import {
  createAdBanner,
  deleteAdBanner,
  getAdBanners,
  updateAdBanner,
} from "../app/Controller/Ad-bannerController.js";

import { getDistricts, getStates } from "../app/Controller/location.js";
import {
  getAttendanceLogs,
  getStaffAttendanceHistory,
  getStaffAttendanceSummary,
  getStaffMonthlyAttendance,
} from "../app/Controller/loginlogs.js";

const router = express.Router();

// ====================== Router for Univsersity ======================

router.post("/createuniversity", CreateUniversity);

router.get("/getcollegeuniversity", getCollegeUniversities);

router.put("/updateunivercity/:id", updateUniversity);

router.patch("/deleteuniversity/:id", softDeleteUniversity);

// ====================== Router for College ======================

router.post(
  "/colleges",
  upload.fields([
    { name: "collegeLogo", maxCount: 1 },
    { name: "collegeCoverPhoto", maxCount: 1 },
    { name: "collegephotogallery", maxCount: 20 },
    { name: "collegeownerphoto", maxCount: 1 },
    { name: "collegebrochure", maxCount: 1 },
  ]),
  createCollege,
);

router.get("/colleges", getcollege);

router.get("/getuniversity", getUniversity);

router.get("/getcollegebyslug/:slug", getCollegeBySlugName);

router.patch("/delete-colleges/:_id", deletecollege);

router.get("/getcollegbyid/:_id", getscollegeid);

router.get("/getcollegesbycity/:city", getCollegesByCity);

router.get("/search-colleges", searchColleges);

// routes/college.routes.js
router.patch("/college/:id/status", toggleCollegeStatus);

router.get("/search-suggestions", searchcollegeSuggestions);

router.get("/getdashboard", getdashboarddata);

router.get("/getdashboardbyid/:_id", getdashboarddatabycolgid);

router.post("/collegerating", createRating);

router.get("/getcollegerating/:collegeid", getRatings);

router.get("/colleges/dashboard", getCollegesForDashboard);

router.patch("/college/:id/approval", toggleCollegeApproval);

router.post("/collegerating/:collegeid", updateMyRating);

router.post("/submit-enquiry", submitAdmissionEnquiry);

router.get("/getcollegesbystate/:state", getCollegesByState);

// Admin
router.get("/getcollegerating", getAllRatingsForAdmin);

router.put("/ratings/:id/status", updateRatingStatus);

router.delete("/ratings/:id", softDeleteRating);

router.put(
  "/updatecollege/:id",
  upload.fields([
    { name: "collegeLogo", maxCount: 1 },
    { name: "collegeCoverPhoto", maxCount: 1 },
    { name: "collegeownerphoto", maxCount: 1 },
    { name: "collegebrochure", maxCount: 1 },
    { name: "collegephotogallery", maxCount: 50 },
  ]),
  updateCollege,
);

router.post(
  "/import-colleges",
  upload.fields([{ name: "file", maxCount: 1 }]),
  (req, res, next) => {
    req.file = req.files.file?.[0]; // normalize
    next();
  },
  importCollegesFromExcel,
);

router.post("/college-highlight", upsertCollegeHighlight);

router.get("/college-highlight/:collegeId", getCollegeHighlightByCollege);

router.post("/admin/college-highlight", editCollegeHighlight);

router.get("/naac-colleges", getNaacColleges);

// ====================== Router for Staff ======================

router.post(
  "/staffs",
  upload.fields([{ name: "profilePhoto", maxCount: 1 }]),
  createStaff,
);

router.get("/getstaff", getAllStaff);

router.get("/getstaffbyid/:_id", getstaffbycollegeid);

router.patch("/update-staff/:_id", updatestaff);

router.get("/getcollegebycourseid/:_id", getcollegebycourseid);

router.patch("/activate-staff/:id", activateStaff);

router.get("/attendance", getAttendanceLogs);

router.get("/attendance/:staffId", getStaffAttendanceHistory);

router.get("/staff/:staffId/attendance", getStaffMonthlyAttendance);

router.get("/staff/:staffId/attendance-summary", getStaffAttendanceSummary);

router.get("/staff-logs/daily", getDailyStaffLogs);
router.get("/staff-logs/daily/:staffId", getStaffDailyDetail);

// ====================== Router for department ======================

router.post("/Create-department", CreateDepartment);

router.get("/get-Department", getDepartments);

router.get("/get-Departmentbyid", getDepartmentById);

router.put("/update-department/:id", updateDepartment);

// ====================== Router for Courses ======================

router.get("/getcourses", getcourse);

router.get("/getcoursebycity/:city", getcoursebycity);

router.get("/getcoursesbyid/:_id", getcoursesbyid);

router.get("/course/by-slug/:slug", getCourseBySlug);

router.post("/add-courses", CreateCourse);

router.put("/update-course/:_id", updatecourse);

router.delete("/:deptId/delete-course/:_id", deletecourse);

router.post(
  "/addfee",
  upload.fields([{ name: "feestructure", maxCount: 1 }]),
  createFeeStructure,
);

router.put(
  "/updatefee/:id",
  upload.fields([{ name: "feestructure", maxCount: 1 }]),
  updateFeeStructure,
);

router.get("/getfeestructure/:collegeId/:courseId", getFeeStructure);

router.get(
  "/getfeestructurebycollegeid/:collegeId",
  getFeeStructurebycollegeId,
);

router.get("/popular-courses", getPopularCourses);

// ====================== Course faq ======================

// router.get("/course-faq/:courseId", getCourseFAQs);
// router.put("/course-faq/:_id", updateCourseFAQ);

// ====================== Router for Leads ======================

router.post("/create-lead", createLead);

router.post("/send-lead-otp", sendLeadOtp);

router.post("/verify-lead-otp", verifyLeadOtp);

router.get("/get-lead", getAllLead);

router.get("/get-lead-filters", getLeadFilters);

router.post("/send-brochure-track", sendBrochureTrack);

router.get("/get-lead-count-by-id/:colgId", getLeadCountsByCollegeId);

router.put("/update-lead/:_id", updatelead);

router.put("/update-verification/:_id", updateVerification);

router.put("/update-stage/:_id", updateLeadStage);

router.patch("/delete-staff/:_id", deletestaff);

router.post("/lead-followup/:_id", addFollowUp);

router.get("/lead-counts", getLeadCounts);

router.put("/lead/:id/reject", rejectLead);

router.put("/lead/:id/admit", admitLead);

router.post(
  "/bulk-lead",
  upload.fields([{ name: "leadfile", maxCount: 1 }]),
  uploadbulkLeads,
);

router.get("/getleadfilter/filter", getFilteredLeads);

router.get("/export-leads-csv", exportLeadsCSV);

router.get("/getleadbyid/:colgId", getleadbycollegeId);

router.post("/createfollowupstatus", createFollowUpStatus);

router.get("/getfollowupstatus", getAllFollowUpStatus);

router.get("/getfollowupstatus/:id", getFollowUpStatusById);

router.put("/updatefollowupstatus/:id", updateFollowUpStatus);

router.delete("/deletefollowupstatus/:id", deleteFollowUpStatus);

// ====================== Router for Leads ======================

router.get("/getblogs", getAllBlogs);

router.get("/getexams", getBlogsByExamsCategory);

router.post(
  "/createblog",
  upload.fields([{ name: "featuredImage", maxCount: 1 }]),
  createBlog,
);

router.get("/blogs/:id", getBlogById);

router.get("/getblog/:id", getBlog);

router.get("/get-blogs/dashboard", getBlogsForDashboard);

router.patch("/blog/:id/approval", toggleBlogApproval);

router.get("/getcollegenews/:_id", getnewsByCollegeId);

router.get("/getnews", getBlogsByNewsCategory);

router.get("/getnewsforcollege", getnewsforcollege);

router.put(
  "/blog/:id",
  upload.fields([{ name: "featuredImage", maxCount: 1 }]),
  updateBlog,
);

router.delete("/blog/:id", softDeleteBlog);

router.post(
  "/upload-editor-image",
  upload.single("editorimage"),

  (req, res) => {
    const imageUrl = `https://collegeforum.in/apis/assets/uploads/editorimage/${req.file.filename}`;
    res.json({ url: imageUrl });
  },
);

router.post("/createcontact", createcontact);

router.post("/contact", submitContactForm);

router.get("/contacts", getAllContacts);

router.get("/contacts/:id", getContactById);

// ====================== Router for Creating bank details ======================

router.get("/get-bankdetails", getAllBankDetails);

router.post(
  "/create-bankdetails",
  upload.fields([{ name: "qrCode", maxCount: 1 }]),
  createBankDetails,
);

router.get("/getbank-detailsbyid/:id", getBankDetailsById);

router.get("/getbankdetailsbycollegeid/:id", getBankDetailsBycollegeId);

router.put(
  "/update-bankdetails/:id",
  upload.fields([{ name: "qrCode", maxCount: 1 }]),
  updateBankDetails,
);

// -------------Router for template-----------

router.post(
  "/create-template",
  upload.fields([
    { name: "whatsappAttachment", maxCount: 1 },
    { name: "emailAttachment", maxCount: 1 },
  ]),
  addTemplate,
);

router.get("/get-template", getAllTemplates);

router.put(
  "/update-template/:id",
  upload.fields([
    { name: "whatsappAttachment", maxCount: 1 },
    { name: "emailAttachment", maxCount: 1 },
  ]),
  editTemplate,
);

router.get("/template/:id", getMyTemplates);

router.patch("/delete-template/:id", softDeleteTemplate);

// -------------Router for faqs-----------

router.post("/createfaq", createFaq);

router.get("/getfaq", getFaqs); // ?collegeId= OR ?courseId=

router.put("/updatefaq/:id", updateFaq);

router.delete("/softdeletefaq/:id", softDeleteFaq);

// -------------Router for user accessibility-----------

router.get("/download-brochure/:collegeId", requireuAth, (req, res) => {
  res.json({
    success: true,
    message: "Brochure access granted",
    user: req.user, // logged-in user
  });
});

router.get("/rate-college", requireuAth, (req, res) => {
  res.json({
    success: true,
    message: "get access to rate college",
  });
});

router.post("/send-otp", sendOtp);

router.post("/verify-otp", verifyOtp);

router.get("/viewprofile", requireuAth, (req, res) => {
  res.json({
    success: true,
    user: req.user,
  });
});

// -------------Router for course banner-----------

router.post(
  "/course-banner",
  upload.fields([{ name: "banner", maxCount: 1 }]),
  createBanner,
);

router.get("/course-banner", getAllBanners);

router.put(
  "/course-banner/:id",
  upload.fields([{ name: "banner", maxCount: 1 }]),
  updateBanner,
);

router.delete("/course-banner/:id", deleteBanner);

router.patch("/course-banner/:id/soft-delete", softDeleteBanner);

router.patch("/course-banner/:id/restore", restoreBanner);

// -------------Router for course banner-----------

router.get("/followup-status", getAllFollowUpStatus);

router.post("/followup-status", createFollowUpStatus);

router.put("/followup-status/:_id", updateFollowUpStatus);

router.delete("/followup-status/:_id", deleteFollowUpStatus);

// -------------Router for college hostels-----------

router.post(
  "/create-hostel",
  upload.fields([
    { name: "mainImage", maxCount: 1 },
    { name: "galleryImages", maxCount: 10 },
  ]),
  createHostel,
);

router.get("/getallhostel", getAllHostels);
router.get("/gethostelbyslug/:slug", getHostelBySlug);
router.get("/hostel/:id", getHostelById);
router.put(
  "/hostel/:id",
  upload.fields([
    { name: "mainImage", maxCount: 1 },
    { name: "galleryImages", maxCount: 10 },
  ]),
  updateHostel,
);

router.delete("/hostel/:id", deleteHostel);

// -------------Router for create hostel review-----------

router.post("/hostel-review", createHostelReview);

router.get("/hostel-review/:hostelId", getHostelReviews);

router.get("/hostel-reviews", getAllHostelReviewsForAdmin);

router.put("/hostel-review/:id/status", updateHostelReviewStatus);

router.delete("/hostel-review/:id", softDeleteHostelReview);

// -------------Router for hostel directory-----------

router.post(
  "/hostel-directory/create",
  upload.fields([{ name: "ogImage", maxCount: 1 }]),
  createHostelDirectory,
);

router.get("/hostel-directory", getAllDirectories);

router.get("/hostel-directory/:id", getDirectoryById);

router.get("/hostel-directory/showdirectory/:slug", getDirectoryBySlug);

router.get("/hostel-directory/:slug/colleges", getDirectoryColleges);

router.get("/hostel-directory/:slug", getDirectoryBySlug);

router.put(
  "/hostel-directory/:id",
  upload.fields([{ name: "ogImage", maxCount: 1 }]),
  updateHostelDirectory,
);

router.delete("/hostel-directory/:id", deleteHostelDirectory);

router.get("/hostel-directory/get-directory/by-college", getDirectoryByCollege);

// -------------Router for hostel directory leads-----------

router.post("/hostellead/create", createHostelLead);

router.get("/gethostellead", getAllHostelLeads);

router.get("/getsinglehostellead/:id", getSingleHostelLead);

/* ===== Soft Delete & Restore ===== */

router.delete("/hostellead/delete/:id", softDeleteHostelLead);

router.put("/hostellead/restore/:id", restoreHostelLead);

/* ===== Footer data ===== */

router.get("/footer/universities", getFooterUniversities);
router.get("/footer/courses", getFooterCourses);

router.post(
  "/create-college-result",
  upload.fields([{ name: "resultfeaturedImage", maxCount: 1 }]),
  createCollegeResult,
);

router.put(
  "/update-college-result/:id",
  upload.fields([{ name: "resultfeaturedImage", maxCount: 1 }]),
  updateCollegeResult,
);

router.get("/college-result", getAllCollegeResults);

router.get("/college-results/:slug", getCollegeResultBySlug);

router.get("/edit-college-result/:id", getCollegeResultById);

router.delete("/trash-college-result/:id", softDeleteCollegeResult);

router.put("/restore-college-result/:id", restoreCollegeResult);

router.delete("/delete-college-result/:id", permanentDeleteCollegeResult);

router.post(
  "/admit-card/create",
  upload.fields([{ name: "admitcardfeaturedImage", maxCount: 1 }]),
  createCollegeAdmitCard,
);

// ✅ Update
router.put(
  "/admit-card/update/:id",
  upload.fields([{ name: "admitcardfeaturedImage", maxCount: 1 }]),
  updateCollegeAdmitCard,
);

// ✅ Soft Delete
router.delete("/admit-card/delete/:id", deleteCollegeAdmitCard);

// ✅ Get All (Admin)
router.get("/admit-card/all", getAllCollegeAdmitCards);

// ✅ Get By ID (Admin)
router.get("/admit-card/get/:id", getCollegeAdmitCardById);

/* ================= FRONTEND ROUTES ================= */

// ✅ Get by slug (Published & Not deleted)

router.get("/admit-card/slug/:slug", getCollegeAdmitCardBySlug);

router.get("/admit-card/publishedadmitcards", getPublishedCollegeAdmitCards);

/* ================= ADMISSION RELATED ROUTES ================= */

// Create Admission Page

router.post("/college-admission/create", createAdmissionPage);

// Get Admission Page

router.get("/college-admission/:collegeId", getAdmissionPage);

router.get("/college-admission", getAllAdmissions);

// Update Admission Page (File Upload)

router.put(
  "/college-admission/:collegeId",
  upload.fields([{ name: "admissionFeaturedImage", maxCount: 1 }]),
  updateAdmissionPage,
);

// Soft Delete Admission Page

router.delete("/college-admission/:collegeId", deleteAdmissionPage);

// Restore Admission Page (Optional)

router.patch("/college-admission/:collegeId/restore", restoreAdmissionPage);

router.get("/college-admission/slug/:slug", getAdmissionBySlug);

/* ============================================
   FILTER ROUTES FIRST
============================================ */

router.get("/questionpaper/course-landing", getCourseLandingData);

router.get("/questionpaper/branches", getBranchesByCourse);

/* ============================================
   MAIN ROUTES
============================================ */

router.get("/questionpaper", getAllQuestionPapers);

router.get("/questionpaper/get/:id", getQuestionPaperById);

router.get("/questionpaper/featured", getFeaturedQuestionPapers);

router.get("/questionpaper/landing-data", getPYQLandingData);

router.get("/questionpaper/board-landing", getBoardLandingData);

router.get("/questionpaper/board-papers", getBoardPapers);

/* ============================================
   SLUG ROUTE MUST BE LAST
============================================ */

router.get("/questionpaper/:slug", getQuestionPaperBySlug);

/* ============================================
   ADMIN CRUD ROUTES
============================================ */

/* CREATE QUESTION PAPER */

router.post(
  "/questionpaper/create",
  upload.fields([
    { name: "pdf", maxCount: 10 }, // ✅ MULTIPLE PDF SUPPORT
    { name: "boardLogo", maxCount: 1 },
    { name: "questionBankFeaturedImage", maxCount: 1 },
  ]),
  createQuestionPaper,
);

/* UPDATE QUESTION PAPER */

router.put(
  "/questionpaper/update/:id",
  upload.fields([
    { name: "pdf", maxCount: 10 }, // ✅ APPEND NEW PDFs
    { name: "boardLogo", maxCount: 1 },
    { name: "questionBankFeaturedImage", maxCount: 1 },
  ]),
  updateQuestionPaper,
);

router.post("/questionpaper-download", createQuestionPaperDownloadLead);

/* SOFT DELETE */
router.delete("/questionpaper/delete/:id", softDeleteQuestionPaper);

/* RESTORE */
router.put("/questionpaper/restore/:id", restoreQuestionPaper);

/* TOGGLE PUBLISH */

router.put("/questionpaper/toggle-publish/:id", togglePublishQuestionPaper);

router.get("/download-leads", getPendingDownloadLeads);

router.put("/assign-download-lead/:id", assignDownloadLeadToMain);

router.get("/stats/:userId", getDashboardStats);

router.post("/download-zip", downloadQuestionPaperZip);

/* ============================================
   College Award Routes
============================================ */

/*
Add Award
*/
router.post("/add-award", createAward);

/*
Get Awards by College
*/
router.get("/college-awards/:collegeId", getAwardsByCollege);

/*
Delete Award
*/
router.patch("/update-award/:id", updateAward);

router.patch("/delete-award/:id", deleteAward);

/* ============================================
  Ad banner Routes
============================================ */

router.post(
  "/ad-banner/create",
  upload.fields([{ name: "adBanner", maxCount: 10 }]),
  createAdBanner,
);

router.get("/ad-banner/get-ad-banner", getAdBanners);

router.put(
  "/ad-banner/:bannerId",
  upload.fields([{ name: "adBanner", maxCount: 10 }]),
  updateAdBanner,
);

router.delete("/ad-banner/:bannerId", deleteAdBanner);

router.get("/location/states", getStates);

router.get("/location/districts/:state", getDistricts);

export default router;
