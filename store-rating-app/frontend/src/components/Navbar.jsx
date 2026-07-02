import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const ROLE_LABEL = {
  ADMIN: 'Administrator',
  NORMAL_USER: 'User',
  STORE_OWNER: 'Store Owner',
};

const ROLE_HOME = {
  ADMIN: '/admin',
  NORMAL_USER: '/stores',
  STORE_OWNER: '/owner',
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <nav className="navbar">
      <Link to={ROLE_HOME[user.role]} className="brand">⭐ Store Rating Platform</Link>
      <div className="nav-links">
        <span className="role-badge">{ROLE_LABEL[user.role]}</span>
        <Link to="/change-password">Change Password</Link>
        <span>{user.name}</span>
        <button onClick={handleLogout} className="btn secondary">Logout</button>
      </div>
    </nav>
  );
}
