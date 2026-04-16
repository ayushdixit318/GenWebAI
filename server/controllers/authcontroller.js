import User from "../models/usermodel.js";
import jwt from "jsonwebtoken";
export const googleauth = async (req,res) => {
    try {
        const {name,email,avatar} = req.body;
        if (!email){
            return res.status(400).json({message:"Email is required"});
        }
        let user = await User.findOne({email});
        if(!user){
            user = await User.create({
                name,
                email,
                avatar
            })
        }
        const token = jwt.sign({id:user._id},process.env.JWT_SECRET,{expiresIn:"7d"});
        res.cookie("token",token,{
            httpOnly:true,
            secure:false,
            sameSite:"strict",
            maxAge:7*24*60*60*1000
        })
        return res.status(200).json({
            message:"Login successful",
            user,
            token
        });
    } catch (error) {
        console.error("Google auth error:", error);
        res.status(500).json({message:`Error in google auth: ${error.message}`});
    }
}
export const logout = (req,res) => {
    try {
    res.clearCookie('token',{
        httpOnly:true,
        secure:false,
        sameSite:"strict",
    })
    return res.status(200).json({message:"Logout successful"});
    } catch (error) {
        console.log(error)
        res.status(500).json({message:`Error in logout ${error}`});
    }
}
