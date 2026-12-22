import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Bell, Search, Menu, X } from 'lucide-react';
import './Header.css';

const Header = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  const handleSearch = (e) => {
    if (e.key === 'Enter' && searchTerm.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchTerm.trim())}`);
    }
  };

  return (
    <header className="header glass">
      <div className="header-left">
        <button className="mobile-menu-btn">
          <Menu size={24} />
        </button>
        <div className="search-bar">
          <Search size={18} className="search-icon" />
          <input 
            type="text" 
            placeholder="Search Order By Name Or Number, Product By Name, User By Name Or Email..." 
            className="search-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={handleSearch}
          />
          {searchTerm && (
            <X 
              size={16} 
              onClick={() => setSearchTerm('')} 
              style={{ cursor: 'pointer', color: 'var(--color-text-muted)', marginLeft: '8px' }} 
            />
          )}
        </div>
      </div>
      
      <div className="header-right">
        <Link to="/notifications" className="notification-btn" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Bell size={20} />
        </Link>
        <div className="date-display">
          {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
        </div>
      </div>
    </header>
  );
};

export default Header;
