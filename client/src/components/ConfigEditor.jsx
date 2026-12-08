import { useState } from 'react';
import { saveConfiguration, resetConfiguration } from '../api.js';
import FurniturePreview from './FurniturePreview.jsx';

const FIELDS = [
  { key: 'length', label: 'Length' },
  { key: 'width', label: 'Width' },
  { key: 'height', label: 'Height' },
];

function toDraft(item) {
  return {
    length: item.length,
    width: item.width,
    height: item.height,
    textureId: item.textureId,
  };
}

// Same rules as the server, checked in the browser for instant feedback.
// (The server still validates: the browser can never be trusted on its own.)
function validate(draft, item) {
  const errors = {};
  for (const { key, label } of FIELDS) {
    const value = Number(draft[key]);
    if (draft[key] === '' || !Number.isInteger(value)) {
      errors[key] = `${label} must be a whole number`;
    } else if (value < item.minDimension || value > item.maxDimension) {
      errors[key] = `${label} must be ${item.minDimension}–${item.maxDimension} mm`;
    }
  }
  return errors;
}

// Right column: change the selected product's dimensions and texture, then save.
export default function ConfigEditor({ item, textures, onUpdated }) {
  const [draft, setDraft] = useState(() => toDraft(item));
  const [serverErrors, setServerErrors] = useState({});
  const [status, setStatus] = useState({ type: '', text: '' });
  const [saving, setSaving] = useState(false);

  const errors = { ...validate(draft, item), ...serverErrors };
  const hasErrors = Object.keys(errors).length > 0;
  const isDirty = JSON.stringify(draft) !== JSON.stringify(toDraft(item));
  const texture = textures.find((t) => t.id === draft.textureId);

  function update(field, value) {
    setDraft((d) => ({ ...d, [field]: value }));
    setServerErrors({});
    setStatus({ type: '', text: '' });
  }

  async function handleSave(event) {
    event.preventDefault();
    if (hasErrors) return;

    setSaving(true);
    try {
      const saved = await saveConfiguration(item.id, {
        length: Number(draft.length),
        width: Number(draft.width),
        height: Number(draft.height),
        textureId: draft.textureId,
      });
      onUpdated(saved); // refresh the product list with what the database stored
      setDraft(toDraft(saved));
      setStatus({ type: 'success', text: 'Configuration saved.' });
    } catch (err) {
      setServerErrors(err.details || {});
      setStatus({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  }

  function handleDiscard() {
    setDraft(toDraft(item));
    setServerErrors({});
    setStatus({ type: '', text: '' });
  }

  async function handleReset() {
    setSaving(true);
    try {
      const restored = await resetConfiguration(item.id);
      onUpdated(restored);
      setDraft(toDraft(restored));
      setServerErrors({});
      setStatus({ type: 'success', text: 'Restored the default configuration.' });
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="panel editor">
      <div className="editor-header">
        <div>
          <h2>{item.name}</h2>
          <p className="muted">{item.description}</p>
        </div>
        {item.isCustomized && <span className="badge">Customized</span>}
      </div>

      <FurniturePreview
        name={item.name}
        length={Number(draft.length) || 0}
        width={Number(draft.width) || 0}
        height={Number(draft.height) || 0}
        maxDimension={item.maxDimension}
        texture={texture}
        size="large"
      />

      <form onSubmit={handleSave} noValidate>
        <fieldset disabled={saving}>
          <legend>Dimensions (mm)</legend>
          {FIELDS.map(({ key, label }) => (
            <div className="field" key={key}>
              <label htmlFor={key}>{label}</label>
              <input
                type="range"
                min={item.minDimension}
                max={item.maxDimension}
                step={10}
                value={Number(draft[key]) || item.minDimension}
                onChange={(e) => update(key, Number(e.target.value))}
                aria-label={`${label} slider`}
              />
              <input
                id={key}
                type="number"
                min={item.minDimension}
                max={item.maxDimension}
                value={draft[key]}
                onChange={(e) => update(key, e.target.value === '' ? '' : Number(e.target.value))}
                className={errors[key] ? 'invalid' : ''}
              />
              {errors[key] && <span className="field-error">{errors[key]}</span>}
            </div>
          ))}
        </fieldset>

        <fieldset disabled={saving}>
          <legend>Texture / skin</legend>
          <div className="swatches">
            {textures.map((t) => (
              <button
                type="button"
                key={t.id}
                className={`swatch ${t.id === draft.textureId ? 'active' : ''}`}
                onClick={() => update('textureId', t.id)}
                title={t.name}
              >
                <span className={`swatch-chip pattern-${t.pattern}`} style={{ backgroundColor: t.baseColor }} />
                <span>{t.name}</span>
              </button>
            ))}
          </div>
          {errors.textureId && <span className="field-error">{errors.textureId}</span>}
        </fieldset>

        <div className="actions">
          <button type="submit" className="primary" disabled={saving || hasErrors || !isDirty}>
            {saving ? 'Saving…' : 'Save'}
          </button>
          <button type="button" onClick={handleDiscard} disabled={saving || !isDirty}>
            Discard changes
          </button>
          <button type="button" onClick={handleReset} disabled={saving || !item.isCustomized}>
            Reset to default
          </button>
        </div>

        {status.text && <p className={`status status-${status.type}`}>{status.text}</p>}
        {item.savedAt && (
          <p className="muted small">Last saved {new Date(item.savedAt).toLocaleString()}</p>
        )}
        {isDirty && !status.text && <p className="muted small">You have unsaved changes.</p>}
      </form>
    </section>
  );
}
