import nodemailer from "nodemailer";
import env from "../config/env.js";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    type: "OAUTH2",
    user: env.GOOGLE_USER,
    clientId: env.GOOGLE_CLIENT_ID,
    clientSecret: env.GOOGLE_CLIENT_SECRET,
    refreshToken: env.GOOGLE_REFRESH_TOKEN,
  },
});

transporter.verify((error, success) => {
  if (error) {
    console.error("Error connecting to email service", error);
  } else {
    console.log("Email service is ready to send email");
  }
});

export const sendEmail = async (to, subject, text, html) => {
  try {
    const info = await transporter.sendMail({
      from: `Your name <${env.GOOGLE_USER}>`,
      to,
      subject,
      text,
      html,
    });

    console.log("Message sent: %s", info.messageId);
    console.log("Preview Url: %s", nodemailer.getTestMessageUrl(info));
  } catch (error) {
    console.error("Error sending email", error);
  }
};

// To integrate email service, first install and import nodemailer and env file from config
// Then create a nodemailer transporter using nodemailer.createTransport and code service:"gmail" and auth options with type variable and include all the secrets used in google console API
// Then verify the transporter connection with a fat-arrow function including parameter error and success
// Then create a function named sendEmail which takes async(to, subject, text, html) as parameters and code const info = await transporter.sendMail defining the parameters
