import DisputesTable from "@/components/DisputesTable";

export default function DisputesPage() {
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dispute</h1>
          <div className="page-subtitle">Segnalazioni dei clienti e contestazioni formali da risolvere.</div>
        </div>
      </div>
      <DisputesTable />
    </div>
  );
}
