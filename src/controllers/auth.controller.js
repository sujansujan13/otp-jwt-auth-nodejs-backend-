import User from "../models/user.model.js";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import env from "../config/env.js";
import { sessionModel } from "../models/session.model.js";
import bcrypt from "bcryptjs";
import { sendEmail } from "../services/email.service.js";
import { generateOTP, getOTPHtml } from "../utils/generateOTP.js";
import { otpModel } from "../models/otp.model.js";

// first create refreshToken and then generate accessToken

// #Registration + Refresh Token & Access Token#
// User registers.
// Validate the input.
// Check if the user already exists.
// Hash the password.
// Create the user.
// Generate a refresh token.
// Hash the refresh token.
// Create a session (store hashed refresh token, IP, userAgent, etc.).
// Generate an access token containing the sessionId.
// Send the refresh token as an HTTP-only cookie.
// Return the access token and user information.

// #Registration + Email Verification#
// User fills the registration form and clicks "Register".
// Frontend sends the user's details to POST /register.
// Backend validates the input.
// Check if the email is already registered.
// Hash the password using bcrypt.
// Create the user with isVerified = false.
// Generate an OTP.
// Hash the OTP and store it with the user's email, reference, and expiry time.
// Send the OTP to the user's email.
// Return a success response asking the user to verify their email.

export const registerUser = async (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required.",
      });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res
        .status(409)
        .json({ success: false, message: "User already existed" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      username,
      email,
      password: hashedPassword,
    });

    const otp = generateOTP();
    const html = getOTPHtml(otp);

    const otpHash = crypto.createHash("sha256").update(otp).digest("hex");

    await otpModel.create({
      email,
      user: user._id,
      otpHash,
      purpose: "verify-email",
      expiresAt: new Date(Date.now() + 10 * 60 * 60 * 1000), //10 minutes
    });

    await sendEmail(email, "OTP Verification", `Your OTP is ${otp}`, html);

    // sending everything to user is a bad practice esp if it exposes the password or hashed password
    return res.status(201).json({
      success: true,
      message: "User created Successfully",
      user: {
        username: user.username,
        email: user.email,
        isVerified: user.isVerified,
      },
    });
  } catch (error) {
    console.log(`Error registering user with ${res.status}`, error);
    res.status(500).json({
      success: false,
      message: "Error registering user",
    });
  }
};

// User enters the OTP and clicks "Verify".
// Frontend sends the email and OTP to POST /verify-email.
// Backend checks that both email and OTP are provided.
// Backend hashes the received OTP.
// Backend finds the OTP record using the email and hashed OTP.
// Check if the OTP exists and has not expired.
// If the OTP is invalid or expired, return an error.
// Update the user's isVerified field to true using the user reference stored in the OTP record.
// Delete all OTP records for that user/email so they cannot be reused.
// Return a success response.
// Receive email & OTP → Hash OTP → Find matching valid OTP → Check expiry → Mark user as verified → Delete used OTPs → Return success.
export const verifyEmail = async (req, res) => {
  try {
    const { otp, email } = req.body;

    if (!otp || !email) {
      return res.status(400).json({
        success: false,
        message: "otp and email are required",
      });
    }
    const otpHash = crypto.createHash("sha256").update(otp).digest("hex");

    const otpDoc = await otpModel.findOne({
      email,
      otpHash,
      purpose: "verify-email",
    });
    if (!otpDoc) {
      return res.status(401).json({
        success: false,
        message: "InValid OTP",
      });
    }

    // new: true → Used only when updating a document to return the updated version instead of the old one.
    const user = await User.findByIdAndUpdate(
      otpDoc.user,
      {
        isVerified: true,
      },
      {
        new: true,
      },
    );

    await otpModel.deleteMany({
      user: otpDoc.user,
    });

    return res.status(200).json({
      success: true,
      message: "Email verified SuccessFully",
      user: {
        username: user.username,
        email: user.email,
        isVerified: user.isVerified,
      },
    });
  } catch (error) {
    console.error("Error occured while verifying the email", error);
    return res.status(500).json({
      success: false,
      message: "Server Error occured while verifying the email",
    });
  }
};

// User enters their email and password and clicks "Login".
// Frontend sends the credentials to POST /login.
// Backend checks if the required fields are provided.
// Backend finds the user by email.
// (Use .select("+password") if the password field is excluded by default.)
// If the user doesn't exist, return an unauthorized response.
// Hash the entered password using bcrypt and "always use async/await" and compare it with the stored hashed password.
// If the passwords don't match, return an unauthorized response.
// Generate a refresh token.
// Hash the refresh token and create a new session for the user
// (store the hashed token, IP, userAgent, etc.).
// Generate an access token that includes the sessionId.
// Send the refresh token (not hashed one) as an HTTP-only cookie.
// Return the user information and access token to the frontend.
// Login = Verify the user's credentials → Create a new session → Issue a refresh token and an access token → Send them to the frontend.

// In case of using email verification via OTP, during login accessToken is not sent until the user's email address is verified.
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!password || !email) {
      return res.status(400).json({
        success: false,
        message: "Password and email are required",
      });
    }

    const user = await User.findOne({ email }).select("+password");
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid Email or Password",
      });
    }

    if (!user.isVerified) {
      return res.status(401).json({
        success: false,
        message: "Unauthenticated User",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid Email or Password",
      });
    }

    const refreshToken = jwt.sign({ userId: user._id }, env.JWT_SECRET, {
      expiresIn: "7d",
    });
    const refreshTokenHash = crypto
      .createHash("sha256")
      .update(refreshToken)
      .digest("hex");
    const session = await sessionModel.create({
      user: user._id,
      refreshTokenHash,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      sameSite: "strict",
      secure: true,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    const accessToken = jwt.sign(
      {
        userId: user._id,
        sessionId: session._id,
      },
      env.JWT_SECRET,
      {
        expiresIn: "15m",
      },
    );

    res.status(200).json({
      success: true,
      message: "login successFull",
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
      },
      accessToken,
    });
  } catch (error) {
    console.error("Error Occured during login", error);
    return res.status(500).json({
      success: false,
      message: "Server Error During Login",
    });
  }
};

export const getMe = async (req, res) => {
  // split the authorization headers on the basis of space to get the real token, usually token is in the 1st index after bearer
  // usually after registering the user recieves which contains user info and when user requests sth, it sends the exact token which is stored in headers under authorization name and then server gets to know the user

  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) {
      res.status(401).json({
        success: false,
        message: "Token Not Found",
      });
    }

    const decoded = jwt.verify(token, env.JWT_SECRET);
    console.log(decoded);

    // Mongoose's findById() method expects a single value (string or ObjectId):
    const user = await User.findById(decoded.userId);
    console.log(user);
    if (!user) {
      res.status(404).json({
        success: false,
        message: "User Not Found",
      });
    }

    res.status(200).json({
      success: true,
      message: "User fetched successfully",
      user: {
        username: user.username,
        email: user.email,
      },
    });
  } catch (error) {
    console.log("User Not Found", error);
    res.status(500).json({ success: false, message: "User Not Found" });
  }
};

// When the access token expires, the frontend sends a POST /refresh-token request with the refresh token cookie.
// The backend reads the refresh token from the cookie.
// Verify the refresh token to make sure it is valid and not expired.
// Hash the refresh token and find the corresponding active session (isRevoked = false).
// If no active session is found, deny the request (the user must log in again).
// Generate a new access token which should include session id.
// Generate a new refresh token (Refresh Token Rotation) which also should include session id.
// Hash the new refresh token and update it in the session.
// Save the updated session.
// Send the new refresh token as a cookie and return the new access token in the response.
// Refresh Token Endpoint = Verify the session → Rotate the refresh token → Issue a new access token → Keep the user logged in securely.
export const refreshToken = async (req, res) => {
  try {
    // mistake: req.cookies not req.cookiex
    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        message: "refreshToken Not Found",
      });
    }

    const decoded = jwt.verify(refreshToken, env.JWT_SECRET);
    console.log(decoded);

    const refreshTokenHash = crypto
      .createHash("sha256")
      .update(refreshToken)
      .digest("hex");

    const session = await sessionModel.findOne({
      refreshTokenHash,
      revoked: false,
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: "Session Not Found",
      });
    }

    const accessToken = jwt.sign(
      { userId: decoded.id, sessionId: session._id },
      env.JWT_SECRET,
      {
        expiresIn: "15m",
      },
    );

    const newRefreshToken = jwt.sign(
      { userId: decoded.id, sessionId: session._id },
      env.JWT_SECRET,
      {
        expiresIn: "7d",
      },
    );

    const newRefreshTokenHash = crypto
      .createHash("sha256")
      .update(newRefreshToken)
      .digest("hex");

    session.refreshTokenHash = newRefreshTokenHash;
    await session.save();

    res.cookie("refreshToken", newRefreshToken, {
      httpOnly: true,
      sameSite: "strict",
      secure: true,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(200).json({
      success: true,
      message: "accessToken generated successfully",
      accessToken,
    });
  } catch (error) {
    // Invalid or expired refresh token
    if (
      error instanceof jwt.TokenExpiredError ||
      error instanceof jwt.JsonWebTokenError
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired refresh token.",
      });
    }
    console.log("Error creating accessToken using refreshToken ", error);
    res.status(500).json({
      success: false,
      message: "server error while creating accessToken through RefreshToken ",
    });
  }
};

// User clicks "Logout".
// Frontend sends a POST /logout request with the refresh token cookie.
// Backend reads the refresh token from the cookies.
// Validate the refresh token (verify JWT) using jwt.verify().
// Hash the refresh token so it matches the hashed token stored in the database.
// Find the active session using the hashed refresh token (where isRevoked = false).
// If no active session is found, return an unauthorized response.
// Revoke the session by setting isRevoked = true and save it.
// Clear the refresh token cookie using res.clearCookie() and also with the same options used while      creating it
// Return a success response.
export const logout = async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        message: "RefreshToken not found",
      });
    }

    jwt.verify(refreshToken, env.JWT_SECRET);

    const refreshTokenHash = crypto
      .createHash("sha256")
      .update(refreshToken)
      .digest("hex");

    const session = await sessionModel.findOne({
      refreshTokenHash,
      revoked: false,
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: "session not found",
      });
    }

    session.revoked = true;
    await session.save();

    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
    });

    res.status(200).json({
      success: true,
      message: "Logged out sucessFully",
    });
  } catch (error) {
    console.log("Error logging Out", error);
    return res.status(500).json({
      success: false,
      message: "Server Error while logging out ",
    });
  }
};

// User clicks "Logout from all devices".
// Frontend sends a POST /logout-all request with the refresh token cookie.
// Backend reads the refresh token from the cookie.
// Verify the refresh token and extract the userId using jwt.verify().
// Find all active sessions belonging to that user and mark them as isRevoked = true using updateMany().
// Clear the current refresh token cookie using res.clearCookie() with the same options used when creating it.
// Return a success response.
// Logout from all devices = Identify the user → Revoke all of their active sessions → Clear the current refresh token cookie → User must log in again on every device.
export const logoutAll = async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken;
    if (!refreshToken) {
      return res
        .status(401)
        .json({ success: false, message: "RefreshToken Not Found" });
    }

    const decoded = jwt.verify(refreshToken, env.JWT_SECRET);

    await sessionModel.updateMany(
      {
        user: decoded.userId,
        revoked: false,
      },
      {
        revoked: true,
      },
    );

    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
    });

    res.status(200).json({
      success: true,
      message: "SuccessFully logged-out from all the devices ",
    });
  } catch (error) {
    console.error("cannot logout from all the devices", error);
    return res.status(500).json({
      success: false,
      message: "Server error while logging out from all the devices",
    });
  }
};

// User clicks "Forgot Password".
// Frontend sends the user's email to POST /forgot-password.
// Backend validates that the email is provided.
// Backend finds the user using the email.
// #####To prevent email enumeration attacks, always return the same success response
// (whether the user exists or not).
// If the user exists:
//   - Delete any previous forgot-password OTPs for that user.
//   - Generate a new OTP.
//   - Hash the OTP.
//   - Store the hashed OTP with its expiry time in the database.
//   - Send the original OTP to the user's email.
// Return a success response.
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(401).json({
        success: false,
        message: "Email is required",
      });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(200).json({
        success: true,
        message: "If an account exists, an OTP has been sent.",
      });
    }

    await otpModel.deleteMany({
      user: user._id,
      purpose: "forgot-password",
    });

    const otp = generateOTP();
    console.log(otp);
    const otpHash = crypto.createHash("sha256").update(otp).digest("hex");

    // #caution#-> you have to pass the otp too
    const html = getOTPHtml(otp);

    await otpModel.create({
      user: user._id,
      email,
      otpHash,
      purpose: "forgot-password",
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    });

    await sendEmail(email, "Reset Password OTP", `Your OTP is ${otp} `, html);

    return res.status(200).json({
      success: true,
      messsage: "If an account exist, an OTP has been sent",
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Server error while sending OTP",
    });
  }
};

// User clicks "Verify OTP".
// Frontend sends the email and OTP to POST /verify-otp.
// Backend validates that both email and OTP are provided.
// ####Email identifies which user's OTP to verify, while the OTP alone isn't unique
// because multiple users could receive the same OTP.
// Hash the received OTP.
// Find the matching OTP document using the email, hashed OTP, and purpose ("forgot-password").
// Verify that the OTP exists.
// Verify that the OTP has not expired.
// Find the corresponding user using the user reference in the OTP document.
// Delete all forgot-password OTPs for that user since an OTP is single-use.
// Generate a temporary Reset Token (JWT) with a short expiry (e.g., 5–10 minutes).
// Return the resetToken in the response.
export const verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: "Email and otp are required",
      });
    }

    // #IMP# -> crypto.update() expects: a string, a Buffer or a TypedArray
    const otpHash = crypto
      .createHash("sha256")
      .update(String(otp))
      .digest("hex");

    const otpDoc = await otpModel.findOne({
      email,
      otpHash,
      purpose: "forgot-password",
    });
    if (!otpDoc) {
      return res.status(401).josn({
        success: false,
        message: "Invalid OTP",
      });
    }

    if (otpDoc.expiresAt < new Date()) {
      return res.status().json({
        success: false,
        message: "OTP has expired",
      });
    }

    const user = await User.findById(otpDoc.user);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User Not Found",
      });
    }

    await otpModel.deleteMany({
      user: user._id,
      purpose: "forgot-password",
    });

    const resetToken = jwt.sign(
      {
        userId: user._id,
        purpose: "reset-password",
      },
      env.JWT_SECRET,
      {
        expiresIn: "5m",
      },
    );

    return res.status(200).json({
      success: true,
      message: "OTP verified successfully",
      resetToken,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Server Error While Verifying OTP",
    });
  }
};

// After the OTP is verified, the user is redirected to the Reset Password page.
// User enters the new password (and confirm password, if applicable) and clicks "Change Password".
// Frontend sends the new password and resetToken to POST /reset-password.
// Backend validates that the password and resetToken are provided.
// Verify the resetToken and ensure its purpose is "reset-password".
// Find and validate the corresponding user using the userId from the resetToken.
// Hash the new password using bcrypt.hash().
// Update the user's password and save it to the database.
// ###Revoke all active sessions.
// - Why?
// - Revoke all active sessions so any existing logins become invalid,
// - forcing the user to log in again with the new password.
// Return a success response.
export const resetPassword = async (req, res) => {
  try {
    const { password, resetToken, confirmPassword } = req.body;
    if (!password || !resetToken || !confirmPassword) {
      return res.status(401).json({
        success: false,
        message: "Password and resetToken are required",
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match",
      });
    }

    const decoded = jwt.verify(resetToken, env.JWT_SECRET);
    console.log(decoded);
    if (decoded.purpose !== "reset-password") {
      return res.status(401).json({
        success: false,
        message: "Invalid Token",
      });
    }

    const user = await User.findById(decoded.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User Not Found",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    user.password = hashedPassword;
    await user.save();

    await sessionModel.updateMany(
      {
        user: user._id,
        revoked: false,
      },
      {
        revoked: true,
      },
    );

    return res.status(200).json({
      success: true,
      message: "Password reset Successfully, Please login again.",
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Server Error While Reseting the Password",
    });
  }
};

// #Access Token Blacklisting#
// When a user logs out, the refresh token is removed from the cookie
// and the session is marked as isRevoked = true.
// However, the access token is still valid until it expires
// (e.g., 10–15 minutes).
// This means the user can still use that access token to access
// protected APIs until it expires.
// One way to reduce this risk is to keep the access token's
// lifetime short (10–15 minutes).
// Another approach is Access Token Blacklisting.
// During logout, store the access token (or its unique ID/JTI)
// in a blacklist (usually Redis).
// On every authenticated request, the backend checks whether
// the access token is blacklisted.
// If it is blacklisted, reject the request even if the token
// has not expired.
// Drawback:
// Every request requires an additional lookup in Redis/database,
// which adds a small amount of latency and increases server load.

// # Email Verification using OTP #
// Email verification confirms that the user owns the email address they registered with.
// During registration, the frontend sends the user's details (username, email, password) to the backend.
// The backend creates the user with isVerified = false.
// The backend generates a one-time OTP, stores it securely (usually hashed with an expiry time), and sends it to the user's email.
// The user enters the OTP, and the frontend sends it to the backend for verification.
// The backend verifies that the OTP is correct and hasn't expired.
// If the OTP is valid, the backend updates isVerified = true.
// The user is now allowed to access features that require a verified email.
// Register → Create unverified user → Generate & send OTP → Verify OTP → Mark isVerified = true → User gets full access.
