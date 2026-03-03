
import React from 'react';

interface ApiKeyModalProps {
  onKeySelected: () => void;
}

const ApiKeyModal: React.FC<ApiKeyModalProps> = ({ onKeySelected }) => {
  const handleSelectKey = async () => {
    if (window.aistudio && typeof window.aistudio.openSelectKey === 'function') {
      try {
        await window.aistudio.openSelectKey();
        onKeySelected();
      } catch (error) {
        console.error("Error opening API key selection:", error);
        alert("APIキーの選択中にエラーが発生しました。");
      }
    } else {
        alert("APIキー選択機能を利用できません。");
        onKeySelected();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-lg flex items-center justify-center z-50">
      <div className="bg-gray-900/80 border border-purple-500/50 rounded-2xl p-8 max-w-lg text-center shadow-2xl shadow-purple-500/20">
        <h1 className="text-3xl font-bold mb-4 text-purple-300">Creator Studio</h1>
        <p className="text-gray-300 mb-6">
          このアプリケーションのビデオ生成機能はVeoモデルを使用します。続行するにはAPIキーを選択する必要があります。
          <br /><br />
          The video generation features of this application use Veo models. You must select an API key to continue.
        </p>
        <button
          onClick={handleSelectKey}
          className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-6 rounded-lg transition-all duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-purple-400/50"
        >
          APIキーを選択 / Select API Key
        </button>
        <p className="mt-6 text-sm text-gray-400">
          APIキーの使用には費用が発生する場合があります。詳細は
          <a
            href="https://ai.google.dev/gemini-api/docs/billing"
            target="_blank"
            rel="noopener noreferrer"
            className="text-purple-400 hover:underline mx-1"
          >
            支払いに関するドキュメント
          </a>
          をご確認ください。
        </p>
      </div>
    </div>
  );
};

export default ApiKeyModal;
