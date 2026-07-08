import dotenv from "dotenv";
dotenv.config();
import express from "express";
import morgan from "morgan";
import authRoutes from "./routes/user.route.js";
import cookieParser from "cookie-parser";

const app = express();

// This is an Express middleware that parses incoming JSON request bodies and makes them available as req.body.
app.use(express.json());

app.use(morgan(process.env.NODE_ENV === "development" ? "dev" : "combined"));

app.use(cookieParser());

app.use("/api/auth", authRoutes);

// app.get("/", (req, res) => {
//   res.send("Welcome to the JWT Authentication System");
// });

export default app;
