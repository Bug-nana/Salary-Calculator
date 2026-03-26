import { Copy, Edit3, Plus, Save, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { format } from "date-fns";
import { calculatePay, getHourlyRate } from "../shared/salary";
import type { ClassRecord, ClassRecordInput } from "../shared/types";
import { formatCurrency } from "../utils/format";

type FormState = {
  classTitle: string;
  studentCount: string;
  hoursTaught: string;
  remarks: string;
};

type DayPanelProps = {
  selectedDate: string;
  records: ClassRecord[];
  dayTotalPay: number;
  dayTotalHours: number;
  onCreate: (input: ClassRecordInput) => Promise<void>;
  onUpdate: (id: number, input: ClassRecordInput) => Promise<void>;
  onDelete: (record: ClassRecord) => void;
  onDuplicate: (record: ClassRecord) => Promise<void>;
};

const initialForm: FormState = {
  classTitle: "",
  studentCount: "1",
  hoursTaught: "1",
  remarks: ""
};

type FieldErrors = {
  studentCount?: string;
  hoursTaught?: string;
  classTitle?: string;
  remarks?: string;
};

export function DayPanel({
  selectedDate,
  records,
  dayTotalPay,
  dayTotalHours,
  onCreate,
  onUpdate,
  onDelete,
  onDuplicate
}: DayPanelProps) {
  const [form, setForm] = useState<FormState>(initialForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [isFormHighlighted, setIsFormHighlighted] = useState(false);
  const formRef = useRef<HTMLFormElement | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setEditingId(null);
    setForm(initialForm);
    setError(null);
    setFieldErrors({});
  }, [selectedDate]);

  const preview = useMemo(() => {
    const studentCount = Number(form.studentCount);
    const hoursTaught = Number(form.hoursTaught);

    if (!Number.isFinite(studentCount) || !Number.isFinite(hoursTaught) || studentCount < 1 || hoursTaught <= 0) {
      return null;
    }

    return calculatePay(studentCount, hoursTaught);
  }, [form.hoursTaught, form.studentCount]);

  const isValidForm = Object.keys(fieldErrors).length === 0 && preview !== null;

  useEffect(() => {
    setFieldErrors(validateForm(form));
  }, [form]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const nextErrors = validateForm(form);
    setFieldErrors(nextErrors);

    const input: ClassRecordInput = {
      date: selectedDate,
      classTitle: form.classTitle,
      studentCount: Number(form.studentCount),
      hoursTaught: Number(form.hoursTaught),
      remarks: form.remarks
    };

    if (Object.keys(nextErrors).length > 0) {
      setError("Please correct the highlighted fields before saving.");
      return;
    }

    setSaving(true);

    try {
      if (editingId === null) {
        await onCreate(input);
        setForm((current) => ({
          ...current,
          classTitle: "",
          remarks: ""
        }));
      } else {
        await onUpdate(editingId, input);
        setForm(initialForm);
        setEditingId(null);
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to save this class.");
    } finally {
      setSaving(false);
    }
  }

  function startEdit(record: ClassRecord) {
    setEditingId(record.id);
    setError(null);
    setForm({
      classTitle: record.classTitle ?? "",
      studentCount: String(record.studentCount),
      hoursTaught: String(record.hoursTaught),
      remarks: record.remarks ?? ""
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(initialForm);
    setError(null);
    setFieldErrors({});
  }

  function handleQuickAdd() {
    const hasDraftContent =
      form.classTitle.trim().length > 0 ||
      form.remarks.trim().length > 0 ||
      form.studentCount !== initialForm.studentCount ||
      form.hoursTaught !== initialForm.hoursTaught;

    if (editingId === null && hasDraftContent && isValidForm && !saving) {
      formRef.current?.requestSubmit();
      return;
    }

    cancelEdit();
    setIsFormHighlighted(true);

    window.requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      titleInputRef.current?.focus();
      titleInputRef.current?.select();
    });

    window.setTimeout(() => {
      setIsFormHighlighted(false);
    }, 900);
  }

  return (
    <aside className="panel day-panel">
      <div className="panel__header">
        <div>
          <p className="eyebrow">Day details</p>
          <h2>{format(new Date(`${selectedDate}T00:00:00`), "EEEE, d MMMM yyyy")}</h2>
          <p className="day-panel__summary">
            {records.length} classes · {dayTotalHours} hrs · {formatCurrency(dayTotalPay)}
          </p>
        </div>
        <button className="accent-button" type="button" onClick={handleQuickAdd} disabled={saving}>
          <Plus size={16} />
          <span>{editingId === null ? (saving ? "Saving..." : "Quick add") : "New class"}</span>
        </button>
      </div>

      <form
        ref={formRef}
        className={`record-form ${isFormHighlighted ? "record-form--highlighted" : ""}`}
        onSubmit={handleSubmit}
      >
        <div className="field-grid">
          <label className="field">
            <span>Class title</span>
            <input
              ref={titleInputRef}
              value={form.classTitle}
              onChange={(event) => setForm((current) => ({ ...current, classTitle: event.target.value }))}
              placeholder="Optional note or lesson name"
              maxLength={120}
            />
            {fieldErrors.classTitle ? <small className="field-error">{fieldErrors.classTitle}</small> : null}
          </label>

          <label className="field">
            <span>Students</span>
            <input
              type="number"
              min={1}
              step={1}
              value={form.studentCount}
              onChange={(event) => setForm((current) => ({ ...current, studentCount: event.target.value }))}
            />
            {fieldErrors.studentCount ? <small className="field-error">{fieldErrors.studentCount}</small> : null}
          </label>

          <label className="field">
            <span>Hours taught</span>
            <input
              type="number"
              min={0.25}
              step={0.25}
              value={form.hoursTaught}
              onChange={(event) => setForm((current) => ({ ...current, hoursTaught: event.target.value }))}
            />
            {fieldErrors.hoursTaught ? <small className="field-error">{fieldErrors.hoursTaught}</small> : null}
          </label>
        </div>

        <label className="field">
          <span>Remarks</span>
          <textarea
            rows={3}
            value={form.remarks}
            onChange={(event) => setForm((current) => ({ ...current, remarks: event.target.value }))}
            placeholder="Optional attendance or topic notes"
            maxLength={1000}
          />
          {fieldErrors.remarks ? <small className="field-error">{fieldErrors.remarks}</small> : null}
        </label>

        <div className="record-form__footer">
          <div className="pay-preview">
            <span>Pay preview</span>
            <strong>{preview ? formatCurrency(preview.totalPay) : "Enter valid values"}</strong>
            <small>
              {preview
                ? `${formatCurrency(getHourlyRate(Number(form.studentCount)))}/hr`
                : "Hourly rate depends on student count"}
            </small>
          </div>

          <div className="button-row">
            {editingId !== null ? (
              <button type="button" className="ghost-button" onClick={cancelEdit}>
                <X size={16} />
                <span>Cancel</span>
              </button>
            ) : null}
            <button type="submit" className="accent-button" disabled={saving || !isValidForm}>
              {editingId === null ? <Plus size={16} /> : <Save size={16} />}
              <span>{saving ? "Saving..." : editingId === null ? "Add class" : "Save changes"}</span>
            </button>
          </div>
        </div>

        {error ? <p className="form-error">{error}</p> : null}
      </form>

      <div className="record-list">
        <div className="subsection-heading">
          <h3>Classes on this day</h3>
          <span>{records.length} saved</span>
        </div>

        {records.length === 0 ? (
          <div className="empty-state empty-state--compact">
            <p>No classes saved for this date yet.</p>
            <span>Add your first tutoring session using the form above.</span>
          </div>
        ) : (
          records.map((record) => (
            <article className="record-card" key={record.id}>
              <div className="record-card__topline">
                <div>
                  <h4>{record.classTitle || "Untitled class"}</h4>
                  <p>
                    {record.studentCount} students · {record.hoursTaught} hrs ·{" "}
                    {formatCurrency(record.calculatedPay)}
                  </p>
                </div>
                <div className="record-card__actions">
                  <button type="button" className="icon-button" onClick={() => void onDuplicate(record)} title="Duplicate record">
                    <Copy size={15} />
                  </button>
                  <button type="button" className="icon-button" onClick={() => startEdit(record)}>
                    <Edit3 size={15} />
                  </button>
                  <button
                    type="button"
                    className="icon-button icon-button--danger"
                    onClick={() => onDelete(record)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              {record.remarks ? <p className="record-card__remarks">{record.remarks}</p> : null}
            </article>
          ))
        )}
      </div>
    </aside>
  );
}

function validateForm(form: FormState): FieldErrors {
  const errors: FieldErrors = {};
  const studentCount = Number(form.studentCount);
  const hoursTaught = Number(form.hoursTaught);

  if (!form.studentCount.trim()) {
    errors.studentCount = "Enter the number of students.";
  } else if (!Number.isInteger(studentCount) || studentCount < 1) {
    errors.studentCount = "Use a whole number of at least 1.";
  }

  if (!form.hoursTaught.trim()) {
    errors.hoursTaught = "Enter the class duration.";
  } else if (!Number.isFinite(hoursTaught) || hoursTaught <= 0) {
    errors.hoursTaught = "Hours taught must be greater than 0.";
  } else if (Math.abs(hoursTaught * 100 - Math.round(hoursTaught * 100)) > 0.000001) {
    errors.hoursTaught = "Use up to 2 decimal places.";
  } else if (hoursTaught > 24) {
    errors.hoursTaught = "Hours taught must be 24 or less.";
  }

  if (form.classTitle.trim().length > 120) {
    errors.classTitle = "Class title must be 120 characters or fewer.";
  }

  if (form.remarks.trim().length > 1000) {
    errors.remarks = "Remarks must be 1000 characters or fewer.";
  }

  return errors;
}
