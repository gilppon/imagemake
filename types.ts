
export enum Studio {
    Image = 'Image',
    Video = 'Video',
    PromptLab = 'PromptLab',
    Audio = 'Audio',
    Recording = 'Recording',
}

export type ImageMode = 'Generate' | 'Edit' | 'Variations' | 'Upscale' | 'Reference' | 'Outpaint';

export interface ImageHistoryItem {
    id: string;
    prompt: string;
    generatedImageId: string;
    originalImageId?: string;
    characterReferenceImageId?: string;
    backgroundReferenceImageId?: string;
    templateReferenceImageId?: string;
    settings: {
        mode: ImageMode;
        aspectRatio: string;
        activeCheatKeys: string[];
        noGuard: boolean;
        enhanceBackground: boolean;
        removeBackground: boolean;
        creativity: number;
        isProMode?: boolean;
        isInpaintMode?: boolean;
        imageResolution?: string;
    };
}

export interface VideoHistoryItem {
    id: string;
    prompt: string;
    videoId: string;
    thumbnailId?: string;
    settings: {
        model: string;
        aspectRatio: string;
        resolution: string;
        noGuard: boolean;
        isProMode?: boolean;
        prioritizeFreedom?: boolean;
        removeBackground?: boolean;
    };
}

export interface Attachment {
    url: string;
    type: string;
    name?: string;
    fileId?: string;
}

export interface ChatMessage {
    role: 'user' | 'model';
    text: string;
    imageUrls?: string[];
    attachments?: Attachment[];
    generatedImageId?: string;
    sources?: Array<{ title: string; uri: string }>;
}

export interface ChatSession {
    id: string;
    name: string;
    model?: string;
    messages: ChatMessage[];
}

export interface Speaker {
    name: string;
    delivery: string;
    dialogue: string;
    voice: string;
}

export interface AudioHistoryItem {
    id: string;
    script?: string;
    speakers?: [Speaker, Speaker];
    audioId: string;
}

export type CheatKeyCategory =
    | "監督スタイル (Director's Style)"
    | "カメラ＆レンズ (Camera & Lens)"
    | "芸術スタイル / メディア (Artistic Style / Medium)"
    | "漫画/アニメスタイル (Manga/Animation Style)"
    | "カートゥーン / ウェブトゥーン / グラフィックノベル (Cartoon / Webtoon)"
    | "フラッシュアニメスタイル (Flash Style)"
    | "ジャンル / テーマ (Genre / Theme)"
    | "キャラクタータイプ (Character Type)"
    | "体型＆外見 (Body Type & Appearance)"
    | "ヘアスタイル (Hairstyle)"
    | "ファッション＆衣装 (Fashion & Costume)"
    | "ディテール / 材質 (Subject Details / Material)"
    | "多人数＆群衆 (Multi-Character & Crowd)"
    | "環境 / 背景 (Environment / Background)"
    | "天気＆雰囲気 (Weather & Atmosphere)"
    | "表情＆アクション (Expression & Action)"
    | "ディテール＆リアリズム (Detail & Realism)"
    | "質感＆シェーディング (Texture & Shading)"
    | "照明＆時間 (Lighting & Time)"
    | "ショット＆構図 (Shot & Composition)";


export interface CheatKey {
    id: string;
    label: string;
    prompt: string;
    description: string;
    aspectRatioGroup?: '9:16' | '16:9' | '4:3' | '3:4';
}

export interface CheatKeyCategoryData {
    [category: string]: CheatKey[];
};

export interface ComboTip {
    id: string;
    title: string;
    description: string;
    keys: string[];
}

declare global {
    interface Window {
        aistudio: any;
    }
}
