import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import './Impact.css';

const TYPES = [
  'smartphone',
  'laptop',
  'tablet',
  'television',
  'desktop',
  'monitor',
  'battery',
  'charger',
  'other',
];

const describeError = (err) => {
  if (err.response?.data?.message) return err.response.data.message;
  if (err.response?.status === 404) {
    return 'API not found (404). Restart the backend and check that server.js has the impact route.';
  }
  if (err.response) {
    return `Request failed (${err.response.status}). Check the backend terminal.`;
  }
  return 'Cannot reach the backend. Make sure it is running.';
};

// Gram ke dekhar jonno sundor kore (boro hole kg)
const formatGrams = (grams) => {
  if (grams >= 1000) return `${Number((grams / 1000).toFixed(2))} kg`;
  return `${Number(grams.toFixed(grams < 1 ? 3 : 1))} g`;
};

function MaterialsTable({ materials }) {
  return (
    <div className="imp-table-wrapper">
      <table className="imp-table">
        <thead>
          <tr>
            <th>Material</th>
            <th>Recovered amount</th>
          </tr>
        </thead>
        <tbody>
          {materials.map((item) => (
            <tr key={item.name}>
              <td>
                {item.name} {item.symbol && `(${item.symbol})`}
              </td>
              <td>{formatGrams(item.recoveredGrams)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Impact() {
  const [impact, setImpact] = useState(null);
  const [error, setError] = useState('');

  const [deviceType, setDeviceType] = useState('');
  const [weight, setWeight] = useState('');
  const [preview, setPreview] = useState(null);
  const [previewError, setPreviewError] = useState('');
  const [calculating, setCalculating] = useState(false);

  useEffect(() => {
    api
      .get('/impact/me')
      .then((res) => setImpact(res.data))
      .catch((err) => setError(describeError(err)));
  }, []);

  const handleCalculate = async (e) => {
    e.preventDefault();
    setPreviewError('');
    setPreview(null);
    setCalculating(true);

    try {
      const { data } = await api.get('/impact/calculate', {
        params: { deviceType, weightKg: weight },
      });
      setPreview(data);
    } catch (err) {
      setPreviewError(describeError(err));
    } finally {
      setCalculating(false);
    }
  };

  const hasImpact = impact && impact.confirmedSubmissions > 0;

  return (
    <div className="imp-container">
      <h2>Environmental Impact</h2>
      <p className="imp-hint">
        See how much e-waste you kept out of landfill and which materials were
        recovered. Only confirmed submissions are counted.
      </p>

      {error && <div className="imp-error">{error}</div>}

      {impact && !hasImpact && (
        <div className="imp-empty">
          No confirmed recycling yet. Your impact appears here after a
          recycling point confirms your submission.{' '}
          <Link to="/submit">Submit e-waste</Link>
        </div>
      )}

      {hasImpact && (
        <>
          <div className="imp-grid">
            <div className="imp-card">
              <div className="imp-label">Landfill Diversion</div>
              <div className="imp-number">{impact.landfillDiversionKg} kg</div>
              <div className="imp-sub">e-waste kept out of landfill</div>
            </div>
            <div className="imp-card">
              <div className="imp-label">Materials Recovered</div>
              <div className="imp-number">{impact.materialRecoveredKg} kg</div>
              <div className="imp-sub">estimated</div>
            </div>
            <div className="imp-card">
              <div className="imp-label">Recovery Rate</div>
              <div className="imp-number">{impact.recoveryPercent}%</div>
              <div className="imp-sub">of the recycled weight</div>
            </div>
            <div className="imp-card">
              <div className="imp-label">Items Recycled</div>
              <div className="imp-number">{impact.totalItems}</div>
              <div className="imp-sub">
                in {impact.confirmedSubmissions} submission
                {impact.confirmedSubmissions > 1 ? 's' : ''}
              </div>
            </div>
          </div>

          <div className="imp-section">
            <h3>Recovered Materials</h3>
            {impact.materials.length > 0 ? (
              <MaterialsTable materials={impact.materials} />
            ) : (
              <div className="imp-empty">
                No material data found. Ask the admin to load the device and
                material data.
              </div>
            )}
          </div>

          <div className="imp-section">
            <h3>By Device Type</h3>
            <div className="imp-table-wrapper">
              <table className="imp-table">
                <thead>
                  <tr>
                    <th>Device type</th>
                    <th>Items</th>
                    <th>Weight</th>
                    <th>Materials recovered</th>
                    <th>Estimate based on</th>
                  </tr>
                </thead>
                <tbody>
                  {impact.breakdown.map((row) => (
                    <tr key={row.deviceType}>
                      <td className="imp-capitalize">{row.deviceType}</td>
                      <td>{row.items}</td>
                      <td>{row.weightKg} kg</td>
                      <td>{row.materialRecoveredKg} kg</td>
                      <td>{row.basis}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <p className="imp-note">{impact.note}</p>
        </>
      )}

      <div className="imp-section">
        <h3>Impact Calculator</h3>
        <p className="imp-hint">
          Check the estimated impact before you recycle.
        </p>

        <form className="imp-form" onSubmit={handleCalculate}>
          <label className="imp-field">
            Device type
            <select
              value={deviceType}
              onChange={(e) => setDeviceType(e.target.value)}
              required
            >
              <option value="">Select type</option>
              {TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </label>

          <label className="imp-field">
            Weight (kg)
            <input
              type="number"
              step="any"
              min="0.001"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              placeholder="Example: 2"
              required
            />
          </label>

          <button type="submit" disabled={calculating}>
            {calculating ? 'Calculating...' : 'Calculate'}
          </button>
        </form>

        {previewError && <div className="imp-error">{previewError}</div>}

        {preview && (
          <div className="imp-preview">
            <p>
              Recycling <strong>{preview.weightKg} kg</strong> of{' '}
              <strong>{preview.deviceType}</strong> keeps{' '}
              <strong>{preview.landfillDiversionKg} kg</strong> out of landfill
              and recovers about{' '}
              <strong>{preview.materialRecoveredKg} kg</strong> of materials (
              {preview.recoveryPercent}%).
            </p>
            {preview.materials.length > 0 && (
              <MaterialsTable materials={preview.materials} />
            )}
            <p className="imp-note">{preview.note}</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default Impact;