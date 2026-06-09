import PurchaseFlow from "../components/PurchaseFlow";

function StudentPurchasePage() {
  return (
    <PurchaseFlow
      eyebrow="Student purchase"
      title="Confirm purchase"
      userType="student"
      fallbackName="Student"
      idField="matricNumber"
      idLabel="Matric Number"
      profileFields={[{ label: "Department", key: "department" }]}
      includePickupPoint
      defaultPickupPoint=""
      products={[
        {
          key: "lanyard",
          label: "Lanyard",
          summaryLabel: "UI Branded Lanyard",
          slug: "student-lanyard",
          productType: "lanyard",
          pickupNote:
            "Your lanyard will be ready for pickup after payment confirmation.",
        },
      ]}
      buildDescription={({ summaryLabel, idNumber }) =>
        `UI ${summaryLabel} - ${idNumber}`
      }
    />
  );
}

export default StudentPurchasePage;
