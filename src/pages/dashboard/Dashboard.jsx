import React, { useState, useEffect, useRef, useContext } from 'react';
import { FaBars, FaMoon, FaSun } from 'react-icons/fa';
import Sidebar from '../../components/sidebar/Sidebar';
import { useAuth } from '@clerk/clerk-react';
import './dashboard.css';
import { ThemeContext } from '../../context/ThemeContext';

const API_URL = '/api/passwords';

const Dashboard = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [entries, setEntries] = useState([]);
  const [newEntry, setNewEntry] = useState({
    name: '',
    username: '',
    password: ''
  });
  const [showPasswords, setShowPasswords] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const formRef = useRef(null);

  const { getToken, isLoaded, isSignedIn } = useAuth();
  const { theme, toggleTheme } = useContext(ThemeContext);

  // Load passwords from the backend
  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;

    const loadPasswords = async () => {
      try {
        const token = await getToken();

        const res = await fetch(API_URL, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        if (!res.ok) {
          throw new Error('Failed to retrieve passwords');
        }

        const data = await res.json();
        setEntries(data);
      } catch (err) {
        console.error('Failed to load passwords:', err);
        alert('Unable to load your passwords. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    loadPasswords();
  }, [isLoaded, isSignedIn, getToken]);

  const handleChange = (e) => {
    setNewEntry({
      ...newEntry,
      [e.target.name]: e.target.value
    });
  };

  // Save password to MongoDB
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      const token = await getToken();

      const res = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(newEntry)
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Failed to save password');
      }

      // Refresh entries from the backend
      const refreshRes = await fetch(API_URL, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (!refreshRes.ok) {
        throw new Error('Password saved, but refreshing the list failed');
      }

      const refreshedEntries = await refreshRes.json();
      setEntries(refreshedEntries);

      setNewEntry({
        name: '',
        username: '',
        password: ''
      });

      alert('🎉 Password Saved!');
    } catch (err) {
      console.error('Failed to save password:', err);
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  // Delete password from MongoDB
  const handleDelete = async (id) => {
    try {
      const token = await getToken();

      const res = await fetch(`${API_URL}/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Failed to delete password');
      }

      setEntries(entries.filter((entry) => entry._id !== id));

      alert('🗑️ Password Deleted!');
    } catch (err) {
      console.error('Failed to delete password:', err);
      alert(err.message);
    }
  };

  const handleSearch = (e) => {
    setSearchTerm(e.target.value.toLowerCase());
  };

  const scrollToForm = () => {
    formRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const filteredEntries = entries.filter((entry) =>
    entry.name.toLowerCase().includes(searchTerm)
  );

  return (
    <div className="dashboard-wrapper">
      <button className="hamburger" onClick={() => setSidebarOpen(true)}>
        <FaBars />
      </button>

      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="dashboard-container">
        <div className="header">
          <h1 className="dashboard-title">🔐 TAS-PASS</h1>

          <button
            onClick={toggleTheme}
            className="theme-toggle-icon"
            title="Toggle Theme"
          >
            {theme === 'dark' ? <FaSun /> : <FaMoon />}
          </button>
        </div>

        <div className="top-bar">
          <input
            type="text"
            placeholder="🔍 Search by site name..."
            value={searchTerm}
            onChange={handleSearch}
            className="search-bar form"
          />

          <button onClick={scrollToForm} className="add-btn">
            ➕ Add New
          </button>
        </div>

        <div className="password-section">
          <h2>🔒 Stored Passwords</h2>

          <button
            onClick={() => setShowPasswords(!showPasswords)}
            className="toggle-btn all_buttons"
          >
            {showPasswords ? '🙈 Hide Passwords' : '👁️ Show Passwords'}
          </button>

          <div className="entries">
            {loading ? (
              <p className="no-entries">Loading passwords...</p>
            ) : filteredEntries.length === 0 ? (
              <p className="no-entries">
                No matching passwords found.
              </p>
            ) : (
              filteredEntries.map((entry, index) => (
                <div
                  key={entry._id}
                  className={`entry theme-${index % 4}`}
                >
                  <h3>{entry.name}</h3>

                  <p>👤 {entry.username}</p>

                  <p>
                    🔑{' '}
                    {showPasswords
                      ? entry.password
                      : '*'.repeat(entry.password.length)}
                  </p>

                  <button
                    className="delete-btn"
                    onClick={() => handleDelete(entry._id)}
                  >
                    ❌
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="form-section" ref={formRef}>
          <h2>Add New Entry</h2>

          <form onSubmit={handleSubmit} className="form">
            <input
              type="text"
              name="name"
              className="form_input"
              placeholder="Website Name"
              value={newEntry.name}
              onChange={handleChange}
              required
            />

            <input
              type="text"
              name="username"
              className="form_input"
              placeholder="Username or Email"
              value={newEntry.username}
              onChange={handleChange}
              required
            />

            <input
              type="password"
              name="password"
              className="form_input"
              placeholder="Password"
              value={newEntry.password}
              onChange={handleChange}
              required
            />

            <button
              type="submit"
              className="all_buttons"
              disabled={saving}
            >
              {saving ? 'Saving...' : '💾 Save Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
