# 프로젝트 아키텍처 (크리에이터 스튜디오 v2.0)

## 1. 프로젝트 개요
*   **프로젝트명:** クリエイター・スタジオ-[v.2.0] (크리에이터 스튜디오)
*   **주요 목적:** Google의 최신 생성형 AI 모델(Gemini, Imagen, Veo 등)을 활용하여 이미지, 비디오, 오디오 및 프롬프트 기반의 콘텐츠를 종합적으로 제작할 수 있는 **올인원 AI 창작 플랫폼**입니다.

## 2. 주요 기술 스택 (Tech Stack)
*   **프론트엔드:** React 19, TypeScript, Vite
*   **스타일링:** Tailwind CSS (App.tsx의 유틸리티 클래스로 강하게 추정됨)
*   **AI 연동:** `@google/genai` (Gemini SDK) 최신 버전 (`^1.28.0`) 사용
*   **주요 라이브러리:**
    *   `lucide-react`: 아이콘 시스템
    *   `react-markdown`: 마크다운 렌더링
    *   `uuid`: 고유 식별자 생성
*   **웹앱 표준:** Service Worker (`sw.js`)를 포함하고 있어 **PWA(Progressive Web App)** 형태를 띄고 있습니다.

## 3. 핵심 폴더 및 구조 분석

### `/components/studios/` (핵심 UI 뷰)
사용자가 실제로 창작 활동을 하는 개별 스튜디오 컴포넌트들입니다.
*   `ImageStudio.tsx` & `ImageStudioData.ts`: 이미지 생성, 편집, 바리에이션 기능을 제공. 내부적으로 Imagen 4.0 및 Gemini 2.5 Flash를 활용하고, CheatKey(자동 프롬프트) 데이터를 관리합니다.
*   `VideoStudio.tsx`: 비디오 생성 스튜디오 (Veo 모델 기반으로 추정).
*   `AudioStudio.tsx`: 오디오/음성 합성 (Gemini 2.5 Pro Preview TTS 활용 및 Smart Mode 구현).
*   `PromptLab.tsx`: 다목적 채팅 및 텍스트 프롬프트 실험실. Google Search 도구를 통한 실시간 정보 연동 기능을 가지고 있습니다.
*   `RecordingStudio.tsx`: 사용자 음성 녹음 관련 스튜디오.

### `/services/` (비즈니스 및 API 로직)
외부 API 통신 및 데이터 처리의 핵심을 담당합니다. UI 컴포넌트와의 관심사 분리가 훌륭하게 이뤄져 있습니다.
*   `geminiService.ts`: `@google/genai` 클라이언트를 래핑.
    *   **안정성 장치:** 429(Resource Exhausted), 503(Service Unavailable) 에러 발생 시 Exponential Backoff를 통한 자동 재시도 로직 구현.
    *   **비동기 처리:** 파일 업로드 시 Processing 상태를 Polling 방식으로 대기하는 로직 구현.
    *   **기능별 모듈화:** 각 스튜디오(이미지, 비디오, 오디오, 챗) API 호출 메서드를 추상화.
*   `dbService.ts`: IndexedDB 등 로컬 데이터베이스를 활용하여 사용자의 창작 히스토리를 관리하는 로직.
*   `audioUtils.ts`: 오디오 처리 관련 유틸리티 (Blob 변환 등).

### `/types.ts` (타입 정의)
프로젝트 전반에서 쓰이는 데이터 모델을 정의합니다.
*   `Studio` (메뉴 열거형), `ImageHistoryItem`, `VideoHistoryItem`, `ChatMessage` 등 기본 상태 데이터 구조화.
*   `CheatKey` 및 `CheatKeyCategory`: 이미지 생성에 도움을 주는 자동 완성 꿀팁/스타일 데이터 타입 정의.

## 4. 아키텍처 인사이트 (코다리 부장 총평)
*   **가독성과 확장성:** UI 레이어와 로직 레이어(`services`)가 완벽하게 분리되어 있어, 향후 새로운 모델 기능이 추가되더라도 `geminiService.ts`에 메서드만 추가하고 손쉽게 UI에 연동할 수 있는 훌륭한 패턴을 보이고 있습니다.
*   **사용자 경험(UX) 극대화:** 로컬 스토리지를 활용한 상태 유지(`useLocalStorage.ts`), API의 간헐적 오류에 대응하는 재시도 로직은 실제 서비스 품질을 크게 향상시킵니다.
*   **타입 안정성:** TypeScript의 장점을 잘 살려 주요 데이터들을 모두 타입화해두어 버그를 미연에 방지할 수 있는 견고한 구조를 갖추고 있습니다.
