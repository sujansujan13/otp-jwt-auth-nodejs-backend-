// here in the generateOTP, the backend creates a function to generate OTP with Math object
// Then the backend creates a function to generate html to provide OTP which recieves OTP as a parameter
// Then the backend creates another model to store otp in db
export const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

export const getOTPHtml = (otp) => {
  return `<!DOCTYPE html
  <html lang="en">
  <head>
  <meta charset= "UTF-8">
  <meta name="viewport" content = "width:device-width, initial-scale=1.0>
  <title>OTP Verification</title>
  <style> 
   body {
   font-family: Arial, sans-serif;
   background-color: #f4f4f4;
   display: flex;
   justify-content: center;
   align-items: center;
   height: 100vh;
   }
   .container{
   background-color: #fff;
   padding: 20px;
   border-radius:5px;
   box-shadow:0 0 10px rgba(0, 0, 0, 0.1)
   text-align:center;
   }
   .otp{
   font-size: 24px;
   font-weight: bold;
   color: #333
   }
  </style>
  </head>
  <body>
  <div class = "container">
  <h1>Your OTP code</h1>
  <p class="otp">${otp}</p>
  <p>Please use this code to verify your email address. This code is valid for 10 minutes.</p>
  </div>
  </body>
  </html>`;
};
