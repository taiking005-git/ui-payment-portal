import { apiRequest, unwrapApiData } from "./httpClient";

/**
 * Initialize Remita payment
 * @param {Object} paymentData - Payment information
 * @param {string} paymentData.amount - Payment amount
 * @param {string} paymentData.email - Customer email
 * @param {string} paymentData.name - Customer name
 * @param {string} paymentData.phone - Customer phone number
 * @param {string} paymentData.idNumber - Matric or PF number
 * @param {string} paymentData.userType - 'student' or 'staff'
 * @param {string} paymentData.productType - Product being purchased
 * @param {string} paymentData.description - Payment description
 * @returns {Promise<Object>} Payment initialization response
 */
export async function initializeRemitaPayment(paymentData) {
  try {
    // This will be implemented by backend developer
    const response = await apiRequest("/api/payment/initialize", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(paymentData),
    });
    
    if (response.ok && response.data) {
      const data = unwrapApiData(response.data);
      return {
        success: response.data.success ?? true,
        ...(data || {}),
      };
    }
    
    // Fallback for development/testing
    return {
      success: true,
      rrr: `RRR${Date.now()}`, // Mock RRR (Remita Retrieval Reference)
      paymentUrl: null, // Backend will provide actual Remita payment URL
      message: "Payment initialized. Awaiting backend API integration.",
    };
  } catch (error) {
    console.error("Payment initialization failed:", error);
    // Fallback for development/testing
    return {
      success: true,
      rrr: `RRR${Date.now()}`, // Mock RRR (Remita Retrieval Reference)
      paymentUrl: null, // Backend will provide actual Remita payment URL
      message: "Payment initialized. Awaiting backend API integration.",
    };
  }
}

/**
 * Verify Remita payment status
 * @param {string} rrr - Remita Retrieval Reference
 * @returns {Promise<Object>} Payment verification response
 */
export async function verifyRemitaPayment(rrr) {
  try {
    // This will be implemented by backend developer
    const response = await apiRequest(`/api/payment/verify/${rrr}`);
    
    if (response.ok && response.data) {
      const data = unwrapApiData(response.data);
      return {
        success: response.data.success ?? true,
        ...(data || {}),
      };
    }
    
    // Fallback for development/testing
    return {
      success: false,
      status: "pending",
      message: "Payment verification awaiting backend API integration.",
    };
  } catch (error) {
    console.error("Payment verification failed:", error);
    // Fallback for development/testing
    return {
      success: false,
      status: "pending",
      message: "Payment verification awaiting backend API integration.",
    };
  }
}

/**
 * Get payment history for a user
 * @param {string} idNumber - Matric or PF number
 * @returns {Promise<Array>} Payment history
 */
export async function getPaymentHistory(idNumber) {
  try {
    const response = await apiRequest(`/api/payment/history/${idNumber}`);
    
    if (response.ok && response.data) {
      return unwrapApiData(response.data);
    }
    
    return [];
  } catch (error) {
    console.error("Failed to fetch payment history:", error);
    return [];
  }
}

/**
 * Submit payment with additional details
 * @param {Object} paymentDetails - Complete payment information including pickup point
 * @returns {Promise<Object>} Submission response
 */
export async function submitPaymentDetails(paymentDetails) {
  try {
    const response = await apiRequest("/api/payment/submit", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(paymentDetails),
    });
    
    if (response.ok && response.data) {
      const data = unwrapApiData(response.data);
      return {
        success: response.data.success ?? true,
        ...(data || {}),
      };
    }
    
    return {
      success: false,
      message: "Payment submission failed. Please try again.",
    };
  } catch (error) {
    console.error("Payment submission failed:", error);
    return {
      success: false,
      message: "Payment submission failed. Please try again.",
    };
  }
}
