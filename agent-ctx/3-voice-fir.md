# Task 3: Voice FIR — Speech-to-Text FIR Filing

## Summary
Implemented a complete Voice FIR feature for the CrimeSight AI dashboard that allows officers to file FIRs by speaking into their microphone. The system uses the Web Speech API for real-time transcription and pattern matching to auto-fill FIR form fields.

## Files Created

### 1. `/home/z/my-project/src/hooks/use-speech-recognition.ts`
- Custom React hook wrapping the Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`)
- Supports `en-IN` language for Indian English
- Handles: start, stop, reset, isListening, isSupported, transcript, interimTranscript, error
- Continuous recognition with auto-restart on end event
- Microphone permission handling via `navigator.mediaDevices.getUserMedia`
- Proper cleanup on unmount

### 2. `/home/z/my-project/src/components/crimesight/voice-fir-modal.tsx`
- 3-step modal: **Record** → **Review** → **Submit**
- **Step 1 (Record)**: Large animated mic button (emerald idle, red pulsing when recording), CSS-based waveform visualization with 24 animated bars, real-time transcript display, suggested phrases, browser support warnings
- **Step 2 (Review)**: Parsed results shown in editable fields (crime type, district, place, description, complaint mode), confidence badges showing if district/crime type matched DB records, manual edit capability
- **Step 3 (Submit)**: Success screen with FIR number, crime type, and district summary
- Dark theme matching project: `bg-[#030712]`, emerald-500 accent, slate colors
- Transcript parser using regex patterns to detect:
  - Crime type (10 categories: theft, murder, robbery, burglary, assault, fraud, cyber, drug, missing person, traffic)
  - Karnataka district (31 districts with alias handling: Bangalore→Bengaluru Urban, Mysore→Mysuru, etc.)
  - Location/place (patterns for "at/in/near" followed by place names)
- Uses shadcn/ui: Dialog, Button, Input, Select, Badge, Label, Textarea
- Framer Motion animations for step transitions

### 3. `/home/z/my-project/src/app/api/fir/voice/route.ts`
- POST endpoint accepting: `{ crimeType, district, place, description, complaintMode }`
- Looks up district by name in DB to get `district_rowid`
- Looks up crime type by name in DB to get `crime_type_rowid`
- Generates FIR number: `FIR-2026-{5-digit sequential}`
- Creates `CaseMaster` record with status "Open", priority "Medium"
- Stores full transcript in `ai_summary` field
- Returns created case with FIR number

### 4. Modified: `/home/z/my-project/src/components/crimesight/cases-tab.tsx`
- Added `VoiceFirModal` import and `Mic` icon import
- Added `voiceFirOpen` state
- Added "VOICE FIR" button (slate-700 bg) next to existing "NEW FIR" button in the filter bar
- Renders `VoiceFirModal` component with `onFirCreated` callback to refresh case list

## Design Decisions
- Used lazy `useState` initializer for browser feature detection to avoid `useEffect` lint error
- No new npm packages — pure Web Speech API as required
- Transcript parser uses comprehensive keyword matching with weighted scoring (most matches wins)
- District alias handling for common alternative spellings (Bangalore, Mysore, Gulbarga, Mangalore)
- Recording auto-restarts on `onend` event for continuous capture until manual stop