
// Fix: Import useState and useEffect from React.
import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import { ImageStudio } from './components/studios/ImageStudio'; // Changed to named import
import VideoStudio from './components/studios/VideoStudio';
import PromptLab from './components/studios/PromptLab';
import AudioStudio from './components/studios/AudioStudio';
import RecordingStudio from './components/studios/RecordingStudio';
import ApiKeyModal from './components/ApiKeyModal';
import { Studio } from './types';
import useLocalStorage from './hooks/useLocalStorage';
import Spline from '@splinetool/react-spline';

const App: React.FC = () => {
  const [activeStudio, setActiveStudio] = useLocalStorage<Studio>('activeStudio', Studio.Image);
  const [isKeyModalOpen, setIsKeyModalOpen] = useState(false);
  const [isKeyChecked, setIsKeyChecked] = useState(false);

  useEffect(() => {
    const checkApiKey = async () => {
      if (activeStudio === Studio.Video && !isKeyChecked) {
        if (window.aistudio && typeof window.aistudio.hasSelectedApiKey === 'function') {
          try {
            const hasKey = await window.aistudio.hasSelectedApiKey();
            if (!hasKey) {
              setIsKeyModalOpen(true);
            } else {
              setIsKeyChecked(true);
            }
          } catch (error) {
            console.error("Error checking for API key:", error);
            setIsKeyModalOpen(true); // Assume key is needed if check fails
          }
        } else {
          // For environments without aistudio, assume key is set and don't show modal.
          setIsKeyChecked(true);
        }
      }
    };
    checkApiKey();
  }, [activeStudio, isKeyChecked]);

  const handleKeySelected = () => {
    setIsKeyModalOpen(false);
    setIsKeyChecked(true);
  };

  const renderStudio = () => {
    // Only render video studio if key is checked or modal is not required.
    if (activeStudio === Studio.Video && !isKeyChecked && !isKeyModalOpen) {
      return null; // Or a loading indicator
    }

    switch (activeStudio) {
      case Studio.Image:
        return <ImageStudio setApiKeyModalOpen={setIsKeyModalOpen} />;
      case Studio.Video:
        return <VideoStudio setApiKeyModalOpen={setIsKeyModalOpen} />;
      case Studio.PromptLab:
        return <PromptLab />;
      case Studio.Audio:
        return <AudioStudio />;
      case Studio.Recording:
        return <RecordingStudio />;
      default:
        return <ImageStudio setApiKeyModalOpen={setIsKeyModalOpen} />;
    }
  };

  return (
    <div className="flex h-screen text-white font-sans overflow-hidden">
      <div className="absolute inset-0 z-[-2]">
        <Spline scene="https://prod.spline.design/TaI5RN1MUoRv-DVE/scene.splinecode" />
      </div>
      <div className="absolute inset-0 bg-black/10 z-[-1] pointer-events-none"></div>

      {isKeyModalOpen && <ApiKeyModal onKeySelected={handleKeySelected} />}
      <Sidebar activeStudio={activeStudio} setActiveStudio={setActiveStudio} />
      <main className="flex-1 overflow-hidden relative z-10">
        {renderStudio()}
      </main>
    </div>
  );
};

export default App;