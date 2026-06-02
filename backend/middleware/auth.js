import User from '../models/userModel.js';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET; // Replace with your actual secret key

export default async function authMiddleware(req, res, next) {
    //grab the token 
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const token = authHeader.split(' ')[1];

     // to verify the token
    try {
        const payload = jwt.verify(token, JWT_SECRET);
        const user = await User.findById(payload.id).select('-password');
        if (!user) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }
        req.user = user; // Attach user to request object
        next();
    } catch (error) {
        console.error("JWT verification failed:", error);
        return res.status(401).json({ success: false, message: "Token is not valid or has expired" });
    }
}