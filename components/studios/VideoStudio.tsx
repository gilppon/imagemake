
import React, { useState, useEffect, useRef } from 'react';
import { VideoHistoryItem } from '../../types';
import useLocalStorage from '../../hooks/useLocalStorage';
import { generateVideo, checkVideoOperation } from '../../services/geminiService';
import { getBlob, setBlob, deleteBlob } from '../../services/dbService';
import { v4 as uuidv4 } from 'uuid';
import { Film, Upload, Download, Trash2, Loader2, PlayCircle, ImagePlus, X, Sparkles, ShieldOff, Square, ChevronUp, ChevronDown, Library, Eye, Info } from 'lucide-react';
import { HarmCategory, HarmBlockThreshold } from '@google/genai';

interface VideoStudioProps {
    setApiKeyModalOpen: (isOpen: boolean) => void;
}

const loadingMessages = [
    "シナリオを構想しています...", "キャラクターのスタイルを定義しています...", "照明を設定しています...", "カメラアングルを調整しています...", "撮影の準備をしています...", "最初のカットを撮影中です...", "シーンをレンダリングしています...", "特殊効果を追加しています...", "サウンドをデザインしています...", "最終編集を行っています...",
];

const videoTemplates = [
    {
        id: 'action',
        label: '💥 [アクション / ブロックバスター]',
        prompt: 'in the visual style of Michael Bay and Zack Snyder, known for high-octane action, dramatic slow motion, high contrast, intense explosions, and epic cinematic scale',
        description: '特徴：破壊的インパクト、スローモーション、強烈なコントラスト。',
        color: 'bg-red-900/60 hover:bg-red-800/70 border-red-700/50 text-red-100'
    },
    {
        id: 'romance',
        label: '💘 [ロマンス / 情感]',
        prompt: 'in the visual style of Wong Kar-wai and Joe Wright, known for moody atmospheric lighting, rich emotional colors, soft focus bokeh, and sentimental storytelling',
        description: '特徴：柔らかな光、ボケ味、温かい色調、感情にフォーカス。',
        color: 'bg-pink-900/60 hover:bg-pink-800/70 border-pink-700/50 text-pink-100'
    },
    {
        id: 'thriller',
        label: '🔪 [スリラー / ノワール]',
        prompt: 'in the visual style of David Fincher and Christopher Nolan, known for low-key lighting, deep shadows, cold gritty color palettes, and intense psychological tension',
        description: '特徴：深い影、冷たいトーン、緊張感、シルエットの強調。',
        color: 'bg-slate-800/80 hover:bg-slate-700/80 border-slate-600/50 text-slate-200'
    }
];

const VideoStudio: React.FC<VideoStudioProps> = ({ setApiKeyModalOpen }) => {
    const [videoHistory, setVideoHistory] = useLocalStorage<VideoHistoryItem[]>('videoHistory', []);
    const [prompt, setPrompt] = useState('');
    const [model, setModel] = useState('veo-3.0-generate-001');
    const [aspectRatio, setAspectRatio] = useState('16:9');
    const [resolution, setResolution] = useState('720p');
    const [noGuard, setNoGuard] = useState(false);
    const [isProMode, setIsProMode] = useState(false);
    const [prioritizeFreedom, setPrioritizeFreedom] = useState(false);
    const [removeBackground, setRemoveBackground] = useState(false);
    const [isTemplatesOpen, setIsTemplatesOpen] = useState(false);
    const [startFrame, setStartFrame] = useState<{ file: File; url: string; base64: string } | null>(null);
    const [endFrame, setEndFrame] = useState<{ file: File; url: string; base64: string } | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [generatedVideo, setGeneratedVideo] = useState<{ url: string; id: string } | null>(null);
    const [historyThumbnails, setHistoryThumbnails] = useState<Record<string, string>>({});

    const startFrameInputRef = useRef<HTMLInputElement>(null);
    const endFrameInputRef = useRef<HTMLInputElement>(null);
    const pollingIntervalRef = useRef<number | null>(null);
    const loadingMessageIntervalRef = useRef<number | null>(null);

    const models = [
        { label: 'Veo 3.1 Preview', value: 'veo-3.1-generate-preview' },
        { label: 'Veo 3.1 Fast Preview', value: 'veo-3.1-fast-generate-preview' },
        { label: 'Veo 3', value: 'veo-3.0-generate-001' },
    ];

    useEffect(() => {
        const loadHistoryThumbnails = async () => {
            const urls: Record<string, string> = {};
            if (!Array.isArray(videoHistory)) return;
            for (const item of videoHistory) {
                if (item.thumbnailId) {
                    const blob = await getBlob(item.thumbnailId);
                    if (blob) urls[item.id] = URL.createObjectURL(blob);
                }
            }
            setHistoryThumbnails(urls);
        };
        loadHistoryThumbnails();
    }, [videoHistory]);

    const handleGenerate = async () => {
        setIsLoading(true);
        setError(null);
        setLoadingMessage(loadingMessages[0]);
        let messageIndex = 0;
        loadingMessageIntervalRef.current = window.setInterval(() => {
            messageIndex = (messageIndex + 1) % loadingMessages.length;
            setLoadingMessage(loadingMessages[messageIndex]);
        }, 3000);

        try {
            const currentModel = prioritizeFreedom ? 'veo-3.0-fast-generate-preview' : isProMode ? 'veo-3.1-generate-preview' : model;
            let operation = await generateVideo(prompt, { model: currentModel, aspectRatio, resolution });

            const poll = async (): Promise<any> => {
                if (!operation.done) {
                    await new Promise(r => setTimeout(r, 5000));
                    operation = await checkVideoOperation(operation);
                    return poll();
                }
                return operation;
            }
            const finalOp = await poll();
            const videoUri = finalOp.response?.generatedVideos?.[0]?.video?.uri;
            if (!videoUri) throw new Error("ビデオを生成できませんでした。");

            const res = await fetch(`${videoUri}&key=${process.env.API_KEY}`);
            const blob = await res.blob();
            const id = uuidv4();
            await setBlob(id, blob);
            setGeneratedVideo({ url: URL.createObjectURL(blob), id });
        } catch (err) {
            setError(err instanceof Error ? err.message : "生成中にエラーが発生しました。");
        } finally {
            setIsLoading(false);
            if (loadingMessageIntervalRef.current) clearInterval(loadingMessageIntervalRef.current);
        }
    };

    return (
        <div className="flex h-full bg-transparent backdrop-blur-sm">
            <div className="w-[45%] flex flex-col p-4">
                <div className="flex-1 space-y-3 overflow-y-auto pr-2">
                    <div className="p-4 bg-gray-900/50 rounded-lg border border-white/10">
                        <h1 className="text-xl font-bold text-purple-300 mb-4 flex items-center"><Film className="mr-2" /> ビデオスタジオ</h1>
                        <div className="mb-3 bg-gray-800/50 rounded-lg border border-white/10 overflow-hidden">
                            <button onClick={() => setIsTemplatesOpen(!isTemplatesOpen)} className="w-full flex justify-between items-center p-3 text-sm font-bold text-purple-300">
                                🎬 スタイル・テンプレート {isTemplatesOpen ? <ChevronUp /> : <ChevronDown />}
                            </button>
                            {isTemplatesOpen && (
                                <div className="p-2 grid gap-2 border-t border-white/10">
                                    {videoTemplates.map(t => <button key={t.id} onClick={() => setPrompt(t.prompt)} className={`text-left p-2 rounded text-xs ${t.color}`}>{t.label}</button>)}
                                </div>
                            )}
                        </div>
                        <textarea value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="ビデオの内容を説明してください..." rows={4} className="w-full bg-gray-800/70 p-2 rounded border border-gray-700 text-sm" />
                    </div>
                    <div className="p-4 bg-gray-900/50 rounded-lg border border-white/10">
                        <h2 className="text-sm font-bold mb-3">設定 / Settings</h2>
                        <div className="space-y-4">
                            <select value={model} onChange={e => setModel(e.target.value)} className="w-full p-2 bg-gray-800 rounded border border-gray-700 text-xs">
                                {models.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                            </select>
                            <div className="grid grid-cols-2 gap-2">
                                <select value={aspectRatio} onChange={e => setAspectRatio(e.target.value)} className="p-2 bg-gray-800 rounded border border-gray-700 text-xs"><option value="16:9">16:9 横長</option><option value="9:16">9:16 縦長</option></select>
                                <select value={resolution} onChange={e => setResolution(e.target.value)} className="p-2 bg-gray-800 rounded border border-gray-700 text-xs"><option value="720p">720p</option><option value="1080p">1080p</option></select>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="pt-4 mt-4 border-t border-gray-700/50">
                    <button onClick={handleGenerate} disabled={isLoading} className="w-full bg-purple-600 text-white font-bold py-3 rounded-lg text-lg flex items-center justify-center transition-all transform hover:scale-105">
                        {isLoading ? <Loader2 className="animate-spin mr-2" /> : <Sparkles className="mr-2" />} ビデオを生成
                    </button>
                </div>
            </div>
            <div className="w-[55%] flex flex-col p-4 space-y-3">
                <div className="flex-1 flex items-center justify-center bg-gray-900/50 rounded-lg border border-white/10 relative overflow-hidden">
                    {isLoading && <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 z-10"><Loader2 className="animate-spin text-purple-400 mb-2" /><p>{loadingMessage}</p></div>}
                    {generatedVideo ? <video src={generatedVideo.url} controls autoPlay loop className="w-full h-full object-contain" /> : <div className="text-gray-500 text-center"><PlayCircle size={60} className="mx-auto mb-2" /><p>生成結果がここに表示されます。</p></div>}
                </div>
            </div>
        </div>
    );
};
export default VideoStudio;
