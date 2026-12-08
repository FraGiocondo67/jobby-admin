import MissionsTable from "@/components/MissionsTable";

export default function MissionsPage() {
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Missioni</h1>
          <div className="page-subtitle">Vista di sola lettura su tutte le missioni, per supporto e diagnosi.</div>
        </div>
      </div>
      <MissionsTable />
    </div>
  );
}
