
import React, { useState, useEffect, useRef } from 'react';
import { AudioHistoryItem } from '../../types';
import useLocalStorage from '../../hooks/useLocalStorage';
import { generateSmartAudio } from '../../services/geminiService';
import { pcmToWavBlob } from '../../services/audioUtils';
import { getBlob, setBlob, deleteBlob } from '../../services/dbService';
import { Play, Loader2, Download, Trash2, Mic2, Sparkles, User } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

const AudioStudio: React.FC = () => {
  const [script, setScript] = useState('');
  const [audioHistory, setAudioHistory] = useLocalStorage<AudioHistoryItem[]>('audioHistory', []);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentAudio, setCurrentAudio] = useState<{ id: string; url: string } | null>(null);

  const handleGenerateAudio = async () => {
    if (!script.trim()) { setError("台詞を入力してください。"); return; }
    setIsLoading(true);
    try {
      const res = await generateSmartAudio(script);
      const data = res.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (data) {
        const blob = pcmToWavBlob(data);
        const url = URL.createObjectURL(blob);
        const id = uuidv4();
        await setBlob(id, blob);
        setAudioHistory([{ id, script, audioId: id }, ...audioHistory]);
        setCurrentAudio({ id, url });
      }
    } catch (e) { setError("生成に失敗しました。"); }
    finally { setIsLoading(false); }
  };

  return (
    <div className="flex h-full bg-transparent backdrop-blur-md">
      <div className="flex-1 p-6 flex flex-col">
        <h1 className="text-xl font-bold text-purple-300 mb-4 flex items-center"><Mic2 className="mr-2" /> オーディオスタジオ</h1>
        <div className="flex-1 bg-gray-800/50 p-4 rounded-xl border border-purple-500/30 flex flex-col mb-4">
          <label className="text-sm font-bold mb-2">台本入力 (Script)</label>
          <textarea value={script} onChange={e => setScript(e.target.value)} placeholder='台詞を引用符 " " で囲んで入力してください。例: 王様は言った。"皆、集まれ！"' className="flex-1 bg-gray-900/70 p-4 rounded border border-gray-600 text-lg resize-none" />
        </div>
        <button onClick={handleGenerateAudio} disabled={isLoading} className="w-full bg-purple-600 text-white font-bold py-4 rounded-xl text-xl flex items-center justify-center">
          {isLoading ? <Loader2 className="animate-spin mr-2" /> : <Sparkles className="mr-2" />} 音声を生成 (TTS)
        </button>
        {currentAudio && <audio src={currentAudio.url} controls className="w-full mt-4" />}
      </div>
      <div className="w-80 bg-black/40 p-4 border-l border-white/10 overflow-y-auto">
        <h2 className="text-lg font-bold mb-4 text-purple-300">履歴 / History</h2>
        {audioHistory.map(h => <div key={h.id} className="p-3 bg-gray-800 rounded mb-2 text-xs truncate">{h.script}</div>)}
      </div>
    </div>
  );
};
export default AudioStudio;
