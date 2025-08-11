import React from 'react';
import './Header.css';

const Header = ({ coinBalance = 570 }) => {
  return (
    <header className="header">
      <div className="header__left">
        <span className="header__logo">FightVerse</span>
        <nav className="header__nav">
          <a href="#" className="header__link">Leaderboard</a>
          <a href="#" className="header__link">My Wallet</a>
          <a href="#" className="header__link">Create Fight</a>
          <a href="#" className="header__link">Settings</a>
        </nav>
      </div>
      <div className="header__right">
        <span className="header__coins">{coinBalance} <span className="header__coin-symbol">c</span></span>
      </div>
    </header>
  );
};

export default Header; 