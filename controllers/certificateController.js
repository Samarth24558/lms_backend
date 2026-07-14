const https = require("https");
const http = require("http");
const PDFDocument = require("pdfkit");
const Certificate=require("../models/Certificate");
const CertificateTemplate=require("../models/CertificateTemplate");
const Course=require("../models/Course");
const Lesson=require("../models/Lesson");
const Progress=require("../models/Progress");
const Quiz=require("../models/Quiz");
const QuizAttempt=require("../models/QuizAttempt");
const User=require("../models/User");

exports.generateCertificate=async(req,res)=>{

try{

const {courseId}=req.body;

const course=await Course.findById(courseId);

if(!course){

return res.status(404).json({
success:false,
message:"Course not found"
});

}

const totalLessons=await Lesson.countDocuments({
courseId
});

const completedLessons=await Progress.countDocuments({
student:req.user.id,
course:courseId,
completed:true
});

if(totalLessons!==completedLessons){

return res.status(400).json({
success:false,
message:"Complete all lessons first."
});

}

const quizzes=await Quiz.find({
lessonId:{
$in:(await Lesson.find({courseId})).map(x=>x._id)
}
});

for(const quiz of quizzes){

const attempt=await QuizAttempt.findOne({

quizId:quiz._id,
studentId:req.user.id,
passed:true

});

if(!attempt){

return res.status(400).json({

success:false,
message:"Pass all quizzes first."

});

}

}

let certificate=await Certificate.findOne({

student:req.user.id,
course:courseId

});

if(certificate){

return res.json({

success:true,
message:"Certificate already generated",
certificate

});

}

const template = await CertificateTemplate.findOne({ active: true });
const student = await User.findById(req.user.id).select("name email");

if (!template) {
  return res.status(400).json({
    success: false,
    message: "Certificate template is not configured. Ask admin to upload a blank certificate image.",
  });
}

certificate=await Certificate.create({

student:req.user.id,
course:courseId,
certificateNumber:
"CERT-"+Date.now(),
templateUrl: template.imageUrl,
templatePublicId: template.imagePublicId,
issuedTo: student?.name || "",
courseTitle: course.title || "",

});

await certificate.populate([
  { path: "course", select: "title thumbnail" },
  { path: "student", select: "name email" },
]);

res.status(201).json({

success:true,
message:"Certificate Generated Successfully",
certificate

});

}catch(error){

res.status(500).json({

success:false,
message:error.message

});

}

}



exports.getMyCertificates=async(req,res)=>{

try{

const certificates=await Certificate.find({

student:req.user.id

})
.populate("course","title thumbnail")
.populate("student","name email");

res.json({

success:true,
count:certificates.length,
certificates

});

}catch(error){

res.status(500).json({

success:false,
message:error.message

});

}

}

const fetchImageBuffer = (imageUrl) => {
  return new Promise((resolve, reject) => {
    try {
      const url = new URL(imageUrl);
      const client = url.protocol === "https:" ? https : http;
      client
        .get(url, (res) => {
          const chunks = [];
          res.on("data", (chunk) => chunks.push(chunk));
          res.on("end", () => resolve(Buffer.concat(chunks)));
          res.on("error", reject);
        })
        .on("error", reject);
    } catch (error) {
      reject(error);
    }
  });
};

exports.getCertificate=async(req,res)=>{

try{

const certificate=await Certificate.findById(req.params.id)
.populate("course")
.populate("student","name email");

if(!certificate){

return res.status(404).json({
success:false,
message:"Certificate not found"
});

}

res.json({

success:true,
certificate

});

}catch(error){

res.status(500).json({

success:false,
message:error.message

});

}

}

exports.downloadCertificate = async (req, res) => {
  try {
    const certificate = await Certificate.findById(req.params.id)
      .populate("course", "title")
      .populate("student", "name email");

    if (!certificate) {
      return res.status(404).json({
        success: false,
        message: "Certificate not found",
      });
    }

    if (!certificate.templateUrl) {
      return res.status(400).json({
        success: false,
        message: "Certificate template image is missing.",
      });
    }

    const imageBuffer = await fetchImageBuffer(certificate.templateUrl);

    const doc = new PDFDocument({ size: "A4", margin: 0 });
    const safeTitle = certificate.course?.title
      ? certificate.course.title.replace(/[^a-z0-9]/gi, "_").toLowerCase()
      : "certificate";
    const fileName = `certificate-${safeTitle}.pdf`;

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);

    // Pipe PDF output to the HTTP response and guard against stream errors
    doc.pipe(res);

    // If PDF generation emits an error after we've started piping,
    // avoid attempting to send another JSON response (which would end the stream)
    doc.on("error", (pdfErr) => {
      console.error("PDF generation error:", pdfErr);
      try {
        if (!res.writableEnded && !res.headersSent) {
          res.status(500).json({ success: false, message: pdfErr.message });
        } else if (!res.writableEnded) {
          // If headers already sent but response not ended, destroy the response to stop further writes
          res.destroy(pdfErr);
        }
      } catch (e) {
        // ignore errors while reporting stream problems
      }
    });

    doc.image(imageBuffer, 0, 0, { width: 595.28, height: 841.89 });

    const platformName = "LMS Pro";
    const certTitle = "Certificate";
    const studentName = certificate.issuedTo || "";
    const displayCourse = certificate.course?.title || certificate.courseTitle || "";
    const issueDate = new Date(certificate.issuedAt).toLocaleDateString();
    const certificateNumber = certificate.certificateNumber || "";

    doc.font("Helvetica-Bold").fontSize(18).fillColor("#1f2937");
    doc.text(platformName, 0, 120, {
      width: 595.28,
      align: "center",
    });

    doc.font("Helvetica-Bold").fontSize(42).fillColor("#111827");
    doc.text(certTitle, 0, 160, {
      width: 595.28,
      align: "center",
    });

    doc.font("Helvetica").fontSize(16).fillColor("#374151");
    doc.text("This is to certify that", 0, 230, {
      width: 595.28,
      align: "center",
    });

    doc.font("Helvetica-Bold").fontSize(36).fillColor("#111827");
    doc.text(studentName, 0, 270, {
      width: 595.28,
      align: "center",
    });

    doc.font("Helvetica").fontSize(18).fillColor("#374151");
    doc.text("has successfully completed the course", 0, 330, {
      width: 595.28,
      align: "center",
    });

    doc.font("Helvetica-Bold").fontSize(24).fillColor("#111827");
    doc.text(displayCourse, 0, 365, {
      width: 595.28,
      align: "center",
    });

    doc.font("Helvetica").fontSize(14).fillColor("#111827");
    doc.text(`Issued Date: ${issueDate}`, 80, 740, {
      width: 200,
      align: "left",
    });
    doc.text(`Certificate No: ${certificateNumber}`, 80, 760, {
      width: 200,
      align: "left",
    });

    doc.font("Helvetica").fontSize(16).fillColor("#111827");
    doc.text("Authorized Signature", 380, 740, {
      width: 160,
      align: "center",
    });

    doc.end();
  } catch (error) {
    // If we've already started streaming the PDF, avoid sending JSON which would try to write after end.
    console.error("downloadCertificate error:", error);
    if (!res.headersSent && !res.writableEnded) {
      res.status(500).json({ success: false, message: error.message });
    } else if (!res.writableEnded) {
      // If headers sent but response still open, destroy it to stop further writes.
      try {
        res.destroy(error);
      } catch (e) {
        // ignore
      }
    }
  }
};
