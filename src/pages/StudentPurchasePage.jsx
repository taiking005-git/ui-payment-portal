import PurchaseFlow from "../components/PurchaseFlow";

function StudentPurchasePage() {
  return (
    <PurchaseFlow
      eyebrow="Student purchase"
      title="UI Branded Lanyard"
      userType="student"
      fallbackName="Student"
      idField="matricNumber"
      idLabel="Matric Number"
      profileFields={[{ label: "Department", key: "department" }]}
      includePickupPoint
      defaultPickupPoint="Student Affairs Division"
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
      buildDescription={({ idNumber }) => `UI Student Lanyard - ${idNumber}`}
    />
  );
}

export default StudentPurchasePage;
