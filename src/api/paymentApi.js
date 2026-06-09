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
    const response = await apiRequest("/payment/initialize", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(paymentData),
    });

    // console.log(paymentData);

    if (!response.ok || !response.data) {
      return {
        success: false,
        message: response.data?.message || "Payment initialization failed.",
      };
    }

    const data = unwrapApiData(response.data);

    return {
      success: response.data.success ?? true,
      rrr: data?.rrr ?? null,
      transactionId: data?.transactionId,
      paymentUrl: data?.paymentUrl,
      gatewayUrl: data?.gatewayUrl,
      remitaForm: data?.remitaForm,
      transaction: data?.transaction,
      message: response.data.message || "Payment initialized successfully.",
    };
  } catch (error) {
    // console.error("Payment initialization failed:", error);

    return {
      success: false,
      message: "Payment initialization failed. Please try again.",
    };
  }
}

export function submitRemitaForm(remitaForm) {
  remitaForm = remitaForm?.remitaForm || remitaForm;

  // console.log(remitaForm);

  if (!remitaForm?.action || !remitaForm?.fields) {
    throw new Error("Invalid Remita form payload.");
  }
  const form = document.createElement("form");
  form.method = remitaForm.method || "POST";
  form.action = remitaForm.action;
  form.style.display = "none";

  Object.entries(remitaForm.fields).forEach(([name, value]) => {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value ?? "";
    form.appendChild(input);
  });

  document.body.appendChild(form);
  form.submit();
}

export function continueRemitaPayment(paymentResponse) {
  if (paymentResponse?.remitaForm) {
    submitRemitaForm(paymentResponse.remitaForm);
    return true;
  }

  return false;
}

/**
 * Verify Remita payment status
 * @param {string} rrr - Remita Retrieval Reference
 * @returns {Promise<Object>} Payment verification response
 */
export async function verifyRemitaPayment(reference) {
  try {
    const response = await apiRequest(`/payment/verify/${reference}`);

    if (response.ok && response.data) {
      const data = unwrapApiData(response.data);

      return {
        success: response.data.success ?? true,
        ...(data || {}),
      };
    }

    return {
      success: false,
      status: "pending",
      message: "Payment verification failed.",
    };
  } catch (error) {
    console.error("Payment verification failed:", error);

    return {
      success: false,
      status: "pending",
      message: "Payment verification failed. Please try again.",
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
    const response = await apiRequest(`/payment/history/${idNumber}`);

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
//  * Submit payment with additional details
//  * @param {Object} paymentDetails - Complete payment information including pickup point
//  * @returns {Promise<Object>} Submission response
//  */
// export async function submitPaymentDetails(paymentDetails) {
//   try {
//     const response = await apiRequest("/api/payment/submit", {
//       method: "POST",
//       headers: {
//         "Content-Type": "application/json",
//       },
//       body: JSON.stringify(paymentDetails),
//     });

//     if (response.ok && response.data) {
//       const data = unwrapApiData(response.data);
//       return {
//         success: response.data.success ?? true,
//         ...(data || {}),
//       };
//     }

//     return {
//       success: false,
//       message: "Payment submission failed. Please try again.",
//     };
//   } catch (error) {
//     console.error("Payment submission failed:", error);
//     return {
//       success: false,
//       message: "Payment submission failed. Please try again.",
//     };
//   }
// }
// export async function submitPaymentDetails(paymentDetails) {
//   return initializeRemitaPayment(paymentDetails);
// }
