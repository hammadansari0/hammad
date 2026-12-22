import { createContext, useContext, useEffect, useState } from 'react';

const DarkModeContext = createContext();

// Every page is its own HTML file, so the choice is kept in the browser.
const savedDark = () => {
  try {
    return localStorage.getItem('theme') === 'dark';
  } catch {
    return false;
  }
};

export const DarkModeProvider = ({ children }) => {
  // Pages arrive rendered light; the saved choice is applied once running.
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    if (savedDark()) setIsDarkMode(true);
  }, []);

  useEffect(() => {
    document.body.classList.toggle('dark', isDarkMode);
    const root = document.documentElement;
    root.classList.toggle('dark', isDarkMode);
    // index.html hides the page until the saved dark theme is in place.
    if (isDarkMode || !savedDark()) root.classList.remove('theme-pending');
  }, [isDarkMode]);

  const toggleDarkMode = () => {
    try {
      localStorage.setItem('theme', isDarkMode ? 'light' : 'dark');
    } catch {
      // Private browsing may refuse; the toggle still works on this page.
    }
    setIsDarkMode(!isDarkMode);
  };

  return (
    <DarkModeContext.Provider value={{ isDarkMode, toggleDarkMode }}>
      {children}
    </DarkModeContext.Provider>
  );
};

export const useDarkMode = () => useContext(DarkModeContext);
