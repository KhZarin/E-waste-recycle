import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import './Dashboard.css';

const describeError = (err) => {
  if (err.response?.data?.message) return err.response.data.message;
  if (err.response?.status === 404) {
    return 'API not found (404). Restart the backend and check that server.js has the dashboard route.';
  }
  if (err.response) {
    return `Request failed (${err.response.status}). Check the backend terminal.`;
  }
  return 'Cannot reach the backend. Make sure it is running.';
};

// Gram ke sundor kore dekhay (boro hole kg)
const formatGrams = (grams) => {
  if (grams >= 1000) return `${Number((grams / 1000).toFixed(2))} kg`;
  return `${Number(grams.toFixed(grams < 1 ? 3 : 1))} g`;
};

function Dashboard() {
  const { user } = useAuth();
  const isUser = user.role === 'user';

  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isUser) return;

    api
      .get('/dashboard/me')
      .then((res) => setData(res.data))
      .catch((err) => setError(describeError(err)));
  }, [isUser]);

  // Partner ar admin er jonno alada, choto dashboard
  if (!isUser) {
    return (
      <div className="dash-container">
        <h2>Dashboard</h2>
        <p className="dash-welcome">Welcome, {user.name}</p>

        <div className="dash-reviewer">
          <p>
            You are logged in as <strong>{user.role}</strong>. The recycling
            dashboard shows the recycling activity of general users.
          </p>
          <div className="dash-actions">
            <Link className="dash-action" to="/review">
              Review Submissions
            </Link>
            <Link className="dash-action secondary" to="/recycling-points">
              Recycling Points
            </Link>
            <Link className="dash-action secondary" to="/assistant">
              AI Assistant
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const summary = data?.summary;
  const achievement = data?.achievement;
  const impact = data?.impact;

  return (
    <div className="dash-container">
      <h2>Recycling Dashboard</h2>
      <p className="dash-welcome">Welcome, {user.name}</p>

      <div className="dash-actions">
        <Link className="dash-action" to="/submit">
          Submit E-Waste
        </Link>
        <Link className="dash-action secondary" to="/recycling-points">
          Find Recycling Points
        </Link>
        <Link className="dash-action secondary" to="/identify">
          Identify a Device
        </Link>
        <Link className="dash-action secondary" to="/assistant">
          AI Assistant
        </Link>
      </div>

      {error && <div className="dash-error">{error}</div>}

      {data && (
        <>
          <div className="dash-grid">
            <div className="dash-card">
              <div className="dash-label">Total Recycled E-Waste</div>
              <div className="dash-number">{summary.totalRecycledKg} kg</div>
              <div className="dash-sub">{summary.totalItems} items</div>
            </div>
            <div className="dash-card">
              <div className="dash-label">Green Credits</div>
              <div className="dash-number">{summary.greenCredits}</div>
              <div className="dash-sub">
                <Link to="/credits">View credit history</Link>
              </div>
            </div>
            <div className="dash-card">
              <div className="dash-label">Current Level</div>
              <div className="dash-number">{achievement.currentLevel.name}</div>
              <div className="dash-sub">
                <Link to="/achievements">View achievements</Link>
              </div>
            </div>
            <div className="dash-card">
              <div className="dash-label">Confirmed Submissions</div>
              <div className="dash-number">{summary.confirmedSubmissions}</div>
              <div className="dash-sub">
                {summary.submissionCounts.pending} pending
              </div>
            </div>
          </div>

          <div className="dash-section">
            <h3>Level Progress</h3>
            <div className="dash-level">
              <div className="dash-level-top">
                <span className="dash-level-name">
                  {achievement.currentLevel.name}
                </span>
                <span>
                  {achievement.nextLevel
                    ? `Next: ${achievement.nextLevel.name}`
                    : 'Highest level'}
                </span>
              </div>
              <div className="dash-bar">
                <div
                  className="dash-bar-fill"
                  style={{ width: `${achievement.progressPercent}%` }}
                />
              </div>
              <p className="dash-level-note">
                {achievement.nextLevel
                  ? `${achievement.progressPercent}% complete. ${achievement.creditsToNextLevel} more Green Credits to reach ${achievement.nextLevel.name}.`
                  : 'You have reached the highest level. Thank you for recycling!'}
              </p>
            </div>
          </div>

          <div className="dash-section">
            <div className="dash-section-head">
              <h3>Environmental Impact</h3>
              <Link to="/impact">View full impact</Link>
            </div>

            {summary.confirmedSubmissions === 0 ? (
              <div className="dash-empty">
                No confirmed recycling yet. Your impact appears here after a
                recycling point confirms your submission.
              </div>
            ) : (
              <div className="dash-grid">
                <div className="dash-card">
                  <div className="dash-label">Landfill Diversion</div>
                  <div className="dash-number">
                    {impact.landfillDiversionKg} kg
                  </div>
                  <div className="dash-sub">kept out of landfill</div>
                </div>
                <div className="dash-card">
                  <div className="dash-label">Materials Recovered</div>
                  <div className="dash-number">
                    {impact.materialRecoveredKg} kg
                  </div>
                  <div className="dash-sub">estimated</div>
                </div>
                <div className="dash-card">
                  <div className="dash-label">Recovery Rate</div>
                  <div className="dash-number">{impact.recoveryPercent}%</div>
                  <div className="dash-sub">of recycled weight</div>
                </div>
              </div>
            )}
          </div>

          {summary.confirmedSubmissions > 0 && (
            <div className="dash-section">
              <div className="dash-section-head">
                <h3>Recovered Materials</h3>
                <Link to="/impact">See all materials</Link>
              </div>

              {impact.materials.length === 0 ? (
                <div className="dash-empty">
                  No material data found. Ask the admin to load the device and
                  material data.
                </div>
              ) : (
                <div className="dash-table-wrapper">
                  <table className="dash-table">
                    <thead>
                      <tr>
                        <th>Material</th>
                        <th>Recovered amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {impact.materials.slice(0, 6).map((item) => (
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
              )}
              <p className="dash-note">{impact.note}</p>
            </div>
          )}

          <div className="dash-section">
            <div className="dash-section-head">
              <h3>Recycling History</h3>
              <Link to="/my-submissions">View all submissions</Link>
            </div>

            <div className="dash-counts">
              <span className="dash-status pending">
                Pending {summary.submissionCounts.pending}
              </span>
              <span className="dash-status confirmed">
                Confirmed {summary.submissionCounts.confirmed}
              </span>
              <span className="dash-status rejected">
                Rejected {summary.submissionCounts.rejected}
              </span>
              <span className="dash-status cancelled">
                Cancelled {summary.submissionCounts.cancelled}
              </span>
            </div>

            {data.history.length === 0 ? (
              <div className="dash-empty">
                You have not submitted any e-waste yet.{' '}
                <Link to="/submit">Submit e-waste</Link>
              </div>
            ) : (
              <div className="dash-table-wrapper">
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Device</th>
                      <th>Qty</th>
                      <th>Weight</th>
                      <th>Recycling point</th>
                      <th>Status</th>
                      <th>Credits</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.history.map((item) => (
                      <tr key={item._id}>
                        <td>{new Date(item.createdAt).toLocaleDateString()}</td>
                        <td className="dash-capitalize">
                          {item.deviceType}
                          {item.deviceName ? ` (${item.deviceName})` : ''}
                        </td>
                        <td>{item.quantity}</td>
                        <td>{item.weightKg} kg</td>
                        <td>{item.recyclingPoint?.name || '-'}</td>
                        <td>
                          <span className={`dash-status ${item.status}`}>
                            {item.status}
                          </span>
                        </td>
                        <td>
                          {item.status === 'confirmed'
                            ? `+${item.creditsAwarded}`
                            : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default Dashboard;
