
import { CheatKeyCategoryData, ComboTip, CheatKey } from '../../types';

export const comboTips: ComboTip[] = [
    { id: 'real_survivor', title: 'リアル・サバイバー', description: '過酷な環境を生き抜く強靭な生存者', keys: ['char_ultimate_survivor', 'fashion_survivor_tank', 'detail_sweat_grime', 'art_raw_photo'] },
    { id: 'epic_fantasy', title: 'エピック・ファンタジー', description: '壮大で叙事詩的なファンタジーシーン', keys: ['genre_high_fantasy', 'detail_insanely_detailed', 'lighting_dramatic_rim_lighting', 'comp_extreme_long_shot'] },
    { id: 'cyberpunk_noir', title: 'サイバーパンク・ノワール', description: '雨の降る未来都市の路地裏', keys: ['genre_cyberpunk', 'genre_noir_detective', 'weather_torrential_downpour', 'lighting_flickering_streetlights'] },
    { id: 'ghibli_anime', title: 'ジブリ風アニメーション', description: '温かみのある幻想的なアニメスタイル', keys: ['art_style_ghibli', 'lighting_golden_hour', 'weather_magical_pollen'] },
];

export const cheatKeysData: CheatKeyCategoryData = {
    "監督スタイル (Director's Style)": [
        { id: 'director_wong_kar_wai', label: 'ウォン・カーウァイ', prompt: '[監督/スタイル: in the moody, neon-soaked aesthetic of Wong Kar-wai], [카메라/구도: Shot on Arriflex 35BL camera with vintage Cooke Speed Panchro 75mm lens, Aspect Ratio 2.35:1, Cinemascope framing], [필름: Kodak Vision3 500T color negative film, heavy film grain, halation effect on neon lights], [효과: slight motion blur, step-printing effect, dreamy atmosphere], [조명: warm directional lighting on face, golden hour glow]', description: 'ネオンと情緒溢れるスタイル (16:9推奨)', aspectRatioGroup: '16:9' },
        { id: 'director_blomkamp', label: 'ニール・ブロムカンプ', prompt: 'in the raw, documentary sci-fi style of Neill Blomkamp. --ar 16:9', description: 'リアリティ溢れるSFドキュメンタリー' },
        { id: 'director_nolan', label: 'クリストファー・ノーラン', prompt: 'in the grounded, epic-scale style of Christopher Nolan. --ar 16:9', description: '現実的で壮大なスケール' },
        { id: 'director_anderson', label: 'ウェス・アンダーソン', prompt: 'in the meticulously symmetrical, pastel-colored style of Wes Anderson. --ar 4:3', description: '完璧な対称性とパステルカラー', aspectRatioGroup: '4:3' },
    ],
    "カメラ＆レンズ (Camera & Lens)": [
        { id: 'lens_cooke_panchro', label: 'Cooke Speed Panchro', prompt: 'Shot on vintage Cooke Speed Panchro lenses, creamy bokeh, shallow depth of field', description: '幻想的なボケ味' },
        { id: 'cam_iphone_15_pro', label: 'iPhone 15 Pro', prompt: 'Shot on iPhone 15 Pro, cinematic mode', description: '自然なシネマティックモード', aspectRatioGroup: '9:16' },
        { id: 'cam_arri_alexa_lf', label: 'ARRI Alexa LF', prompt: 'Shot on ARRI Alexa Mini LF with Atlas Orion Anamorphic lens', description: '映画業界標準の圧倒的な映像美', aspectRatioGroup: '16:9' },
    ],
    "漫画/アニメスタイル (Manga/Animation Style)": [
        { id: 'manga_classic_anime', label: 'クラシックアニメ', prompt: 'anime-style illustration', description: '伝統的な日本のアニメスタイル' },
        { id: 'manga_ghibli', label: 'ジブリスタイル', prompt: 'Studio Ghibli style', description: '温かみのある感性的な風景' },
        { id: 'manga_shinkai', label: '新海誠スタイル', prompt: 'Makoto Shinkai cinematic anime style', description: '繊細な光と空の描写' },
    ],
    "ヘアスタイル (Hairstyle)": [
        { id: 'hair_hippie_perm', label: 'ヒッピーパーマ', prompt: 'hippie perm hairstyle, messy tight curls', description: '根元からの細かいカール' },
        { id: 'hair_hime_cut', label: '姫カット', prompt: 'hime cut hairstyle', description: 'サイドを直線的に切り揃えたスタイル' },
        { id: 'hair_ponytail', label: 'ポニーテール', prompt: 'high sleek ponytail', description: '高く結んだ活動的なスタイル' },
    ],
    "表情＆アクション (Expression & Action)": [
        { id: 'expr_gentle_smile', label: '優しい笑顔', prompt: 'gentle warm smile, soft eyes', description: '温和な表情' },
        { id: 'expr_tearful', label: '涙ぐむ', prompt: 'tears streaming down face, red puffy eyes', description: '深い悲しみの表現' },
        { id: 'pose_facing_camera', label: '正面を向く', prompt: 'facing the camera, front view', description: 'カメラを直視' },
    ],
    "ショット＆構図 (Shot & Composition)": [
        { id: 'comp_full_shot', label: 'フルショット', prompt: 'full shot', description: '頭からつま先まで全身' },
        { id: 'comp_close_up_shot', label: 'クローズアップ', prompt: 'close-up shot', description: '顔のアップ' },
        { id: 'comp_isometric_view', label: 'アイソメトリック', prompt: 'Isometric view', description: '斜め上からの俯瞰' },
    ],
};

export const masterPromptTemplate = "A cinematic, isometric high-angle shot of a lone figure on a war-torn city street at dusk. In the style of Christopher Nolan";
export const harupapaFlashPromptTemplate = "[内容], 2000s Flash animation style, vector art, bold outlines, flat colors";
export const closeupPromptTemplate = "A cinematic close-up portrait of [人物], [衣装], [表情]. In the style of Denis Villeneuve";
export const ruinCityWomanPrompt = "[対象: a tactical resistance figure], [外見: hourglass figure], [衣装: tight black tank top], [背景: a crowded dystopian refugee sector]";
export const backgroundFocusPromptTemplate = "An extreme long shot of [人物], [背景: a breathtaking, fantastical alien jungle]. In the style of Denis Villeneuve";
export const harupapaPhotoShootPrompt = "[対象: young woman], [背景: background of NYC skyline at night]";
export const harupapaPhotoShootZippedPrompt = "[対象: young woman], [衣装: fitted jacket zipped up]";
export const harupapaPhotoShootZippedWongKarWaiPrompt = "[対象: young woman], in the moody aesthetic of Wong Kar-wai";
export const unrealMarketPrompt = "8K UHD CGI, Unreal Engine 5, bustling medieval marketplace";
export const unrealTavernPrompt = "8K UHD CGI, Unreal Engine 5, medieval tavern interior";
export const villeneuveDeakinsPrompt = "Hyper-realistic photograph, Director Denis Villeneuve and Cinematographer Roger Deakins style";
export const rainyCafePrompt = "Hyper-realistic, atmospheric woman in a rainy cafe";
export const blacksmithWatchPrompt = "Fantasy RPG style, blacksmith workshop, intense lighting";
export const blacksmithSleepPrompt = "Fantasy RPG style, humorous tired warrior sleeping in a workshop";
export const pixarAnimationPrompt = "3D animation style, Pixar and Disney, vibrant colors";
export const winterStreetFashionPrompt = "High-fashion photography, winter street, model in cashmere coat";
export const winterNightMoodPrompt = "Cinematic movie still, moody winter night, model with glasses";
export const winterLuxuryFashionPrompt = "Vogue editorial style, winter night, luxury coat and bag";
export const goldenHourBeachPrompt = "Cinematic masterpiece, couple on a beach at sunset, campfire";
export const goldenHourCafePrompt = "Cinematic film still, woman in a cafe during golden hour, god rays";
export const rainyWindowSidePrompt = "Cinematic medium close-up, woman in a cafe on a rainy night";
export const goldenHourWindowFrontPrompt = "Cinematic medium shot, woman at a window during golden hour";
export const snowyWindowFrontPrompt = "Cinematic medium shot, woman at a window on a snowy night";
export const survivorWhiteShirtPrompt = "Hardened female survivor, white v-neck, tactical gear";
export const survivorVehiclePrompt = "Hyper-realistic CGI, makeshift armored vehicle speeding in a desert";
export const survivorScoutCapPrompt = "Wasteland scavenger scout, leather jacket and baseball cap";
export const christmasLivingRoomPrompt = "Cozy modern living room, Christmas night, family scene";
export const baseAllInOnePrompt = "[対象: Trendy K-Pop idol], [外見: messy bun], [衣装: tight ribbed black sweater], [背景: street corner under a streetlight]";
export const baseAllInOneCuaronPrompt = "[対象: Trendy K-Pop idol], in the immersive long-take style of Alfonso Cuarón";
export const outpaintAutumnParkPrompt = "High resolution, 8k. Two women strolling through an autumn park. Extension.";
export const outpaintCafeConversationPrompt = "High resolution, 8k. Two women in a cafe conversation. Extension.";
export const pojangmachaPrompt = "Lynne Ramsay style, K-Pop idol in a Korean pojangmacha street stall";
