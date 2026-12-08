import CasellariPanel from "@/components/CasellariPanel";

export default function CasellariPage() {
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Casellari</h1>
          <div className="page-subtitle">
            Verifica del casellario giudiziale dei fornitori Babysitting e scadenze dei certificati.
          </div>
        </div>
      </div>

      <CasellariPanel />
    </div>
  );
}
