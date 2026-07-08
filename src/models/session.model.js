// • Store a reference to the user (ref: "User") so we know who owns the refresh token.
// • Never store the raw refresh token. Store a hashed version so that if the database is compromised, attackers cannot use the token.
// • Store the client's IP address to identify where the session originated.
// • Store the user agent (browser/device information) to identify the device used for the session.
// • Store an isRevoked (or revoked) flag, defaulting to false. Set it to true when the user logs out or the session is invalidated.
// • Enable timestamps to track when the session/token was created and last updated.
// • Optionally store an expiresAt field to make cleanup of expired sessions easier.
// • Each login creates a new refresh token (session). During refresh token rotation, replace the old token with a new one.

import mongoose from "mongoose";

const sessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Types.ObjectId,
      ref: "user",
      required: [true, "User Model is Required"],
    },

    refreshTokenHash: {
      type: String,
      required: [true, "Refresh Token Hash is required"],
    },

    ip: {
      type: String,
      required: [true, "IP Address is required"],
    },

    userAgent: {
      type: String,
      required: [true, "UserAgent is required"],
    },

    revoked: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

export const sessionModel = mongoose.model("sessions", sessionSchema);
