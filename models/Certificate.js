const mongoose = require("mongoose");

const certificateSchema = new mongoose.Schema(
{
    student:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true
    },

    course:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Course",
        required:true
    },

    certificateNumber:{
        type:String,
        unique:true
    },

    templateUrl:{
        type:String,
        default:""
    },

    templatePublicId:{
        type:String,
        default:""
    },

    issuedTo:{
        type:String,
        default:""
    },

    courseTitle:{
        type:String,
        default:""
    },

    issuedAt:{
        type:Date,
        default:Date.now
    },

    downloadUrl:{
        type:String,
        default:""
    }

},{
    timestamps:true
});

certificateSchema.index(
    {
        student:1,
        course:1
    },
    {
        unique:true
    }
);

module.exports=mongoose.model("Certificate",certificateSchema);