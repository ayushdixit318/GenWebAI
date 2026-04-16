import jwt from 'jsonwebtoken';
import user from '../models/usermodel.js';
const isAuth=async(req,res,next)=>{
    try {
        const token = req.cookies.token;
        if(!token){
            return res.status(400).json({message:"Unauthorized"});
        }
        const decoded=  jwt.verify(token,process.env.JWT_SECRET);
        req.user = await user.findById(decoded.id);
        next();
    }
    catch (error) {
        console.log(error);
        return res.status(500).json({message:"Invalid token"});
    }
};
export default isAuth;