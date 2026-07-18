import mongoose from "mongoose";

// This schema stores OTP records for email verification or authentication.
//
// email   -> The email address the OTP was sent to.
// user    -> A reference to the associated user document.
// otpHash -> The hashed OTP (never store the plain OTP for security).
const otpSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, "Email is required"],
    },
    user: {
      type: mongoose.Types.ObjectId,
      ref: "user",
      required: [true, "User is required"],
    },
    otpHash: {
      type: String,
      required: [true, "OTP is required"],
    },
    purpose: {
      type: String,
      enum: ["verify-email", "forgot-password"],
      required: true,
    },
    expiresAt: {
      type: Date,
      required: [true, "OTP Expiry Data is required"],
    },
  },
  {
    timestamps: true,
  },
);

export const otpModel = mongoose.model("otp", otpSchema);

// FLOW
// When a user requests an OTP:
//
// 1. The user enters their email.
// 2. The application finds the corresponding user.
// 3. An OTP is generated.
// 4. The OTP is hashed and stored in this collection.
// 5. The plain OTP is sent to the user's email.
// 6. During verification, the submitted OTP is hashed and compared with otpHash.
