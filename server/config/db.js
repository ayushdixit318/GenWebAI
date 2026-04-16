import mongoose from "mongoose";
const connectDb =async () => {
    try {
        console.log("Connecting to MongoDB with URL:", process.env.MONGODB_URL);
        await mongoose.connect(process.env.MONGODB_URL);
        console.log("Connected to MongoDB successfully");
    } catch (error) {
        console.log("Error connecting to database", error);
    }
}

export default connectDb;