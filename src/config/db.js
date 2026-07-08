import mongoose from "mongoose";
import env from "./env.js";

const mongoURI = env.MONGO_URI;

export const connectDB = async () => {
  try {
    const conn = await mongoose.connect(mongoURI, {
      autoIndex: !env.isProd,
    });
    console.log(`MongoDb connected Successfully ${conn.connection.host}`);

    mongoose.connection.on("error", () => {
      console.error("Mongodb connection error after initial connection", error);
    });

    mongoose.connection.on("disconnected", () => {
      console.warn("Mongodb disconnected");
    });
  } catch (error) {
    console.log("MongoDb connection failed", error.message);
    throw error;
  }
};

export const disconnectDB = async () => {
  await mongoose.connection.close();
  console.log("MongoDb connection closed gracefully");
};
