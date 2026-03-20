import { useEffect, useRef, useState } from "react";
import "../styles/navbar.css";
import settingsIcon from "../assets/settings-icon.png";

type TopNavBarProps = {
  onPrintTable?: () => void;
  onSaveCsv?: () => void;
};

export default function TopNavBar({ onPrintTable, onSaveCsv }: TopNavBarProps) {
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const settingsRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (!settingsRef.current) return;
            if (settingsRef.current.contains(event.target as Node)) return;
            setIsSettingsOpen(false);
        };

        window.addEventListener("mousedown", handleClickOutside);
        return () => window.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handlePrintClick = () => {
        onPrintTable?.();
        setIsSettingsOpen(false);
    };

    const handleSaveClick = () => {
        onSaveCsv?.();
        setIsSettingsOpen(false);
    };

    return (
        <nav className="top-nav-bar">
            <div className="top-nav-bar-left">
                <h2> EZ Sheets </h2>
            </div>

            <div className="top-nav-bar-right" ref={settingsRef}>
                <button
                  className="top-nav-bar-settings-button"
                  aria-label="Settings"
                  onClick={() => setIsSettingsOpen((prev) => !prev)}
                >
                  <img src={settingsIcon} alt="Settings" className="navbar-icons-right" />
                </button>
                {isSettingsOpen ? (
                  <div className="settings-dropdown">
                    <button className="settings-dropdown-item" onClick={handlePrintClick}>
                      Print
                    </button>
                    <button className="settings-dropdown-item" onClick={handleSaveClick}>
                      Save CSV
                    </button>
                  </div>
                ) : null}
            </div>
        </nav>
    );
}
