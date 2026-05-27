import { v2 as cloudinary } from "cloudinary";
import { log } from "console";
import fs from "fs";

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

const uploadOnCloudinary = async (localFilePath)=>{
    try {
        if(!localFilePath) return null 
        //upload file on cloudinary 
        const Response = await cloudinary.uploader.upload(localFilePath,{
            resource_type:"auto"
        });
        // file abhi upload ho gya hai !!
        console.log("File is Upload on Cloudinary !!",Response.url);
        return Response     
    } catch (error) {
        fs.unlinkSync(localFilePath) // Remove file from sever if failed !!
        return null;
    }
}

export {uploadOnCloudinary};