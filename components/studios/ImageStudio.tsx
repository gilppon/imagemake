
import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { ImageHistoryItem, ImageMode, CheatKey, ComboTip } from '../../types';
import useLocalStorage from '../../hooks/useLocalStorage';
import { generateImage, editImage, generateImageWithImagen, variationsImage } from '../../services/geminiService';
import { getBlob, setBlob, deleteBlob } from '../../services/dbService';
import {
    comboTips,
    cheatKeysData,
    masterPromptTemplate,
    harupapaFlashPromptTemplate,
    closeupPromptTemplate,
    ruinCityWomanPrompt,
    backgroundFocusPromptTemplate,
    harupapaPhotoShootPrompt,
    harupapaPhotoShootZippedPrompt,
    harupapaPhotoShootZippedWongKarWaiPrompt,
    unrealMarketPrompt,
    unrealTavernPrompt,
    villeneuveDeakinsPrompt,
    rainyCafePrompt,
    blacksmithWatchPrompt,
    blacksmithSleepPrompt,
    pixarAnimationPrompt,
    winterStreetFashionPrompt,
    winterNightMoodPrompt,
    winterLuxuryFashionPrompt,
    goldenHourBeachPrompt,
    goldenHourCafePrompt,
    rainyWindowSidePrompt,
    goldenHourWindowFrontPrompt,
    snowyWindowFrontPrompt,
    survivorWhiteShirtPrompt,
    survivorVehiclePrompt,
    survivorScoutCapPrompt,
    christmasLivingRoomPrompt,
    baseAllInOnePrompt,
    baseAllInOneCuaronPrompt,
    outpaintAutumnParkPrompt,
    outpaintCafeConversationPrompt,
    pojangmachaPrompt
} from './ImageStudioData';
import Lightbox from '../Lightbox';
import { v4 as uuidv4 } from 'uuid';
import { Image as ImageIcon, Sparkles, Paperclip, Download, Trash2, Loader2, Wand2, RefreshCw, X, ChevronUp, ChevronDown, ShieldOff, Eye, Palmtree, Square, Info, User, Mountain, Paintbrush, LayoutTemplate, Target, Shield, Map as MapIcon, Crosshair, Camera, Library, Tent, Beer, Film, CloudRain, Hammer, Moon, Gamepad, Snowflake, ShoppingBag, Star, Sunset, Tv, Eraser, Truck, Coffee, Search, FileText, Scaling, Scan, ArrowUp, Layers } from 'lucide-react';
import { HarmCategory, HarmBlockThreshold, GenerateContentResponse } from '@google/genai';

interface ImageStudioProps {
    setApiKeyModalOpen: (isOpen: boolean) => void;
}

const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve((reader.result as string).split(',')[1]);
        reader.onerror = error => reject(error);
    });
};

const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            if (typeof reader.result === 'string') {
                resolve(reader.result.split(',')[1]);
            } else {
                reject(new Error('Failed to convert blob to base64'));
            }
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
};

const DEFAULT_PROMPT_TEMPLATE = `[対象: ], [外見: ], [衣装: ], [行動/ポーズ: ], [表情/感情: ],
8K UHD, CGI & VFX, Intricate Details, Insanely Detailed, Hyper-realistic face, Lifelike skin Texture, Unreal Engine 5, Octane Render, `;

export const ImageStudio: React.FC<ImageStudioProps> = ({ setApiKeyModalOpen }) => {
    const [historyItems, setHistoryItems] = useLocalStorage<ImageHistoryItem[]>('imageHistory', []);
    const [prompt, setPrompt] = useState(DEFAULT_PROMPT_TEMPLATE);
    const [negativePrompt, setNegativePrompt] = useState('');
    const [mode, setMode] = useState<ImageMode>('Generate');
    const [aspectRatio, setAspectRatio] = useState('9:16');
    const [imageResolution, setImageResolution] = useState('1K');
    const [activeCheatKeys, setActiveCheatKeys] = useState<string[]>([]);
    const [originalImage, setOriginalImage] = useState<{ file: File; url: string; id: string } | null>(null);
    const [characterReference, setCharacterReference] = useState<{ file: File; url: string; id: string } | null>(null);
    const [backgroundReference, setBackgroundReference] = useState<{ file: File; url: string; id: string } | null>(null);
    const [templateReference, setTemplateReference] = useState<{ file: File; url: string; id: string } | null>(null);
    const [generatedImage, setGeneratedImage] = useState<{ url: string; id: string } | null>(null);
    const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [historyImages, setHistoryImages] = useState<Record<string, string>>({});
    const [noGuard, setNoGuard] = useState(false);
    const [enhanceBackground, setEnhanceBackground] = useState(false);
    const [removeBackground, setRemoveBackground] = useState(false);
    const [isProMode, setIsProMode] = useState(false);
    const [isInpaintMode, setIsInpaintMode] = useState(false);
    const [brushSize, setBrushSize] = useState(30);
    const [cheatKeySearch, setCheatKeySearch] = useState('');
    const [showMoveObjectGuide, setShowMoveObjectGuide] = useState(false);
    const [isSignatureCollectionsOpen, setIsSignatureCollectionsOpen] = useState(false);
    const [isBaseTemplatesOpen, setIsBaseTemplatesOpen] = useState(false);
    const [isOutpaintTemplatesOpen, setIsOutpaintTemplatesOpen] = useState(false);
    const [isCheatKeysOpen, setIsCheatKeysOpen] = useState(true);
    const [isHistoryOpen, setIsHistoryOpen] = useState(true);
    const [changeIntensity, setChangeIntensity] = useState(0.5);
    const [expandedCategories, setExpandedCategories] = useState<string[]>([]);

    const flatCheatKeyMap = useMemo(() => {
        const map = new Map<string, CheatKey>();
        Object.values(cheatKeysData).flat().forEach(key => {
            map.set(key.id, key);
        });
        return map;
    }, []);

    useEffect(() => {
        const urls: Record<string, string> = {};
        const loadHistoryImages = async () => {
            if (!Array.isArray(historyItems)) return;
            for (const item of historyItems) {
                if (item.generatedImageId) {
                    try {
                        const blob = await getBlob(item.generatedImageId);
                        if (blob) {
                            urls[item.id] = URL.createObjectURL(blob);
                        }
                    } catch (e) { console.error(`Failed to load history image ${item.generatedImageId}`, e); }
                }
            }
            setHistoryImages(urls);
        };
        loadHistoryImages();

        return () => {
            Object.values(urls).forEach(URL.revokeObjectURL);
        };
    }, [historyItems]);

    useEffect(() => {
        if (mode !== 'Edit') {
            setIsInpaintMode(false);
        }
    }, [mode]);

    useEffect(() => {
        if (mode === 'Edit' && isInpaintMode && originalImage) {
            setupInpaintCanvas(originalImage.url);
        }
    }, [mode, isInpaintMode, originalImage]);

    const setupInpaintCanvas = (imageUrl: string) => {
        const displayCanvas = displayCanvasRef.current;
        const maskCanvas = maskCanvasRef.current;
        if (!displayCanvas || !maskCanvas) return;

        const dpr = window.devicePixelRatio || 1;
        const image = new Image();
        image.crossOrigin = "anonymous";
        image.src = imageUrl;
        image.onload = () => {
            requestAnimationFrame(() => {
                const container = displayCanvas.parentElement;
                if (!container) return;

                const containerWidth = container.clientWidth;
                const containerHeight = container.clientHeight;

                if (containerWidth === 0 || containerHeight === 0) return;

                const imageAspectRatio = image.width / image.height;
                const containerAspectRatio = containerWidth / containerHeight;

                let canvasWidth, canvasHeight;
                if (imageAspectRatio > containerAspectRatio) {
                    canvasWidth = containerWidth;
                    canvasHeight = containerWidth / imageAspectRatio;
                } else {
                    canvasHeight = containerHeight;
                    canvasWidth = containerHeight * imageAspectRatio;
                }

                [displayCanvas, maskCanvas].forEach(canvas => {
                    canvas.style.width = `${canvasWidth}px`;
                    canvas.style.height = `${canvasHeight}px`;
                    canvas.width = canvasWidth * dpr;
                    canvas.height = canvasHeight * dpr;
                    const ctx = canvas.getContext('2d');
                    ctx?.scale(dpr, dpr);
                });

                const displayCtx = displayCanvas.getContext('2d');
                displayCtx?.drawImage(image, 0, 0, canvasWidth, canvasHeight);

                const maskCtx = maskCanvas.getContext('2d');
                if (maskCtx) {
                    maskCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
                }
            });
        };
    };

    const getCanvasCoordinates = (e: React.MouseEvent) => {
        const canvas = maskCanvasRef.current;
        if (!canvas) return null;
        const rect = canvas.getBoundingClientRect();
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
    };

    const startDrawing = (e: React.MouseEvent) => {
        if (mode !== 'Edit' || !isInpaintMode) return;
        isDrawingRef.current = true;
        const coords = getCanvasCoordinates(e);
        if (coords) lastPositionRef.current = coords;
        draw(e);
    };

    const draw = (e: React.MouseEvent) => {
        if (!isDrawingRef.current || mode !== 'Edit' || !isInpaintMode) return;
        const canvas = maskCanvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;

        const coords = getCanvasCoordinates(e);
        if (!coords || !lastPositionRef.current) return;

        ctx.beginPath();
        ctx.moveTo(lastPositionRef.current.x, lastPositionRef.current.y);
        ctx.lineTo(coords.x, coords.y);
        ctx.strokeStyle = 'rgba(255, 0, 0, 0.5)';
        ctx.lineWidth = brushSize;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();

        lastPositionRef.current = coords;
    };

    const stopDrawing = () => {
        isDrawingRef.current = false;
        lastPositionRef.current = null;
    };

    const handleImageUpload = useCallback(async (file: File | null, type: 'original' | 'character' | 'background' | 'template') => {
        if (!file) return;

        const imageId = uuidv4();
        await setBlob(imageId, file);
        const imageUrl = URL.createObjectURL(file);
        const imageState = { file, url: imageUrl, id: imageId };

        const isNewImageBasedMode = ['Edit', 'Variations', 'Reference', 'Outpaint'].includes(mode) && (type === 'original' || type === 'character');
        if (isNewImageBasedMode) {
            if (type === 'original') {
                if (mode === 'Outpaint') {
                    setPrompt('元の画像に合わせて背景をシームレスに拡張してください。高解像度、8k。');
                } else {
                    setPrompt('');
                }
                setNegativePrompt('');
                setActiveCheatKeys([]);
                setEnhanceBackground(false);
                setRemoveBackground(false);
            }
        }

        switch (type) {
            case 'original':
                setOriginalImage(imageState);
                setGeneratedImage(null);
                break;
            case 'character':
                setCharacterReference(imageState);
                break;
            case 'background':
                setBackgroundReference(imageState);
                break;
            case 'template':
                setTemplateReference(imageState);
                break;
        }
    }, [mode]);

    const prepareOutpaintingData = async (imageUrl: string, targetAspectRatio: string): Promise<{ imagePart: any, maskPart: any }> => {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = "anonymous";
            img.onload = async () => {
                const [targetW, targetH] = targetAspectRatio.split(':').map(Number);
                const targetRatio = targetW / targetH;
                const originalRatio = img.width / img.height;

                let newWidth, newHeight;
                if (targetRatio > originalRatio) {
                    newHeight = img.height;
                    newWidth = img.height * targetRatio;
                } else {
                    newWidth = img.width;
                    newHeight = img.width / targetRatio;
                }

                const canvas = document.createElement('canvas');
                canvas.width = newWidth;
                canvas.height = newHeight;
                const ctx = canvas.getContext('2d');
                if (!ctx) return reject(new Error("Failed to get context"));

                ctx.clearRect(0, 0, newWidth, newHeight);
                const x = (newWidth - img.width) / 2;
                const y = (newHeight - img.height) / 2;

                ctx.drawImage(img, x, y);
                const imageBase64 = canvas.toDataURL('image/png').split(',')[1];

                ctx.globalCompositeOperation = 'source-over';
                ctx.fillStyle = 'white';
                ctx.fillRect(0, 0, newWidth, newHeight);
                ctx.fillStyle = 'black';
                ctx.fillRect(x, y, img.width, img.height);

                const maskBase64 = canvas.toDataURL('image/png').split(',')[1];

                resolve({
                    imagePart: { inlineData: { data: imageBase64, mimeType: 'image/png' } },
                    maskPart: { inlineData: { data: maskBase64, mimeType: 'image/png' } }
                });
            };
            img.onerror = reject;
            img.src = imageUrl;
        });
    };

    const handleGenerate = async () => {
        setIsLoading(true);
        setError(null);
        setGeneratedImage(null);

        let finalPrompt = "";
        let currentModel: string;

        const modeMap: Record<ImageMode, string> = {
            'Generate': isProMode ? 'imagen-4.0-generate-001' : 'gemini-2.5-flash-image',
            'Outpaint': 'gemini-3-pro-image-preview',
            'Edit': isProMode ? 'gemini-3-pro-image-preview' : 'gemini-2.5-flash-image',
            'Variations': isProMode ? 'gemini-3-pro-image-preview' : 'gemini-2.5-flash-image',
            'Upscale': isProMode ? 'gemini-3-pro-image-preview' : 'gemini-2.5-flash-image',
            'Reference': isProMode ? 'gemini-3-pro-image-preview' : 'gemini-2.5-flash-image'
        };
        currentModel = modeMap[mode];

        if (currentModel === 'gemini-3-pro-image-preview' || currentModel === 'imagen-4.0-generate-001') {
            if (window.aistudio && typeof window.aistudio.hasSelectedApiKey === 'function') {
                try {
                    const hasKey = await window.aistudio.hasSelectedApiKey();
                    if (!hasKey) {
                        setApiKeyModalOpen(true);
                        throw new Error("プロモデルを使用するにはAPIキーを選択する必要があります。");
                    }
                } catch (error) {
                    console.error("Error checking for API key:", error);
                    setApiKeyModalOpen(true);
                    throw new Error("APIキーの確認中にエラーが発生しました。");
                }
            }
        }

        if (negativePrompt.trim() && currentModel !== 'imagen-4.0-generate-001' && mode !== 'Outpaint') {
            finalPrompt += `(DO NOT INCLUDE: ${negativePrompt.trim()}. Ensure these elements do not appear in the image.) `;
        }
        finalPrompt += prompt;

        try {
            if (enhanceBackground) finalPrompt += ', stunning background, masterpiece background, detailed environment';
            if (removeBackground && mode !== 'Outpaint' && currentModel !== 'imagen-4.0-generate-001') finalPrompt += ", remove the background, transparent background, alpha channel";

            const safetySettings = noGuard ? [{ category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE }, { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE }, { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE }, { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE }] : undefined;

            let response: GenerateContentResponse | any;
            let originalImageId: string | undefined = undefined;
            let characterReferenceImageId: string | undefined = undefined;
            let backgroundReferenceImageId: string | undefined = undefined;
            let templateReferenceImageId: string | undefined = undefined;

            if (mode === 'Outpaint' && originalImage) {
                const { imagePart, maskPart } = await prepareOutpaintingData(originalImage.url, aspectRatio);
                originalImageId = originalImage.id;
                finalPrompt += " (Seamlessly fill the empty background space to match the original image. High resolution, realistic texture, no artifacts.)";

                let refImagePart: { inlineData: { data: string, mimeType: string } } | undefined = undefined;
                if (characterReference) {
                    const refBase64 = await fileToBase64(characterReference.file);
                    refImagePart = { inlineData: { data: refBase64, mimeType: characterReference.file.type } };
                    characterReferenceImageId = characterReference.id;
                    finalPrompt += " (Use the provided reference image to maintain character consistency and style in the extended area.)";
                }

                const configForOutpaint = { imageConfig: { aspectRatio: aspectRatio, imageSize: imageResolution } };
                response = await editImage(finalPrompt, imagePart, configForOutpaint, safetySettings, refImagePart, maskPart, currentModel);
            }
            else if (currentModel === 'imagen-4.0-generate-001') {
                response = await generateImageWithImagen(finalPrompt, negativePrompt, { aspectRatio }, safetySettings);
            } else {
                const imageParts: { inlineData: { data: string, mimeType: string } }[] = [];

                if (mode === 'Reference') {
                    if (characterReference) {
                        const charBase64 = await fileToBase64(characterReference.file);
                        imageParts.push({ inlineData: { data: charBase64, mimeType: characterReference.file.type } });
                        characterReferenceImageId = characterReference.id;
                    }
                    if (backgroundReference) {
                        const bgBase64 = await fileToBase64(backgroundReference.file);
                        imageParts.push({ inlineData: { data: bgBase64, mimeType: backgroundReference.file.type } });
                        backgroundReferenceImageId = backgroundReference.id;
                    }
                    if (templateReference) {
                        const templateBase64 = await fileToBase64(templateReference.file);
                        imageParts.push({ inlineData: { data: templateBase64, mimeType: templateReference.file.type } });
                        templateReferenceImageId = templateReference.id;
                    }

                    if (characterReference && backgroundReference && templateReference) {
                        finalPrompt = `The final image must be a composition. The main scene is described by the user prompt: "${prompt}". This scene must feature a character whose appearance is strictly based on the **first reference image**, and a background environment strictly based on the **second reference image**. Crucially, this entire generated scene must be perfectly composited within the frame and layout of the **third reference image**, which acts as a template.`;
                    } else if (characterReference && backgroundReference) {
                        finalPrompt = `Use the first image as a reference for the character's appearance, and the second image for the background environment. Prompt: "${finalPrompt}"`;
                    } else if (characterReference) {
                        finalPrompt = `Use the provided image as a strict reference for the character's appearance. Prompt: "${finalPrompt}"`;
                    }
                    response = await generateImage(finalPrompt, { aspectRatio }, safetySettings, imageParts, currentModel);
                }
                else if ((mode === 'Edit' || mode === 'Variations' || mode === 'Upscale') && originalImage) {
                    const base64 = await fileToBase64(originalImage.file);
                    const imagePart = { inlineData: { data: base64, mimeType: originalImage.file.type } };
                    originalImageId = originalImage.id;

                    if (mode === 'Edit' && isInpaintMode) {
                        const maskCanvas = maskCanvasRef.current;
                        if (!maskCanvas) throw new Error("Mask canvas is not available.");
                        const processedMaskCanvas = document.createElement('canvas');
                        processedMaskCanvas.width = maskCanvas.width;
                        processedMaskCanvas.height = maskCanvas.height;
                        const pCtx = processedMaskCanvas.getContext('2d');
                        if (!pCtx) throw new Error("Failed to create processing canvas");
                        const imgData = maskCanvas.getContext('2d')?.getImageData(0, 0, maskCanvas.width, maskCanvas.height);
                        if (imgData) {
                            const data = imgData.data;
                            for (let i = 0; i < data.length; i += 4) {
                                if (data[i + 3] > 0) {
                                    data[i] = 255; data[i + 1] = 255; data[i + 2] = 255; data[i + 3] = 255;
                                } else {
                                    data[i + 3] = 0;
                                }
                            }
                            pCtx.putImageData(imgData, 0, 0);
                        }
                        const maskBlob = await new Promise<Blob | null>(resolve => processedMaskCanvas.toBlob(resolve, 'image/png'));
                        if (!maskBlob) throw new Error("Failed to create mask blob.");
                        const maskBase64 = await blobToBase64(maskBlob);
                        const maskPart = { inlineData: { data: maskBase64, mimeType: 'image/png' } };
                        finalPrompt = `The second image is a mask. Only modify the area where the mask is white. Do not change the rest of the image. Prompt: "${prompt}"`;
                        response = await editImage(finalPrompt, imagePart, { aspectRatio }, safetySettings, undefined, maskPart, currentModel);
                    } else if (mode === 'Variations') {
                        response = await variationsImage(finalPrompt, imagePart, { aspectRatio }, safetySettings, currentModel);
                    }
                    else {
                        if (mode === 'Edit' && changeIntensity > 0.7) finalPrompt += " (Transformation Strength: High)";
                        else if (mode === 'Edit' && changeIntensity < 0.3) finalPrompt += " (Transformation Strength: Low)";
                        response = await editImage(finalPrompt, imagePart, { aspectRatio }, safetySettings, undefined, undefined, currentModel);
                    }
                }
                else {
                    response = await generateImage(finalPrompt, { aspectRatio }, safetySettings, undefined, currentModel);
                }
            }

            let imagePartData: { data: string, mimeType: string } | undefined | null = null;
            if (response && 'generatedImages' in response) {
                if (response.generatedImages && response.generatedImages.length > 0) {
                    const generatedImage = response.generatedImages[0];
                    if (generatedImage?.image?.imageBytes) {
                        imagePartData = { data: generatedImage.image.imageBytes, mimeType: 'image/png' };
                    }
                }
            } else if (response) {
                imagePartData = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData)?.inlineData;
            }

            if (!imagePartData?.data) {
                throw new Error(`画像の生成が安全ポリシーなどの理由で遮断されたか、失敗しました。プロンプトを修正するか、ガード解除を確認してください。`);
            }

            const imageBlob = await fetch(`data:${imagePartData.mimeType};base64,${imagePartData.data}`).then(res => res.blob());
            const imageId = uuidv4();
            await setBlob(imageId, imageBlob);

            const newHistoryItem: ImageHistoryItem = {
                id: uuidv4(),
                prompt: prompt,
                generatedImageId: imageId,
                originalImageId,
                characterReferenceImageId,
                backgroundReferenceImageId,
                templateReferenceImageId,
                settings: {
                    mode, aspectRatio, activeCheatKeys, noGuard, enhanceBackground, removeBackground, creativity: changeIntensity, isProMode, isInpaintMode,
                    imageResolution
                },
            };
            setHistoryItems(prev => [newHistoryItem, ...(Array.isArray(prev) ? prev : [])].slice(0, 50));
            const url = URL.createObjectURL(imageBlob);
            setGeneratedImage({ url, id: imageId });

        } catch (err) {
            console.error(err);
            setError(err instanceof Error ? err.message : "未知のエラーが発生しました。");
        } finally {
            setIsLoading(false);
        }
    };

    const loadFromHistory = async (item: ImageHistoryItem) => {
        setPrompt(item.prompt);
        setMode(item.settings.mode);
        setAspectRatio(item.settings.aspectRatio);
        setImageResolution(item.settings.imageResolution ?? '1K');
        setActiveCheatKeys(item.settings.activeCheatKeys);
        setNoGuard(item.settings.noGuard);
        setEnhanceBackground(item.settings.enhanceBackground);
        setRemoveBackground(item.settings.removeBackground);
        setIsProMode(item.settings.isProMode ?? false);
        setIsInpaintMode(item.settings.isInpaintMode ?? false);
        setChangeIntensity(item.settings.creativity ?? 0.5);
        if (generatedImage?.url) URL.revokeObjectURL(generatedImage.url);
        const loadImage = async (id: string | undefined, setter: Function) => {
            if (id) {
                const blob = await getBlob(id);
                if (blob) {
                    const file = new File([blob], `history_image_${id}`, { type: blob.type });
                    setter({ file, url: URL.createObjectURL(blob), id });
                    return;
                }
            }
            setter(null);
        };
        await loadImage(item.originalImageId, setOriginalImage);
        await loadImage(item.characterReferenceImageId, setCharacterReference);
        await loadImage(item.backgroundReferenceImageId, setBackgroundReference);
        await loadImage(item.templateReferenceImageId, setTemplateReference);
        await loadImage(item.generatedImageId, (img: any) => setGeneratedImage(img ? { url: img.url, id: img.id } : null));
    };

    const deleteFromHistory = async (id: string) => {
        if (!Array.isArray(historyItems)) return;
        const itemToDelete = historyItems.find(item => item.id === id);
        if (itemToDelete) {
            await deleteBlob(itemToDelete.generatedImageId);
            if (itemToDelete.originalImageId) await deleteBlob(itemToDelete.originalImageId);
            if (itemToDelete.characterReferenceImageId) await deleteBlob(itemToDelete.characterReferenceImageId);
            if (itemToDelete.backgroundReferenceImageId) await deleteBlob(itemToDelete.backgroundReferenceImageId);
            if (itemToDelete.templateReferenceImageId) await deleteBlob(itemToDelete.templateReferenceImageId);
        }
        setHistoryItems(prev => (Array.isArray(prev) ? prev.filter(item => item.id !== id) : []));
    };

    const toggleCheatKey = (id: string) => {
        const keyData = flatCheatKeyMap.get(id);
        if (!keyData) return;
        const keyPrompt = keyData.prompt.trim();
        const isActive = activeCheatKeys.includes(id);
        let newActiveKeys = [...activeCheatKeys];
        let newPrompt = prompt;
        if (isActive) {
            newActiveKeys = newActiveKeys.filter(k => k !== id);
            newPrompt = prompt.replace(keyPrompt, '');
            newPrompt = newPrompt.split(',').map(p => p.trim()).filter(p => p).join(', ');
        } else {
            if (keyData.aspectRatioGroup) {
                const otherCameraKeyId = newActiveKeys.find(activeId => flatCheatKeyMap.get(activeId)?.aspectRatioGroup);
                if (otherCameraKeyId) {
                    const otherCameraKeyData = flatCheatKeyMap.get(otherCameraKeyId);
                    newActiveKeys = newActiveKeys.filter(k => k !== otherCameraKeyId);
                    if (otherCameraKeyData) {
                        newPrompt = newPrompt.replace(otherCameraKeyData.prompt.trim(), '').split(',').map(p => p.trim()).filter(p => p).join(', ');
                    }
                }
                setAspectRatio(keyData.aspectRatioGroup);
            }
            newActiveKeys.push(id);
            newPrompt = newPrompt.trim() ? `${newPrompt.trim()}, ${keyPrompt}` : keyPrompt;
        }
        setActiveCheatKeys(newActiveKeys);
        setPrompt(newPrompt);
    };

    const togglePromptTemplate = (templateContent: string) => {
        if (prompt.includes(templateContent)) {
            setPrompt(prev => prev.replace(templateContent, '').replace(/,\s*$/, '').trim());
        } else {
            setPrompt(prev => {
                const separator = prev.trim().length > 0 ? ', ' : '';
                return prev.trim() + separator + templateContent;
            });
        }
    };

    const filteredCheatKeys = useMemo(() => {
        if (!cheatKeySearch) return cheatKeysData;
        const lowerCaseSearch = cheatKeySearch.toLowerCase();
        const filtered: typeof cheatKeysData = {};
        for (const category in cheatKeysData) {
            const keys = cheatKeysData[category as keyof typeof cheatKeysData].filter(
                key => key.label.toLowerCase().includes(lowerCaseSearch) || key.description.toLowerCase().includes(lowerCaseSearch)
            );
            if (keys.length > 0) filtered[category] = keys;
        }
        return filtered;
    }, [cheatKeySearch]);

    const toggleCategory = (category: string) => {
        setExpandedCategories(prev => prev.includes(category) ? prev.filter(c => c !== category) : [...prev, category]);
    };

    const fileInputRef = useRef<HTMLInputElement>(null);
    const characterRefInputRef = useRef<HTMLInputElement>(null);
    const backgroundRefInputRef = useRef<HTMLInputElement>(null);
    const templateRefInputRef = useRef<HTMLInputElement>(null);
    const displayCanvasRef = useRef<HTMLCanvasElement>(null);
    const maskCanvasRef = useRef<HTMLCanvasElement>(null);
    const isDrawingRef = useRef(false);
    const lastPositionRef = useRef<{ x: number; y: number } | null>(null);

    return (
        <div className="flex h-full bg-transparent backdrop-blur-sm">
            <Lightbox imageUrl={lightboxImageUrl} onClose={() => setLightboxImageUrl(null)} />
            {showMoveObjectGuide && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-lg flex items-center justify-center z-50 p-4" onClick={() => setShowMoveObjectGuide(false)}>
                    <div className="bg-gray-900/80 border border-purple-500/50 rounded-2xl p-8 max-w-2xl text-left shadow-2xl shadow-purple-500/20" onClick={e => e.stopPropagation()}>
                        <h2 className="text-2xl font-bold mb-4 text-purple-300 flex items-center"><Paintbrush className="mr-3" /> オブジェクト移動ガイド / Move Object Guide</h2>
                        <p className="text-gray-300 mb-4">
                            「インペイント」モードは画像の一部だけを修正する強力な機能です。以下の手順で画像内のオブジェクトを好きな場所に移動させてみてください。
                        </p>
                        <ol className="list-decimal list-inside space-y-3 text-gray-200">
                            <li><span className="font-semibold">領域指定:</span> ブラシを使用して、オブジェクトを<strong className="text-yellow-300">移動させたい新しい位置</strong>を塗ってください。（元の場所ではありません！）</li>
                            <li><span className="font-semibold">プロンプト作成:</span> 塗った領域に<strong className="text-yellow-300">何が表示されるべきか</strong>を具体的に描写してください。<br />（例：「テディベアのパーカーを着た少女がここに座っている」）</li>
                            <li><span className="font-semibold">生成:</span> 生成ボタンを押して魔法を確認してください。AIが指定された領域のみを描画します。</li>
                        </ol>
                        <button onClick={() => setShowMoveObjectGuide(false)} className="mt-6 w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-4 rounded-lg transition-all">了解しました！ / Got it!</button>
                    </div>
                </div>
            )}

            <div className="w-[45%] flex flex-col p-4 space-y-3 overflow-hidden">
                <div className="flex-none grid grid-cols-3 sm:grid-cols-6 gap-2 bg-gray-900/50 p-2 rounded-lg border border-white/10">
                    {(['Generate', 'Edit', 'Variations', 'Upscale', 'Reference', 'Outpaint'] as ImageMode[]).map(m =>
                        <button key={m} onClick={() => setMode(m)} className={`px-1 py-2 text-xs sm:text-sm font-semibold rounded-md transition-all flex flex-col items-center justify-center ${mode === m ? 'bg-purple-600 text-white shadow-lg' : 'bg-gray-700/50 hover:bg-gray-600/50'}`}>
                            {m === 'Outpaint' && <Scaling size={16} className="mb-1" />}
                            {m === 'Generate' && <Wand2 size={16} className="mb-1" />}
                            {m === 'Edit' && <Paintbrush size={16} className="mb-1" />}
                            {m === 'Variations' && <Scan size={16} className="mb-1" />}
                            {m === 'Upscale' && <ArrowUp size={16} className="mb-1" />}
                            {m === 'Reference' && <Library size={16} className="mb-1" />}
                            {m === 'Generate' ? '生成' : m === 'Edit' ? '編集' : m === 'Variations' ? '変形' : m === 'Upscale' ? '拡大' : m === 'Reference' ? '参照' : '拡張'}
                        </button>
                    )}
                </div>

                <div className="flex-1 flex flex-col space-y-3 overflow-y-auto pr-2 -mr-2">
                    <div className="p-4 bg-gray-900/50 rounded-lg border border-white/10">
                        <div className="mb-3 bg-gray-800/50 rounded-lg border border-white/10 overflow-hidden">
                            <button
                                onClick={() => setIsSignatureCollectionsOpen(!isSignatureCollectionsOpen)}
                                className="w-full flex justify-between items-center p-3 text-md font-bold text-purple-300 hover:bg-white/5 transition-colors"
                            >
                                <div className="flex items-center">
                                    <Library className="mr-2" size={18} />
                                    <span>シグネチャー・コレクション / Signature Collections</span>
                                </div>
                                {isSignatureCollectionsOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                            </button>
                            {isSignatureCollectionsOpen && (
                                <div className="p-3 grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-white/10">
                                    <button onClick={() => setPrompt(masterPromptTemplate)} className="w-full bg-purple-700/80 hover:bg-purple-600/80 border border-purple-500/50 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center text-xs transition-all transform hover:scale-105">Unreal Engine 5 ジオラマ</button>
                                    <button onClick={() => setPrompt(harupapaFlashPromptTemplate)} className="w-full bg-teal-700/80 hover:bg-teal-600/80 border border-teal-500/50 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center text-xs transition-all transform hover:scale-105">フラッシュアニメ作品</button>
                                    <button onClick={() => setPrompt(closeupPromptTemplate)} className="w-full bg-blue-700/80 hover:bg-blue-600/80 border border-blue-500/50 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center text-xs transition-all transform hover:scale-105">人物クローズアップ</button>
                                    <button onClick={() => setPrompt(ruinCityWomanPrompt)} className="w-full bg-zinc-700/80 hover:bg-zinc-600/80 border border-zinc-500/50 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center text-xs transition-all transform hover:scale-105">廃墟都市の女戦士</button>
                                </div>
                            )}
                        </div>

                        <div className="mb-3 bg-gray-800/50 rounded-lg border border-white/10 overflow-hidden">
                            <button
                                onClick={() => setIsBaseTemplatesOpen(!isBaseTemplatesOpen)}
                                className="w-full flex justify-between items-center p-3 text-md font-bold text-gray-300 hover:bg-white/5 transition-colors"
                            >
                                <div className="flex items-center">
                                    <FileText className="mr-2" size={18} />
                                    <span>📝 基本テンプレート / Base Templates</span>
                                </div>
                                {isBaseTemplatesOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                            </button>
                            {isBaseTemplatesOpen && (
                                <div className="p-3 border-t border-white/10 flex flex-col gap-2">
                                    <button onClick={() => togglePromptTemplate(baseAllInOnePrompt)} className="w-full bg-gray-700/80 hover:bg-gray-600/80 border border-gray-500/50 text-white font-bold py-2 px-4 rounded-lg text-xs">オールインワン基本プロンプト</button>
                                    <button onClick={() => togglePromptTemplate(pojangmachaPrompt)} className="w-full bg-gray-700/80 hover:bg-gray-600/80 border border-gray-500/50 text-white font-bold py-2 px-4 rounded-lg text-xs">屋台シーン・テンプレート</button>
                                </div>
                            )}
                        </div>

                        <textarea value={prompt} onChange={e => setPrompt(e.target.value)} placeholder={mode === 'Edit' && isInpaintMode ? "マスク領域に生成する対象を詳しく描写してください" : "プロンプトを入力..."} rows={6} className="w-full bg-gray-800/70 p-2 rounded-md border border-gray-700" />
                        {mode !== 'Outpaint' && <textarea value={negativePrompt} onChange={e => setNegativePrompt(e.target.value)} placeholder="除外したい要素（例: blurry, ugly, extra limbs）..." rows={1} className="w-full bg-gray-800/70 p-2 mt-2 rounded-md border border-gray-700" />}
                    </div>

                    {(mode !== 'Generate') && (
                        <div className="p-4 bg-gray-900/50 rounded-lg border border-white/10">
                            {mode === 'Reference' ? (
                                <div className="grid grid-cols-3 gap-3">
                                    <div onClick={() => characterRefInputRef.current?.click()} className="cursor-pointer h-28 bg-gray-800/70 rounded-lg flex flex-col items-center justify-center border-2 border-dashed border-gray-600 hover:border-purple-500 transition-colors relative group">
                                        <input type="file" ref={characterRefInputRef} className="hidden" onChange={e => handleImageUpload(e.target.files?.[0] || null, 'character')} accept="image/*" />
                                        {characterReference ? <img src={characterReference.url} className="h-full w-full object-contain p-1 rounded" /> : <><User className="mb-1 text-gray-400" /><p className="text-[10px] text-center text-gray-400">人物参照<br />Character Ref</p></>}
                                    </div>
                                    <div onClick={() => backgroundRefInputRef.current?.click()} className="cursor-pointer h-28 bg-gray-800/70 rounded-lg flex flex-col items-center justify-center border-2 border-dashed border-gray-600 hover:border-purple-500 transition-colors relative group">
                                        <input type="file" ref={backgroundRefInputRef} className="hidden" onChange={e => handleImageUpload(e.target.files?.[0] || null, 'background')} accept="image/*" />
                                        {backgroundReference ? <img src={backgroundReference.url} className="h-full w-full object-contain p-1 rounded" /> : <><Mountain className="mb-1 text-gray-400" /><p className="text-[10px] text-center text-gray-400">背景参照<br />Background Ref</p></>}
                                    </div>
                                    <div onClick={() => templateRefInputRef.current?.click()} className="cursor-pointer h-28 bg-gray-800/70 rounded-lg flex flex-col items-center justify-center border-2 border-dashed border-gray-600 hover:border-purple-500 transition-colors relative group">
                                        <input type="file" ref={templateRefInputRef} className="hidden" onChange={e => handleImageUpload(e.target.files?.[0] || null, 'template')} accept="image/*" />
                                        {templateReference ? <img src={templateReference.url} className="h-full w-full object-contain p-1 rounded" /> : <><LayoutTemplate className="mb-1 text-gray-400" /><p className="text-[10px] text-center text-gray-400">構図参照<br />Template Ref</p></>}
                                    </div>
                                </div>
                            ) : mode === 'Outpaint' ? (
                                <div className="grid grid-cols-2 gap-3">
                                    <div onClick={() => fileInputRef.current?.click()} className="cursor-pointer h-28 bg-gray-800/70 rounded-lg flex flex-col items-center justify-center border-2 border-dashed border-gray-600 hover:border-purple-500 transition-colors relative group">
                                        <input type="file" ref={fileInputRef} className="hidden" onChange={e => handleImageUpload(e.target.files?.[0] || null, 'original')} accept="image/*" />
                                        {originalImage ? <img src={originalImage.url} className="h-full w-full object-contain p-1 rounded" /> : <><Scaling className="mb-1 text-gray-400" /><p className="text-xs text-gray-400 text-center">ベース画像<br />Base Image</p></>}
                                    </div>
                                    <div onClick={() => characterRefInputRef.current?.click()} className="cursor-pointer h-28 bg-gray-800/70 rounded-lg flex flex-col items-center justify-center border-2 border-dashed border-gray-600 hover:border-purple-500 transition-colors relative group">
                                        <input type="file" ref={characterRefInputRef} className="hidden" onChange={e => handleImageUpload(e.target.files?.[0] || null, 'character')} accept="image/*" />
                                        {characterReference ? <img src={characterReference.url} className="h-full w-full object-contain p-1 rounded" /> : <><User className="mb-1 text-gray-400" /><p className="text-[10px] text-center text-gray-400">参照画像 (任意)<br />Ref Image</p></>}
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    <div onClick={() => fileInputRef.current?.click()} className="cursor-pointer h-28 bg-gray-800/70 rounded-lg flex flex-col items-center justify-center border-2 border-dashed border-gray-600 hover:border-purple-500 transition-colors relative group">
                                        <input type="file" ref={fileInputRef} className="hidden" onChange={e => handleImageUpload(e.target.files?.[0] || null, 'original')} accept="image/*" />
                                        {originalImage ? <img src={originalImage.url} className="h-full w-full object-contain p-1 rounded" /> : <><ImageIcon className="mb-1 text-gray-400" /><p className="text-sm text-gray-400">画像をアップロード</p></>}
                                    </div>
                                    {mode === 'Edit' && (
                                        <div className="flex flex-col gap-2">
                                            <label className="flex items-center space-x-2 cursor-pointer bg-gray-800/50 p-2 rounded-lg border border-gray-600">
                                                <input type="checkbox" checked={isInpaintMode} onChange={e => { setIsInpaintMode(e.target.checked); setShowMoveObjectGuide(e.target.checked); }} className="form-checkbox text-blue-500" />
                                                <span className="text-sm font-semibold flex items-center gap-2"><Paintbrush size={16} /> 🖌️ インペイント (部分修正)</span>
                                            </label>
                                            {isInpaintMode ? (
                                                <div className="flex items-center gap-2 px-2">
                                                    <span className="text-xs text-gray-400">ブラシサイズ:</span>
                                                    <input type="range" min="5" max="100" value={brushSize} onChange={e => setBrushSize(Number(e.target.value))} className="flex-1 h-2 bg-gray-700 rounded-lg accent-blue-500" />
                                                    <span className="text-xs text-gray-300 w-6 text-center">{brushSize}</span>
                                                </div>
                                            ) : (
                                                <div className="flex flex-col gap-1 px-2 mt-2 p-2 bg-gray-800/30 rounded border border-white/5">
                                                    <div className="flex justify-between items-center">
                                                        <span className="text-xs font-bold text-gray-300">変化の強度 (Transformation Strength)</span>
                                                        <span className="text-xs font-mono text-purple-300">{Math.round(changeIntensity * 100)}%</span>
                                                    </div>
                                                    <input type="range" min="0.0" max="1.0" step="0.1" value={changeIntensity} onChange={e => setChangeIntensity(Number(e.target.value))} className="w-full h-2 bg-gray-700 rounded-lg accent-purple-500" />
                                                    <div className="flex justify-between text-[10px] text-gray-500"><span>Low (維持)</span><span>High (変化)</span></div>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}
                            {mode === 'Outpaint' && (
                                <div className="flex flex-col gap-2 p-2 mt-2 bg-blue-900/30 border border-blue-500/30 rounded-lg">
                                    <p className="text-xs text-blue-200"><Info size={14} className="inline mr-1" />選択した比率に合わせて背景を自動で生成・拡張します。</p>
                                    <div>
                                        <label className="text-sm font-semibold text-gray-300 mb-1 block">解像度 / Resolution</label>
                                        <select value={imageResolution} onChange={e => setImageResolution(e.target.value)} className="w-full p-2 bg-gray-900/70 rounded-lg border border-white/20">
                                            <option value="1K">1K</option><option value="2K">2K</option><option value="4K">4K</option>
                                        </select>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    <div className="p-4 bg-gray-900/50 rounded-lg border border-white/10">
                        <h2 className="text-lg font-semibold text-gray-300 mb-3">設定 / Settings</h2>
                        <div className="space-y-3">
                            <div>
                                <label className="text-sm font-semibold text-gray-300 mb-1 block">アスペクト比 / Aspect Ratio</label>
                                <select value={aspectRatio} onChange={e => setAspectRatio(e.target.value)} className="w-full p-2 bg-gray-900/70 rounded-lg border border-white/20">
                                    <option value="9:16">9:16 (縦長)</option><option value="16:9">16:9 (横長)</option><option value="4:3">4:3 (標準)</option><option value="1:1">1:1 (正方形)</option><option value="3:4">3:4</option>
                                </select>
                            </div>
                            <div className="space-y-1 pt-2">
                                {mode !== 'Outpaint' && (
                                    <label className="flex items-center space-x-2 cursor-pointer">
                                        <input type="checkbox" checked={removeBackground} onChange={e => setRemoveBackground(e.target.checked)} className="form-checkbox text-purple-500" />
                                        <div className='flex items-center gap-1 text-sm'><Square size={14} /><span>背景を削除 / Remove Background</span></div>
                                    </label>
                                )}
                                <label className="flex items-center space-x-2 cursor-pointer">
                                    <input type="checkbox" checked={enhanceBackground} onChange={e => setEnhanceBackground(e.target.checked)} className="form-checkbox text-purple-500" />
                                    <div className='flex items-center gap-1 text-sm'><Palmtree size={14} /><span>背景を強化 / Enhance Background</span></div>
                                </label>
                                <label className="flex items-center space-x-2 cursor-pointer">
                                    <input type="checkbox" checked={noGuard} onChange={e => setNoGuard(e.target.checked)} className="form-checkbox text-purple-500" />
                                    <div className='flex items-center gap-1 text-sm'><ShieldOff size={14} /><span>ガード解除 / Guard Off</span></div>
                                </label>
                                <label className="flex items-center space-x-2 cursor-pointer">
                                    <input type="checkbox" checked={isProMode} onChange={e => setIsProMode(e.target.checked)} disabled={mode === 'Outpaint'} className="form-checkbox text-fuchsia-500" />
                                    <div className={`flex items-center gap-1 text-sm ${isProMode ? 'text-fuchsia-400 font-bold' : ''}`}>
                                        <Eye size={14} /><span>プロ・モード ({mode === 'Generate' ? 'Imagen 4' : 'Gemini 3 Pro'})</span>
                                    </div>
                                </label>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="flex-none pt-4 mt-auto border-t border-gray-700/50">
                    <button onClick={handleGenerate} disabled={isLoading} className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center text-lg disabled:bg-gray-600 transition-all transform hover:scale-105">
                        {isLoading ? <Loader2 className="animate-spin mr-2" /> : <Wand2 className="mr-2" />}
                        {mode === 'Outpaint' ? '比率変更と背景生成' : '画像を生成'}
                    </button>
                </div>
            </div>

            <div className="w-[55%] flex flex-col p-4 space-y-3 overflow-y-auto custom-scrollbar">
                <div className="w-full min-h-[500px] flex items-center justify-center bg-gray-900/50 rounded-lg border border-white/10 relative overflow-hidden shrink-0"
                    onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={stopDrawing} onMouseLeave={stopDrawing}
                >
                    {isLoading && <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 backdrop-blur-sm z-10"><Loader2 size={64} className="animate-spin text-purple-400" /><p className="mt-4">生成中...</p></div>}
                    {error && <div className="text-red-400 text-center bg-red-900/50 p-4 rounded-lg m-4 max-h-[90%] overflow-y-auto"><p className="font-bold mb-2">エラー</p>{error}</div>}
                    {generatedImage && !isLoading && !error && (
                        <div className="w-full h-full p-2 relative group">
                            <img src={generatedImage.url} className="w-full h-full object-contain rounded-md" onClick={() => setLightboxImageUrl(generatedImage.url)} />
                            <div className="absolute top-4 right-4 flex flex-col gap-2">
                                <a href={generatedImage.url} download={`img_${generatedImage.id}.png`} className="p-2 bg-black/50 rounded-full text-white hover:bg-purple-600 transition-all opacity-0 group-hover:opacity-100"><Download size={20} /></a>
                            </div>
                        </div>
                    )}
                    {mode === 'Edit' && isInpaintMode && originalImage && (
                        <div className="relative w-full h-full flex items-center justify-center select-none">
                            <canvas ref={displayCanvasRef} className="absolute max-w-full max-h-full object-contain rounded-md pointer-events-none" />
                            <canvas ref={maskCanvasRef} className="absolute max-w-full max-h-full object-contain rounded-md cursor-crosshair" />
                        </div>
                    )}
                    {!generatedImage && !(mode === 'Edit' && isInpaintMode && originalImage && !isLoading && !error) && (
                        <div className="text-center text-gray-500"><ImageIcon size={80} className="mx-auto mb-4" /><p>生成結果がここに表示されます。</p></div>
                    )}
                </div>

                <div className="flex flex-col bg-gray-900/50 rounded-lg border border-white/10 overflow-hidden shrink-0">
                    <button onClick={() => setIsCheatKeysOpen(!isCheatKeysOpen)} className="w-full flex justify-between items-center p-2 text-md font-semibold text-gray-300 border-b border-white/10">
                        <span>🪄 チ트キー / Cheat Keys</span> {isCheatKeysOpen ? <ChevronUp /> : <ChevronDown />}
                    </button>
                    {isCheatKeysOpen && (
                        <div className="p-2">
                            <input type="text" placeholder="チ트キーを検索... (Cinematic, 8K, etc.)" value={cheatKeySearch} onChange={e => setCheatKeySearch(e.target.value)} className="w-full bg-gray-800/70 p-2 rounded-md border border-gray-700 mb-2 text-sm" />
                            <div className="space-y-3">
                                {Object.entries(filteredCheatKeys).map(([category, keys]) => (
                                    <div key={category}>
                                        <button onClick={() => toggleCategory(category)} className="w-full flex justify-between items-center p-2 hover:bg-white/5 rounded transition-colors">
                                            <h3 className="text-xs font-bold text-purple-300">{category}</h3>
                                            {expandedCategories.includes(category) || cheatKeySearch ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                                        </button>
                                        {(expandedCategories.includes(category) || cheatKeySearch) && (
                                            <div className="flex flex-wrap gap-1 mt-1 pl-2">
                                                {(keys as CheatKey[]).map(key => (
                                                    <button key={key.id} onClick={() => toggleCheatKey(key.id)} className={`px-2 py-1 text-[10px] rounded-full transition-all border ${activeCheatKeys.includes(key.id) ? 'bg-purple-500 border-purple-400 text-white' : 'bg-gray-700/50 border-gray-600 hover:bg-gray-600/50'}`} title={key.description}>{key.label}</button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                <div className="flex flex-col bg-gray-900/50 rounded-lg border border-white/10 overflow-hidden shrink-0">
                    <button onClick={() => setIsHistoryOpen(!isHistoryOpen)} className="w-full flex justify-between items-center p-2 text-md font-semibold text-gray-300 border-b border-white/10">
                        <span>📜 履歴 / History</span> {isHistoryOpen ? <ChevronUp /> : <ChevronDown />}
                    </button>
                    {isHistoryOpen && (
                        <div className="overflow-x-auto p-2">
                            {Array.isArray(historyItems) && historyItems.length > 0 ? (
                                <div className="flex space-x-3 pb-2">
                                    {historyItems.map(item => (
                                        <div key={item.id} className="relative group w-32 h-32 flex-shrink-0" onClick={() => loadFromHistory(item)}>
                                            <img src={historyImages[item.id]} className="w-full h-full object-cover rounded-md cursor-pointer bg-gray-800" />
                                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center p-2">
                                                <p className="text-[10px] text-white text-center line-clamp-3">{item.prompt}</p>
                                            </div>
                                            <button onClick={(e) => { e.stopPropagation(); deleteFromHistory(item.id); }} className="absolute top-1 right-1 p-1 bg-black/50 rounded-full text-red-500 opacity-0 group-hover:opacity-100"><Trash2 size={14} /></button>
                                        </div>
                                    ))}
                                </div>
                            ) : <p className="text-gray-500 text-xs text-center mt-2">生成された画像がありません。</p>}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
