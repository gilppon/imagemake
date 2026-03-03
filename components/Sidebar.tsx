
import React from 'react';
import { Studio } from '../types';

interface SidebarProps {
  activeStudio: Studio;
  setActiveStudio: (studio: Studio) => void;
}

const NavItem: React.FC<{ icon: string; label: string; isActive: boolean; onClick: () => void }> = ({ icon, label, isActive, onClick }) => {
  return (
    <button
      onClick={onClick}
      className={`flex items-center w-full px-4 py-3 my-1 rounded-lg transition-all duration-200 ${isActive
        ? 'bg-purple-600/40 text-white shadow-lg shadow-purple-500/20 border-l-4 border-purple-400'
        : 'text-gray-300 hover:bg-white/10 hover:text-white'
        }`}
    >
      <span className="text-2xl mr-4">{icon}</span>
      <span className="font-semibold">{label}</span>
    </button>
  );
};

const Sidebar: React.FC<SidebarProps> = ({ activeStudio, setActiveStudio }) => {
  const navItems = [
    { id: Studio.Image, icon: '🖼️', label: '画像 / Image' },
    { id: Studio.Video, icon: '🎬', label: 'ビデオ / Video' },
    { id: Studio.PromptLab, icon: '🧪', label: 'プロンプト・ラボ / Prompt Lab' },
    { id: Studio.Audio, icon: '🎧', label: 'オーディオ / Audio' },
    { id: Studio.Recording, icon: '🎙️', label: 'レコーディング / Recording' },
  ];

  return (
    <nav className="w-64 bg-black/20 backdrop-blur-xl shadow-2xl p-4 flex flex-col border-r border-white/10 relative z-20">
      <div className="text-2xl font-bold text-center py-4 mb-6 text-purple-300 border-b border-purple-500/20 leading-tight drop-shadow-md">
        Harupapa's<br />Imagination Studio
      </div>
      <div className="flex-grow">
        {navItems.map(item => (
          <NavItem
            key={item.id}
            icon={item.icon}
            label={item.label}
            isActive={activeStudio === item.id}
            onClick={() => setActiveStudio(item.id)}
          />
        ))}
      </div>
      <div className="text-xs text-center text-gray-500 p-2">
        Powered by Gemini
      </div>
    </nav>
  );
};

export default Sidebar;
