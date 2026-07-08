import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, "name is required"],
      trim: true,
      minLength: [2, "name should be at least of 2 characters"],
      maxLength: [20, "Name cannot exceed 20 characters"],
    },
    email: {
      type: String,
      required: [true, "email is required"],
      trim: true,
      unique: [true, "email must be unique"],
      minLenght: [2, "email should be at least of 2 characters"],
      maxLenght: [30, "Email cannot exceed 30 characters"],
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email"],
    },
    password: {
      type: String,
      required: [true, "password is required"],
      trim: true,
      minLenght: [2, "password should be at least of 2 characters"],
      maxLenght: [30, "password cannot exceed 30 characters"],
      select: false,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

const UserModel = mongoose.model("User", userSchema);

export default UserModel;
