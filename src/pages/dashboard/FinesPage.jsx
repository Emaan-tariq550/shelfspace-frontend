import { useEffect, useState } from "react";
import { Wallet, FileText } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { listFines } from "../../services/fineService.js";
import { getErrorMessage } from "../../services/api.js";
import { formatDate, formatMoney } from "../../utils/format.js";
import DataTable from "../../components/DataTable.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import StatCard from "../../components/StatCard.jsx";
import FineDetailsModal from "../../components/FineDetailsModal.jsx";
import RecordPaymentModal from "../../components/RecordPaymentModal.jsx";
import PaymentSavedAlert from "../../components/PaymentSavedAlert.jsx";
import Loader from "../../components/Loader.jsx";
import Alert from "../../components/Alert.jsx";

// These are the fine statuses of the backend.
const FILTERS = [
  { key: "all", label: "All" },
  { key: "unpaid", label: "Unpaid" },
  { key: "partial", label: "Partial" },
  { key: "paid", label: "Paid" },
];

// One page for everyone:
// Student / Member = "My Fines" (read only)
// Librarian        = "Manage Fines" (can record a payment)
function FinesPage() {
  const { user } = useAuth();
  const isLibrarian = user.role === "Librarian";

  const [fines, setFines] = useState([]);
  const [totalOutstanding, setTotalOutstanding] = useState(0);
  const [filter, setFilter] = useState("all");
  const [readerId, setReaderId] = useState("");
  const [appliedReaderId, setAppliedReaderId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [savedPayment, setSavedPayment] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [detailsFine, setDetailsFine] = useState(null);
  const [payFine, setPayFine] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function loadFines() {
      setLoading(true);
      setError("");
      try {
        const params = {};
        if (filter !== "all") params.status = filter;
        if (isLibrarian && appliedReaderId !== "") params.user_id = appliedReaderId;

        const response = await listFines(params);
        if (!cancelled) {
          // The backend sorts oldest first. We show the newest first.
          setFines([...response.data.data].reverse());
          setTotalOutstanding(response.data.total_outstanding);
        }
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadFines();
    return () => {
      cancelled = true;
    };
  }, [filter, appliedReaderId, isLibrarian, reloadKey]);

  function handleReaderSearch(event) {
    event.preventDefault();
    setAppliedReaderId(readerId.trim());
  }

  function handlePaymentSaved(result) {
    setPayFine(null);
    setActionError("");
    setSavedPayment(result);
    setReloadKey(reloadKey + 1);
  }

  const columns = [
    { key: "fine_id", label: "Fine" },
    { key: "loan_id", label: "Loan" },
  ];

  if (isLibrarian) {
    columns.push({ key: "user_id", label: "Reader" });
  }

  columns.push(
    { key: "amount", label: "Fine amount", render: (fine) => formatMoney(fine.amount) },
    { key: "amount_paid", label: "Paid", render: (fine) => formatMoney(fine.amount_paid) },
    {
      key: "outstanding_amount",
      label: "Outstanding",
      render: (fine) => formatMoney(fine.outstanding_amount),
    },
    { key: "status", label: "Status", render: (fine) => <StatusBadge status={fine.status} /> },
    { key: "created_date", label: "Created", render: (fine) => formatDate(fine.created_date) },
    {
      key: "actions",
      label: "Actions",
      render: (fine) => (
        <div className="row-actions">
          <button className="btn btn-outline btn-small" onClick={() => setDetailsFine(fine)}>
            Details
          </button>
          {isLibrarian && fine.outstanding_amount > 0 && (
            <button className="btn btn-primary btn-small" onClick={() => setPayFine(fine)}>
              Record payment
            </button>
          )}
        </div>
      ),
    }
  );

  return (
    <div>
      <h1 className="welcome">{isLibrarian ? "Manage Fines" : "My Fines"}</h1>
      <p className="welcome-sub">
        {isLibrarian
          ? "Fines of your library. Record a payment when a reader pays at the desk."
          : "Fines created when a book is returned late. Payments are recorded by the librarian."}
      </p>

      {savedPayment && <PaymentSavedAlert result={savedPayment} onError={setActionError} />}
      {actionError && <Alert type="error">{actionError}</Alert>}

      <div className="tab-row">
        {FILTERS.map((item) => (
          <button
            key={item.key}
            className={filter === item.key ? "tab active" : "tab"}
            onClick={() => setFilter(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {isLibrarian && (
        <form className="toolbar" onSubmit={handleReaderSearch}>
          <div className="search-box">
            <input
              placeholder="Filter by reader id (example: USR-00001)"
              value={readerId}
              onChange={(event) => setReaderId(event.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary">
            Filter
          </button>
          {appliedReaderId !== "" && (
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                setReaderId("");
                setAppliedReaderId("");
              }}
            >
              Clear
            </button>
          )}
        </form>
      )}

      {loading && <Loader text="Loading fines..." />}
      {!loading && error && <Alert type="error">{error}</Alert>}

      {!loading && !error && (
        <>
          <div className="stat-grid">
            <StatCard
              icon={Wallet}
              label="Outstanding in this list"
              value={formatMoney(totalOutstanding)}
            />
            <StatCard icon={FileText} label="Fines in this list" value={fines.length} />
          </div>

          <div className="panel">
            <DataTable
              columns={columns}
              rows={fines}
              emptyText={
                filter === "all" && appliedReaderId === ""
                  ? isLibrarian
                    ? "There are no fines in your library yet."
                    : "You have no fines."
                  : "No fines match this filter."
              }
            />
          </div>
        </>
      )}

      {detailsFine && (
        <FineDetailsModal fineId={detailsFine.fine_id} onClose={() => setDetailsFine(null)} />
      )}

      {payFine && (
        <RecordPaymentModal
          fine={payFine}
          onClose={() => setPayFine(null)}
          onSaved={handlePaymentSaved}
        />
      )}
    </div>
  );
}

export default FinesPage;