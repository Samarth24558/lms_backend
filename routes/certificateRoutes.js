const express=require("express");

const router=express.Router();

const auth=require("../middleware/auth");

const admin=require("../middleware/admin");

const{

generateCertificate,
getMyCertificates,
getCertificate,
downloadCertificate

}=require("../controllers/certificateController");

router.post("/generate",auth,generateCertificate);
        
router.get("/my",auth,getMyCertificates);

router.get("/:id",auth,getCertificate);

router.get("/:id/download",auth,downloadCertificate);

module.exports=router;