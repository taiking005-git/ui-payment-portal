import PurchaseFlow from "../components/PurchaseFlow";

function StaffPurchasePage() {
  return (
    <PurchaseFlow
      eyebrow="Staff purchase"
      title="Lanyard and ID processing"
      userType="staff"
      fallbackName="Staff"
      idField="pfNumber"
      idLabel="PF Number"
      profileFields={[
        { label: "Department", key: "department" },
        { label: "Designation", key: "designation" },
      ]}
      products={[
        {
          key: "lanyard",
          label: "Lanyard",
          summaryLabel: "Staff Lanyard",
          slug: "staff-lanyard",
          productType: "lanyard",
          pickupNote:
            "Your lanyard will be ready for pickup after payment confirmation.",
        },
        {
          key: "id-card",
          label: "ID Card",
          summaryLabel: "Staff ID Card",
          productType: "id_card",
          pickupNote:
            "Your ID card will be processed after payment confirmation.",
          cardModes: [
            {
              label: "New",
              value: "New",
              paymentValue: "new",
              slug: "staff-id-new",
            },
            {
              label: "Renewal",
              value: "Renewal",
              paymentValue: "renewal",
              slug: "staff-id-renewal",
            },
          ],
        },
      ]}
      buildDescription={({ summaryLabel, idNumber }) =>
        `UI ${summaryLabel} - ${idNumber}`
      }
    />
  );
}

export default StaffPurchasePage;
