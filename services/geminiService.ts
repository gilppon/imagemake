
import { GoogleGenAI, GenerateContentResponse, Chat, Modality, Type, FunctionDeclaration, HarmCategory, HarmBlockThreshold } from '@google/genai';
// Fix: Importing types from the newly created types.ts file.
import { ChatMessage, Speaker } from '../types';

const getClient = () => {
  if (!process.env.API_KEY) {
    throw new Error("API key is not available. Please select an API key.");
  }
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

/**
 * A wrapper function to add retry logic with exponential backoff to an API call.
 * It will retry on specific, temporary errors like 503 (UNAVAILABLE) and 429 (RESOURCE_EXHAUSTED).
 * @param apiCall The async function to call.
 * @returns The result of the apiCall.
 */
const withRetry = async <T>(apiCall: () => Promise<T>, signal?: AbortSignal): Promise<T> => {
    const maxRetries = 5;
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        if (signal?.aborted) {
            throw new DOMException('Aborted', 'AbortError');
        }

        try {
            return await apiCall();
        } catch (error) {
            lastError = error as Error;
            
            if (lastError.name === 'AbortError') {
                throw lastError;
            }

            const errorMessage = lastError.message?.toLowerCase() || '';
            
            // Check for retryable error codes (503, 429) and keywords like "overloaded"
            if (
                errorMessage.includes('503') || 
                errorMessage.includes('unavailable') || 
                errorMessage.includes('resource_exhausted') || 
                errorMessage.includes('overloaded') ||
                errorMessage.includes('fetch failed')
            ) {
                if (attempt < maxRetries) {
                    const delay = Math.pow(2, attempt) * 1000; 
                    console.log(`API call failed (Attempt ${attempt}/${maxRetries}). Retrying in ${delay / 1000}s... Error: ${lastError.message}`);
                    
                    await new Promise<void>((resolve, reject) => {
                        const timer = setTimeout(() => {
                            resolve();
                            signal?.removeEventListener('abort', onAbort);
                        }, delay);

                        const onAbort = () => {
                            clearTimeout(timer);
                            reject(new DOMException('Aborted', 'AbortError'));
                        };

                        signal?.addEventListener('abort', onAbort);
                    });

                } else {
                    console.error(`API call failed after ${maxRetries} attempts.`);
                    break; // Max retries reached
                }
            } else {
                // Not a retryable error, break immediately
                break;
            }
        }
    }
    throw lastError;
};


// --- FILE UPLOAD SERVICE (NEW) ---
export const uploadFileToGemini = async (file: File): Promise<{ mimeType: string, fileUri: string }> => {
    const ai = getClient();
    
    // 1. Upload the file
    console.log(`Uploading file: ${file.name} (${file.size} bytes)...`);
    const uploadResult = await ai.files.upload({
        file: file,
        config: { displayName: file.name }
    });
    
    // Robust handling: SDK might return { file: File } or just File object depending on version/environment
    const uploadedFile = (uploadResult as any).file ?? uploadResult;

    if (!uploadedFile || !uploadedFile.uri) {
         console.error("Unexpected upload result:", uploadResult);
         throw new Error(`File upload failed. Unexpected response structure: ${JSON.stringify(uploadResult)}`);
    }

    let fileUri = uploadedFile.uri;
    let state = uploadedFile.state;
    let name = uploadedFile.name;
    
    console.log(`File uploaded. URI: ${fileUri}, State: ${state}`);

    // 2. Poll for active state if it's processing
    // Videos usually take some time to process
    let attempts = 0;
    while (state === 'PROCESSING') {
        if (attempts > 60) { // Timeout after ~120 seconds
             throw new Error("File processing timed out.");
        }
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        const getResult = await ai.files.get({ name: name });
        // Handle structure for get() as well
        const freshFile = (getResult as any).file ?? getResult;
        
        state = freshFile.state;
        console.log(`Polling file state: ${state}`);
        
        if (state === 'FAILED') {
            throw new Error("File processing failed on Gemini server.");
        }
        attempts++;
    }
    
    return { mimeType: uploadedFile.mimeType || file.type, fileUri };
};


// --- IMAGE STUDIO ---
export const generateImageWithImagen = async (prompt: string, negativePrompt: string, config: { aspectRatio: string }, safetySettings?: any): Promise<any> => {
    const ai = getClient();
    const payload: any = {
        model: 'imagen-4.0-generate-001',
        prompt,
        negativePrompt: negativePrompt || undefined,
        config: {
            numberOfImages: 1,
            outputMimeType: 'image/png',
            aspectRatio: config.aspectRatio,
            safetySettings,
        },
    };
    return withRetry(() => ai.models.generateImages(payload));
};

export const generateImage = async (prompt: string, config: any, safetySettings?: any, imageParts?: {inlineData: {data:string, mimeType:string}}[], model: string = 'gemini-2.5-flash-image'): Promise<GenerateContentResponse> => {
    const ai = getClient();
    const parts: any[] = [{ text: prompt }];
    if (imageParts && imageParts.length > 0) {
        parts.push(...imageParts);
    }
    return withRetry(() => ai.models.generateContent({
        model: model, // Use the passed model
        contents: { parts }, 
        config: { 
            ...config,
            responseModalities: [Modality.IMAGE],
            safetySettings,
        },
    }));
};

export const editImage = async (
    prompt: string, 
    image: {inlineData: {data:string, mimeType:string}}, 
    config: any, 
    safetySettings?: any, 
    referenceImage?: {inlineData: {data:string, mimeType:string}},
    mask?: {inlineData: {data:string, mimeType:string}},
    model: string = 'gemini-2.5-flash-image'
): Promise<GenerateContentResponse> => {
    const ai = getClient();
    const parts: any[] = [{ text: prompt }, image];
    if (referenceImage) {
        parts.push(referenceImage);
    }
    if (mask) {
        parts.push(mask);
    }
    
    return withRetry(() => ai.models.generateContent({
        model: model,
        contents: { parts },
        config: { 
            ...config,
            responseModalities: [Modality.IMAGE],
            safetySettings, 
        },
    }));
};

export const variationsImage = async (prompt: string, image: {inlineData: {data:string, mimeType:string}}, config: any, safetySettings?: any, model: string = 'gemini-2.5-flash-image'): Promise<GenerateContentResponse> => {
    const ai = getClient();
    const parts = [{ text: prompt }, image];
    return withRetry(() => ai.models.generateContent({
        model: model, // Use the passed model
        contents: { parts },
        config: { 
            ...config,
            responseModalities: [Modality.IMAGE],
            safetySettings,
        },
    }));
};


// --- VIDEO STUDIO ---
export const generateVideo = async (prompt: string, config: any, safetySettings?: any, startFrame?: {imageBytes: string, mimeType: string}, endFrame?: {imageBytes: string, mimeType: string}): Promise<any> => {
    const ai = getClient();
    const payload: any = {
        model: config.model,
        prompt: prompt,
        config: {
            numberOfVideos: 1,
            resolution: config.resolution || '720p',
            aspectRatio: config.aspectRatio,
            safetySettings
        },
    };
    if (startFrame) payload.image = startFrame;
    if (endFrame) payload.config.lastFrame = endFrame;

    return withRetry(() => ai.models.generateVideos(payload));
};

export const checkVideoOperation = async (operation: any): Promise<any> => {
    const ai = getClient();
    return withRetry(() => ai.operations.getVideosOperation({ operation: operation }));
}

// --- PROMPT LAB ---
export const createChat = (model: string): Chat => {
    const ai = getClient();
    
    const systemInstruction = "You are a real-time AI assistant. Your core function is to provide the most current and accurate information. You MUST use your search tool for any query about events, facts, schedules, or information that could change over time. Start your response by stating the date you are referencing. Never use your internal knowledge for time-sensitive questions.";

    return ai.chats.create({
        model: model,
        config: {
            systemInstruction
        }
    });
};


// Fix: Updated function to accept pre-built parts for multi-file upload functionality.
// Now supports fileData (URI) in addition to inlineData.
export const sendMessageToChat = async (chat: Chat, parts: Array<{text: string} | {inlineData: {data: string, mimeType: string}} | {fileData: {fileUri: string, mimeType: string}}>, signal?: AbortSignal): Promise<GenerateContentResponse> => {
    const today = new Date().toISOString().split('T')[0];
    let processedParts = [...parts]; 
    const textPartIndex = processedParts.findIndex(p => 'text' in p);

    if (textPartIndex !== -1) {
        const originalTextPart = processedParts[textPartIndex] as { text: string };
        processedParts[textPartIndex] = { ...originalTextPart, text: `(Today's Date is ${today}. Use this as the basis for all real-world searches and answers.) User query: ${originalTextPart.text}` };
    } else {
        processedParts.unshift({text: `(Today's Date is ${today}. Use this as the basis for all real-world searches and answers.)`});
    }

    // Fix: tools must be nested inside config for chat.sendMessage
    const request: any = { 
      message: processedParts,
      config: {
        tools: [{googleSearch: {}}]
      }
    };
    
    return withRetry(() => chat.sendMessage(request), signal);
};


// --- AUDIO STUDIO (SMART MODE) ---

export const generateSmartAudio = async (scriptText: string): Promise<GenerateContentResponse> => {
    const ai = getClient();

    // 1. Extract text inside quotes (Basic Regex)
    const quoteRegex = /"([^"]*)"|“([^”]*)”/g;
    let matches = [];
    let match;
    while ((match = quoteRegex.exec(scriptText)) !== null) {
        if (match[1]) matches.push(match[1]);
        else if (match[2]) matches.push(match[2]);
    }

    // If no quotes found, fallback to full text if short
    let textToRead = "";
    if (matches.length > 0) {
        textToRead = matches.join(' ... ');
    } else {
        if (scriptText.length < 200) {
            textToRead = scriptText;
        } else {
             throw new Error("대사를 찾을 수 없습니다. 대사는 따옴표(\" \")로 묶어주세요.");
        }
    }

    // 2. Determine Voice (Using gemini-2.5-flash for speed and reliability)
    let selectedVoice = 'Puck'; 
    
    try {
        const voicePrompt = `
        Analyze the following text and select the most appropriate voice name from the list below based on the character's gender, age, and tone described in the text.
        
        List:
        - Puck (Male, Energetic, Young)
        - Charon (Male, Deep, Adult)
        - Fenrir (Male, Gruff, Old/Monster)
        - Kore (Female, Gentle, Polished)
        - Zephyr (Female, Soft, Young, High-pitched)
        
        Text: "${scriptText.substring(0, 1000)}"
        
        Return ONLY the name (e.g. Zephyr).
        `;

        const voiceResponse = await withRetry<GenerateContentResponse>(() => ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: [{ parts: [{ text: voicePrompt }] }],
        }));

        const voiceResult = voiceResponse.text?.trim();
        const validVoices = ['Puck', 'Charon', 'Fenrir', 'Kore', 'Zephyr'];
        if (voiceResult) {
             const match = validVoices.find(v => voiceResult.includes(v));
             if (match) selectedVoice = match;
        }
    } catch (e) {
        console.warn("Voice selection failed, using default.", e);
    }

    // 3. Call TTS (Single Speaker)
    // Updated: Using 'gemini-2.5-pro-preview-tts' as requested by user (the latest Pro TTS model).
    return withRetry(() => ai.models.generateContent({
        model: "gemini-2.5-pro-preview-tts",
        contents: [{ parts: [{ text: textToRead }] }],
        config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
                voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: selectedVoice }
                }
            }
        }
    }));
};
