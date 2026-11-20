import mongoose from "mongoose";

// Never log the connection string: it contains database credentials.
const connectDb = async () => {
  console.log("Connecting to MongoDB...");
  await mongoose.connect(process.env.MONGODB_URL, { serverSelectionTimeoutMS: 15000 });
  console.log("Connected to MongoDB");
};

export default connectDb;
