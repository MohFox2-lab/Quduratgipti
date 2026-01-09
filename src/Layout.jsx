import React, { useEffect } from 'react';

export default function Layout({ children, currentPageName }) {
  useEffect(() => {
    // Force RTL direction on document
    document.documentElement.setAttribute('dir', 'rtl');
    document.documentElement.setAttribute('lang', 'ar');
    document.body.setAttribute('dir', 'rtl');
    
    // Ensure proper text rendering
    document.documentElement.style.direction = 'rtl';
    document.body.style.direction = 'rtl';
    document.body.style.textAlign = 'right';
  }, []);

  return (
    <div dir="rtl" lang="ar" style={{ direction: 'rtl', textAlign: 'right' }}>
      {children}
    </div>
  );
}