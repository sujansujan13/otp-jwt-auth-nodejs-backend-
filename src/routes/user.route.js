// this is the file whose responsibility is to declare the routes or api
import express from "express";
const router = express.Router();
import * as authController from "../controllers/auth.controller.js";

/**
 * POST /api/auth/register
 */
router.post("/register", authController.registerUser);

/**
 * POST /api/auth/login
 */
router.post("/login", authController.loginUser);

/**
 * GET /api/auth/get-me
 */
router.get("/get-me", authController.getMe);

/**
 * POST /api/auth/refresh-token
 */
router.post("/refresh-token", authController.refreshToken);

/**
 * POST /api/auth/logout
 */
router.post("/logout", authController.logout);

/**
 * POST /api/auth/logout-all
 */
router.post("/logout-all", authController.logoutAll);

/**
 * POST /api/auth/verify-email
 */
router.post("/verify-email", authController.verifyEmail);

/**
 * POST /api/auth/forgot-password
 */
router.post("/forgot-password", authController.forgotPassword);

/**
 * POST /api/auth/verify-otp
 */
router.post("/verify-otp", authController.verifyOTP);

/**
 * POST /api/auth/reset-password
 */
router.post("/reset-password", authController.resetPassword);
export default router;
