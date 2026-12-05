import { useState } from "react";
import { assignLibrarian } from "../services/adminService.js";
import { getErrorMessage } from "../services/api.js";
import Modal from "./Modal.jsx";
import Field from "./Field.jsx";
import Alert from "./Alert.jsx";

// Gives an approved librarian ONE library. libraries come from the backend.
function AssignLibraryModal({ librarian, libraries, onClose, onSaved }) {
  const [libraryId, setLibraryId] = useState(librarian.library_id || "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (libraryId === "") {
      setError("Please choose a library.");
      return;
    }

    setSaving(true);
    try {
      const response = await assignLibrarian(librarian.user_id, libraryId);
      onSaved(response.data.message);
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title={"Assign " + librarian.name} onClose={onClose}>
      {error && <Alert type="error">{error}</Alert>}

      {libraries.length === 0 ? (
        <p className="muted">There is no library yet. Please create a library first.</p>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <Field label="Library">
            <select value={libraryId} onChange={(event) => setLibraryId(event.target.value)}>
              <option value="">Choose a library</option>
              {libraries.map((library) => (
                <option key={library.library_id} value={library.library_id}>
                  {library.name} ({library.library_id})
                </option>
              ))}
            </select>
          </Field>
          <p className="hint">A librarian works in exactly one library. Choosing another library moves them.</p>

          <div className="modal-actions">
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Assign library"}
            </button>
          </div>
        </form>
      )}

      {libraries.length === 0 && (
        <div className="modal-actions">
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Close
          </button>
        </div>
      )}
    </Modal>
  );
}

export default AssignLibraryModal;