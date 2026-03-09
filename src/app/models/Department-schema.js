import mongoose, { model } from "mongoose";

const Departmentschema = new mongoose.Schema({
    Departmentname: {
        type: String,
        required: [true, "Departmentname is required"],
        trim: true,
        minlength: [3, "Course name must be at least 3 characters"],
        maxlength: [200, "Course name cannot exceed 200 characters"],
    },

    Totalcourse: {
        type: Number,
        default: 0,
    },
     
    courses: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course"
    }
  ], }
    ,
    { timestamps: true, }


)

const Department =new mongoose.model('Department', Departmentschema)

export default Department