import {asyncHandler} from "../utils/asyncHandler.js"
import {ApiError} from "../utils\/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {User} from "../models/user.model.js"
import {uploadOnCloudinary} from "../utils/Cloudinary.js"
import { trusted } from "mongoose"

const generateAccessAndRefereshTokens = async (userId)=>{
    try {
        const user = await User.findById(userId)
        const accessToken = user.generateAccessToken()
        const refreshToken = user.generateRefreshToken()

        user.refreshToken= refreshToken
        await user.save({validateBeforeSave:false})

        return {accessToken , refreshToken}

    } catch (error) {
        throw new ApiError(501,"Something went wrong while genetre Refresh and Access Token !")
    }
}

const registerUser = asyncHandler( async(req ,res)=>{
    //Get the User Data
    //Validation - not empty
    //cheak user already exist
    //cheak for images and avatar
    //uplaod them on cloudinary ,avtar cheak 
    //create user object -create entry in DB 
    //remove password and tokens from response 
    //cheak user create or not !!
    //return if user created !!

    const {fullname,email,username,password} = req.body
    console.log("email:",email);

    if(
        [fullname,email,username,password].some((field)=>
        field?.trim()=="")
    ){
        throw new ApiError(400,"All fields are required")
    }
    const existedUser = await User.findOne({
        $or:[{username}, {email}]
    })
    if(existedUser){
        throw new ApiError(409,"User Already Exist")
    }

    const avatarLocalPath = req.files?.avatar[0]?.path;
    // const coverImageLocalPath = req.files?.coverImage[0]?.path;

    let coverImageLocalPath;
    if(req.files && Array.isArray(req.files.coverImage)
        && req.files.coverImage.length>0){
        coverImageLocalPath= req.files.coverImage[0].path
    }

    if(!avatarLocalPath){
        throw new ApiError(400,"Avatar Is Required !");
    }

    const avatar = await uploadOnCloudinary(avatarLocalPath)
    const coverImage = await uploadOnCloudinary(coverImageLocalPath)

    if(!avatar){
        throw new ApiError(400,"Avatar Is Required !");
    }

    const user = await User.create({
        fullname,
        avatar:avatar.url,
        coverImage:coverImage.url || "",
        email,
        password,
        username:username.toLowerCase()
    })

    const createdUser = await User.findById(user._id).select(
        "-password -refreshToken"
    )

    if(!createdUser){
        throw new ApiError(500,"Something Went Wrong !! User Register Failed !")
    }
    return res.status(201).json(
        new ApiResponse(200,createdUser,"User Register Sucessfully !")
    )
})

const loginUser = asyncHandler(async (req,res)=>{
    // req body ->data
    //username or email
    //find user
    //cheak password
    //access and refresh token to user - if password validate 
    // send secure cookies to user 
    //login user 

    const {email,username,password}= req.body
    if(!username || username){
        throw new ApiError(401,"Email or Username is Required !")
    }

    const user = await User.findOne({
        $or:[{username},{email}]
    })

    if(!user){
        throw new ApiError(404,"User is Not exist ")
    }

    const isPasswordValid = await user.isPasswordCorrect(password)

    if(!isPasswordValid){
        throw new ApiError(401,"Invalid Password !")
    }

    const {accessToken,refreshToken} = await generateAccessAndRefereshTokens(user._id)

    const loggedInUser = await User.findById(user._id).select(
        "-password -refreshToken")

    const options = {
        httpOnly:true,
        secure:true
    }
    return res
    .status(200)
    .cookie("accessToken",accessToken,options)
    .cookie("refreshToken",refreshToken,options)
    .json(
        new ApiResponse(
            200,
            {
                user:loggedInUser,accessToken,
                refreshToken
            },
            "User LoggedIn Sucessfully !!"
        )
    )

})

    const logoutUser = asyncHandler(async (req,res)=>{
        //clear tokens - access and refresh 
        //clear cookies 
        await User.findByIdAndUpdate(
            req.user._id,
            {
                $set:{
                    refreshToken:undefined
                },
            },
            {
                new:true
            }
        )
        const options = {
        httpOnly:true,
        secure:true
    }
        return res
        .status(200)
        .clearCookie("accessToken",options)
        .clearCookie("refreshToken",options)
        .json(new ApiResponse(200,{},"User Logged Out"))
    })

export {
    registerUser,
    loginUser,
    logoutUser
}