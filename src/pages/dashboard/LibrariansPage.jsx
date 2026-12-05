import { useEffect, useState } from "react";
import { listLibrarians, listLibraries, approveLibrarian, rejectLibrarian } from "../../services/adminService.js";
import { getErrorMessage } from "../../services/api.js";
import DataTable from "../../components/DataTable.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import ConfirmDialog from "../../components/ConfirmDialog.jsx";
import AssignLibraryModal from "../../components/AssignLibraryModal.jsx";
import Loader from "../../components/Loader.jsx";
import Alert from "../../components/Alert.jsx";

// "pending" means the application is waiting for a SuperAdmin decision.
const FILTERS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "active", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "inactive", label: "Inactive" },
];

// SuperAdmin: approve or reject applications and give approved librarians a library.
function LibrariansPage() {
  const [librarians, setLibrarians] = useState([]);
  const [libraries, setLibraries] = useState([]);
  const [filter, setFilter] = useState("pending");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [confirm, setConfirm] = useState(null); // { type: "approve" | "reject", librarian }
  const [assignTo, setAssignTo] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");
      try {
        // Libraries are loaded too, so we can show real library names.
        const [librarianResponse, libraryResponse] = await Promise.all([
          listLibrarians(),
          listLibraries(),
        ]);
        if (!cancelled) {
          setLibrarians(librarianResponse.data.data);
          setLibraries(libraryResponse.data.data);
        }
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  function libraryName(libraryId) {
    if (!libraryId) return "Not assigned";
    const found = libraries.find((library) => library.library_id === libraryId);
    return found ? found.name : libraryId;
  }

  async function handleConfirm() {
    setBusy(true);
    setActionError("");
    setMessage("");
    try {
      const response =
        confirm.type === "approve"
          ? await approveLibrarian(confirm.librarian.user_id)
          : await rejectLibrarian(confirm.librarian.user_id);
      setMessage(response.data.message + ": " + confirm.librarian.name + ".");
      setConfirm(null);
      setReloadKey(reloadKey + 1);
    } catch (err) {
      setConfirm(null);
      setActionError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function handleAssigned(text) {
    setAssignTo(null);
    setActionError("");
    setMessage(text);
    setReloadKey(reloadKey + 1);
  }

  const shownLibrarians =
    filter === "all" ? librarians : librarians.filter((item) => item.status === filter);

  const pendingCount = librarians.filter((item) => item.status === "pending").length;

  const columns = [
    { key: "user_id", label: "Id" },
    { key: "name", label: "Name" },
    { key: "email", label: "Email" },
    { key: "employee_id", label: "Employee id", render: (item) => item.employee_id || "-" },
    { key: "phone", label: "Phone", render: (item) => item.phone || "-" },
    { key: "status", label: "Status", render: (item) => <StatusBadge status={item.status} /> },
    { key: "library_id", label: "Library", render: (item) => libraryName(item.library_id) },
    {
      key: "actions",
      label: "Actions",
      render: (item) => {
        if (item.status === "pending") {
          return (
            <div className="row-actions">
              <button
                className="btn btn-primary btn-small"
                onClick={() => setConfirm({ type: "approve", librarian: item })}
              >
                Approve
              </button>
              <button
                className="btn btn-outline btn-small"
                onClick={() => setConfirm({ type: "reject", librarian: item })}
              >
                Reject
              </button>
            </div>
          );
        }
        if (item.status === "active") {
          return (
            <button className="btn btn-outline btn-small" onClick={() => setAssignTo(item)}>
              {item.library_id ? "Change library" : "Assign library"}
            </button>
          );
        }
        return <span className="muted small">-</span>;
      },
    },
  ];

  return (
    <div>
      <h1 className="welcome">Manage Librarians</h1>
      <p className="welcome-sub">
        Review librarian applications, then give each approved librarian a library to work in.
      </p>

      {message && <Alert type="success">{message}</Alert>}
      {actionError && <Alert type="error">{actionError}</Alert>}

      <div className="tab-row">
        {FILTERS.map((item) => (
          <button
            key={item.key}
            className={filter === item.key ? "tab active" : "tab"}
            onClick={() => setFilter(item.key)}
          >
            {item.label}
            {item.key === "pending" && !loading && !error ? " (" + pendingCount + ")" : ""}
          </button>
        ))}
      </div>

      {loading && <Loader text="Loading librarians..." />}
      {!loading && error && <Alert type="error">{error}</Alert>}

      {!loading && !error && (
        <div className="panel">
          <DataTable
            columns={columns}
            rows={shownLibrarians}
            emptyText={
              filter === "pending"
                ? "No application is waiting for a decision."
                : "No librarian matches this filter."
            }
          />
        </div>
      )}

      {confirm && (
        <ConfirmDialog
          title={confirm.type === "approve" ? "Approve this application?" : "Reject this application?"}
          message={
            confirm.type === "approve"
              ? confirm.librarian.name + " will become an active librarian. You can then assign a library."
              : confirm.librarian.name + "'s application will be rejected."
          }
          confirmText={confirm.type === "approve" ? "Approve" : "Reject"}
          busy={busy}
          onConfirm={handleConfirm}
          onCancel={() => setConfirm(null)}
        />
      )}

      {assignTo && (
        <AssignLibraryModal
          librarian={assignTo}
          libraries={libraries}
          onClose={() => setAssignTo(null)}
          onSaved={handleAssigned}
        />
      )}
    </div>
  );
}

export default LibrariansPage;