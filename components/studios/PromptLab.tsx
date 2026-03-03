
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Chat } from '@google/genai';
import { ChatMessage, ChatSession, Attachment } from '../../types';
import useLocalStorage from '../../hooks/useLocalStorage';
import { createChat, sendMessageToChat, generateImage, editImage, uploadFileToGemini } from '../../services/geminiService';
import { getBlob, setBlob } from '../../services/dbService';
import { v4 as uuidv4 } from 'uuid';
import { Send, Loader2, Paperclip, Search, PlusCircle, Trash2, Download, Edit3, X, MessageSquare, Sparkles, Square, RotateCcw, Zap, Brain, PlayCircle, Video, CloudUpload } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import Lightbox from '../Lightbox';

const PromptLab: React.FC = () => {
    const [sessions, setSessions] = useLocalStorage<ChatSession[]>('chatSessions', []);
    const [activeSessionId, setActiveSessionId] = useLocalStorage<string | null>('activeChatSessionId', null);
    const [chat, setChat] = useState<Chat | null>(null);
    const [userInput, setUserInput] = useState('');
    const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [loadingState, setLoadingState] = useState<string>('');
    const [inputMode, setInputMode] = useState<'chat' | 'image'>('chat');
    const [aspectRatio, setAspectRatio] = useState('1:1');
    const [generatedImageUrls, setGeneratedImageUrls] = useState<Record<string, string>>({});
    const [attachmentUrls, setAttachmentUrls] = useState<Record<string, string>>({});
    const [lightboxData, setLightboxData] = useState<{ url: string, type: string } | null>(null);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const activeSession = sessions.find(s => s.id === activeSessionId);

    const createNewSession = () => {
        const newSession: ChatSession = { id: uuidv4(), name: `対話 ${new Date().toLocaleString()}`, model: 'gemini-2.5-flash', messages: [] };
        setSessions(prev => [newSession, ...prev]);
        setActiveSessionId(newSession.id);
    };

    const handleSendMessage = async () => {
        if (!activeSession || (userInput.trim() === '' && attachedFiles.length === 0)) return;
        const currentInput = userInput;
        const currentFiles = attachedFiles;
        setUserInput('');
        setAttachedFiles([]);
        const userMessage: ChatMessage = { role: 'user', text: currentInput, attachments: currentFiles.map(f => ({ url: URL.createObjectURL(f), type: f.type, name: f.name })) };
        const updatedMessages = [...activeSession.messages, userMessage];
        setSessions(prev => prev.map(s => s.id === activeSessionId ? { ...s, messages: updatedMessages } : s));

        setIsLoading(true);
        setLoadingState('生成中...');
        try {
            const res = await sendMessageToChat(chat!, [{ text: currentInput }]);
            const modelMessage: ChatMessage = { role: 'model', text: res.text || '返答を生成できませんでした。' };
            setSessions(prev => prev.map(s => s.id === activeSessionId ? { ...s, messages: [...updatedMessages, modelMessage] } : s));
        } catch (e) {
            console.error(e);
        } finally {
            setIsLoading(false);
            setLoadingState('');
        }
    };

    return (
        <div className="flex h-full bg-transparent backdrop-blur-sm">
            <div className="w-64 bg-black/40 p-3 border-r border-white/10 flex flex-col">
                <button onClick={createNewSession} className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 rounded-lg mb-3 flex items-center justify-center"><PlusCircle size={18} className="mr-2" /> 新しい対話</button>
                <div className="flex-grow overflow-y-auto space-y-1">
                    {sessions.map(s => <div key={s.id} onClick={() => setActiveSessionId(s.id)} className={`p-2 rounded text-sm cursor-pointer ${activeSessionId === s.id ? 'bg-purple-600/50' : 'hover:bg-white/10'}`}>{s.name}</div>)}
                </div>
            </div>
            <div className="flex-1 flex flex-col p-4 overflow-hidden">
                <div className="flex-1 overflow-y-auto space-y-4 mb-4">
                    {activeSession?.messages.map((msg, i) => (
                        <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`p-3 rounded-lg max-w-xl prose prose-invert prose-sm ${msg.role === 'user' ? 'bg-purple-800' : 'bg-gray-700'}`}>
                                <ReactMarkdown>{msg.text}</ReactMarkdown>
                            </div>
                        </div>
                    ))}
                    {isLoading && <div className="text-gray-400 text-xs animate-pulse">{loadingState}</div>}
                </div>
                <div className="relative mt-auto">
                    <textarea value={userInput} onChange={e => setUserInput(e.target.value)} placeholder="メッセージを入力してください..." rows={3} className="w-full bg-gray-700/80 p-3 rounded-lg border border-gray-600 pr-24" />
                    <button onClick={handleSendMessage} disabled={isLoading} className="absolute bottom-3 right-3 bg-purple-600 p-2 rounded-full text-white"><Send size={18} /></button>
                </div>
                <div className="flex gap-2 mt-2">
                    <button onClick={() => setInputMode('chat')} className={`px-3 py-1 text-xs rounded ${inputMode === 'chat' ? 'bg-purple-600' : 'bg-gray-800'}`}>チャット</button>
                    <button onClick={() => setInputMode('image')} className={`px-3 py-1 text-xs rounded ${inputMode === 'image' ? 'bg-purple-600' : 'bg-gray-800'}`}>画像生成</button>
                </div>
            </div>
        </div>
    );
};
export default PromptLab;
