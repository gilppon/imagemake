
import React from 'react';
import { X } from 'lucide-react';

interface LightboxProps {
  imageUrl: string | null;
  type?: string; // Added type to distinguish between image and video
  onClose: () => void;
}

const Lightbox: React.FC<LightboxProps> = ({ imageUrl, type, onClose }) => {
  if (!imageUrl) return null;

  const isVideo = type?.startsWith('video/');

  return (
    <div
      className="fixed inset-0 bg-black/90 backdrop-blur-xl flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div className="relative max-w-full max-h-full flex flex-col items-center justify-center">
        {isVideo ? (
            <video
                src={imageUrl}
                controls
                autoPlay
                className="max-w-full max-h-[90vh] rounded-lg shadow-2xl shadow-purple-500/20 outline-none"
                onClick={(e) => e.stopPropagation()}
            />
        ) : (
            <img
            src={imageUrl}
            alt="Lightbox view"
            className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl shadow-purple-500/20"
            onClick={(e) => e.stopPropagation()} // Prevent closing when clicking the image itself
            />
        )}
        
        <button
          onClick={onClose}
          className="absolute -top-12 right-0 md:-right-12 p-2 bg-gray-800/80 rounded-full text-white hover:bg-purple-600 transition-colors focus:outline-none focus:ring-2 focus:ring-purple-400"
          aria-label="Close view"
        >
          <X size={24} />
        </button>
      </div>
    </div>
  );
};

export default Lightbox;
