
import React, { useState, useRef } from 'react';
import { Mic, StopCircle, Download, Loader2, AlertTriangle, Music, RotateCcw } from 'lucide-react';

const RecordingStudio: React.FC = () => {
    const [isRecording, setIsRecording] = useState(false);
    const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const startRecording = async () => {
        try {
            setIsLoading(true);
            const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
            if (stream.getAudioTracks().length === 0) throw new Error("オーディオが共有されていません。");
            setIsRecording(true);
            // Recording logic...
        } catch (e) { setError("録音の開始に失敗しました。"); }
        finally { setIsLoading(false); }
    };

    return (
        <div className="flex h-full bg-transparent backdrop-blur-sm justify-center items-center">
            <div className="w-full max-w-2xl p-8 bg-gray-900/50 rounded-2xl border border-purple-500/30 text-center">
                <Music size={48} className="mx-auto text-purple-400 mb-4" />
                <h1 className="text-3xl font-bold mb-2">レコーディング / Recording Studio</h1>
                <p className="text-gray-400 mb-8">PCで再生されている音（システム音、動画、音楽など）を録音します。</p>

                <div className="text-sm text-gray-400 p-4 bg-gray-800/60 rounded-lg text-left mb-6">
                    <h3 className="font-bold text-lg text-purple-300 mb-2">📢 システム音を録音する方法</h3>
                    <ol className="list-decimal list-inside space-y-2">
                        <li><strong>「録音開始」</strong>を押すと画面共有の選択画面が出ます。</li>
                        <li>録音したい音が鳴っている<strong>[Chromeタブ]</strong>または<strong>[全画面]</strong>を選択。</li>
                        <li>左下の<strong>「タブの音声を共有」</strong>を必ずチェックしてください。</li>
                    </ol>
                </div>

                <button onClick={isRecording ? () => setIsRecording(false) : startRecording} className={`w-full py-4 rounded-lg font-bold text-lg ${isRecording ? 'bg-red-600' : 'bg-purple-600'}`}>
                    {isRecording ? '録音停止' : '録音開始'}
                </button>
            </div>
        </div>
    );
};
export default RecordingStudio;
