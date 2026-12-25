/* eslint-disable react-hooks/purity, react-hooks/immutability, react-hooks/refs */
"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { INITIAL_MESSAGE, NAME_ACK_VARIANTS, NAME_CONFIRM_VARIANTS, DESCRIPTION_PROMPT, DESCRIPTION_SKIP_KEYWORD, DESCRIPTION_INFERENCE_HIGH, DESCRIPTION_INFERENCE_MEDIUM, DESCRIPTION_INFERENCE_NONE } from "./constants";

const INITIAL_MESSAGE_WORDS = INITIAL_MESSAGE.split(" ");
import { typingStore } from "./typing-store";
import { capitalizeWords, pickVariant, isLikelyGibberish, extractLocationFromDescription, generateDescriptionFromBusinessName, prefersReducedMotion, uid } from "./helpers";
import {
  DEFAULT_PORTFOLIO_OWNER_DETAILS,
  type Message,
  type ChatStage,
  type InferenceResult,
  type PortfolioGoal,
  type PortfolioOwnerDetails,
  type SitePurpose,
} from "./types";
import type { WizardResumeChat } from "./wizard-persistence";
import { isIndividualWizard } from "./portfolio-goal";

import { routeInference, classifyInference, preInferredFromClassify, type PreInferred } from "./inference-v2";
import {
  archetypeForLegacyType,
  archetypeToLegacyType,
  archetypeChipsForPurpose,
  isKnownArchetype,
} from "./archetype-meta";
import { descriptionPromptForArchetype, pickFieldPromptForPurpose } from "./business-kind";
import { WIZARD_PRESETS, type WizardPreset, type WizardPresetId } from "./presets";
import { useI18n } from "@/lib/i18n/context";
import { translations, type Locale } from "@/lib/i18n/translations";

const WIZARD_PROMPT_KEYS = [
  "initialMessage",
  "purposePrompt",
  "purposePersonalSubPrompt",
  "businessKindPrompt",
  "selectMoodPrompt",
  "logoPrompt",
  "preparingWebsite",
  "descriptionPrompt",
  "descriptionHintSubtype",
  "descriptionInferenceSuggest",
  "descriptionPromptFoodVenue",
  "descriptionPromptRetail",
  "descriptionPromptBooking",
  "descriptionPromptLodging",
  "descriptionPromptPersonalHire",
  "descriptionPromptPersonalClients",
  "descriptionPromptPersonalBrand",
  "descriptionPromptCompany",
  "descriptionPromptInstitution",
  "descriptionPromptBusiness",
  "nameChangePrompt",
] as const;

function localizeRestoredAiMessage(m: Message, targetLocale: Locale, initText: string): Message {
  if (m.sender !== "ai" || !m.text) return m;
  if (m.id === "init") {
    return { ...m, text: initText };
  }
  const hasSkip = m.text.endsWith("\n[SKIP]");
  const body = hasSkip ? m.text.slice(0, -"\n[SKIP]".length) : m.text;
  const fromLocale: Locale = targetLocale === "en" ? "id" : "en";
  const fromDict = translations[fromLocale].dashboard.wizard;
  const toDict = translations[targetLocale].dashboard.wizard;

  for (const key of WIZARD_PROMPT_KEYS) {
    if (body === fromDict[key]) {
      return { ...m, text: hasSkip ? `${toDict[key]}\n[SKIP]` : toDict[key] };
    }
  }
  return m;
}
import { useToast } from "@/components/toast-provider";
import { refineTranscript, processBusinessDescription } from "@/lib/api/ai";
import { validateClassification, sanitizeClassificationPair, categoryI18nKey } from "./taxonomy";
import { markMicHintAsSeen } from "./mic-onboarding-hint";
import {
  type Entity,
  type EntitySource,
  type EntityState,
  nextEntityFromArchetype,
  toggleUserEntity,
  isEntityLocked,
} from "./entity";

export function useWizardChat(prefillInput?: { businessType?: string; businessSubType?: string; preset?: WizardPresetId | null }) {
  const { t, locale } = useI18n();
  const { pushToast } = useToast();
  // Guard prefill (URL param galeri): hanya pasangan kanonis yang masuk state.
  const prefill = prefillInput
    ? sanitizeClassificationPair(prefillInput.businessType, prefillInput.businessSubType)
    : prefillInput;
  const entryPresetDef = prefillInput?.preset ? WIZARD_PRESETS[prefillInput.preset] : null;
  const initialMessageText = entryPresetDef
    ? entryPresetDef.opening[locale === "en" ? "en" : "id"]
    : t("dashboard.wizard.initialMessage", INITIAL_MESSAGE);
  const initialMessageWords = useMemo(() => initialMessageText.split(" "), [initialMessageText]);
  const nameAckVariants = (t("dashboard.wizard.nameAckVariants") as unknown as string[]) || NAME_ACK_VARIANTS;
  const nameConfirmVariants = (t("dashboard.wizard.nameConfirmVariants") as unknown as string[]) || NAME_CONFIRM_VARIANTS;

  const portfolioGoalLabel = (goal: PortfolioGoal) => {
    const labels: Record<PortfolioGoal, { key: string; fallback: string }> = {
      hire: { key: "dashboard.wizard.portfolioGoalHire", fallback: "Cari pekerjaan" },
      clients: { key: "dashboard.wizard.portfolioGoalClients", fallback: "Cari klien / proyek" },
      both: { key: "dashboard.wizard.portfolioGoalBoth", fallback: "Keduanya" },
    };
    return t(labels[goal].key, labels[goal].fallback);
  };

  const [chatStage, setChatStage] = useState<ChatStage>("name");
  const [messages, setMessages] = useState<Message[]>([
    { id: "init", sender: "ai", text: initialMessageText },
  ]);
  const [inputValue, setInputValue] = useState("");
  const initialTypingDoneRef = useRef(false);
  const [initialWordCount, setInitialWordCount] = useState(0);
  const [initialChipsCount, setInitialChipsCount] = useState(0);
  const [isInitialTyping, setIsInitialTyping] = useState(true);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const subTypeRef = useRef<HTMLDivElement>(null);

  const [businessName, setBusinessName] = useState("");
  const [businessType, setBusinessType] = useState(prefill?.businessType ?? "");
  const [businessSubType, setBusinessSubType] = useState(prefill?.businessSubType ?? "");
  // v2 taxonomy fields — set from classify response
  const [archetype, setArchetype] = useState("");
  const [industryId, setIndustryId] = useState("");
  const [industryCustom, setIndustryCustom] = useState("");
  // Rekomendasi asli AI untuk spesialisasi teks bebas (sebelum diedit pengguna);
  // hanya dikirim ke backend untuk pencatatan, tidak memengaruhi UI.
  const [aiIndustryCustom, setAiIndustryCustom] = useState("");
  const [selectedBidang, setSelectedBidang] = useState<string | null>(null);
  const [entityState, setEntityState] = useState<EntityState>({ value: null, source: null });
  const entity = entityState.value;
  const entitySource = entityState.source;
  const setEntity = (val: Entity | ((prev: Entity) => Entity), src?: EntitySource) => {
    setEntityState((prev) => {
      const nextVal = typeof val === "function" ? val(prev.value) : val;
      return { value: nextVal, source: src ?? (nextVal ? "inferred" : null) };
    });
  };
  const [description, setDescription] = useState("");
  const [descriptionSource, setDescriptionSource] = useState<"user" | "ai" | "none">("none");
  // refinedText: hanya diisi oleh refined_text dari AI classifier (bukan teks user mentah / fallback generic)
  const [refinedText, setRefinedText] = useState("");
  const [suggestedIndustryId, setSuggestedIndustryId] = useState("");
  // Ref agar showManualPicker (yang dipanggil di tick yang sama dengan setSuggestedIndustryId)
  // bisa membaca rekomendasi terbaru saat teks pesan dipilih.
  const suggestedIndustryRef = useRef("");
  suggestedIndustryRef.current = suggestedIndustryId;
  const [manualPicker, setManualPicker] = useState(false);
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [serviceArea, setServiceArea] = useState("");
  const [sellingPoints, setSellingPoints] = useState<string[]>([]);
  const [tagline, setTagline] = useState("");
  const [proof, setProof] = useState("");
  const [businessDetailsOpen, setBusinessDetailsOpen] = useState(false);
  const [sitePurpose, setSitePurpose] = useState<SitePurpose | null>(null);
  // Archetype yang dipilih user lewat chip "jenis usaha" (jalur Usaha). Ini PETUNJUK lunak,
  // terpisah dari `archetype` (hasil klasifikasi) karena `archetype` sengaja dikosongkan
  // setiap kali inferensi AI belum yakin. Deskripsi yang jelas boleh mengoreksinya.
  const [archetypeHint, setArchetypeHint] = useState("");
  const [onlineOnly, setOnlineOnly] = useState<boolean | null>(null);
  const onlineOnlyRef = useRef<boolean | null>(null);
  const archetypeHintRef = useRef("");
  const [mood, setMood] = useState("");
  const [siteLanguage, setSiteLanguage] = useState<"id" | "en" | null>(null);

  // Individual portfolio — wizard-only goal + optional owner facts (default hire).
  const [portfolioGoal, setPortfolioGoal] = useState<PortfolioGoal>("hire");
  const portfolioGoalRef = useRef<PortfolioGoal>("hire");
  // Tracks whether the portfolio-goal user message has been inserted into the chat.
  // Using a ref (not state) avoids React batching races when chip is clicked multiple times quickly.
  const portfolioGoalMsgInsertedRef = useRef(false);
  // Mencegah klik ganda chip tujuan/sub-fokus selama animasi mengetik (stage baru berubah di callback typeMessage).
  const purposeLockRef = useRef(false);
  const [portfolioDetails, setPortfolioDetails] = useState<PortfolioOwnerDetails>(() => ({
    ...DEFAULT_PORTFOLIO_OWNER_DETAILS,
    ownerSkills: [...DEFAULT_PORTFOLIO_OWNER_DETAILS.ownerSkills],
  }));
  const [portfolioDetailsOpen, setPortfolioDetailsOpen] = useState(false);
  // True hanya setelah user menyimpan dialog "Lengkapi Profil & CV". Isian hasil prefill AI
  // (ownerRole/skills dari deskripsi) tidak dihitung sebagai "sudah dilengkapi".
  const [portfolioDetailsConfirmed, setPortfolioDetailsConfirmed] = useState(false);

  // Brand Logo — wizard step setelah mood
  const [brandLogoUrl, setBrandLogoUrlState] = useState<string | null>(null);
  const [brandLogoPalette, setBrandLogoPaletteState] = useState<Record<string, string> | null>(null);
  const [brandLogoThemeMode, setBrandLogoThemeMode] = useState<"light" | "dark" | null>(null);

  const [isAiTyping, setIsAiTyping] = useState(false);
  const [isAnalyzingDescription, setIsAnalyzingDescription] = useState(false);
  const [awaitingNameConfirm, setAwaitingNameConfirm] = useState(false);
  const [inferenceResult, setInferenceResult] = useState<InferenceResult | null>(null);
  const [typeWasInferred, setTypeWasInferred] = useState(false);
  // Callback untuk auto-confirm inference chip — user bisa override sebelum timeout
  const inferenceAutoConfirmRef = useRef<((subType: string) => void) | null>(null);
  // ID pesan bubble user yang berisi nama bisnis — dipakai untuk tombol "Ubah nama"
  const [nameMessageId, setNameMessageId] = useState<string>("");
  // ID pesan bubble user yang berisi deskripsi bisnis — dipakai untuk edit pesan tanpa endpoint
  const [descriptionMessageId, setDescriptionMessageId] = useState<string>("");

  // ── Voice Input (STT) ──
  const [isRecording, setIsRecording] = useState(false);
  const [isMicConnecting, setIsMicConnecting] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [sttLang, setSttLang] = useState<"id-ID" | "en-US">("id-ID");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [isProcessingAudio, setIsProcessingAudio] = useState(false);
  const recognitionRef = useRef<any>(null);
  const recordingTimerRef = useRef<any>(null);
  const silenceTimerRef = useRef<any>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const recordedTranscriptRef = useRef<string>("");
  const isManualStopRef = useRef(false);
  // Naik setiap stream dibersihkan; getUserMedia yang selesai terlambat membuang stream-nya sendiri.
  const micSessionRef = useRef(0);

  const cleanupAudioStream = () => {
    micSessionRef.current += 1;
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (audioContextRef.current) {
      try {
        audioContextRef.current.close().catch(() => { });
      } catch { }
      audioContextRef.current = null;
    }
    analyserRef.current = null;
    if (mediaStreamRef.current) {
      try {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      } catch { }
      mediaStreamRef.current = null;
    }
    setIsSpeaking(false);
    setAudioLevel(0);
  };

  const toggleSttLang = () => {
    setSttLang((prev) => {
      const next = prev === "id-ID" ? "en-US" : "id-ID";
      if (recognitionRef.current) {
        try {
          recognitionRef.current.lang = next;
        } catch { }
      }
      return next;
    });
  };

  const startRecording = () => {
    if (typeof window === "undefined") return;
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      pushToast(t("dashboard.wizard.voiceNotAvailable", "Browser Anda tidak mendukung fitur Voice/STT."), "error");
      return;
    }

    markMicHintAsSeen();
    isManualStopRef.current = false;
    recordedTranscriptRef.current = "";
    setInterimTranscript("");
    setRecordingDuration(0);
    cleanupAudioStream();

    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }

    let hasNotifiedDenied = false;
    const notifyPermissionDenied = () => {
      if (hasNotifiedDenied) return;
      hasNotifiedDenied = true;
      cleanupAudioStream();
      setIsMicConnecting(false);
      setIsRecording(false);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch { }
        recognitionRef.current = null;
      }
      pushToast(
        t("dashboard.wizard.micPermissionDenied", "Izin mikrofon diperlukan untuk merekam suara. Silakan aktifkan izin mikrofon pada browser Anda."),
        "info"
      );
      setTimeout(() => inputRef.current?.focus(), 80);
    };

    // Triggered when audio stream is established and server is ready to listen
    const handleAudioReady = () => {
      setIsRecording(true);  // permission granted & audio stream aktif — baru tampilkan UI recording
      setIsMicConnecting(false);
      if (!recordingTimerRef.current) {
        recordingTimerRef.current = setInterval(() => {
          setRecordingDuration((prev) => {
            const next = prev + 1;
            if (next >= 120) {
              void stopRecording();
            }
            return next;
          });
        }, 1000);
      }
    };

    const micSession = micSessionRef.current;
    // Try starting Web Audio API analyser to measure real-time mic volume
    if (navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then((stream) => {
          if (micSession !== micSessionRef.current) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          mediaStreamRef.current = stream;
          handleAudioReady();
          const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
          if (AudioContextClass) {
            const audioCtx = new AudioContextClass();
            audioContextRef.current = audioCtx;
            const source = audioCtx.createMediaStreamSource(stream);
            const analyser = audioCtx.createAnalyser();
            analyser.fftSize = 64;
            analyser.smoothingTimeConstant = 0.4;
            source.connect(analyser);
            analyserRef.current = analyser;

            const checkVolume = () => {
              if (!analyserRef.current) return;
              const dataArray = new Uint8Array(analyser.frequencyBinCount);
              analyser.getByteFrequencyData(dataArray);
              let sum = 0;
              for (let i = 0; i < dataArray.length; i++) {
                sum += dataArray[i];
              }
              const avg = sum / dataArray.length;
              const speaking = avg > 12;
              setIsSpeaking(speaking);
              setAudioLevel(Math.min(1, avg / 60));
              animFrameRef.current = requestAnimationFrame(checkVolume);
            };
            animFrameRef.current = requestAnimationFrame(checkVolume);
          }
        })
        .catch((err) => {
          console.log("AudioContext fallback or permission denied", err);
          if (err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError") {
            notifyPermissionDenied();
          }
        });
    }

    const recognition = new SpeechRecognition();
    recognition.lang = sttLang;
    recognition.interimResults = true;
    recognition.continuous = true;

    const handleSpeechDetected = () => {
      setIsSpeaking(true);
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
      }
      silenceTimerRef.current = setTimeout(() => {
        if (!analyserRef.current) {
          setIsSpeaking(false);
        }
      }, 1000);
    };

    recognition.onaudiostart = () => {
      handleAudioReady();
    };
    recognition.onsoundstart = () => {
      handleAudioReady();
      handleSpeechDetected();
    };
    recognition.onspeechstart = () => {
      handleAudioReady();
      handleSpeechDetected();
    };
    recognition.onsoundend = () => {
      if (!analyserRef.current) {
        setIsSpeaking(false);
      }
    };
    recognition.onspeechend = () => {
      if (!analyserRef.current) {
        setIsSpeaking(false);
      }
    };

    recognition.onresult = (event: any) => {
      handleAudioReady();
      handleSpeechDetected();
      let transcript = "";
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      if (transcript.trim()) {
        const clipped = transcript.trim().slice(0, 4000);
        recordedTranscriptRef.current = clipped;
        setInterimTranscript(clipped);
      }
    };

    recognition.onend = () => {
      cleanupAudioStream();
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
      setIsMicConnecting(false);
      setIsRecording(false);
      recognitionRef.current = null;

      // Auto-submit if browser ended recording and speech was captured
      if (!isManualStopRef.current && recordedTranscriptRef.current.trim()) {
        stopRecording();
      }
    };

    recognition.onerror = (event: any) => {
      cleanupAudioStream();
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
      setIsMicConnecting(false);
      setIsRecording(false);
      recognitionRef.current = null;

      if (event?.error === "not-allowed" || event?.error === "service-not-allowed") {
        notifyPermissionDenied();
      }
    };

    recognitionRef.current = recognition;
    setIsMicConnecting(true);  // hanya tampilkan "menyiapkan mic..." sampai permission granted
    try {
      recognition.start();
    } catch (e) {
      console.warn("Speech recognition already active or failed to start", e);
      setIsMicConnecting(false);
    }
  };

  const stopRecording = async () => {
    isManualStopRef.current = true;
    setIsMicConnecting(false);
    cleanupAudioStream();
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch { }
      recognitionRef.current = null;
    }
    setIsRecording(false);

    const rawTranscript = (recordedTranscriptRef.current || interimTranscript).trim();
    if (!rawTranscript) {
      pushToast(
        t("dashboard.wizard.sttNoVoiceDetected", "Tidak ada suara yang terdeteksi. Silakan coba lagi atau ketik deskripsi Anda secara langsung."),
        "info"
      );
      setTimeout(() => inputRef.current?.focus(), 80);
      return;
    }

    setInterimTranscript("");
    recordedTranscriptRef.current = "";

    // AI Refine Processing State
    setIsProcessingAudio(true);
    const voiceRunId = runIdRef.current;
    const minDelay = new Promise((resolve) => setTimeout(resolve, 800));

    let refinedText = rawTranscript;
    let inferredResult: PreInferred | null = null;
    const voiceLang = sttLang === "en-US" ? "en" : "id";
    try {
      const [res] = await Promise.all([
        refineTranscript(rawTranscript, businessNameRef.current, voiceLang),
        minDelay,
      ]);
      if (res && res.data) {
        if (res.data.refined_text) {
          refinedText = res.data.refined_text;
        }
        const sttValid = validateClassification(res.data.type, res.data.sub_type) ?? validateClassification(res.data.type, "");
        if (routeInference(res.data) === "confirm" && (res.data.industry_id || sttValid?.type)) {
          inferredResult = preInferredFromClassify(
            { type: sttValid?.type, subType: sttValid?.subType },
            res.data,
          );
        }
      }
    } catch (err) {
      console.warn("Refine transcript failed, using raw transcript", err);
      await minDelay;
    } finally {
      setIsProcessingAudio(false);
    }

    if (voiceRunId !== runIdRef.current) return; // chat di-reset saat transkrip diproses

    // Directly submit the spoken description into chat & classification flow:
    // tampilkan transkrip mentah di bubble chat, gunakan hasil refine untuk ringkasan AI.
    void submitDescription(refinedText || rawTranscript, inferredResult, rawTranscript);
  };

  const cancelRecording = () => {
    isManualStopRef.current = true;
    cleanupAudioStream();
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch { }
      recognitionRef.current = null;
    }
    recordedTranscriptRef.current = "";
    setInterimTranscript("");
    setIsMicConnecting(false);
    setIsRecording(false);
    setRecordingDuration(0);
    setTimeout(() => inputRef.current?.focus(), 80);
  };

  const hasAskedNameConfirmRef = useRef(false);

  // Refs for stale closure protection (synced by callers via syncChatRefs)
  const businessNameRef = useRef(businessName);
  const businessTypeRef = useRef(businessType);
  const businessSubTypeRef = useRef(businessSubType);
  const archetypeRef = useRef(archetype);
  const industryIdRef = useRef(industryId);
  const descriptionRef = useRef(description);
  const whatsappRef = useRef(whatsapp);
  const emailRef = useRef(email);
  const serviceAreaRef = useRef(serviceArea);
  const sellingPointsRef = useRef<string[]>(sellingPoints);
  const taglineRef = useRef(tagline);
  const proofRef = useRef(proof);
  const sitePurposeRef = useRef<SitePurpose | null>(sitePurpose);
  const moodRef = useRef(mood);
  const entityRef = useRef<Entity>(null);
  const entitySourceRef = useRef<EntitySource>(null);
  const siteLanguageRef = useRef<"id" | "en" | null>(null);
  const activeTypingCancellerRef = useRef<(() => void) | null>(null);
  // Menyelesaikan animasi mengetik seketika (klik bubble) — memanggil onComplete seperti biasa.
  const activeTypingFinisherRef = useRef<(() => void) | null>(null);
  // Naik setiap chat di-reset / di-resume; respons async dari run lama dibuang.
  const runIdRef = useRef(0);
  // Mencegah submit deskripsi ganda (Enter ganda, chip Lewati, suara) selama analisis berjalan.
  const submittingRef = useRef(false);
  // Chip jenis usaha sudah pernah dipilih → klik ulang pilihan yang sama diabaikan.
  const kindChosenRef = useRef(false);
  // Landing entry point (?for=store|portfolio|...): purpose (and kind) are already decided,
  // so those questions are skipped (applied once, on the name step).
  const presetRef = useRef<WizardPreset | null>(prefillInput?.preset ? WIZARD_PRESETS[prefillInput.preset] : null);
  // Mencegah prompt mood ganda bila kartu konfirmasi ditekan dua kali.
  const moodPromptLockRef = useRef(false);
  const moodSelectLockRef = useRef(false);
  const generationStartedRef = useRef(false);

  useEffect(() => { businessNameRef.current = businessName; }, [businessName]);
  useEffect(() => { archetypeRef.current = archetype; }, [archetype]);
  useEffect(() => { industryIdRef.current = industryId; }, [industryId]);
  useEffect(() => { moodRef.current = mood; }, [mood]);
  useEffect(() => {
    entityRef.current = entityState.value;
    entitySourceRef.current = entityState.source;
  }, [entityState]);

  // Cancel any active typing animation on unmount
  useEffect(() => {
    return () => {
      if (activeTypingCancellerRef.current) {
        activeTypingCancellerRef.current();
      }
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);
  useEffect(() => { businessTypeRef.current = businessType; }, [businessType]);
  useEffect(() => { businessSubTypeRef.current = businessSubType; }, [businessSubType]);
  useEffect(() => { descriptionRef.current = description; }, [description]);
  useEffect(() => { whatsappRef.current = whatsapp; }, [whatsapp]);
  useEffect(() => { emailRef.current = email; }, [email]);
  useEffect(() => { serviceAreaRef.current = serviceArea; }, [serviceArea]);
  useEffect(() => { sellingPointsRef.current = sellingPoints; }, [sellingPoints]);
  useEffect(() => { taglineRef.current = tagline; }, [tagline]);
  useEffect(() => { proofRef.current = proof; }, [proof]);
  useEffect(() => { sitePurposeRef.current = sitePurpose; }, [sitePurpose]);
  useEffect(() => { siteLanguageRef.current = siteLanguage; }, [siteLanguage]);

  // Auto-scroll chat dipindah ke WizardMessageList (satu rAF, ikut-dasar-saja, tanpa smooth saat mengetik).

  // Initial typing animation & locale sync
  useEffect(() => {
    // If not at stage "name" or there are subsequent messages, skip animation entirely
    if (chatStage !== "name" || messages.length > 1) {
      setInitialWordCount(initialMessageWords.length);
      setInitialChipsCount(3);
      setIsInitialTyping(false);
      initialTypingDoneRef.current = true;
      return;
    }

    // Sync init message text
    setMessages((prev) =>
      prev.map((msg) => (msg.id === "init" ? { ...msg, text: initialMessageText } : msg))
    );

    // If initial typing already completed, keep full word count and done state
    if (initialTypingDoneRef.current) {
      setInitialWordCount(initialMessageWords.length);
      setInitialChipsCount(3);
      setIsInitialTyping(false);
      return;
    }

    // Otherwise animate word by word:
    // Sentence 1 -> Staggered chips (Gratis, Cepat, Mudah) -> Sentence 2
    setIsInitialTyping(true);
    setInitialWordCount((prev) => (prev > 0 ? prev : 1));
    setInitialChipsCount(0);

    const firstSentenceWords = (() => {
      const idx = initialMessageWords.findIndex((w) => /[.!?]$/.test(w));
      return idx >= 0 ? idx + 1 : initialMessageWords.length;
    })();

    const timers: (NodeJS.Timeout | number)[] = [];

    const startSecondSentence = () => {
      if (firstSentenceWords >= initialMessageWords.length) {
        setIsInitialTyping(false);
        initialTypingDoneRef.current = true;
        return;
      }
      let current = firstSentenceWords;
      const secondInterval = setInterval(() => {
        current++;
        setInitialWordCount(current);
        if (current >= initialMessageWords.length) {
          clearInterval(secondInterval);
          setIsInitialTyping(false);
          initialTypingDoneRef.current = true;
        }
      }, 95);
      timers.push(secondInterval);
    };

    let word = 0;
    setInitialWordCount(0);
    setInitialChipsCount(0);
    const startTimer = setTimeout(() => {
      word = 1;
      setInitialWordCount(1);
      const firstInterval = setInterval(() => {
        word++;
        setInitialWordCount(word);
        if (word >= firstSentenceWords) {
          clearInterval(firstInterval);
          timers.push(setTimeout(() => setInitialChipsCount(1), 250));
          timers.push(setTimeout(() => setInitialChipsCount(2), 550));
          timers.push(setTimeout(() => setInitialChipsCount(3), 850));
          timers.push(setTimeout(() => startSecondSentence(), 1200));
        }
      }, 95);
      timers.push(firstInterval);
    }, 300);
    timers.push(startTimer);

    // Safety fallback: if anything throttles or delays the timers, finish gracefully after 5s
    const safetyTimer = setTimeout(() => {
      timers.forEach((t) => {
        clearTimeout(t as NodeJS.Timeout);
        clearInterval(t as NodeJS.Timeout);
      });
      setInitialWordCount(initialMessageWords.length);
      setInitialChipsCount(3);
      setIsInitialTyping(false);
      initialTypingDoneRef.current = true;
    }, 4500);
    timers.push(safetyTimer);

    return () => {
      timers.forEach((t) => {
        clearTimeout(t as NodeJS.Timeout);
        clearInterval(t as NodeJS.Timeout);
      });
    };
  }, [initialMessageText, chatStage, messages.length, initialMessageWords.length]);

  // Auto-focus input immediately on non-touch devices so user can type without waiting
  useEffect(() => {
    const isTouchDevice =
      typeof window !== "undefined" &&
      window.matchMedia("(hover: none) and (pointer: coarse)").matches;
    if (!isTouchDevice && !isAiTyping && (chatStage === "name" || chatStage === "description")) {
      window.setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [isAiTyping, chatStage]);

  const typeMessage = (fullText: string, onComplete: () => void): (() => void) => {
    // Hanya satu animasi mengetik aktif pada satu waktu.
    if (activeTypingCancellerRef.current) {
      activeTypingCancellerRef.current();
    }

    const typingId = uid("ai");
    // Penanda [SKIP]/[HINT] tidak ikut "diketik" (sebelumnya "[SKI" sempat terlihat);
    // keduanya baru muncul di teks final.
    const visibleText = fullText.replace(/\n\[(?:SKIP|HINT)\]/g, "");
    const THINK_MS = 200; // titik-titik "AI sedang menyiapkan" sebelum huruf pertama
    const TICK_MS = 30;
    const TARGET_MS = 1400; // durasi total maksimum, berapa pun panjang teksnya
    const charsPerTick = Math.max(1, Math.ceil(visibleText.length / (TARGET_MS / TICK_MS)));

    let cancelled = false;
    let finished = false;
    let thinkTimer: ReturnType<typeof setTimeout> | undefined;
    let interval: ReturnType<typeof setInterval> | undefined;
    const clearTimers = () => {
      if (thinkTimer !== undefined) clearTimeout(thinkTimer);
      if (interval !== undefined) clearInterval(interval);
    };

    setIsAiTyping(true);
    // Satu id sepanjang hidup bubble (typing → final) supaya React tidak remount di akhir.
    typingStore.set(typingId, "");
    setMessages((prev) => [...prev, { id: typingId, sender: "ai", text: "", isTyping: true }]);

    const finish = () => {
      if (cancelled || finished) return;
      finished = true;
      clearTimers();
      typingStore.clear(typingId);
      setMessages((prev) => {
        const done: Message = { id: typingId, sender: "ai", text: fullText };
        return prev.some((m) => m.id === typingId)
          ? prev.map((m) => (m.id === typingId ? done : m))
          : [...prev, done];
      });
      setIsAiTyping(false);
      if (activeTypingFinisherRef.current === finish) activeTypingFinisherRef.current = null;
      activeTypingCancellerRef.current = null;
      onComplete();
    };

    const cancel = () => {
      if (cancelled || finished) return;
      cancelled = true;
      clearTimers();
      typingStore.clear(typingId);
      setMessages((prev) => prev.filter((m) => m.id !== typingId));
      if (activeTypingCancellerRef.current === cancel) activeTypingCancellerRef.current = null;
      if (activeTypingFinisherRef.current === finish) activeTypingFinisherRef.current = null;
    };

    activeTypingCancellerRef.current = cancel;
    activeTypingFinisherRef.current = finish;

    if (visibleText.length === 0 || prefersReducedMotion()) {
      finish();
      return cancel;
    }

    thinkTimer = setTimeout(() => {
      let idx = 0;
      interval = setInterval(() => {
        if (cancelled) return;
        idx = Math.min(visibleText.length, idx + charsPerTick);
        // Tidak lagi setMessages per tick: hanya <TypingText> yang ikut ter-render.
        typingStore.set(typingId, visibleText.slice(0, idx));
        if (idx >= visibleText.length) finish();
      }, TICK_MS);
    }, THINK_MS);

    return cancel;
  };

  /** Klik bubble yang sedang mengetik: tampilkan teks penuh sekarang. */
  const skipTyping = () => {
    activeTypingFinisherRef.current?.();
  };

  // `aiFailed` dipertahankan agar pemanggil tidak berubah; teksnya kini sama untuk semua alasan.
  const showManualPicker = (_opts?: { aiFailed?: boolean }) => {
    setBusinessType("");
    setBusinessSubType("");
    setArchetype(""); archetypeRef.current = "";
    setIndustryId(""); industryIdRef.current = "";
    setTypeWasInferred(false);
    setSelectedBidang(null);
    setManualPicker(true);
    moodPromptLockRef.current = false;
    setInferenceResult({ confidence: "low" } as InferenceResult);
    setChatStage("type");
    setTimeout(() => {
      // Kegagalan AI sengaja tidak punya kalimat sendiri: user hanya perlu tahu apa yang harus
      // dipilih, jadi dilewati, AI belum yakin, dan AI gagal memakai pertanyaan yang sama.
      const fieldPrompt = pickFieldPromptForPurpose(sitePurposeRef.current);
      const msg = suggestedIndustryRef.current
        ? t("dashboard.wizard.descriptionInferenceSuggest", "Rekomendasi kategori untuk Anda:")
        : t(fieldPrompt.key, fieldPrompt.fallback);
      typeMessage(msg, () => {
        setMessages((prev) => [
          ...prev,
          { id: `widget-subtype-chips-${Date.now()}`, sender: "ai", text: "", widget: "subtype-chips" as const },
        ]);
      });
    }, 300);
  };

  /**
   * Jalur Usaha: bila user sudah memilih jenis usaha (petunjuk archetype) tetapi AI belum
   * bisa memutuskan kategori, jangan jatuh ke picker Bidang penuh. Persempit ke sub-tipe
   * archetype pilihan user (jalur "type-only" yang sama dengan hasil inferensi sebagian).
   * Mengembalikan false bila tidak ada petunjuk valid, supaya pemanggil memakai picker manual.
   */
  const showHintedSubtypePicker = (): boolean => {
    const hint = archetypeHintRef.current;
    if (!hint || !isKnownArchetype(hint)) return false;
    const legacyType = archetypeToLegacyType(hint);
    if (!legacyType) return false;

    setBusinessType(legacyType);
    setBusinessSubType("");
    businessSubTypeRef.current = "";
    setTypeWasInferred(false);
    setArchetype(hint);
    archetypeRef.current = hint;
    setIndustryId("");
    industryIdRef.current = "";
    setSelectedBidang(null);
    setManualPicker(false);
    moodPromptLockRef.current = false;
    setInferenceResult({ type: legacyType, confidence: "medium" } as InferenceResult);
    setChatStage("type");

    setTimeout(() => {
      typeMessage(
        t("dashboard.wizard.descriptionHintSubtype", "Bagus! Supaya lebih tepat, pilih jenis usaha Anda di bawah:"),
        () => {
          setMessages((prev) => [
            ...prev,
            { id: `widget-subtype-chips-${Date.now()}`, sender: "ai", text: "", widget: "subtype-chips" as const },
          ]);
        }
      );
    }, 300);
    return true;
  };

  const handleSelectType = (type: string) => {
    setBusinessType(type);
    setBusinessSubType("");
    setTypeWasInferred(false);
    setInputValue("");
    setManualPicker(false); // jenis usaha baru dipilih: persempit lagi daftar bidangnya
    // v2: set archetype so sub-type chips use catalog v2 industries.
    // Reverse lookup comes from /taxonomy/v2 metadata (single source).
    const arch = archetypeForLegacyType(type);
    setArchetype(arch);
    archetypeRef.current = arch;
    setIndustryId("");
    industryIdRef.current = "";
    setSelectedBidang(null); // reset Bidang saat kategori berubah
    setTimeout(() => {
      subTypeRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 120);
  };

  const handleSelectSubType = (
    subType: string,
    _onGenerate: (name: string, type: string, overrides: any) => void
  ) => {
    setBusinessSubType(subType);
    businessSubTypeRef.current = subType;
    setInputValue("");

    // Jika deskripsi belum diisi manual oleh pengguna (mis. lewati deskripsi atau nama tidak teridentifikasi),
    // tampilkan fallback cepat berbasis sub-kategori, lalu perkaya dengan AI berdasarkan kategori final.
    if (descriptionSource !== "user" || !descriptionRef.current) {
      const currentName = businessNameRef.current || businessName;
      const currentLang = siteLanguageRef.current || locale;
      const subTypeLabel = t(`dashboard.wizard.subtypes.${subType}`, subType);
      const autoDesc = generateDescriptionFromBusinessName(
        currentName,
        { subType: subTypeLabel, type: businessTypeRef.current || businessType },
        currentLang
      );
      if (autoDesc) {
        descriptionRef.current = autoDesc;
        setDescription(autoDesc);
        if (setDescriptionSource) setDescriptionSource("ai");
      }

      const runId = runIdRef.current;
      void processBusinessDescription(
        `${currentName} (${subTypeLabel})`,
        currentName,
        currentLang,
        {
          purpose: sitePurposeRef.current || undefined,
          entity: entityRef.current || undefined,
          archetypeHint: archetypeRef.current || undefined,
        }
      ).then((aiRes) => {
        if (runId !== runIdRef.current) return;
        const refined = aiRes?.data?.refined_text?.trim();
        if (refined && descriptionSource !== "user") {
          descriptionRef.current = refined;
          setDescription(refined);
          if (setDescriptionSource) setDescriptionSource("ai");
        }
      }).catch(() => {
        // Fallback lokal sudah terpasang di atas
      });
    }

    setMessages((prev) => [
      ...prev,
      { id: uid("user"), sender: "user", text: t(`dashboard.wizard.subtypes.${subType}`, subType) },
    ]);

    showInferenceConfirmCard();
  };

  /** Tampilkan card konfirmasi interaktif setelah user memilih kategori. */
  const showInferenceConfirmCard = () => {
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        { id: `widget-inference-confirm-${Date.now()}`, sender: "ai", text: "", widget: "inference-confirm-card" as const },
      ]);
    }, 300);
  };

  /** Langsung lanjut ke pemilihan mood dengan default bahasa UI (tanpa step chat bahasa terpisah). */
  const continueToLanguage = () => {
    if (moodPromptLockRef.current) return;
    moodPromptLockRef.current = true;
    if (!siteLanguageRef.current) {
      const defaultLang: "id" | "en" = locale === "en" ? "en" : "id";
      siteLanguageRef.current = defaultLang;
      setSiteLanguage(defaultLang);
    }
    setChatStage("mood");
    setTimeout(() => {
      typeMessage(t("dashboard.wizard.selectMoodPrompt", "Website Anda nanti mau tampil seperti apa?"), () => {
        setMessages((prev) => [
          ...prev,
          { id: `widget-mood-chips-${Date.now()}`, sender: "ai", text: "", widget: "mood-chips" as const },
        ]);
      });
    }, 450);
  };

  /** Ubah bahasa website secara inline dari InferenceConfirmCard tanpa menambah bubble chat. */
  const handleSelectSiteLanguageInline = (lang: "id" | "en") => {
    setSiteLanguage(lang);
    siteLanguageRef.current = lang;
    const currentDesc = descriptionRef.current || description;
    const isAutoDesc = descriptionSource !== "user" || !currentDesc;
    if (isAutoDesc) {
      const refreshed = generateDescriptionFromBusinessName(
        businessNameRef.current || businessName,
        { subType: businessSubTypeRef.current || businessSubType, type: businessTypeRef.current || businessType },
        lang
      );
      if (refreshed) {
        descriptionRef.current = refreshed;
        setDescription(refreshed);
        setRefinedText("");
      }
    } else if (currentDesc.trim()) {
      const targetName = businessNameRef.current || businessName;
      processBusinessDescription(currentDesc, targetName, lang, {
        purpose: sitePurposeRef.current || undefined,
        entity: entityRef.current || undefined,
      })
        .then((aiRes) => {
          const translated = aiRes?.data?.refined_text?.trim();
          if (!translated || siteLanguageRef.current !== lang) return;
          const isMeta = /(?:requesting a json|the user is|the business name is|the raw input is|the refined text|refined text should|should describe|should be classified|under the business name|to sell special|to provide special|classified under|in polished|```json)/i.test(translated);
          if (isMeta) return;
          descriptionRef.current = translated;
          setDescription(translated);
          setRefinedText(translated);
        })
        .catch(() => {});
    }
  };

  const handleSelectLanguage = (
    lang: "id" | "en"
  ) => {
    setSiteLanguage(lang);
    setInputValue("");
    siteLanguageRef.current = lang;

    // Bila deskripsi bukan input manual murni user (mis. hasil inferensi AI, template lokal, atau bypass nama),
    // sesuaikan bahasa deskripsi secara instan via template lokal (0 token AI)
    // agar pratinjau wireframe dan prompt sinkron dengan bahasa yang dipilih.
    const currentDesc = descriptionRef.current || description;
    // Hanya `descriptionSource` yang menentukan: "ai"/"none" = hasil template/AI (boleh diganti),
    // "user" = tulisan user (jangan ditimpa). Jangan menebak dari kata pembuka — deskripsi user
    // seperti "Jasa sewa ..." atau "Layanan ..." sering diawali kata yang sama dengan template.
    const isAutoDesc = descriptionSource !== "user" || !currentDesc;

    if (isAutoDesc) {
      const refreshed = generateDescriptionFromBusinessName(
        businessNameRef.current || businessName,
        { subType: businessSubTypeRef.current || businessSubType, type: businessTypeRef.current || businessType },
        lang
      );
      if (refreshed) {
        descriptionRef.current = refreshed;
        setDescription(refreshed);
        setRefinedText("");
      }
    } else if (currentDesc.trim()) {
      // Sesuaikan bahasa tagline/deskripsi (termasuk refinedText di wireframe) ke bahasa situs yang dipilih
      const targetName = businessNameRef.current || businessName;
      processBusinessDescription(currentDesc, targetName, lang, {
        purpose: sitePurposeRef.current || undefined,
        entity: entityRef.current || undefined,
      })
        .then((aiRes) => {
          const translated = aiRes?.data?.refined_text?.trim();
          if (!translated || siteLanguageRef.current !== lang) return;
          const isMeta = /(?:requesting a json|the user is|the business name is|the raw input is|the refined text|refined text should|should describe|should be classified|under the business name|to sell special|to provide special|classified under|in polished|```json)/i.test(translated);
          if (isMeta) return;
          descriptionRef.current = translated;
          setDescription(translated);
          setRefinedText(translated);
        })
        .catch(() => {
          // Non-blocking: biarkan deskripsi yang ada bila request gagal
        });
    }

    setChatStage("mood");
    setTimeout(() => {
      typeMessage(t("dashboard.wizard.selectMoodPrompt", "Website Anda nanti mau tampil seperti apa?"), () => {
        setMessages((prev) => [
          ...prev,
          { id: `widget-mood-chips-${Date.now()}`, sender: "ai", text: "", widget: "mood-chips" as const },
        ]);
      });
    }, 500);
  };

  const handleSelectMood = (
    selectedMood: string,
    onGenerate: (name: string, type: string, overrides: any) => void
  ) => {
    if (moodSelectLockRef.current) return;
    moodSelectLockRef.current = true;
    setMood(selectedMood);
    setInputValue("");

    continueToBrandLogo();
  };

  /** Lanjut ke upload logo (atau generate bila dipanggil dari resume). */
  const continueToBrandLogo = () => {
    setPortfolioDetailsOpen(false);
    setChatStage("brand-logo");
    setTimeout(() => {
      typeMessage(
        t("dashboard.wizard.logoPrompt", "Punya logo brand? Upload supaya warna brandmu dipakai sejak awal. Kalau belum, lewati saja."),
        () => {
          setMessages((prev) => [
            ...prev,
            { id: `widget-brand-logo-${Date.now()}`, sender: "ai", text: "", widget: "brand-logo" as const },
          ]);
        }
      );
    }, 400);
  };

  const handleSelectPortfolioGoal = (goal: PortfolioGoal) => {
    setPortfolioGoal(goal);
    portfolioGoalRef.current = goal;
    setInputValue("");
    setMessages((prev) => {
      const nextMsg = {
        id: "user-portfolio-goal",
        sender: "user" as const,
        text: portfolioGoalLabel(goal),
      };
      if (portfolioGoalMsgInsertedRef.current) {
        // Message already in list — just replace it in-place (no append).
        const existingIdx = prev.findIndex((m) => m.id === "user-portfolio-goal");
        if (existingIdx !== -1) {
          const updated = [...prev];
          updated[existingIdx] = nextMsg;
          return updated;
        }
      }
      // First time: append and mark as inserted.
      portfolioGoalMsgInsertedRef.current = true;
      return [...prev, nextMsg];
    });
    // Detail owner bersifat opsional; sheet bisa dilewati.
    setPortfolioDetailsOpen(true);
  };

  const handleSkipPortfolioGoal = () => {
    // Default hire tetap dipakai bila user tidak memilih chip.
    const goal = portfolioGoalRef.current || "hire";
    setPortfolioGoal(goal);
    setMessages((prev) => {
      if (portfolioGoalMsgInsertedRef.current) {
        return prev; // message sudah ada, jangan tambah lagi
      }
      portfolioGoalMsgInsertedRef.current = true;
      return [
        ...prev,
        {
          id: "user-portfolio-goal",
          sender: "user",
          text: t("dashboard.wizard.portfolioGoalSkip", "Lewati"),
        },
      ];
    });
    continueToBrandLogo();
  };

  /**
   * True bila sheet detail dibuka dari InferenceConfirmCard. Di jalur normal
   * (confidence tinggi) kartu muncul saat chatStage masih "description";
   * di jalur picker manual stage-nya "type". Kartu dianggap aktif selama
   * wizard belum maju ke language/mood/brand-logo.
   */
  const isOpenedFromConfirmCard = () =>
    chatStage === "type" ||
    (chatStage === "description" && messages.some((m) => m.widget === "inference-confirm-card"));

  const handleSavePortfolioDetails = (details: PortfolioOwnerDetails, extra?: { whatsapp?: string; email?: string }) => {
    setPortfolioDetails(details);
    setPortfolioDetailsConfirmed(true);
    // Nomor WhatsApp dari dialog profil dipakai untuk tombol kontak situs (sama dengan jalur usaha).
    if (extra?.whatsapp !== undefined) {
      setWhatsapp(extra.whatsapp);
      whatsappRef.current = extra.whatsapp;
    }
    if (extra?.email !== undefined) {
      setEmail(extra.email);
      emailRef.current = extra.email;
    }
    setPortfolioDetailsOpen(false);
    // Dibuka dari InferenceConfirmCard: tetap di kartu supaya user menekan Lanjutkan.
    if (isOpenedFromConfirmCard()) return;
    setMessages((prev) => [
      ...prev,
      {
        id: `ai-portfolio-details-${Date.now()}`,
        sender: "ai",
        text: t("dashboard.wizard.portfolioDetailsSaved", "Detail profil disimpan"),
      },
    ]);
    continueToBrandLogo();
  };
  const handleSkipDescription = () => {
    void submitDescription("");
  };

  const handleSkipPortfolioDetails = () => {
    setPortfolioDetailsOpen(false);
    if (isOpenedFromConfirmCard()) return;
    continueToBrandLogo();
  };

  const handleSaveBusinessDetails = (data: {
    whatsapp: string;
    serviceArea: string;
    sellingPoints?: string[];
    tagline?: string;
    proof?: string;
  }) => {
    setWhatsapp(data.whatsapp);
    whatsappRef.current = data.whatsapp;
    setServiceArea(data.serviceArea);
    serviceAreaRef.current = data.serviceArea;
    if (data.sellingPoints !== undefined) {
      setSellingPoints(data.sellingPoints);
      sellingPointsRef.current = data.sellingPoints;
    }
    if (data.tagline !== undefined) {
      setTagline(data.tagline);
      taglineRef.current = data.tagline;
    }
    if (data.proof !== undefined) {
      setProof(data.proof);
      proofRef.current = data.proof;
    }
    setBusinessDetailsOpen(false);
  };

  const handleStartGeneration = (
    onGenerate: (name: string, type: string, overrides: any) => void
  ) => {
    if (generationStartedRef.current) return;
    generationStartedRef.current = true;
    setMessages((prev) => [
      ...prev,
      { id: `ai-${Date.now()}`, sender: "ai", text: t("dashboard.wizard.preparingWebsite", "Baik, AI sedang menyiapkan website Anda..."), isPreparing: true },
    ]);
    setChatStage("done");
    onGenerate(businessName, businessType, {
      businessSubType,
      mood: moodRef.current || mood,
      language: siteLanguageRef.current || siteLanguage || "id",
      logoUrl: brandLogoUrl || undefined,
      brandPalette: brandLogoPalette || undefined,
      brandLogoThemeMode: brandLogoThemeMode || undefined,
      portfolioGoal: portfolioGoalRef.current,
      portfolioDetails,
      sellingPoints: sellingPointsRef.current.length > 0 ? sellingPointsRef.current : undefined,
      tagline: taglineRef.current.trim() || undefined,
      proof: proofRef.current.trim() || undefined,
    });
  };

  const setBrandLogo = (url: string, palette: Record<string, string>, themeMode?: "light" | "dark") => {
    setBrandLogoUrlState(url);
    setBrandLogoPaletteState(palette);
    setBrandLogoThemeMode(themeMode ?? null);
  };

  const clearBrandLogo = () => {
    setBrandLogoUrlState(null);
    setBrandLogoPaletteState(null);
    setBrandLogoThemeMode(null);
  };

  const handleConfirmInference = (
    confirmed: boolean,
    onGenerate: (name: string, type: string, overrides: any) => void
  ) => {
    // Use businessType/businessSubType (already set by processDescriptionSubmission)
    // rather than inferenceResult which may be stale due to React closure.
    // Guard: pasangan tidak-kanonis (snapshot lama) jatuh ke chips manual.
    const confirmPair = sanitizeClassificationPair(
      businessType || inferenceResult?.type,
      businessSubType || inferenceResult?.subType
    );
    const confirmedType = confirmPair.businessType;
    const confirmedSubType = confirmPair.businessSubType;

    if (confirmed && confirmedType && confirmedSubType) {
      setBusinessType(confirmedType);
      setBusinessSubType(confirmedSubType);
      continueToLanguage();
    } else {
      showManualPicker();
    }
  };

  // Fallback offline (daftar kota) hanya untuk non-Pribadi. Di jalur Pribadi nama kota di deskripsi
  // sering riwayat kerja/kampus, bukan domisili, jadi domisili hanya dari AI atau input user.
  const locationFallback = (text: string): string | null =>
    sitePurposeRef.current === "personal" ? null : extractLocationFromDescription(text);

  const descriptionPromptForPurpose = (purpose: SitePurpose | null, subGoal?: PortfolioGoal) => {
    switch (purpose) {
      case "personal":
        if (subGoal === "hire") {
          return `${t(
            "dashboard.wizard.descriptionPromptPersonalHire",
            "Ceritakan keahlian dan pengalaman Anda — profesi, peran yang ingin Anda lamar, dan hal yang ingin Anda tonjolkan. Tak perlu lengkap — nanti AI bantu rapikan."
          )}\n[SKIP]`;
        }
        if (subGoal === "clients") {
          return `${t(
            "dashboard.wizard.descriptionPromptPersonalClients",
            "Ceritakan jasa atau karya Anda dengan bahasa sendiri — bidang keahlian, portofolio, dan klien yang ingin Anda jangkau. Tak perlu lengkap — nanti AI bantu rapikan."
          )}\n[SKIP]`;
        }
        // both / personal brand
        return `${t(
          "dashboard.wizard.descriptionPromptPersonalBrand",
          "Ceritakan tentang diri Anda — keahlian, minat, atau karya yang ingin Anda tampilkan ke publik. Tak perlu lengkap — nanti AI bantu rapikan."
        )}\n[SKIP]`;
      case "company_profile":
        return `${t(
          "dashboard.wizard.descriptionPromptCompany",
          "Ceritakan bidang perusahaan Anda, layanan utama, dan target kliennya. Tak perlu lengkap — nanti AI bantu rapikan."
        )}\n[SKIP]`;
      case "institution":
        return `${t(
          "dashboard.wizard.descriptionPromptInstitution",
          "Ceritakan tentang instansi atau lembaga Anda beserta layanan atau program utamanya. Tak perlu lengkap — nanti AI bantu rapikan."
        )}\n[SKIP]`;
      case "business":
        return `${t(
          "dashboard.wizard.descriptionPromptBusiness",
          "Ceritakan produk atau jasa Anda dengan bahasa sendiri. Tak perlu lengkap — nanti AI bantu rapikan."
        )}\n[SKIP]`;
      default:
        return `${t("dashboard.wizard.descriptionPrompt", DESCRIPTION_PROMPT)}\n[SKIP]`;
    }
  };

  /** Chip jenis usaha (jalur Usaha). `archetypeId` kosong = "Belum yakin". */
  const handleSelectBusinessKind = (archetypeId: string) => {
    if (purposeLockRef.current) return;

    const isRetailPhysical = archetypeId === "retail_catalog_physical";
    const normalizedId = isRetailPhysical ? "retail_catalog" : archetypeId;
    const isOnline = normalizedId === "retail_catalog" ? !isRetailPhysical : null;
    const hint = normalizedId && isKnownArchetype(normalizedId) ? normalizedId : "";
    // Klik ulang jenis usaha yang sama tidak boleh mengulang prompt deskripsi.
    if (kindChosenRef.current && archetypeHintRef.current === hint && onlineOnlyRef.current === isOnline) return;
    setOnlineOnly(isOnline);
    onlineOnlyRef.current = isOnline;
    purposeLockRef.current = true;
    kindChosenRef.current = true;

    // Jika user mengganti pilihan jenis usaha, hapus bubble description sebelumnya
    if (archetypeHintRef.current !== hint) {
      if (activeTypingCancellerRef.current) {
        activeTypingCancellerRef.current();
        activeTypingCancellerRef.current = null;
      }
      setMessages((prev) => {
        const kindChipsIdx = prev.findIndex((m) => m.widget === "business-kind-chips");
        if (kindChipsIdx === -1) return prev;
        return prev.slice(0, kindChipsIdx + 1);
      });
      setIsAiTyping(false);
    }

    setArchetypeHint(hint);
    archetypeHintRef.current = hint;

    // Prompt deskripsi mengikuti jenis usaha; tanpa petunjuk memakai prompt Usaha umum.
    const kindPrompt = descriptionPromptForArchetype(hint);
    const promptText = kindPrompt
      ? `${t(kindPrompt.key, kindPrompt.fallback)}\n[SKIP]`
      : descriptionPromptForPurpose("business", undefined);

    setTimeout(() => {
      typeMessage(promptText, () => {
        setChatStage("description");
        purposeLockRef.current = false;
        setTimeout(() => inputRef.current?.focus(), 80);
      });
    }, 300);
  };

  const handleSelectPurpose = (purpose: SitePurpose, subGoal?: PortfolioGoal) => {
    if (purposeLockRef.current) return;

    // Klik ulang pilihan yang sama: prompt berikutnya sudah ada, jangan diulang.
    let repickGoal = false;
    if (sitePurposeRef.current === purpose) {
      if (purpose !== "personal" || !subGoal) return;
      if (chatStage === "description") {
        if (subGoal === portfolioGoalRef.current) return;
        repickGoal = true; // ganti sub-fokus: buang prompt deskripsi lama, lalu tanya ulang
      }
    }
    purposeLockRef.current = true;
    kindChosenRef.current = false;

    if (repickGoal) {
      if (activeTypingCancellerRef.current) {
        activeTypingCancellerRef.current();
        activeTypingCancellerRef.current = null;
      }
      setMessages((prev) => {
        const idx = prev.findIndex((m) => m.widget === "personal-subgoal-chips");
        return idx === -1 ? prev : prev.slice(0, idx + 1);
      });
      setIsAiTyping(false);
    }

    // Jika user mengganti pilihan (bukan pilihan pertama), hapus semua messages
    // setelah purpose-chips widget dan reset state downstream agar chat bersih.
    if (sitePurposeRef.current !== null && sitePurposeRef.current !== purpose) {
      // Batalkan animasi typing yang sedang berjalan
      if (activeTypingCancellerRef.current) {
        activeTypingCancellerRef.current();
        activeTypingCancellerRef.current = null;
      }
      setMessages((prev) => {
        const purposeChipsIdx = prev.findIndex((m) => m.widget === "purpose-chips");
        if (purposeChipsIdx === -1) return prev;
        return prev.slice(0, purposeChipsIdx + 1);
      });
      // Reset semua state downstream
      setArchetypeHint("");
      archetypeHintRef.current = "";
      setOnlineOnly(null);
      onlineOnlyRef.current = null;
      setPortfolioGoal("hire");
      portfolioGoalRef.current = "hire";
      setEntityState({ value: null, source: null });
      entityRef.current = null;
      entitySourceRef.current = null;
      setIsAiTyping(false);
    }

    setSitePurpose(purpose);
    sitePurposeRef.current = purpose;

    // Jawaban pengguna tidak lagi jadi bubble: chip tujuan tetap tampil (terkunci,
    // pilihan tersorot) sehingga riwayat chat cukup dari widget itu sendiri.
    if (purpose === "personal") {
      if (!subGoal) {
        // User klik "Pribadi" tapi belum pilih sub-goal → tampilkan AI bubble sub-goal
        setTimeout(() => {
          typeMessage(
            t("dashboard.wizard.purposePersonalSubPrompt", "Fokus utama website pribadi Anda?"),
            () => {
              setMessages((prev) => [
                ...prev,
                {
                  id: `widget-personal-subgoal-${Date.now()}`,
                  sender: "ai",
                  text: "",
                  widget: "personal-subgoal-chips" as const,
                },
              ]);
              setChatStage("personal-subgoal");
              purposeLockRef.current = false;
            }
          );
        }, 300);
        return;
      }
      // User sudah pilih sub-goal
      const resolvedGoal: PortfolioGoal = subGoal;
      setPortfolioGoal(resolvedGoal);
      portfolioGoalRef.current = resolvedGoal;
      setEntityState({ value: "individual", source: "user" });
      entityRef.current = "individual";
      entitySourceRef.current = "user";
      const resolvedSubGoal = subGoal;
      setTimeout(() => {
        typeMessage(descriptionPromptForPurpose(purpose, resolvedSubGoal), () => {
          setChatStage("description");
          purposeLockRef.current = false;
          setTimeout(() => inputRef.current?.focus(), 80);
        });
      }, 300);
      return;
    } else if (purpose === "other") {
      setEntityState({ value: null, source: null });
      entityRef.current = null;
      entitySourceRef.current = null;
    } else {
      // "Profil perusahaan" dan "Instansi" adalah keputusan pengguna: selalu organisasi,
      // apa pun gaya bahasa deskripsinya. "Usaha" tidak menyatakan pemiliknya
      // perorangan atau badan, jadi tetap petunjuk yang boleh dikoreksi AI.
      const source: EntitySource = purpose === "business" ? "inferred" : "purpose";
      setEntityState({ value: "organization", source });
      entityRef.current = "organization";
      entitySourceRef.current = source;
    }

    // Hanya jalur Usaha: tanyakan jenis usahanya dulu (chip dari API). Profil perusahaan,
    // Instansi, dan Lainnya langsung ke deskripsi.
    if (purpose === "business" && archetypeChipsForPurpose("business").length > 0) {
      setArchetypeHint("");
      archetypeHintRef.current = "";
      setOnlineOnly(null);
      onlineOnlyRef.current = null;
      setTimeout(() => {
        typeMessage(
          t("dashboard.wizard.businessKindPrompt", "Usaha seperti apa yang Anda jalankan?"),
          () => {
            setMessages((prev) => [
              ...prev,
              {
                id: `widget-business-kind-${Date.now()}`,
                sender: "ai",
                text: "",
                widget: "business-kind-chips" as const,
              },
            ]);
            setChatStage("business-kind");
            purposeLockRef.current = false;
          }
        );
      }, 300);
      return;
    }

    setTimeout(() => {
      typeMessage(descriptionPromptForPurpose(purpose, undefined), () => {
        setChatStage("description");
        purposeLockRef.current = false;
        setTimeout(() => inputRef.current?.focus(), 80);
      });
    }, 300);
  };

  /** Leaves the same state a real tap on the purpose (and kind) chips leaves behind. */
  const applyPreset = (preset: WizardPreset) => {
    const purpose = preset.purpose;
    setSitePurpose(purpose);
    sitePurposeRef.current = purpose;
    purposeLockRef.current = true;
    kindChosenRef.current = false;

    if (purpose === "personal") {
      const goal: PortfolioGoal = preset.goal ?? "both";
      setPortfolioGoal(goal);
      portfolioGoalRef.current = goal;
      setEntityState({ value: "individual", source: "user" });
      entityRef.current = "individual";
      entitySourceRef.current = "user";
    } else {
      const source: EntitySource = purpose === "business" ? "inferred" : "purpose";
      setEntityState({ value: "organization", source });
      entityRef.current = "organization";
      entitySourceRef.current = source;
    }

    if (preset.businessType) {
      setBusinessType(preset.businessType);
      businessTypeRef.current = preset.businessType;
    }

    let promptText: string;
    const archetype = purpose === "business" ? preset.archetype : undefined;
    if (archetype) {
      const isOnline = archetype === "retail_catalog" ? preset.onlineOnly !== false : null;
      setArchetypeHint(archetype);
      archetypeHintRef.current = archetype;
      setOnlineOnly(isOnline);
      onlineOnlyRef.current = isOnline;
      kindChosenRef.current = true;
      const kindPrompt = descriptionPromptForArchetype(archetype);
      promptText = kindPrompt
        ? `${t(kindPrompt.key, kindPrompt.fallback)}\n[SKIP]`
        : descriptionPromptForPurpose("business", undefined);
    } else {
      setArchetypeHint("");
      archetypeHintRef.current = "";
      setOnlineOnly(null);
      onlineOnlyRef.current = null;
      promptText = descriptionPromptForPurpose(purpose, purpose === "personal" ? preset.goal ?? "both" : undefined);
    }

    const intro = locale === "en" ? preset.introEn : preset.introId;
    typeMessage(intro, () => {
      // Compact chip so the visitor can still correct the choice ("Ubah").
      setMessages((prev) => [
        ...prev,
        archetype
          ? { id: `widget-business-kind-${Date.now()}`, sender: "ai", text: "", widget: "business-kind-chips" as const }
          : { id: `widget-purpose-chips-${Date.now()}`, sender: "ai", text: "", widget: "purpose-chips" as const },
      ]);
      typeMessage(promptText, () => {
        setChatStage("description");
        purposeLockRef.current = false;
        setTimeout(() => inputRef.current?.focus(), 80);
      });
    });
  };

  const analyzeBusinessNameAndAdvance = (_name: string) => {
    // No AI call here — classification happens when the user submits their
    // description (or skips). This keeps the name→purpose→description transition instant.
    if (presetRef.current) {
      const preset: WizardPreset = presetRef.current;
      presetRef.current = null; // once per visit
      applyPreset(preset);
      return;
    }
    if (prefill?.businessType && prefill?.businessSubType) {
      typeMessage(
        `${pickVariant(nameAckVariants)} ${t("dashboard.wizard.prefillTypePrompt", "Saya sudah memperkirakan kategori website Anda. Lanjutkan jika sesuai, atau ubah dulu:")}`,
        () => {
          setMessages((prev) => [
            ...prev,
            { id: `widget-type-chips-${Date.now()}`, sender: "ai", text: "", widget: "type-chips" as const },
          ]);
          setChatStage("type");
        }
      );
    } else {
      typeMessage(
        t("dashboard.wizard.purposePrompt", "Untuk apa website ini?"),
        () => {
          setMessages((prev) => [
            ...prev,
            { id: `widget-purpose-chips-${Date.now()}`, sender: "ai", text: "", widget: "purpose-chips" as const },
          ]);
          setChatStage("purpose");
        }
      );
    }
  };

  const handleSendText = (
    e: React.FormEvent,
    onGenerate: (name: string, type: string, overrides: any) => void
  ) => {
    e.preventDefault();
    if (isInitialTyping) {
      setIsInitialTyping(false);
      initialTypingDoneRef.current = true;
      setInitialWordCount(initialMessageWords.length);
      setInitialChipsCount(3);
    }
    if (!inputValue.trim() && chatStage !== "description") return;
    const val = inputValue.trim();
    setInputValue("");

    if (chatStage === "name") {
      const capitalized = capitalizeWords(val);

      if (awaitingNameConfirm) {
        const lower = val.toLowerCase();
        const isConfirm = ["ya", "y", "yes", "oke", "ok"].includes(lower);
        const confirmedName = isConfirm ? businessNameRef.current || businessName : capitalized;
        if (!isConfirm) {
          setBusinessName(capitalized);
          businessNameRef.current = capitalized;
        }
        setMessages((prev) => [...prev, { id: uid("user"), sender: "user", text: val }]);
        setAwaitingNameConfirm(false);
        analyzeBusinessNameAndAdvance(confirmedName);
        return;
      }

      const msgId = `user-name-${Date.now()}`;
      setNameMessageId(msgId);
      setBusinessName(capitalized);
      businessNameRef.current = capitalized;
      setMessages((prev) => [...prev, { id: msgId, sender: "user", text: val }]);

      const flagged = isLikelyGibberish(val);

      if (flagged && !hasAskedNameConfirmRef.current) {
        hasAskedNameConfirmRef.current = true;
        setAwaitingNameConfirm(true);
        setTimeout(() => {
          typeMessage(pickVariant(nameConfirmVariants), () => {
            setMessages((prev) => [
              ...prev,
              { id: `widget-name-confirm-${Date.now()}`, sender: "ai", text: "", widget: "name-confirm" as const },
            ]);
          });
        }, 500);
        return;
      }

      analyzeBusinessNameAndAdvance(capitalized);
    }

    if (chatStage === "description") {
      void submitDescription(val);
    }
  };

  const handleSelectStarter = (sampleName: string) => {
    if (isInitialTyping) {
      setIsInitialTyping(false);
      initialTypingDoneRef.current = true;
      setInitialWordCount(initialMessageWords.length);
      setInitialChipsCount(3);
    }
    const capitalized = capitalizeWords(sampleName.trim());
    setInputValue("");
    const msgId = `user-name-${Date.now()}`;
    setNameMessageId(msgId);
    setBusinessName(capitalized);
    businessNameRef.current = capitalized;
    setMessages((prev) => [...prev, { id: msgId, sender: "user", text: sampleName }]);

    analyzeBusinessNameAndAdvance(capitalized);
  };

  const processDescriptionSubmission = async (
    rawVal: string,
    preInferred?: PreInferred | null,
    displayTextOverride?: string
  ) => {
    const runId = runIdRef.current;
    const val = rawVal.trim();
    const isSkip = !val || val.toLowerCase() === DESCRIPTION_SKIP_KEYWORD || val.toLowerCase() === t("dashboard.wizard.descriptionSkipKeyword", "lewat").toLowerCase() || val.toLowerCase() === "skip";

    // [STEP 1: HANDLING SKIP / EMPTY INPUT]
    // If the user skips, call AI with the business name only to infer category.
    if (isSkip) {
      const currentBizName = businessNameRef.current || businessName;
      const skipMsgId = `user-desc-${Date.now()}`;
      setMessages((prev) => [...prev, { id: skipMsgId, sender: "user", text: t("dashboard.wizard.btnNext", "Lanjut") }]);
      setIsAnalyzingDescription(true);
      try {
        const aiRes = await processBusinessDescription("", currentBizName, locale, {
          purpose: sitePurposeRef.current || undefined,
          entity: entityRef.current || undefined,
          archetypeHint: archetypeHintRef.current || undefined,
        });
        if (runId !== runIdRef.current) return; // chat di-reset saat menunggu AI
        const d = aiRes?.data;
        if (d && (d.confidence === "high" || d.confidence === "medium")) {
          // B1: gunakan routeInference — jangan simpan archetype/industry_id bila needs_choice
          const route = routeInference(d);
          if (route === "confirm") {
            setManualPicker(false);
            setSuggestedIndustryId("");
            if (d.archetype) {
              setArchetype(d.archetype); archetypeRef.current = d.archetype;
              // Prefer AI-inferred entity over archetype-derived inference
              if (d.entity === "individual" || d.entity === "organization") {
                setEntityState((prev) => isEntityLocked(prev.source) ? prev : { value: d.entity as "individual" | "organization", source: "inferred" });
              } else {
                setEntityState((prev) => nextEntityFromArchetype(prev, d.archetype));
              }
            }
            if (d.industry_id) { setIndustryId(d.industry_id); industryIdRef.current = d.industry_id; }
          } else {
            setArchetype(""); archetypeRef.current = "";
            setIndustryId(""); industryIdRef.current = "";
            setSuggestedIndustryId(route === "suggest" ? (d.suggested_industry_id ?? "") : "");
            // Terapkan entity AI untuk semua route (pick/suggest) — bukan hanya confirm
            if (d.entity === "individual" || d.entity === "organization") {
              setEntityState((prev) => isEntityLocked(prev.source) ? prev : { value: d.entity as "individual" | "organization", source: "inferred" });
            }
          }
          if (d.industry_custom) {
            setIndustryCustom(d.industry_custom);
            setAiIndustryCustom(d.industry_custom);
          } else if (d.needs_choice && d.owner_role) {
            setIndustryCustom(d.owner_role);
            setAiIndustryCustom(d.owner_role);
          }

          const refinedText = d.refined_text?.trim() || "";
          const aiLoc = d.location?.trim() || "";
          const detectedLoc = aiLoc || locationFallback(currentBizName);
          if (detectedLoc && !serviceArea) setServiceArea(detectedLoc);

          // Bila ada refined_text dari AI, rekursi ke typed path agar STEP 2-4 berjalan normal.
          // Bila refined_text kosong (nama abstrak), jangan rekursi — biarkan deskripsi kosong
          // dan langsung tampilkan kategori agar pengguna tidak melihat deskripsi asal-asalan.
          const validHint = validateClassification(d.type, d.sub_type) ?? validateClassification(d.type, "");

          if (refinedText) {
            // Ada teks dari AI — rekursi ke typed path dengan teks itu
            setIsAnalyzingDescription(false);
            processDescriptionSubmission(refinedText, {
              type: validHint?.type,
              subType: validHint?.subType || "",
              archetype: d.archetype || "",
              industryId: d.industry_id || "",
              confidence: d.confidence === "high" ? "high" : "medium",
              descriptionFromAI: true,
              skipMsgId,
            });
            return;
          }

          // refined_text kosong (nama abstrak) — jangan rekursi.
          // Pakai hasil classify langsung: tampilkan inference-confirm atau picker.
          setIsAnalyzingDescription(false);
          // description tetap kosong — tidak ada teks untuk dipoles
          const preInferredHint: PreInferred = {
            type: validHint?.type,
            subType: validHint?.subType || "",
            archetype: d.archetype || "",
            industryId: d.industry_id || "",
            confidence: d.confidence === "high" ? "high" : "medium",
            descriptionFromAI: true,
          };
          // Bangun InferenceResult langsung tanpa rekursi
          let skipResult: InferenceResult = {
            confidence: d.confidence === "high" ? "high" : "medium",
            type: validHint?.type,
            subType: validHint?.subType || "",
          };
          skipResult = classifyInference(skipResult, preInferredHint, {
            archetype: d.archetype,
            industry_id: d.industry_id,
            confidence: d.confidence,
          });
          setInferenceResult(skipResult);

          if (route === "confirm" && skipResult.industryId) {
            // v2 resolved: industryId diketahui — tampilkan inference-confirm card
            if (skipResult.type) setBusinessType(skipResult.type);
            if (skipResult.subType) setBusinessSubType(skipResult.subType);
            setTypeWasInferred(true);
            inferenceAutoConfirmRef.current = (subType: string) => {
              if (subType) setBusinessSubType(subType);
              continueToLanguage();
            };
            setTimeout(() => {
              setMessages((prev) => [
                ...prev,
                { id: `widget-inference-confirm-${Date.now()}`, sender: "ai", text: "", widget: "inference-confirm-card" as const },
              ]);
            }, 300);
            return;
          }

          // Tidak cukup yakin — bila user sudah memilih jenis usaha, persempit ke archetype itu;
          // selain itu tampilkan picker manual (Bidang → Spesialisasi).
          setIsAnalyzingDescription(false);
          if (!showHintedSubtypePicker()) showManualPicker();
          return;
        }
      } catch (err) {
        console.warn("AI business name inference failed, falling back to manual chips", err);
      } finally {
        if (runId === runIdRef.current) setIsAnalyzingDescription(false);
      }

      // Fallback for truly non-descriptive business names (e.g. "Abc", "Delta", "123") -> show manual category picker
      setInferenceResult({ confidence: "low" } as InferenceResult);
      if (!showHintedSubtypePicker()) showManualPicker();
      return;
    }

    // =========================================================================
    // STEP 2: DISPLAY USER MESSAGE & ATTEMPT LOCATION EXTRACTION
    // Render the user message bubble and extract geographic location if mentioned.
    // =========================================================================
    const fromAI = !!preInferred?.descriptionFromAI;
    const userMsgId = preInferred?.skipMsgId || `user-desc-${Date.now()}`;
    if (fromAI && preInferred?.skipMsgId) {
      // Perbarui pesan skip ("Next") dengan teks deskripsi hasil polesan AI
      setDescriptionMessageId(userMsgId);
      setMessages((prev) =>
        prev.map((m) => (m.id === userMsgId ? { ...m, text: val, isRefined: true } : m))
      );
    } else if (!fromAI) {
      setDescriptionMessageId(userMsgId);
      setMessages((prev) => [...prev, { id: userMsgId, sender: "user", text: displayTextOverride?.trim() || val }]);
    }
    setDescription(val);
    descriptionRef.current = val;
    setDescriptionSource(preInferred?.descriptionFromAI ? "ai" : "user");

    if (!serviceArea) {
      const detected = extractLocationFromDescription(val);
      if (detected) setServiceArea(detected);
    }

    let result: InferenceResult = { confidence: "low" };
    let aiFailed = false;

    // =========================================================================
    // STEP 3: TAXONOMY CLASSIFICATION & COPYWRITING REFINEMENT
    // Option A: If pre-inferred (e.g. from descriptive name or voice STT), use it directly.
    // Option B: Call backend AI service to refine grammar and classify category.
    // Classification is server-side only — the client never guesses categories.
    // =========================================================================
    const preValid =
      preInferred?.type
        ? (validateClassification(preInferred.type, preInferred.subType) ?? validateClassification(preInferred.type, ""))
        : null;
    const hasPre = !!preInferred && (preInferred.industryId || preInferred.type);
    if (preValid?.type || hasPre) {
      if (preValid?.type) {
        result = {
          type: preValid.type,
          subType: preValid.subType || "",
          confidence: preValid.subType ? "high" : "medium",
        };
      } else {
        // hasPre but no valid type — use preInferred data directly
        result = {
          type: preInferred?.type,
          subType: preInferred?.subType || "",
          confidence: preInferred?.confidence === "high" ? "high" : "medium",
        };
      }
      // Inferensi classify — sinkronkan state v2 hanya bila confidence === "high" dan industryId valid
      const aiResult = preInferred
        ? { archetype: preInferred.archetype, industry_id: preInferred.industryId, confidence: preInferred.confidence }
        : null;
      result = classifyInference(result, preInferred, aiResult);
      if (result.confidence === "high" && result.industryId) {
        setManualPicker(false);
        setSuggestedIndustryId("");
        setIndustryId(result.industryId);
        industryIdRef.current = result.industryId;
        if (preInferred?.archetype) {
          setArchetype(preInferred.archetype);
          archetypeRef.current = preInferred.archetype;
          if (preInferred.entity === "individual" || preInferred.entity === "organization") {
            setEntityState((prev) => isEntityLocked(prev.source) ? prev : { value: preInferred.entity as "individual" | "organization", source: "inferred" });
          } else {
            setEntityState((prev) => nextEntityFromArchetype(prev, preInferred.archetype));
          }
        }
      }
    } else {
      setIsAnalyzingDescription(true);
      // 3A. Primary: Call AI Classifier Server (understands context & semantics)
      try {
        const aiRes = await processBusinessDescription(val, businessNameRef.current, locale, {
          purpose: sitePurposeRef.current || undefined,
          entity: entityRef.current || undefined,
          archetypeHint: archetypeHintRef.current || undefined,
        });
        if (runId !== runIdRef.current) return; // chat di-reset saat menunggu AI
        if (aiRes && aiRes.data) {
          const aiLoc = aiRes.data.location?.trim();
          if (aiLoc && !serviceArea) {
            setServiceArea(aiLoc);
          }
          // Pre-fill portfolioDetails from AI semantic extraction (only empty fields)
          const aiRole = aiRes.data.owner_role?.trim();
          const aiExp = aiRes.data.owner_experience?.trim();
          const aiSkills = Array.isArray(aiRes.data.owner_skills)
            ? aiRes.data.owner_skills.map((s) => s.trim()).filter(Boolean).slice(0, 3)
            : [];
          if (aiRole || aiExp || aiSkills.length > 0) {
            setPortfolioDetails((prev) => {
              const nextSkills = [...prev.ownerSkills];
              aiSkills.forEach((sk, idx) => {
                if (!nextSkills[idx]?.trim()) nextSkills[idx] = sk;
              });
              return {
                ...prev,
                ownerRole: prev.ownerRole.trim() ? prev.ownerRole : (aiRole || prev.ownerRole),
                ownerExperience: prev.ownerExperience.trim() ? prev.ownerExperience : (aiExp || prev.ownerExperience),
                ownerSkills: nextSkills,
              };
            });
          }
          if (aiRes.data.refined_text && aiRes.data.refined_text.trim()) {
            const refined = aiRes.data.refined_text.trim();
            const isMeta = /(?:requesting a json|the user is|the business name is|the raw input is|the refined text|refined text should|should describe|should be classified|under the business name|to sell special|to provide special|classified under|in polished|```json)/i.test(refined);
            if (!isMeta) {
              setDescription(refined);
              descriptionRef.current = refined;
              // Simpan refined_text AI secara terpisah untuk wireframe tagline
              setRefinedText(refined);
              // descriptionSource tetap "user" — ini hanya poles gaya, bukan teks baru dari AI
              // Bubble user tetap menampilkan teks asli. Hasil poles hanya tampil di kartu
              // konfirmasi ("Ringkasan AI"), supaya tidak ada dua salinan identik dan kata
              // asli user tidak hilang.
              // Also attempt to detect location from refined text if not already found
              if (!serviceArea && !aiLoc) {
                const detected = extractLocationFromDescription(refined);
                if (detected) setServiceArea(detected);
              }
            }
          }
          const aiValid = validateClassification(aiRes.data.type, aiRes.data.sub_type) ?? validateClassification(aiRes.data.type, "");
          if (aiValid?.type) {
            result = {
              type: aiValid.type,
              subType: aiValid.subType || "",
              confidence: aiRes.data.confidence === "high" && aiValid.subType ? "high" : "medium",
            };
          }
          // B1: gunakan routeInference — jangan simpan archetype/industry_id bila needs_choice
          const route = routeInference(aiRes.data);
          if (route === "confirm") {
            setManualPicker(false);
            setSuggestedIndustryId("");
            if (aiRes.data.archetype) {
              setArchetype(aiRes.data.archetype); archetypeRef.current = aiRes.data.archetype;
              // Prefer AI-inferred entity over archetype-derived inference
              if (aiRes.data.entity === "individual" || aiRes.data.entity === "organization") {
                setEntityState((prev) => isEntityLocked(prev.source) ? prev : { value: aiRes.data.entity as "individual" | "organization", source: "inferred" });
              } else {
                setEntityState((prev) => nextEntityFromArchetype(prev, aiRes.data.archetype));
              }
            }
            if (aiRes.data.industry_id) { setIndustryId(aiRes.data.industry_id); industryIdRef.current = aiRes.data.industry_id; }
          } else {
            setArchetype(""); archetypeRef.current = "";
            setIndustryId(""); industryIdRef.current = "";
            setSuggestedIndustryId(route === "suggest" ? (aiRes.data.suggested_industry_id ?? "") : "");
            // Terapkan entity AI untuk semua route (pick/suggest) — bukan hanya confirm
            if (aiRes.data.entity === "individual" || aiRes.data.entity === "organization") {
              setEntityState((prev) => isEntityLocked(prev.source) ? prev : { value: aiRes.data.entity as "individual" | "organization", source: "inferred" });
            }
          }
          if (aiRes.data.industry_custom) {
            setIndustryCustom(aiRes.data.industry_custom);
            setAiIndustryCustom(aiRes.data.industry_custom);
          } else if (aiRes.data.needs_choice && aiRes.data.owner_role) {
            setIndustryCustom(aiRes.data.owner_role);
            setAiIndustryCustom(aiRes.data.owner_role);
          }
          // Gunakan classifyInference untuk menentukan flow (confirm/suggest/pick)
          const aiResult = route === "confirm"
            ? { archetype: aiRes.data.archetype, industry_id: aiRes.data.industry_id, confidence: aiRes.data.confidence }
            : { confidence: "low" };
          result = classifyInference(result, null, aiResult);
          if (Array.isArray(aiRes.data.alternatives) && aiRes.data.alternatives.length > 0) {
            result = { ...result, alternatives: aiRes.data.alternatives };
          }
        }
      } catch (err) {
        console.warn("AI classification failed, showing manual category selection", err);
        aiFailed = true;
      } finally {
        if (runId === runIdRef.current) setIsAnalyzingDescription(false);
      }
    }

    setInferenceResult(result);

    // =========================================================================
    // STEP 4: ROUTING & AUTO-ADVANCE
    // v2 path: HIGH confidence + known industry_id → skip sub-type picker entirely.
    //   The industry is already fully resolved; show inference-confirm card and
    //   auto-advance to language in 2s (user can still change category).
    // v1 path: HIGH confidence + type+subType → inference-confirm chip.
    // Type-only: show sub-type chips for the inferred type.
    // Low/medium: show manual category chips.
    // =========================================================================

    // ── V2: industry_id known + high confidence ────────────────────────────
    if (result.confidence === "high" && result.industryId) {
      const confirmedType = result.type?.trim() || "";
      const confirmedSubType = result.subType?.trim() || "";
      if (confirmedType) setBusinessType(confirmedType);
      if (confirmedSubType) setBusinessSubType(confirmedSubType);
      setTypeWasInferred(true);

      const doInjectLanguage = (subType: string) => {
        if (subType) setBusinessSubType(subType);
        continueToLanguage();
      };
      inferenceAutoConfirmRef.current = doInjectLanguage;
      setTimeout(() => {
        setMessages((prev) => [
          ...prev,
          { id: `widget-inference-confirm-${Date.now()}`, sender: "ai", text: "", widget: "inference-confirm-card" as const },
        ]);
        // Auto-advance removed: user confirms via "Ya, lanjut" on the card.
      }, 300);
      return;
    }
    if (result.confidence === "high" && result.type && result.type.trim() && result.subType && result.subType.trim()) {
      const confirmedType = result.type.trim();
      const confirmedSubType = result.subType.trim();
      setBusinessType(confirmedType);
      setBusinessSubType(confirmedSubType);
      setTypeWasInferred(true);

      const doInjectLanguage = (subType: string) => {
        if (subType) setBusinessSubType(subType);
        continueToLanguage();
      };

      // Expose callback via ref supaya chip widget bisa override subtype sebelum language inject
      inferenceAutoConfirmRef.current = doInjectLanguage;

      // Inject chip dulu supaya user bisa lihat / ubah pilihan
      setTimeout(() => {
        setMessages((prev) => [
          ...prev,
          { id: `widget-inference-confirm-${Date.now()}`, sender: "ai", text: "", widget: "inference-confirm" as const },
        ]);
        // Auto-advance removed: user confirms via "Lanjut" button.
      }, 300);
      return;
    }

    // Type-only inference: Type is recognized (or archetype known), subtype broad or unstated.
    // Use v2 catalog chips when archetype is known.
    if (result.type && result.type.trim() && (!result.subType || !result.subType.trim())) {
      const confirmedType = result.type.trim();
      setBusinessType(confirmedType);
      setBusinessSubType("");
      setTypeWasInferred(true);
      // v2: ensure archetype is set so catalog chips are used
      const currentArch = archetypeRef.current;
      if (!currentArch) {
        // legacy type → archetype from /taxonomy/v2 metadata (single source).
        const arch = archetypeForLegacyType(confirmedType);
        if (arch) { setArchetype(arch); archetypeRef.current = arch; }
      }
      setChatStage("type");

      const key = categoryI18nKey(confirmedType);
      const categoryLabel = key ? t(`dashboard.wizard.categories.${key}`, confirmedType) : confirmedType;
      const promptMsg = t(
        "dashboard.wizard.descriptionInferenceTypeOnly",
        "Bagus! Bisnis Anda masuk kategori {category}. Lebih spesifiknya, pilih jenis yang paling pas di bawah:"
      ).replace("{category}", categoryLabel);

      setTimeout(() => {
        typeMessage(promptMsg, () => {
          setMessages((prev) => [
            ...prev,
            { id: `widget-subtype-chips-${Date.now()}`, sender: "ai", text: "", widget: "subtype-chips" as const },
          ]);
        });
      }, 300);
      return;
    }

    // When confidence is low or medium (no exact subtype match): narrow to the archetype the
    // user picked (if any), otherwise show the manual category picker.
    if (showHintedSubtypePicker()) return;
    showManualPicker({ aiFailed });
  };

  /** Pintu masuk tunggal untuk kirim / skip / suara: menolak submit kedua selama yang pertama berjalan. */
  const submitDescription = async (
    rawVal: string,
    preInferred?: PreInferred | null,
    displayTextOverride?: string
  ) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    const runId = runIdRef.current;
    try {
      await processDescriptionSubmission(rawVal, preInferred, displayTextOverride);
    } finally {
      if (runId === runIdRef.current) submittingRef.current = false;
    }
  };

  const handleConfirmName = (confirmed: boolean) => {
    setAwaitingNameConfirm(false);
    setMessages((prev) => prev.filter((m) => m.widget !== "name-confirm"));

    if (confirmed) {
      setMessages((prev) => [
        ...prev,
        { id: uid("user"), sender: "user", text: t("dashboard.wizard.nameConfirmYes", "Ya") },
      ]);
      setTimeout(() => {
        analyzeBusinessNameAndAdvance(businessNameRef.current || businessName);
      }, 400);
    } else {
      setBusinessName("");
      businessNameRef.current = "";
      setMessages((prev) => [
        ...prev,
        { id: uid("user"), sender: "user", text: t("dashboard.wizard.nameConfirmChange", "Ganti") },
      ]);
      setTimeout(() => {
        typeMessage(t("dashboard.wizard.nameChangePrompt", "Baik, silakan ketik nama bisnis yang ingin Anda gunakan:"), () => {
          setTimeout(() => inputRef.current?.focus(), 80);
        });
      }, 400);
    }
  };

  /**
   * Mengedit teks bubble pesan chat (baik AI maupun user) secara langsung di client state
   * tanpa perlu mengirim request ulang ke endpoint AI.
   */
  const editMessage = (id: string, newText: string) => {
    const trimmed = newText.trim();
    if (!trimmed) return;

    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, text: trimmed, isEdited: true } : m))
    );

    const target = messages.find((m) => m.id === id);
    if (!target) return;

    // Jika pesan user yang diedit adalah deskripsi bisnis
    const isDesc =
      id === descriptionMessageId ||
      id.startsWith("user-desc-") ||
      (target.sender === "user" && target.text === descriptionRef.current) ||
      (target.sender === "user" && id !== nameMessageId && !id.startsWith("user-name-") && !!descriptionRef.current);

    if (isDesc) {
      setDescription(trimmed);
      descriptionRef.current = trimmed;
      const detected = extractLocationFromDescription(trimmed);
      if (detected) setServiceArea(detected);
      return;
    }

    // Jika pesan user yang diedit adalah nama bisnis
    const isName =
      id === nameMessageId ||
      id.startsWith("user-name-") ||
      (target.sender === "user" && target.text === businessNameRef.current);

    if (isName) {
      setBusinessName(trimmed);
      businessNameRef.current = trimmed;
    }
  };

  const syncChatRefs = (overrides: {
    businessName?: string;
    businessType?: string;
    businessSubType?: string;
    description?: string;
    whatsapp?: string;
    email?: string;
    serviceArea?: string;
    mood?: string;
    entity?: "individual" | "organization" | null;
  }) => {
    if (overrides.businessName !== undefined) businessNameRef.current = overrides.businessName;
    if (overrides.businessType !== undefined) businessTypeRef.current = overrides.businessType;
    if (overrides.businessSubType !== undefined) businessSubTypeRef.current = overrides.businessSubType;
    if (overrides.description !== undefined) descriptionRef.current = overrides.description;
    if (overrides.whatsapp !== undefined) whatsappRef.current = overrides.whatsapp;
    if (overrides.email !== undefined) emailRef.current = overrides.email;
    if (overrides.serviceArea !== undefined) serviceAreaRef.current = overrides.serviceArea;
    if (overrides.mood !== undefined) moodRef.current = overrides.mood;
    if (overrides.entity !== undefined) entityRef.current = overrides.entity;
  };

  /**
   * Stage dimajukan sebelum widget-nya selesai dimunculkan (animasi mengetik), jadi snapshot yang
   * tersimpan di tengah animasi bisa punya stage tanpa widget → user macet (input dinonaktifkan).
   * Saat resume, pasang kembali prompt + widget yang hilang.
   */
  const ensureStageWidget = (msgs: Message[], stage: ChatStage): Message[] => {
    const has = (...w: string[]) => msgs.some((m) => m.widget && w.includes(m.widget));
    const add = (prompt: string | null, widget: NonNullable<Message["widget"]>): Message[] => {
      const last = msgs[msgs.length - 1];
      const promptAlready = !!prompt && last?.sender === "ai" && last.text.trim() === prompt.trim();
      return [
        ...msgs,
        ...(prompt && !promptAlready ? [{ id: uid("ai"), sender: "ai" as const, text: prompt }] : []),
        { id: uid("widget"), sender: "ai" as const, text: "", widget },
      ];
    };
    switch (stage) {
      case "purpose":
        return has("purpose-chips") ? msgs : add(t("dashboard.wizard.purposePrompt", "Untuk apa website ini?"), "purpose-chips");
      case "personal-subgoal":
        return has("personal-subgoal-chips") ? msgs : add(t("dashboard.wizard.purposePersonalSubPrompt", "Fokus utama website pribadi Anda?"), "personal-subgoal-chips");
      case "business-kind":
        return has("business-kind-chips") ? msgs : add(t("dashboard.wizard.businessKindPrompt", "Usaha seperti apa yang Anda jalankan?"), "business-kind-chips");
      case "type":
        return has("subtype-chips", "type-chips", "inference-confirm", "inference-confirm-card") ? msgs : add(null, "subtype-chips");
      case "mood":
        return has("mood-chips") ? msgs : add(t("dashboard.wizard.selectMoodPrompt", "Website Anda nanti mau tampil seperti apa?"), "mood-chips");
      case "brand-logo":
        return has("brand-logo")
          ? msgs
          : add(t("dashboard.wizard.logoPrompt", "Punya logo brand? Upload supaya warna brandmu dipakai sejak awal. Kalau belum, lewati saja."), "brand-logo");
      default:
        return msgs;
    }
  };

  const hydrate = (snap: WizardResumeChat) => {
    purposeLockRef.current = false;
    if (activeTypingCancellerRef.current) {
      activeTypingCancellerRef.current();
      activeTypingCancellerRef.current = null;
    }
    runIdRef.current += 1;
    submittingRef.current = false;
    moodPromptLockRef.current = false;
    moodSelectLockRef.current = false;
    generationStartedRef.current = false;
    kindChosenRef.current =
      snap.sitePurpose === "business" &&
      snap.chatStage !== "name" &&
      snap.chatStage !== "purpose" &&
      snap.chatStage !== "business-kind";
    setIsAiTyping(false);
    setIsAnalyzingDescription(false);
    initialTypingDoneRef.current = true;
    setIsInitialTyping(false);
    setChatStage(snap.chatStage);

    // Sanitasi snap: buang duplikat user-portfolio-goal yang mungkin tersimpan
    // di snapshot lama akibat bug batching sebelumnya.
    const sanitizeMessages = (msgs: typeof snap.messages) => {
      let portfolioGoalSeen = false;
      return msgs.filter((m) => {
        // Draf lama menyimpan jawaban tujuan/mood/bahasa sebagai bubble pengguna;
        // kini jawaban itu tampil lewat chip terkunci, jadi bubble lama dibuang
        // agar tidak muncul dobel.
        if (
          m.sender === "user" &&
          (m.purposeIcon || m.moodValue || m.id.startsWith("user-purpose-") ||
            m.text === "🇬🇧 English" || m.text === "🇮🇩 Indonesia")
        ) {
          return false;
        }
        if (m.id === "user-portfolio-goal") {
          if (portfolioGoalSeen) return false;
          portfolioGoalSeen = true;
        }
        return true;
      });
    };

    setMessages(
      ensureStageWidget(
        Array.isArray(snap.messages) && snap.messages.length > 0
          ? sanitizeMessages(snap.messages).map((m) =>
              localizeRestoredAiMessage(m, locale, initialMessageText)
            )
          : [{ id: "init", sender: "ai", text: initialMessageText }],
        snap.chatStage
      )
    );
    setInitialWordCount(initialMessageWords.length);
    setInitialChipsCount(3);
    setBusinessName(snap.businessName ?? "");
    // Guard resume: pasangan stale/tidak-kanonis dari localStorage lama
    // di-drop sampai sub-nya saja (type tetap bila tipenya valid).
    const restoredPair = sanitizeClassificationPair(snap.businessType, snap.businessSubType);
    const finalSubType = snap.businessSubType || restoredPair.businessSubType;
    setBusinessType(restoredPair.businessType);
    setBusinessSubType(finalSubType);
    // v2 fields
    setArchetype(snap.archetype ?? "");
    setIndustryId(snap.industryId ?? "");
    setIndustryCustom(snap.industryCustom ?? "");
    const restoredEntity: Entity = snap.entity ?? null;
    const restoredSource: EntitySource = restoredEntity ? (snap.entitySource ?? "inferred") : null;
    setEntityState({ value: restoredEntity, source: restoredSource });
    setSelectedBidang(snap.selectedBidang ?? null);
    setSuggestedIndustryId(snap.suggestedIndustryId ?? "");
    setManualPicker(snap.manualPicker !== undefined ? snap.manualPicker : (!restoredPair.businessType && !snap.industryId));
    archetypeRef.current = snap.archetype ?? "";
    industryIdRef.current = snap.industryId ?? "";
    entityRef.current = restoredEntity;
    entitySourceRef.current = restoredSource;
    setDescription(snap.description ?? "");
    setDescriptionSource(snap.description ? "user" : "none"); // konservatif: resume dianggap user
    setWhatsapp(snap.whatsapp ?? "");
    setEmail(snap.email ?? "");
    setServiceArea(snap.serviceArea ?? "");
    setSellingPoints(Array.isArray(snap.sellingPoints) ? snap.sellingPoints : []);
    setTagline(snap.tagline ?? "");
    setProof(snap.proof ?? "");
    setBusinessDetailsOpen(false);
    setSitePurpose(snap.sitePurpose ?? null);
    sitePurposeRef.current = snap.sitePurpose ?? null;
    {
      const restoredHint = snap.archetypeHint && isKnownArchetype(snap.archetypeHint) ? snap.archetypeHint : "";
      setArchetypeHint(restoredHint);
      archetypeHintRef.current = restoredHint;
      const restoredOnline = typeof snap.onlineOnly === "boolean" ? snap.onlineOnly : null;
      setOnlineOnly(restoredOnline);
      onlineOnlyRef.current = restoredOnline;
    }
    sellingPointsRef.current = Array.isArray(snap.sellingPoints) ? snap.sellingPoints : [];
    taglineRef.current = snap.tagline ?? "";
    proofRef.current = snap.proof ?? "";
    setMood(snap.mood ?? "");
    setSiteLanguage(snap.siteLanguage ?? null);
    setAwaitingNameConfirm(!!snap.awaitingNameConfirm);
    setInferenceResult(snap.inferenceResult ?? null);
    setTypeWasInferred(!!snap.typeWasInferred);
    setBrandLogoUrlState(snap.brandLogoUrl ?? null);
    setBrandLogoPaletteState(snap.brandLogoPalette ?? null);
    setBrandLogoThemeMode(snap.brandLogoThemeMode ?? null);
    setPortfolioGoal(snap.portfolioGoal ?? "hire");
    portfolioGoalRef.current = snap.portfolioGoal ?? "hire";
    // Jika snap sudah punya message portfolio-goal, tandai ref agar tidak append lagi.
    portfolioGoalMsgInsertedRef.current = Array.isArray(snap.messages) &&
      snap.messages.some((m: { id: string }) => m.id === "user-portfolio-goal");
    setPortfolioDetails(snap.portfolioDetails ?? {
      ...DEFAULT_PORTFOLIO_OWNER_DETAILS,
      ownerSkills: [...DEFAULT_PORTFOLIO_OWNER_DETAILS.ownerSkills],
    });
    setPortfolioDetailsOpen(false);
    setPortfolioDetailsConfirmed(Boolean(snap.portfolioDetailsConfirmed));

    if (snap.chatStage !== "name") hasAskedNameConfirmRef.current = true;
    businessNameRef.current = snap.businessName ?? "";
    businessTypeRef.current = restoredPair.businessType;
    businessSubTypeRef.current = finalSubType;
    descriptionRef.current = snap.description ?? "";
    whatsappRef.current = snap.whatsapp ?? "";
    emailRef.current = snap.email ?? "";
    serviceAreaRef.current = snap.serviceArea ?? "";
    moodRef.current = snap.mood ?? "";
    siteLanguageRef.current = snap.siteLanguage ?? null;
  };

  const resetChat = () => {
    if (activeTypingCancellerRef.current) {
      activeTypingCancellerRef.current();
      activeTypingCancellerRef.current = null;
    }
    runIdRef.current += 1; // buang respons AI yang masih berjalan
    submittingRef.current = false;
    kindChosenRef.current = false;
    moodPromptLockRef.current = false;
    moodSelectLockRef.current = false;
    generationStartedRef.current = false;
    cleanupAudioStream();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch { }
      recognitionRef.current = null;
    }
    setIsRecording(false);
    setIsMicConnecting(false);
    setIsProcessingAudio(false);
    setInterimTranscript("");

    initialTypingDoneRef.current = true;
    setIsInitialTyping(false);
    setChatStage("name");
    setMessages([{ id: "init", sender: "ai", text: initialMessageText }]);
    setInputValue("");
    setInitialWordCount(initialMessageWords.length);
    setInitialChipsCount(3);
    setBusinessName(prefill?.businessType ? "" : "");
    setBusinessType(prefill?.businessType ?? "");
    setBusinessSubType(prefill?.businessSubType ?? "");
    setArchetype("");
    setIndustryId("");
    setIndustryCustom("");
    setAiIndustryCustom("");
    setDescription("");
    setDescriptionSource("none");
    setRefinedText("");
    setSuggestedIndustryId("");
    setManualPicker(false);
    setSelectedBidang(null);
    setWhatsapp("");
    setEmail("");
    setServiceArea("");
    setSellingPoints([]);
    setTagline("");
    setProof("");
    setBusinessDetailsOpen(false);
    setSitePurpose(null);
    setArchetypeHint("");
    archetypeHintRef.current = "";
    setOnlineOnly(null);
    onlineOnlyRef.current = null;
    setMood("");
    setBrandLogoUrlState(null);
    setBrandLogoPaletteState(null);
    setBrandLogoThemeMode(null);
    setPortfolioGoal("hire");
    portfolioGoalRef.current = "hire";
    portfolioGoalMsgInsertedRef.current = false;
    purposeLockRef.current = false;
    setPortfolioDetails({
      ...DEFAULT_PORTFOLIO_OWNER_DETAILS,
      ownerSkills: [...DEFAULT_PORTFOLIO_OWNER_DETAILS.ownerSkills],
    });
    setPortfolioDetailsOpen(false);
    setPortfolioDetailsConfirmed(false);
    setEntityState({ value: null, source: null });
    setSiteLanguage(null);
    setIsAiTyping(false);
    setIsAnalyzingDescription(false);
    setAwaitingNameConfirm(false);
    setInferenceResult(null);
    setTypeWasInferred(false);
    setNameMessageId("");
    setDescriptionMessageId("");

    businessNameRef.current = "";
    businessTypeRef.current = prefill?.businessType ?? "";
    businessSubTypeRef.current = prefill?.businessSubType ?? "";
    archetypeRef.current = "";
    industryIdRef.current = "";
    descriptionRef.current = "";
    whatsappRef.current = "";
    emailRef.current = "";
    serviceAreaRef.current = "";
    sellingPointsRef.current = [];
    taglineRef.current = "";
    proofRef.current = "";
    sitePurposeRef.current = null;
    moodRef.current = "";
    entityRef.current = null;
    entitySourceRef.current = null;
    siteLanguageRef.current = null;
    hasAskedNameConfirmRef.current = false;
    inferenceAutoConfirmRef.current = null;

    setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
  };

  return {
    entryPreset: prefillInput?.preset ?? null,
    // State
    chatStage,
    setChatStage,
    messages,
    setMessages,
    inputValue,
    setInputValue,
    initialWordCount,
    initialChipsCount,
    initialMessageText,
    initialMessageWords,
    businessName,
    setBusinessName,
    businessType,
    setBusinessType,
    businessSubType,
    setBusinessSubType,
    // v2 taxonomy state
    archetype,
    setArchetype,
    industryId,
    setIndustryId,
    industryCustom,
    setIndustryCustom,
    aiIndustryCustom,
    selectedBidang,
    setSelectedBidang,
    entity,
    entitySource,
    entityState,
    setEntity,
    setEntityState,
    description,
    setDescription,
    descriptionSource,
    setDescriptionSource,
    refinedText,
    suggestedIndustryId,
    setSuggestedIndustryId,
    manualPicker,
    setManualPicker,
    whatsapp,
    setWhatsapp,
    email,
    setEmail,
    serviceArea,
    setServiceArea,
    mood,
    setMood,
    siteLanguage,
    setSiteLanguage,
    brandLogoUrl,
    brandLogoPalette,
    brandLogoThemeMode,
    setBrandLogo,
    clearBrandLogo,
    portfolioGoal,
    portfolioGoalRef,
    portfolioDetails,
    portfolioDetailsConfirmed,
    portfolioDetailsOpen,
    setPortfolioDetailsOpen,
    handleSelectPortfolioGoal,
    handleSkipPortfolioGoal,
    handleSkipDescription,
    handleSavePortfolioDetails,
    handleSkipPortfolioDetails,
    handleSaveBusinessDetails,
    handleStartGeneration,
    sitePurpose,
    setSitePurpose,
    sitePurposeRef,
    handleSelectPurpose,
    archetypeHint,
    archetypeHintRef,
    onlineOnly,
    setOnlineOnly,
    onlineOnlyRef,
    handleSelectBusinessKind,
    sellingPoints,
    setSellingPoints,
    sellingPointsRef,
    tagline,
    setTagline,
    taglineRef,
    proof,
    setProof,
    proofRef,
    businessDetailsOpen,
    setBusinessDetailsOpen,
    isAiTyping,
    isAnalyzingDescription,
    isInitialTyping,
    awaitingNameConfirm,
    inferenceResult,
    typeWasInferred,
    setTypeWasInferred,
    inferenceAutoConfirmRef,
    // Voice Input
    isRecording,
    isMicConnecting,
    isSpeaking,
    audioLevel,
    recordingDuration,
    sttLang,
    setSttLang,
    toggleSttLang,
    interimTranscript,
    isProcessingAudio,
    startRecording,
    stopRecording,
    cancelRecording,
    // Refs
    inputRef,
    chatEndRef,
    subTypeRef,
    businessNameRef,
    businessTypeRef,
    businessSubTypeRef,
    archetypeRef,
    industryIdRef,
    descriptionRef,
    whatsappRef,
    emailRef,
    serviceAreaRef,
    moodRef,
    entityRef,
    entitySourceRef,
    siteLanguageRef,
    // Handlers
    handleSendText,
    handleSelectStarter,
    handleSelectType,
    handleSelectSubType,
    showManualPicker,
    showInferenceConfirmCard,
    continueToLanguage,
    handleSelectLanguage,
    handleSelectSiteLanguageInline,
    handleSelectMood,
    handleConfirmInference,
    handleConfirmName,
    editMessage,
    typeMessage,
    skipTyping,
    nameMessageId,
    descriptionMessageId,
    // Utilities
    syncChatRefs,
    hydrate,
    resetChat,
    portfolioGoalMsgInserted: portfolioGoalMsgInsertedRef.current,
  };
}
