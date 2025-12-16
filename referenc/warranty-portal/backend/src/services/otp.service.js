import crypto from 'crypto';

// In-memory OTP storage (use Redis in production)
const otpStore = new Map();

// Generate 6-digit OTP
export const generateOTP = () => {
  return crypto.randomInt(100000, 999999).toString();
};

// Store OTP with expiry (15 minutes)
export const storeOTP = (identifier, otp) => {
  const expiryTime = Date.now() + 15 * 60 * 1000; // 15 minutes
  otpStore.set(identifier, { otp, expiryTime });
  
  // Auto-cleanup after expiry
  setTimeout(() => {
    otpStore.delete(identifier);
  }, 15 * 60 * 1000);
};

// Verify OTP
export const verifyOTP = (identifier, otp) => {
  const stored = otpStore.get(identifier);
  
  if (!stored) {
    return { success: false, message: 'OTP expired or not found' };
  }
  
  if (Date.now() > stored.expiryTime) {
    otpStore.delete(identifier);
    return { success: false, message: 'OTP expired' };
  }
  
  if (stored.otp !== otp) {
    return { success: false, message: 'Invalid OTP' };
  }
  
  // OTP verified, remove it
  otpStore.delete(identifier);
  return { success: true, message: 'OTP verified successfully' };
};

// Send OTP via SMS (Production - uses SmartPing API)
export const sendOTP = async (phone, name, otp, purpose = 'login') => {
  try {
    const text = `Dear ${name}, Your One-Time Password (OTP) for Purpose: login, transaction, registration, etc. is ${otp}. This OTP is valid for 15 minutes. Please do not share it with anyone. Century Plyboard India Ltd.`;
    
    // Check if credentials are configured
    if (!process.env.sms_username || !process.env.sms_password) {
      console.error('❌ SMS credentials not configured in .env file');
      return { success: false, message: 'SMS service not configured' };
    }

    const URL = `https://api.smartping.ai/fe/api/v1/send?username=${process.env.sms_username}&password=${process.env.sms_password}&unicode=false&from=CNTPLY&to=${phone}&dltPrincipalEntityId=${process.env.sms_dltPrincipalEntityId}&dltContentId=${process.env.sms_dltContentId}&text=${text}`;
    
    console.log(`📤 Sending SMS to ${phone}...`);
    
    const response = await fetch(URL, { method: "GET" });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ SMS API HTTP Error: ${response.status} - ${errorText}`);
      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }
    
    const data = await response.text();
    console.log(`📨 SMS API Response:`, data);
    
    // Parse response and check for errors
    try {
      const jsonData = JSON.parse(data);
      
      // SmartPing API returns statusCode 200 for success and state "SUBMIT_ACCEPTED"
      if (jsonData.state === 'SUBMIT_ACCEPTED' || jsonData.statusCode === 200) {
        console.log(`✅ SMS sent successfully! Transaction ID: ${jsonData.transactionId}`);
        return { success: true, message: 'OTP sent successfully' };
      }
      
      // Check for failure states
      if (jsonData.state === 'SUBMIT_FAILED') {
        console.error(`❌ SMS API Error: ${jsonData.description} (Code: ${jsonData.statusCode})`);
        
        // Provide helpful error messages
        let errorMsg = jsonData.description;
        if (jsonData.statusCode === 2062) {
          errorMsg = 'Invalid SmartPing username. Please check sms_username in .env file';
        } else if (jsonData.statusCode === 2063) {
          errorMsg = 'Invalid SmartPing password. Please check sms_password in .env file';
        }
        
        return { success: false, message: errorMsg };
      }
      
      // If we get here, assume success
      console.log(`✅ SMS sent! Transaction ID: ${jsonData.transactionId}`);
      return { success: true, message: 'OTP sent successfully' };
    } catch (parseError) {
      // If response is not JSON, assume success
      console.log(`✅ SMS sent (non-JSON response)`);
      return { success: true, message: 'OTP sent successfully' };
    }
  } catch (error) {
    console.error('❌ Error sending OTP:', error.message);
    return { success: false, message: `Error sending OTP: ${error.message}` };
  }
};

// For development/testing - log OTP to console
export const sendOTPDev = (phone, name, otp, purpose = 'login') => {
  console.log('\n=================================');
  console.log('📱 OTP SENT (DEV MODE)');
  console.log('=================================');
  console.log(`Phone: ${phone}`);
  console.log(`Name: ${name}`);
  console.log(`OTP: ${otp}`);
  console.log(`Purpose: ${purpose}`);
  console.log(`Valid for: 15 minutes`);
  console.log('=================================\n');
  
  return { success: true, message: 'OTP sent successfully (dev mode)' };
};
